#!/usr/bin/env python3
"""서울시립대 캠퍼스 데이터 만들기.

OpenStreetMap(Overpass)과 고도 자료를 게임이 바로 쓰는 data/campus.json 으로 바꾼다.
고도는 tools/cache/ngii/ 에 국토지리정보원 수치지형도(1:5000 SHP zip)가 있으면 그 등고선과 표고점으로,
없으면 Copernicus GLO-30 위성 고도(안 되면 AWS Terrain Tiles Terrarium)로 만든다.

    python3 tools/build_campus.py           # 캐시가 있으면 캐시 사용
    python3 tools/build_campus.py --refresh # 새로 받아서 다시 만들기

좌표계: 원점(LAT0, LON0) 기준 미터. x = 동쪽, z = 남쪽 (three.js 기본과 같게 북쪽이 -z).
"""
import json, math, os, sys, subprocess, urllib.request, urllib.parse


def http(url, data=None, timeout=150):
    """urllib로 받고, 인증서 문제 등으로 실패하면 curl로 다시 받는다."""
    try:
        req = urllib.request.Request(url, data=data, headers={'User-Agent': UA})
        return urllib.request.urlopen(req, timeout=timeout).read()
    except Exception as e:
        print('urllib 실패, curl로 재시도:', e, file=sys.stderr)
        cmd = ['curl', '-sf', '--max-time', str(timeout), '-A', UA, url]
        if data is not None:
            cmd[1:1] = ['--data-binary', '@-']
        return subprocess.run(cmd, input=data, capture_output=True, check=True).stdout

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'tools', 'cache')
OUT = os.path.join(ROOT, 'data', 'campus.json')
OVERRIDES = os.path.join(ROOT, 'data', 'building_overrides.json')

BIG_ROADS = ('trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link')
LAT0, LON0 = 37.5831, 127.0595          # 캠퍼스 한가운데쯤
S, W, N, E = 37.5790, 127.04647, 37.59033, 127.0650   # 서쪽은 청량리역, 북쪽은 회기역까지
UNI_WAY = 1012785889                     # OSM: 서울시립대학교 캠퍼스 경계
OVERPASS = [
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter',
]
TERRAIN_Z = 15
# 지형 원본: Copernicus GLO-30 (TanDEM-X 2011~2015, 30m, AWS 공개 자료). OSM 건물과 5m 안에서 맞는다.
# Terrarium(SRTM)은 비탈 모양을 맞대 보면 동쪽 15m, 남쪽 5m 밀려 있어(픽셀 반 칸) 건물이 엉뚱한 비탈에 앉았다 (사용자 2026-12)
TERRAIN_SRC = 'copernicus'
COP_URL = 'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif'
UA = 'uos-online-campus-builder/0.1'

KX = math.cos(math.radians(LAT0)) * 111320.0
KZ = 110574.0


def to_xz(lat, lon):
    return (round((lon - LON0) * KX, 2), round(-(lat - LAT0) * KZ, 2))


# ---------------------------------------------------------------- fetch
def fetch_osm(refresh):
    path = os.path.join(CACHE, 'osm.json')
    if os.path.exists(path) and not refresh:
        return json.load(open(path))
    bb = f'({S},{W},{N},{E})'
    q = f"""[out:json][timeout:90];
way({UNI_WAY});out geom;
(
 way["building"]{bb}; relation["building"]{bb};
 way["highway"]{bb}; way["leisure"]{bb}; way["landuse"]{bb};
 way["natural"]{bb}; way["amenity"="parking"]{bb}; way["railway"]{bb};
 node["natural"="tree"]{bb}; node["natural"="peak"]{bb};
 node["amenity"]{bb}; node["shop"]{bb};
);
out geom;"""
    body = urllib.parse.urlencode({'data': q}).encode()
    import time
    for attempt in range(3):  # 공개 서버는 붐비면 504를 준다. 잠깐 쉬었다가 다시.
        for url in OVERPASS:
            try:
                raw = http(url, body)
                d = json.loads(raw)
                os.makedirs(CACHE, exist_ok=True)
                open(path, 'wb').write(raw)
                return d
            except Exception as e:  # 다음 미러로
                print('overpass 실패', url, e, file=sys.stderr)
        time.sleep(10 * (attempt + 1))
    sys.exit('OSM 자료를 받지 못했습니다')


def fetch_entrances(refresh):
    """건물 출입구 점 (entrance=*). 따로 받아 둔다."""
    path = os.path.join(CACHE, 'entrances.json')
    if os.path.exists(path) and not refresh:
        return json.load(open(path))
    q = f'[out:json][timeout:60];node["entrance"]({S},{W},{N},{E});out;'
    body = urllib.parse.urlencode({'data': q}).encode()
    for url in OVERPASS:
        try:
            raw = http(url, body)
            d = json.loads(raw)
            os.makedirs(CACHE, exist_ok=True)
            open(path, 'wb').write(raw)
            return d
        except Exception as e:
            print('overpass 실패 (출입구)', url, e, file=sys.stderr)
    print('출입구 자료 없이 진행합니다', file=sys.stderr)
    return {'elements': []}


def tile_xy(lat, lon, z):
    n = 2 ** z
    return ((lon + 180) / 360 * n,
            (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


def load_terrain(refresh):
    from PIL import Image
    tdir = os.path.join(CACHE, 'terrain')
    os.makedirs(tdir, exist_ok=True)
    x0, y0 = tile_xy(N, W, TERRAIN_Z)
    x1, y1 = tile_xy(S, E, TERRAIN_Z)
    tiles = {}
    for tx in range(int(x0), int(x1) + 1):
        for ty in range(int(y0), int(y1) + 1):
            p = os.path.join(tdir, f'{TERRAIN_Z}_{tx}_{ty}.png')
            if refresh or not os.path.exists(p):
                url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{TERRAIN_Z}/{tx}/{ty}.png'
                open(p, 'wb').write(http(url, timeout=60))
            tiles[(tx, ty)] = Image.open(p).convert('RGB').load()

    def elev(lat, lon):
        fx, fy = tile_xy(lat, lon, TERRAIN_Z)
        px, py = fx * 256 - 0.5, fy * 256 - 0.5
        ix, iy = math.floor(px), math.floor(py)
        ax, ay = px - ix, py - iy

        def at(gx, gy):
            t = tiles[(gx // 256, gy // 256)]
            r, g, b = t[gx % 256, gy % 256]
            return r * 256 + g + b / 256 - 32768
        return (at(ix, iy) * (1 - ax) * (1 - ay) + at(ix + 1, iy) * ax * (1 - ay)
                + at(ix, iy + 1) * (1 - ax) * ay + at(ix + 1, iy + 1) * ax * ay)
    return elev


def read_geotiff_window(path, r0, r1, c0, c1):
    """DEFLATE + 부동소수 예측기(3) 타일 GeoTIFF(Copernicus DEM)의 [r0:r1, c0:c1] 을 float32 로 읽는다 (numpy, zlib 만).
    돌려주는 값: 배열, ModelTiepoint, ModelPixelScale"""
    import struct, zlib
    import numpy as np
    f = open(path, 'rb')
    head = f.read(8)
    bo = '<' if head[:2] == b'II' else '>'
    f.seek(struct.unpack(bo + 'I', head[4:8])[0])
    tags = {}
    size_of = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8}
    fmt = {1: 'B', 3: 'H', 4: 'I', 11: 'f', 12: 'd', 16: 'Q'}
    for _ in range(struct.unpack(bo + 'H', f.read(2))[0]):
        tag, typ, cnt = struct.unpack(bo + 'HHI', f.read(8))
        raw, pos, size = f.read(4), f.tell() + 4, size_of.get(typ, 1) * cnt
        if size > 4:
            here = f.tell()
            f.seek(struct.unpack(bo + 'I', raw)[0]); raw = f.read(size); f.seek(here)
        if typ in fmt:
            tags[tag] = struct.unpack(bo + fmt[typ] * cnt, raw[:size])
    W, tw, th = tags[256][0], tags[322][0], tags[323][0]
    if tags[259][0] != 8 or tags[258][0] != 32 or tags.get(339, (3,))[0] != 3:
        raise ValueError('지원하지 않는 TIFF (DEFLATE float32 만)')
    pred, offs, cnts, tx_n = tags.get(317, (1,))[0], tags[324], tags[325], (W + tw - 1) // tw
    out = np.zeros((r1 - r0, c1 - c0), np.float32)
    for tr in range(r0 // th, (r1 - 1) // th + 1):
        for tc in range(c0 // tw, (c1 - 1) // tw + 1):
            k = tr * tx_n + tc
            f.seek(offs[k])
            data = np.frombuffer(zlib.decompress(f.read(cnts[k])), np.uint8)
            if pred == 3:  # 가로 바이트 차분을 되돌리고, 큰 쪽 바이트부터 늘어선 네 면을 다시 엮는다
                b = np.cumsum(data.reshape(th, tw * 4), axis=1, dtype=np.uint8)
                t = b.reshape(th, 4, tw).transpose(0, 2, 1).copy().view('>f4').reshape(th, tw)
            else:
                t = data.view(bo + 'f4').reshape(th, tw)
            R0, C0 = tr * th, tc * tw
            a0, a1, b0, b1 = max(r0, R0), min(r1, R0 + th), max(c0, C0), min(c1, C0 + tw)
            out[a0 - r0:a1 - r0, b0 - c0:b1 - c0] = t[a0 - R0:a1 - R0, b0 - C0:b1 - C0]
    return out, tags[33922], tags[33550]


def load_copernicus(refresh):
    """Copernicus GLO-30 한 장(1도)에서 지도 범위만 읽어 고도 함수를 돌려준다. 픽셀 값은 점(PixelIsPoint) 기준."""
    lat_t, lon_t = math.floor(S), math.floor(W)
    if math.floor(N) != lat_t or math.floor(E) != lon_t:
        raise ValueError('지도 범위가 Copernicus 타일 두 장에 걸친다')
    name = f'Copernicus_DSM_COG_10_N{lat_t:02d}_00_E{lon_t:03d}_00_DEM'
    d = os.path.join(CACHE, 'copdem')
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, name + '.tif')
    if refresh or not os.path.exists(p):
        open(p, 'wb').write(http(COP_URL.format(n=name), timeout=600))
    px = 3600
    r0, r1 = int((lat_t + 1 - N) * px) - 4, int((lat_t + 1 - S) * px) + 5
    c0, c1 = int((W - lon_t) * px) - 4, int((E - lon_t) * px) + 5
    a, tie, scale = read_geotiff_window(p, r0, r1, c0, c1)
    lon0, lat0, dd = tie[3], tie[4], scale[0]

    def elev(lat, lon):
        fx, fy = (lon - lon0) / dd - c0, (lat0 - lat) / dd - r0
        i, j = int(math.floor(fx)), int(math.floor(fy))
        ax, ay = fx - i, fy - j
        return float(a[j, i] * (1 - ax) * (1 - ay) + a[j, i + 1] * ax * (1 - ay) + a[j + 1, i] * (1 - ax) * ay + a[j + 1, i + 1] * ax * ay)
    print(f'지형: Copernicus GLO-30 ({name})', file=sys.stderr)
    return elev


# ---------------------------------------------------------------- 수치지형도 (국토지리정보원 1:5000)
# 국토정보플랫폼에서 받은 '수치지형도 v2.0 (SHP)' 압축 파일(도엽 zip 이 든 zip)을 tools/cache/ngii/ 에 두면
# 등고선(N3L_F0010000)과 표고점(N3P_F0020000)으로 맨땅 고도를 만든다. 좌표계는 EPSG:5186 (GRS80 중부원점).
NGII_DIR = os.path.join(CACHE, 'ngii')


def read_shp(b):
    """ESRI shapefile 바이트 → [{'pts': [(x, y)...], 'parts': [...]}, ...] (점, 선, 면만)"""
    import struct
    p, out = 100, []
    while p + 8 <= len(b):
        clen = struct.unpack('>i', b[p + 4:p + 8])[0]
        rec = b[p + 8:p + 8 + clen * 2]
        p += 8 + clen * 2
        t = struct.unpack('<i', rec[:4])[0]
        if t in (1, 11, 21):
            out.append({'pts': [struct.unpack('<dd', rec[4:20])], 'parts': [0]})
        elif t in (3, 5, 13, 15, 23, 25):
            nparts, npts = struct.unpack('<ii', rec[36:44])
            parts = list(struct.unpack('<%di' % nparts, rec[44:44 + 4 * nparts]))
            q = 44 + 4 * nparts
            xy = struct.unpack('<%dd' % (2 * npts), rec[q:q + 16 * npts])
            out.append({'pts': list(zip(xy[0::2], xy[1::2])), 'parts': parts})
        else:
            out.append(None)
    return out


def read_dbf(b, enc='cp949'):
    """dBASE 바이트 → 레코드 dict 목록 (수치지형도는 필드 이름과 값이 EUC-KR)"""
    import struct
    n, hl, rl = struct.unpack('<IHH', b[4:12])
    fields, p = [], 32
    while b[p] != 0x0D:
        fields.append((b[p:p + 11].split(b'\0')[0].decode(enc, 'replace'), chr(b[p + 11]), b[p + 16]))
        p += 32
    out = []
    for i in range(n):
        r = b[hl + i * rl: hl + (i + 1) * rl]
        o, rec = 1, {}
        for name, t, ln in fields:
            v = r[o:o + ln].decode(enc, 'replace').strip()
            o += ln
            if t in 'NF':
                try:
                    v = float(v) if v else None
                except ValueError:
                    v = None
            rec[name] = v
        out.append(None if r[:1] == b'*' else rec)
    return out


def ngii_layers(names):
    """tools/cache/ngii 아래 zip(안의 도엽 zip 까지)과 풀어 둔 폴더에서 레이어를 읽는다. {이름: [(도형, 속성)...]}"""
    import io, re, zipfile
    got, out = set(), {n: [] for n in names}

    def take(sheet, files):
        for n in names:
            if (sheet, n) in got or n + '.shp' not in files or n + '.dbf' not in files:
                continue
            got.add((sheet, n))
            out[n] += [(s, r) for s, r in zip(read_shp(files[n + '.shp']()), read_dbf(files[n + '.dbf']())) if s and r]

    def walk_zip(zf, sheet):
        members = {}
        for m in zf.namelist():
            base = os.path.basename(m)
            if m.lower().endswith('.zip'):
                walk_zip(zipfile.ZipFile(io.BytesIO(zf.read(m))), re.sub(r'\.zip$', '', base, flags=re.I))
            else:
                members[base] = (lambda m=m: zf.read(m))
        take(sheet, members)

    if not os.path.isdir(NGII_DIR):
        return out
    for dp, dns, fns in sorted(os.walk(NGII_DIR)):
        files = {f: (lambda p=os.path.join(dp, f): open(p, 'rb').read()) for f in fns}
        take(os.path.basename(dp), files)
        for f in fns:
            if f.lower().endswith('.zip'):
                walk_zip(zipfile.ZipFile(os.path.join(dp, f)), f[:-4])
    return out


def tm5186_to_latlon(E, N, lat0=38.0, lon0=127.0, k0=1.0, FE=200000.0, FN=600000.0):
    """EPSG:5186 (GRS80 가로 메르카토르, 중부원점) → 위도, 경도. pyproj 와 1mm 안에서 같다."""
    a, f = 6378137.0, 1 / 298.257222101
    e2 = f * (2 - f)
    ep2 = e2 / (1 - e2)
    c0 = 1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256
    ph = math.radians(lat0)
    m = a * (c0 * ph - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * ph)
             + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * ph) - (35 * e2 ** 3 / 3072) * math.sin(6 * ph)) + (N - FN) / k0
    mu = m / (a * c0)
    e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    p1 = (mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu)
          + (151 * e1 ** 3 / 96) * math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * math.sin(8 * mu))
    s, c, t = math.sin(p1), math.cos(p1), math.tan(p1)
    C1, T1 = ep2 * c * c, t * t
    N1 = a / math.sqrt(1 - e2 * s * s)
    R1 = a * (1 - e2) / (1 - e2 * s * s) ** 1.5
    D = (E - FE) / (N1 * k0)
    lat = p1 - (N1 * t / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24
                                + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720)
    lon = math.radians(lon0) + (D - (1 + 2 * T1 + C1) * D ** 3 / 6
                                + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D ** 5 / 120) / c
    return math.degrees(lat), math.degrees(lon)


def ngii_dem(xmin, zmin, step, nx, nz, tension=0.2, pad=20):
    """수치지형도 등고선(5m 간격)과 표고점으로 격자 고도를 만든다 (맨땅이라 bare_earth 가 필요 없다).
    등고선, 표고점이 지나는 칸은 그 값에 묶고, 나머지는 굽힘(라플라시안)과 기울기(장력)가 가장 작은 면으로 메운다
    (장력 스플라인, 최소제곱 한 번). 표고점 1/5 을 빼고 맞혀 보면 평균 0.8m 안에서 맞는다.
    numpy, scipy 가 없거나 자료가 없으면 None."""
    lay = ngii_layers(['N3L_F0010000', 'N3P_F0020000'])
    if not lay['N3L_F0010000']:
        return None
    try:
        import numpy as np
        import scipy.sparse as sp
        import scipy.sparse.linalg as spl
    except ImportError:
        print('numpy, scipy 가 없어 수치지형도 고도를 못 만든다 (pip install numpy scipy)', file=sys.stderr)
        return None
    X, Z = xmin - pad * step, zmin - pad * step
    gx, gz = nx + 2 * pad, nz + 2 * pad
    acc, cnt = np.zeros((gz, gx)), np.zeros((gz, gx))

    def num(r):  # 등고수치 / 표고수치: 숫자 필드 첫째
        return next((v for v in r.values() if isinstance(v, float)), None)

    def xz(E_, N_):
        return to_xz(*tm5186_to_latlon(E_, N_))

    def put(x, z, v, w):
        i, j = int(round((x - X) / step)), int(round((z - Z) / step))
        if 0 <= i < gx and 0 <= j < gz:
            acc[j, i] += v * w
            cnt[j, i] += w
    lo_x, hi_x, lo_z, hi_z = X - 50, X + gx * step + 50, Z - 50, Z + gz * step + 50
    nl = 0
    for s, r in lay['N3L_F0010000']:
        v = num(r)
        if v is None:
            continue
        parts = s['parts'] + [len(s['pts'])]
        for a0, a1 in zip(parts[:-1], parts[1:]):
            L = [xz(*p) for p in s['pts'][a0:a1]]
            if all(not (lo_x < x < hi_x and lo_z < z < hi_z) for x, z in L):
                continue
            nl += 1
            for (ax, az), (bx, bz) in zip(L[:-1], L[1:]):
                n = max(1, int(math.hypot(bx - ax, bz - az) / (step * 0.4)))
                for k in range(n + 1):
                    put(ax + (bx - ax) * k / n, az + (bz - az) * k / n, v, 1.0)
    npt = 0
    for s, r in lay['N3P_F0020000']:
        v = num(r)
        if v is not None:
            x, z = xz(*s['pts'][0])
            npt += lo_x < x < hi_x and lo_z < z < hi_z
            put(x, z, v, 4.0)  # 표고점은 더 믿는다
    if not cnt.any():
        return None
    Nn = gx * gz
    idx = np.arange(Nn).reshape(gz, gx)

    def op(st, wt):
        dj, di = max(abs(a) for a, b, c in st), max(abs(b) for a, b, c in st)
        J, I = np.mgrid[dj:gz - dj, di:gx - di]
        m = J.size
        rows = np.tile(np.arange(m), len(st))
        cols = np.concatenate([idx[J + a, I + b].ravel() for a, b, c in st])
        vals = np.concatenate([np.full(m, c * wt) for a, b, c in st])
        return sp.csr_matrix((vals, (rows, cols)), shape=(m, Nn))
    bend, tens = 1 - tension, tension
    A = [op([(0, -1, 1), (0, 0, -2), (0, 1, 1)], bend), op([(-1, 0, 1), (0, 0, -2), (1, 0, 1)], bend),
         op([(-1, -1, 1), (-1, 0, -1), (0, -1, -1), (0, 0, 1)], math.sqrt(2) * bend),
         op([(0, 0, -1), (0, 1, 1)], tens), op([(0, 0, -1), (1, 0, 1)], tens)]
    has = cnt > 0
    ci = idx[has]
    cw = 10.0 * np.sqrt(np.minimum(cnt[has], 4))
    C = sp.csr_matrix((cw, (np.arange(ci.size), ci)), shape=(ci.size, Nn))
    M = sp.vstack(A + [C]).tocsr()
    rhs = np.concatenate([np.zeros(sum(a.shape[0] for a in A)), cw * acc[has] / cnt[has]])
    h = spl.spsolve((M.T @ M).tocsc(), M.T @ rhs).reshape(gz, gx)
    print(f'지형: 수치지형도 등고선 {nl}줄, 표고점 {npt}개로 {nx}x{nz} 격자 (장력 {tension})', file=sys.stderr)
    return h[pad:pad + nz, pad:pad + nx].tolist()


def ngii_sidewalks(x0, z0, w, d):
    """수치지형도 인도 면(N3A_A0033320, 보도블록 포장)을 지도 범위 안만 [[x, z]...] 목록으로. 없으면 빈 목록."""
    out = []
    for s, r in ngii_layers(['N3A_A0033320'])['N3A_A0033320']:
        parts = s['parts'] + [len(s['pts'])]
        ring = [to_xz(*tm5186_to_latlon(*p)) for p in s['pts'][parts[0]:parts[1]]]
        if len(ring) > 1 and ring[0] == ring[-1]:
            ring = ring[:-1]
        if len(ring) < 3 or not any(x0 < x < x0 + w and z0 < z < z0 + d for x, z in ring):
            continue
        out.append([[round(x, 2), round(z, 2)] for x, z in ring])
    if out:
        print(f'인도: 수치지형도 인도 면 {len(out)}개', file=sys.stderr)
    return out


# 차도를 수치지형도에 맞추기: OSM 중심선은 곳에 따라 몇 m 어긋나 건물이나 인도를 침범한다
# (예: 정보기술관 동쪽 길이 3.5m 서쪽, 건축구조실험동 동쪽 길이 벽에 붙음, 사용자 2026-12).
# 수치지형도 도로경계선(N3L_A0010000), 인도 면, 건물(무벽건물 빼고) 사이의 차도 구간 가운데로 옮기고 폭을 잰다.
ROAD_FIT_TYPES = {'service', 'residential', 'tertiary', 'unclassified', 'living_street'}
# 게임 코드가 OSM 점 자리로 찾는 길은 그대로 둔다: gates.js (정문 진입로), world.js ROAD_FIX (노천극장 둘레)
ROAD_FIT_KEEP_PTS = [(-353.7, -38.7), (-338.9, -49.8), (-345.8, -48.3), (-355.8, -46.4), (-301.7, -71.2), (-173.4, -160.2),
                     (-312.0, -176.7), (-319.5, -62.0), (-191.4, -135.4), (-310.4, -146.9),
                     (215, -131), (208, -134), (197, -136), (192, -138), (187, -138), (182, -138), (231, -132), (188, -143)]
ROAD_FIT_KEEP_BOX = [(-400, -290, -100, 15)]   # 정문 진입로 (gates.js 가 항공사진대로 다시 그린다)
ROAD_FIT_KEEP_CIRCLE = [(192, -108, 42)]       # 하늘못, 노천극장 둘레 (항공사진에 맞춘 원)


def ngii_fit_roads(roads, campus):
    lay = ngii_layers(['N3L_A0010000', 'N3A_A0033320', 'N3A_B0010000'])
    if not lay['N3L_A0010000']:
        return
    try:
        import numpy as np
    except ImportError:
        return
    X0, X1 = min(p[0] for p in campus) - 60, max(p[0] for p in campus) + 60
    Z0, Z1 = min(p[1] for p in campus) - 60, max(p[1] for p in campus) + 60
    segs = []
    for name, closed in (('N3L_A0010000', False), ('N3A_A0033320', True), ('N3A_B0010000', True)):
        for sh, r in lay[name]:
            if name == 'N3A_B0010000' and r.get('종류') == '무벽건물':
                continue
            parts = sh['parts'] + [len(sh['pts'])]
            for a0, a1 in zip(parts[:-1], parts[1:]):
                Q = [to_xz(*tm5186_to_latlon(*q)) for q in sh['pts'][a0:a1]]
                if not any(X0 < x < X1 and Z0 < z < Z1 for x, z in Q):
                    continue
                n = len(Q)
                for i in range(n if closed else n - 1):
                    segs.append((*Q[i], *Q[(i + 1) % n]))
    S = np.array(segs)
    sx0, sz0, sx1, sz1 = S.T
    sdx, sdz = sx1 - sx0, sz1 - sz0

    def corridor(px, pz, nx_, nz_, R=16):
        """법선 위에서 경계와 만나는 거리들 → 점을 품거나 5m 안에 있는 3~14m 구간의 (가운데, 폭)"""
        den = nx_ * sdz - nz_ * sdx
        with np.errstate(divide='ignore', invalid='ignore'):
            t = ((sx0 - px) * sdz - (sz0 - pz) * sdx) / den
            u = ((sx0 - px) * nz_ - (sz0 - pz) * nx_) / den
        m = (np.abs(den) > 1e-9) & (u >= 0) & (u <= 1) & (np.abs(t) <= R)
        T = np.concatenate([[-99.0], np.sort(t[m]), [99.0]])
        best = None
        for a, b in zip(T[:-1], T[1:]):
            if a < -50 or b > 50 or not 3 <= b - a <= 14:
                continue
            dist = 0 if a <= 0 <= b else min(abs(a), abs(b))
            if dist <= 5 and (best is None or dist < best[0]):
                best = (dist, (a + b) / 2, b - a)
        return best

    def kept(x, z):
        return (any(x0 <= x <= x1 and z0 <= z <= z1 for x0, x1, z0, z1 in ROAD_FIT_KEEP_BOX)
                or any(math.hypot(x - cx, z - cz) < r for cx, cz, r in ROAD_FIT_KEEP_CIRCLE)
                or any(math.hypot(x - kx, z - kz) < 2 for kx, kz in ROAD_FIT_KEEP_PTS))

    disp, nw = {}, 0
    for rd in roads:
        if rd['t'] not in ROAD_FIT_TYPES or rd.get('area') or rd.get('br'):
            continue
        P = np.array(rd['pts'], dtype=float)
        if len(P) < 2 or not any(inside(tuple(p), campus) for p in P):
            continue
        seg = np.diff(P, axis=0)
        sl = np.hypot(seg[:, 0], seg[:, 1])
        L = np.concatenate([[0], np.cumsum(sl)])
        if L[-1] < 8:
            continue
        nrm = np.stack([-seg[:, 1], seg[:, 0]], 1) / np.maximum(sl, 1e-9)[:, None]
        ss, oo, ww = [], [], []
        for s_ in np.arange(1, L[-1] - 1, 2.0):
            k = int(min(max(np.searchsorted(L, s_) - 1, 0), len(seg) - 1))
            p = P[k] + seg[k] * (s_ - L[k]) / max(sl[k], 1e-9)
            b = corridor(p[0], p[1], *nrm[k])
            ss.append(s_)
            oo.append(b[1] if b else np.nan)
            ww.append(b[2] if b else np.nan)
        ss, oo, ww = np.array(ss), np.array(oo), np.array(ww)
        ok = ~np.isnan(oo)
        if len(ss) < 3 or ok.mean() < 0.5:
            continue
        # 튀는 값 거르기: 이웃 5개 가운데 값, 빈 곳은 잇고, 3개 평균
        med = np.array([np.nanmedian(oo[max(0, i - 2):i + 3]) if ok[max(0, i - 2):i + 3].any() else np.nan for i in range(len(oo))])
        g = ~np.isnan(med)
        med = np.interp(ss, ss[g], med[g])
        sm = np.convolve(np.pad(med, 1, mode='edge'), np.ones(3) / 3, mode='valid')
        any_kept = False
        for i, p in enumerate(P):
            if kept(*p):
                any_kept = True
                continue
            if not inside(tuple(p), campus):
                continue
            o = float(np.interp(L[i], ss, sm))
            if abs(o) > 6:
                continue
            nv = (nrm[max(i - 1, 0)] + nrm[min(i, len(nrm) - 1)])
            nv = nv / max(np.hypot(*nv), 1e-9)
            d = disp.setdefault((p[0], p[1]), [0.0, 0.0, 0])
            d[0] += nv[0] * o
            d[1] += nv[1] * o
            d[2] += 1
        w = ww[ok]
        q1, q3 = np.percentile(w, [25, 75])
        if not any_kept and q3 - q1 < 2.5:
            rd['w'] = round(float(min(9.0, max(4.6, np.median(w)))), 1)
            nw += 1
    # 같은 자리 점은 모든 길(보도 포함)에서 같이 옮긴다
    moved = []
    for rd in roads:
        new = []
        for x, z in rd['pts']:
            d = disp.get((x, z))
            if d:
                new.append([round(x + d[0] / d[2], 1), round(z + d[1] / d[2], 1)])
            else:
                new.append([x, z])
        rd['pts'] = new
    for (x, z), d in disp.items():
        moved.append(math.hypot(d[0] / d[2], d[1] / d[2]))
    if moved:
        print(f'차도 맞춤: 점 {len(moved)}개 (평균 {sum(moved) / len(moved):.1f}m, 최대 {max(moved):.1f}m), 폭 {nw}길', file=sys.stderr)


# 캠퍼스 밖 골목: OSM 은 동네 골목도 residential(게임 6.5m)로 적어, 폭 3 ~ 4m 골목이 넓은 차도로 그려지고
# 그 자리에 걸린 수치지형도 집들이 빠졌다 (운동장 서쪽 서울시립대로29나길: 실제 3m, OSM 선은 3.8m 서쪽).
# 수치지형도 도로중심선(N3L_A0020000, 도로폭 필드)과 나란히(5m 안, 방향 차 25도 안) 60% 넘게 겹치는 길만:
#  - 폭: 중심선 도로폭 가운데 값이 게임 기본 폭보다 1m 넘게 좁으면 그 값 (2.5m 아래로는 안 줄임, 넓히지는 않음)
#  - 자리: 점이 중심선에서 0.8m 넘게 떨어지면 가장 가까운 중심선 위로 (같은 자리 점은 모든 길에서 같이 옮김)
ALLEY_DEF = {'residential': 6.5, 'unclassified': 6, 'living_street': 5, 'service': 4.6}


def ngii_alleys(roads, campus, box, buildings=()):
    lay = ngii_layers(['N3L_A0020000'])['N3L_A0020000']
    if not lay:
        return
    try:
        import numpy as np
    except ImportError:
        return
    x0, z0, x1, z1 = box
    segs, wid = [], []
    for sh, r in lay:
        try:
            w = float(r.get('도로폭') or 0)
        except ValueError:
            w = 0
        Q = [to_xz(*tm5186_to_latlon(*q)) for q in sh['pts']]
        if not any(x0 - 20 < x < x1 + 20 and z0 - 20 < z < z1 + 20 for x, z in Q):
            continue
        for i in range(len(Q) - 1):
            segs.append((*Q[i], *Q[i + 1]))
            wid.append(w)
    if not segs:
        return
    S, W = np.array(segs), np.array(wid)
    A0 = np.minimum(S[:, 0], S[:, 2]); A1 = np.maximum(S[:, 0], S[:, 2])
    C0 = np.minimum(S[:, 1], S[:, 3]); C1 = np.maximum(S[:, 1], S[:, 3])

    def near(sub, px, pz, ux, uz, R=5.0):
        sx0, sz0, sx1, sz1 = S[sub].T
        dx, dz = sx1 - sx0, sz1 - sz0
        L2 = np.maximum(dx * dx + dz * dz, 1e-9)
        t = np.clip(((px - sx0) * dx + (pz - sz0) * dz) / L2, 0, 1)
        qx, qz = sx0 + dx * t, sz0 + dz * t
        dist = np.hypot(px - qx, pz - qz)
        m = (dist < R) & (np.abs(ux * dx + uz * dz) / np.sqrt(L2) > 0.9)
        if not m.any():
            return None
        k = np.flatnonzero(m)[np.argmin(dist[m])]
        return float(dist[k]), float(W[sub][k]), float(qx[k]), float(qz[k])

    disp, nw, nm = {}, 0, 0
    for rd in roads:
        if rd['t'] not in ALLEY_DEF or rd.get('area') or rd.get('br') or rd.get('tn') or rd.get('w') or rd.get('lw'):
            continue
        P = rd['pts']
        if len(P) < 2 or any(inside(tuple(p), campus) for p in P):
            continue
        xs, zs = [p[0] for p in P], [p[1] for p in P]
        sub = np.flatnonzero((A1 > min(xs) - 6) & (A0 < max(xs) + 6) & (C1 > min(zs) - 6) & (C0 < max(zs) + 6))
        if not len(sub):
            continue
        hits, tot = [], 0
        for i in range(len(P) - 1):
            (ax, az), (bx, bz) = P[i], P[i + 1]
            L = math.hypot(bx - ax, bz - az)
            if L < 1e-6:
                continue
            ux, uz = (bx - ax) / L, (bz - az) / L
            s_ = 0.5
            while s_ < L:
                tot += 1
                h = near(sub, ax + ux * s_, az + uz * s_, ux, uz)
                if h:
                    hits.append(h)
                s_ += 2.0
        if not tot or len(hits) / tot < 0.6:
            continue
        ws = [h[1] for h in hits if h[1] > 0]
        if ws:
            mw = float(np.median(ws))
            if mw <= ALLEY_DEF[rd['t']] - 1.0:
                rd['w'] = round(max(2.5, mw), 1)
                nw += 1
        if float(np.median([h[0] for h in hits])) < 1.5:  # 대부분 1m 안: 자리는 그대로 (옮기면 이웃 골목 중심선으로 붙을 수 있다)
            nm += 1
            continue
        for i, (px, pz) in enumerate(P):
            a, b = P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if L < 1e-6:
                continue
            h = near(sub, px, pz, (b[0] - a[0]) / L, (b[1] - a[1]) / L)
            if h and h[0] > 0.8:
                d = disp.setdefault((px, pz), [0.0, 0.0, 0])
                d[0] += h[2] - px
                d[1] += h[3] - pz
                d[2] += 1
        nm += 1
    # 캠퍼스에 걸친 길(ngii_fit_roads 와 게임 코드가 점 자리로 찾는 길)과 큰길(골목이 만나는 교차점)의 점은 그대로
    walk = {'footway', 'path', 'steps', 'cycleway', 'pedestrian', 'track', 'bridleway'}
    for rd in roads:
        if (rd['t'] not in ALLEY_DEF and rd['t'] not in walk) or rd.get('lw') or any(inside(tuple(p), campus) for p in rd['pts']):
            for x, z in rd['pts']:
                disp.pop((x, z), None)
    # 옮긴 점에서 이웃 점까지 선이 (OSM) 건물 안으로 들어가면 그 점은 옮기지 않는다
    bl = []
    for bd in buildings:
        if bd.get('campus') or len(bd['pts']) < 3:
            continue
        xs, zs = [p[0] for p in bd['pts']], [p[1] for p in bd['pts']]
        bl.append((min(xs), max(xs), min(zs), max(zs), bd['pts']))

    def in_bld(x, z):
        return any(a0 < x < a1 and c0 < z < c1 and inside((x, z), ring) for a0, a1, c0, c1, ring in bl)

    def blocked(p, q):
        n = max(1, int(math.hypot(q[0] - p[0], q[1] - p[1]) / 0.5))
        return sum(in_bld(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(1, n))
    nbr = {}
    for rd in roads:
        P = rd['pts']
        for i, v in enumerate(P):
            if (v[0], v[1]) in disp:
                nbr.setdefault((v[0], v[1]), []).extend(tuple(P[j]) for j in (i - 1, i + 1) if 0 <= j < len(P))
    for v, ns in nbr.items():
        d = disp[v]
        nv = (v[0] + d[0] / d[2], v[1] + d[1] / d[2])
        if any(blocked(nv, q) > blocked(v, q) for q in ns):
            disp.pop(v)
    for rd in roads:
        rd['pts'] = [[round(x + disp[(x, z)][0] / disp[(x, z)][2], 1), round(z + disp[(x, z)][1] / disp[(x, z)][2], 1)] if (x, z) in disp else [x, z]
                     for x, z in rd['pts']]
    print(f'골목 맞춤: 길 {nm}개, 폭 {nw}길, 점 {len(disp)}개 옮김', file=sys.stderr)


# 캠퍼스 밖 건물 (사용자 2026-12: "학교 주변의 건물들, 주요 상가들 … 다 만들어줘").
# OSM 은 주변 동네 건물의 1/3 쯤이 비어 있고 층수도 거의 없다. 수치지형도 건물(N3A_B0010000)은 집 하나하나와 층수, 용도가 있다.
#  - 층수 태그 없는 OSM 건물(캠퍼스 밖)은 가운데 점이 든 수치지형도 건물의 층수로
#  - OSM 건물과 30% 넘게 겹치지 않는 수치지형도 건물은 새 건물로 (무벽건물·가건물·공사중, 캠퍼스 안, 차도에 걸친 것은 빼고)
NGII_KIND = {'일반주택': 'house', '연립주택': 'residential', '아파트': 'apartments'}
NGII_USE = {'근린생활시설': 'commercial', '숙박시설': 'commercial', '교육연구시설': 'school', '의료시설': 'hospital',
            '종교시설': 'church', '업무시설': 'office', '노유자(노인및어린이)시설': 'civic', '주택': 'house'}


def ngii_buildings(buildings, roads, uni_ring, box, make_building, has_levels, no_canopy=()):
    lay = ngii_layers(['N3A_B0010000'])['N3A_B0010000']
    if not lay:
        return
    try:
        import numpy as np
        from PIL import Image, ImageDraw
    except ImportError:
        return
    x0, z0, x1, z1 = box
    seen, ng = set(), []
    for sh, r in lay:
        uf = r.get('UFID')
        if uf in seen:
            continue
        seen.add(uf)
        parts = sh['parts'] + [len(sh['pts'])]
        ring = [to_xz(*tm5186_to_latlon(*p)) for p in sh['pts'][parts[0]:parts[1]]]
        if len(ring) > 1 and ring[0] == ring[-1]:
            ring = ring[:-1]
        if len(ring) < 3 or not any(x0 < x < x1 and z0 < z < z1 for x, z in ring):
            continue
        try:
            fl = int(float(r.get('층수') or 0))
        except ValueError:
            fl = 0
        # edge: 지형 상자 끝 10m 에 걸친 면은 새 건물·차양으로는 세우지 않고 (반쪽 건물) OSM 건물 층수에만 쓴다
        # (전에는 통째로 빼서 지도 북쪽 끝(z -790 남짓) OSM 집들이 층수를 못 받았다: 근영고시텔 8층이 9m)
        ng.append({'ring': [(round(x, 2), round(z, 2)) for x, z in ring], 'kind': (r.get('종류') or '').strip(),
                   'use': (r.get('용도') or '').strip(), 'fl': fl, 'uf': uf,
                   'edge': not all(x0 + 10 < x < x1 - 10 and z0 + 10 < z < z1 - 10 for x, z in ring)})
    W, H = int(x1 - x0) + 1, int(z1 - z0) + 1
    def raster(polys, lines=()):
        im = Image.new('L', (W, H), 0)
        d = ImageDraw.Draw(im)
        for P in polys:
            d.polygon([(x - x0, z - z0) for x, z in P], fill=255)
        for P, w in lines:
            d.line([(x - x0, z - z0) for x, z in P], fill=255, width=max(1, int(round(w))))
        return np.array(im) > 0
    osm = raster([b['pts'] for b in buildings if len(b['pts']) >= 3])
    CARW = {'secondary': 15, 'secondary_link': 8, 'tertiary': 10, 'residential': 6.5, 'unclassified': 6, 'service': 4.6,
            'primary': 15, 'trunk': 15, 'living_street': 5}
    car = raster([], [(rd['pts'], (rd.get('w') or CARW[rd['t']]) - 1.0) for rd in roads if rd['t'] in CARW and not rd.get('tn') and not rd.get('br') and len(rd['pts']) >= 2])
    # 차도 가운데 선(1m 폭): 좁은 골목(2.5 ~ 3m)은 위 차도 그림이 가늘어, 가운데 선이 모서리를 지나는 집이 15% 아래로 들어왔다
    cl = raster([], [(rd['pts'], 1) for rd in roads if rd['t'] in CARW and not rd.get('tn') and not rd.get('br') and len(rd['pts']) >= 2])
    def cover(ring, M, shrink=False, count=False):
        xs, zs = [p[0] for p in ring], [p[1] for p in ring]
        a0, b0 = int(min(xs) - x0), int(min(zs) - z0)
        a1, b1 = int(max(xs) - x0) + 2, int(max(zs) - z0) + 2
        im = Image.new('L', (a1 - a0, b1 - b0), 0)
        ImageDraw.Draw(im).polygon([(x - x0 - a0, z - z0 - b0) for x, z in ring], fill=255)
        m = np.array(im) > 0
        if shrink:  # 가장자리 1m 깎기 (아주 가는 건물은 그대로)
            q = np.pad(m, 1)
            e = m & q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:]
            m = e if e.any() else m
        n = int(m.sum())
        k = int((m & M[b0:b1, a0:a1]).sum())
        return k if count else ((k / n) if n else 1.0)

    # 차도에 걸린 수치지형도 건물: 예전 규칙(차도 15%, 가운데 선 1.5㎡)에 걸리고, 가장자리 1m 를 깎아도 걸릴 때만 뺀다.
    # OSM 골목 선이 수치지형도·항공사진의 골목보다 1m 남짓 어긋나 벽을 따라 스치기만 해도 빠지던 집이 많았다
    # (서울휘경유치원 845㎡, 필모텔 4층 등 35동, 항공사진에 지붕이 다 보임). 둘 다 따지니 예전에 들어오던 건물은 그대로 들어온다
    def on_road(ring):
        if not (cover(ring, car) > 0.15 or cover(ring, cl) * abs(area(ring)) > 1.5):
            return False
        return cover(ring, car, True) > 0.15 or cover(ring, cl, True, True) > 1.5
    # 1) OSM 건물 층수
    cell = {}
    for i, g in enumerate(ng):
        xs, zs = [p[0] for p in g['ring']], [p[1] for p in g['ring']]
        for cx in range(int(min(xs) // 20), int(max(xs) // 20) + 1):
            for cz in range(int(min(zs) // 20), int(max(zs) // 20) + 1):
                cell.setdefault((cx, cz), []).append(i)
    nlv = 0
    for k, b in enumerate(buildings):
        if b['campus'] or has_levels(b) or b.get('canopy'):
            continue
        c = b['c']
        for i in cell.get((int(c[0] // 20), int(c[1] // 20)), []):
            g = ng[i]
            if g['fl'] > 0 and g['kind'] not in ('무벽건물', '가건물') and inside(c, g['ring']):
                buildings[k] = make_building(b['id'], b['pts'], b['name'], b['kind'], False, lv=g['fl'])
                nlv += 1
                break
        else:  # 무게중심이 수치지형도 면 밖 (OSM 윤곽이 몇 m 어긋난 집): 반 넘게 겹치는 면의 층수
            xs, zs = [p[0] for p in b['pts']], [p[1] for p in b['pts']]
            st = max(0.5, math.sqrt(max(b['area'], 1)) / 10)
            smp = [(xs0, zs0) for xs0 in [min(xs) + st * (u + 0.5) for u in range(int((max(xs) - min(xs)) / st))]
                   for zs0 in [min(zs) + st * (v + 0.5) for v in range(int((max(zs) - min(zs)) / st))] if inside((xs0, zs0), b['pts'])]
            if len(smp) >= 8:
                cand = set()
                for cx in range(int(min(xs) // 20), int(max(xs) // 20) + 1):
                    for cz in range(int(min(zs) // 20), int(max(zs) // 20) + 1):
                        cand.update(cell.get((cx, cz), []))
                best, bi = 0, None
                for i in cand:
                    g = ng[i]
                    if g['fl'] > 0 and g['kind'] not in ('무벽건물', '가건물'):
                        hit = sum(1 for q in smp if inside(q, g['ring']))
                        if hit > best:
                            best, bi = hit, i
                if bi is not None and best >= 0.5 * len(smp):
                    buildings[k] = make_building(b['id'], b['pts'], b['name'], b['kind'], False, lv=ng[bi]['fl'])
                    nlv += 1
    # 2) OSM 에 없는 건물
    nadd = 0
    for g in ng:
        if g['edge'] or g['kind'] in ('무벽건물', '가건물', '공사중건물') or abs(area(g['ring'])) < 12:
            continue
        if inside(centroid(g['ring']), uni_ring) or cover(g['ring'], osm) > 0.3 or on_road(g['ring']):
            continue
        kind = NGII_KIND.get(g['kind']) or NGII_USE.get(g['use']) or 'yes'
        uf = str(g['uf'])  # 10000 + 도엽 8자리 + B0011 + 일련번호: 도엽 끝 3자리와 일련번호로 겹치지 않는 음수 id
        bid = -(1_000_000_000 + int(uf[5:13]) % 1000 * 1_000_000 + int(uf[-12:]) % 1_000_000)
        buildings.append(make_building(bid, list(g['ring']), None, kind, False, lv=g['fl'] or None))
        nadd += 1
    # 3) 무벽건물: 지붕 판과 기둥만. 항공사진으로 확인한 것: 캠퍼스는 쉼터, 현관 차양, 자전거 보관대, 지붕 덮인 통로,
    #    밖은 학교 운동장 차양과 지붕 덮인 통로, 공원 정자, 공장 처마. OSM 건물과 반 넘게 겹치는 것
    #    (건물에 붙은 차양을 OSM 이 이미 건물로 그린 것)과 차도 위(시장 아케이드 등)는 뺀다. 밖은 10㎡ 넘는 것만
    ncan = [0, 0]
    for g in ng:
        if g['edge'] or g['kind'] != '무벽건물':
            continue
        A, cam = abs(area(g['ring'])), inside(centroid(g['ring']), uni_ring)
        if A < (6 if cam else 10) or cover(g['ring'], osm) > 0.5 or cover(g['ring'], car) > (0.5 if cam else 0.15):
            continue
        if any(inside(p, g['ring']) for p in no_canopy):  # building_overrides noCanopy: 사진에 없는(바뀐) 차양
            continue
        uf = str(g['uf'])
        bid = -(2_000_000_000 + int(uf[5:13]) % 1000 * 1_000_000 + int(uf[-12:]) % 1_000_000)
        hgt = (3.8 if A >= 60 else 3.2) if cam else (4.5 if A >= 100 else 3.0)
        buildings.append(make_building(bid, list(g['ring']), None, 'roof', cam, part={'canopy': True, 'height': hgt}))
        ncan[0 if cam else 1] += 1
    print(f'수치지형도 건물: OSM 건물 층수 {nlv}개, 새 건물 {nadd}개, 무벽건물 지붕 캠퍼스 {ncan[0]}개, 밖 {ncan[1]}개', file=sys.stderr)


def bare_earth(raw, els, xmin, zmin, step, dil=3, win=13, pct=10, sigma=2.0):
    """위성 고도(30m, 건물과 나무 높이가 섞인 DSM)에서 맨땅을 추정한다.
    건물 자리(+dil 칸)를 빼고, 둘레 win 칸 창에서 낮은 쪽(pct 백분위) 값을 땅으로 본다(나무, 지붕은 위로 튄다).
    빈 칸은 이웃으로 메우고 가우시안으로 편다. numpy, scipy 가 없으면 None (예전처럼 상자 평균만)."""
    try:
        import numpy as np
        from scipy import ndimage
        from numpy.lib.stride_tricks import sliding_window_view
        from PIL import Image, ImageDraw
    except ImportError:
        print('numpy, scipy 가 없어 지형은 상자 평균만 한다 (pip install numpy scipy)', file=sys.stderr)
        return None
    import warnings
    a = np.array(raw, dtype=float)
    nz, nx = a.shape
    img = Image.new('L', (nx, nz), 0)
    dr = ImageDraw.Draw(img)
    for e in els:
        if e['type'] != 'way' or 'building' not in e.get('tags', {}) or 'geometry' not in e:
            continue
        pts = [to_xz(g['lat'], g['lon']) for g in e['geometry']]
        dr.polygon([((x - xmin) / step, (z - zmin) / step) for x, z in pts], fill=255)
    bm = ndimage.binary_dilation(np.array(img) > 0, iterations=dil)
    m = np.where(bm, np.nan, a)
    r = win // 2
    w = sliding_window_view(np.pad(m, r, mode='edge'), (win, win))
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        g = np.nanpercentile(w.reshape(nz, nx, -1), pct, axis=-1)
    bad = np.isnan(g)
    g[bad] = np.nanmean(g)
    for _ in range(400):  # 빈 칸: 이웃 평균을 되풀이 (라플라스 메우기)
        g[bad] = ndimage.uniform_filter(g, 3, mode='nearest')[bad]
    g = ndimage.gaussian_filter(g, sigma, mode='nearest')
    print(f'지형: 건물 {int(bm.sum())}칸을 빼고 맨땅 추정 (창 {win * step:.0f}m, 하위 {pct}%)', file=sys.stderr)
    return g.tolist()


# ---------------------------------------------------------------- geometry
def area(ring):
    a = 0.0
    for i in range(len(ring)):
        x1, z1 = ring[i]
        x2, z2 = ring[(i + 1) % len(ring)]
        a += x1 * z2 - x2 * z1
    return a / 2


def centroid(ring):
    a = area(ring)
    if abs(a) < 1e-6:
        return (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    cx = cz = 0.0
    for i in range(len(ring)):
        x1, z1 = ring[i]
        x2, z2 = ring[(i + 1) % len(ring)]
        f = x1 * z2 - x2 * z1
        cx += (x1 + x2) * f
        cz += (z1 + z2) * f
    return (round(cx / (6 * a), 2), round(cz / (6 * a), 2))


def inside(pt, ring):
    x, z = pt
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, zi = ring[i]
        xj, zj = ring[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi:
            c = not c
        j = i
    return c


def ring_from(geom):
    pts = [to_xz(p['lat'], p['lon']) for p in geom if p]
    out = []
    for p in pts:
        if not out or abs(p[0] - out[-1][0]) + abs(p[1] - out[-1][1]) > 0.05:
            out.append(p)
    if len(out) > 1 and out[0] == out[-1]:
        out.pop()
    return out


def outer_rings(el):
    if el['type'] == 'way':
        return [ring_from(el.get('geometry', []))]
    # relation: 바깥 고리(outer)만, 조각난 고리는 이어 붙인다
    segs = [ring_from(m['geometry']) for m in el.get('members', [])
            if m.get('role') == 'outer' and m.get('geometry')]
    rings = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while changed and cur[0] != cur[-1]:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur += s[1:]; segs.pop(i); changed = True; break
                if s[-1] == cur[-1]:
                    cur += s[::-1][1:]; segs.pop(i); changed = True; break
        if len(cur) > 1 and cur[0] == cur[-1]:
            cur.pop()
        rings.append(cur)
    return rings


def stable_rand(seed):
    seed = (seed * 2654435761) & 0xffffffff
    return (seed % 1000) / 1000.0


# ---------------------------------------------------------------- build
def terrain_from_dem(refresh, els, xmin, zmin, step, nx, nz):
    """수치지형도가 없을 때: 위성 고도(Copernicus, 안 되면 Terrarium)를 격자로 뽑아 맨땅을 추정한다."""
    elev, attr = None, None
    if TERRAIN_SRC == 'copernicus':
        try:
            elev = load_copernicus(refresh)
            attr = 'Copernicus GLO-30 (© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA)'
        except Exception as e:
            print('Copernicus 고도를 못 읽어 Terrarium 을 쓴다:', e, file=sys.stderr)
    if not elev:
        elev, attr = load_terrain(refresh), 'AWS Terrain Tiles (Mapzen/Tilezen)'
    grid = []
    for j in range(nz):
        z = zmin + j * step
        lat = LAT0 - z / KZ
        row = []
        for i in range(nx):
            x = xmin + i * step
            lon = LON0 + x / KX
            row.append(elev(lat, lon))
        grid.append(row)
    dtm = bare_earth(grid, els, xmin, zmin, step)
    for _ in range(0 if dtm else 3):  # (numpy, scipy 가 없으면) 3x3 상자 평균 세 번 ~ 가우시안
        g2 = []
        for j in range(nz):
            r = []
            for i in range(nx):
                s = c = 0
                for dj in (-1, 0, 1):
                    for di in (-1, 0, 1):
                        jj, ii = j + dj, i + di
                        if 0 <= jj < nz and 0 <= ii < nx:
                            s += grid[jj][ii]; c += 1
                r.append(s / c)
            g2.append(r)
        grid = g2
    return dtm or grid, attr


def main():
    refresh = '--refresh' in sys.argv
    osm = fetch_osm(refresh)

    els = osm['elements']
    uni = next(e for e in els if e['type'] == 'way' and e['id'] == UNI_WAY)
    uni_ring = ring_from(uni['geometry'])

    # 지형 격자 (5m 간격): 수치지형도가 있으면 등고선으로, 없으면 위성 고도에서 맨땅을 추정한다.
    step = 5.0
    xmin, zmin = to_xz(N, W)
    xmax, zmax = to_xz(S, E)
    xmin, zmin = math.floor(xmin / step) * step, math.floor(zmin / step) * step
    nx = int(math.ceil((xmax - xmin) / step)) + 1
    nz = int(math.ceil((zmax - zmin) / step)) + 1
    grid = ngii_dem(xmin, zmin, step, nx, nz)
    if grid:
        terrain_attr = '국토지리정보원 수치지형도 1:5000 (등고선, 표고점)'
    else:
        grid, terrain_attr = terrain_from_dem(refresh, els, xmin, zmin, step, nx, nz)
    base = min(min(r) for r in grid)

    def h_at(x, z):
        fx = min(max((x - xmin) / step, 0), nx - 1.001)
        fz = min(max((z - zmin) / step, 0), nz - 1.001)
        i, j = int(fx), int(fz)
        ax, az = fx - i, fz - j
        return (grid[j][i] * (1 - ax) * (1 - az) + grid[j][i + 1] * ax * (1 - az)
                + grid[j + 1][i] * (1 - ax) * az + grid[j + 1][i + 1] * ax * az) - base

    ov = json.load(open(OVERRIDES)) if os.path.exists(OVERRIDES) else {}
    rename, ovb = ov.get('rename', {}), ov.get('buildings', {})

    def make_building(bid, ring, name, kind, campus, h=None, lv=None, part=None):
        if part is None and ovb.get(f'id:{bid}', {}).get('pts'):  # 'id:번호' pts: OSM 윤곽 대신 (기운 지붕을 따라 그린 아파트처럼 자리가 어긋난 건물)
            ring = [tuple(q) for q in ovb[f'id:{bid}']['pts']]
        a = area(ring)
        if a < 0:  # 반시계 방향(x 동, z 남 기준)으로 맞춘다
            ring = ring[::-1]
        c = centroid(ring)
        o = (ovb.get(f'id:{bid}') or (ovb.get(name, {}) if name else {})) if part is None else {**part, **ovb.get(f'id:{bid}', {})}  # 'id:번호': 이름 없는(수치지형도) 건물·무벽 지붕이나 흔한 이름 건물
        if part is None and name and ovb.get(f'id:{bid}') and not [k for k in ovb[f'id:{bid}'] if k != 'pts' and not k.startswith('_')]:
            o = {**ovb.get(name, {}), **ovb[f'id:{bid}']}  # 윤곽(pts)만 바꾸는 'id:번호' 항목: 이름 항목(외관, 층 등)은 그대로 쓴다
        if o.get('levels'):
            lv, h = o['levels'], None
        r = stable_rand(bid)
        if h is None:
            if lv is None:
                A = abs(a)
                if campus:
                    lv = 2 if A < 250 else 3 if A < 700 else 4 + int(r * 2) if A < 2500 else 5 + int(r * 3)
                elif kind == 'apartments':
                    lv = 12 + int(r * 8)
                else:
                    lv = 2 + int(r * 3) if A < 400 else 4 + int(r * 3)
            h = lv * (o.get('floor') or (3.8 if campus else 3.0))
        if o.get('height'):
            h = o['height']
        ys = [h_at(x, z) for x, z in ring]
        b = {'id': bid, 'name': name, 'kind': kind, 'campus': campus,
             'h': round(h, 1), 'y0': round(min(ys), 2), 'y1': round(max(ys), 2),
             'c': c, 'area': round(abs(a)), 'pts': ring}
        for k in ('style', 'roof', 'roofColor', 'facade', 'floor', 'pitch', 'entrances', 'blank', 'windows', 'mural', 'canopy', 'lift', 'liftCeil', 'ownFloor', 'ivy', 'eave', 'shed', 'alignBase', 'roofPave', 'gableTrim', 'roofProps', 'frame3d', 'grilles', 'louvers', 'mansard', 'shedAlong', 'sameBase', 'ridge', 'apex', 'posts', 'floorRise', 'thick', 'entLook', 'crown', 'onFloor', 'sideLook', 'bay', 'glassBase', 'seams'):
            if o.get(k) or (k == 'entrances' and o.get(k) == []):  # entrances: [] = 문 없는 조각
                b[k] = o[k]
        return b

    # 지형 범위 밖으로 뻗은 선(철도는 out geom 이 범위 밖까지 통째로 온다)을 범위 안 조각들로
    gx0, gz0, gx1, gz1 = xmin - 10, zmin - 10, xmin + (nx - 1) * step + 10, zmin + (nz - 1) * step + 10
    def clip_line(pts):
        ok = lambda p: gx0 <= p[0] <= gx1 and gz0 <= p[1] <= gz1
        out, cur = [], []
        for i, p in enumerate(pts):
            if ok(p) or (i > 0 and ok(pts[i - 1])) or (i + 1 < len(pts) and ok(pts[i + 1])):
                cur.append(p)
            elif cur:
                out.append(cur); cur = []
        if cur:
            out.append(cur)
        return [c for c in out if len(c) >= 2]

    buildings, roads, areas, pois, trees, rails = [], [], [], [], [], []
    for e in els:
        t = e.get('tags', {})
        if e['type'] == 'way' and t.get('railway') in ('rail', 'subway', 'light_rail') and e.get('geometry'):
            if t.get('tunnel') in (None, 'no'):
                for pts in clip_line(ring_from(e['geometry'])):
                    rl = {'t': t['railway'], 'pts': pts}
                    if t.get('service'):
                        rl['sv'] = t['service']  # yard, siding, crossover
                    if t.get('electrified') in ('contact_line', 'yes'):
                        rl['el'] = 1
                    if t.get('covered') not in (None, 'no'):
                        rl['cov'] = 1  # 덮인 선로 (역사·주차장 판 아래): 게임은 주차장 면 안 토막을 그리지 않는다 (world.js)
                    if t.get('name'):
                        rl['name'] = t['name']
                    rails.append(rl)
            continue
        if e['type'] == 'way' and t.get('railway') == 'platform' and e.get('geometry'):
            g = e['geometry']
            ring = ring_from(g)
            if g[0] == g[-1] and len(ring) >= 3 and abs(area(ring)) > 20:
                if area(ring) < 0:
                    ring = ring[::-1]
                areas.append({'t': 'railway=platform', 'name': t.get('ref'), 'pts': ring, 'c': centroid(ring),
                              'campus': False, **({'shelter': 1} if t.get('shelter') == 'yes' else {})})
            continue
        if e['type'] in ('way', 'relation') and 'building' in t:
            for ring in outer_rings(e):
                if len(ring) < 3:
                    continue
                a = area(ring)
                if abs(a) < 8:
                    continue
                campus = inside(centroid(ring), uni_ring)
                kind = t.get('building')
                name = rename.get(f"id:{e['id']}") or rename.get(t.get('name'), t.get('name'))  # 'id:OSM번호' 로 이름 없는 건물에 이름
                h = lv = None
                if t.get('height'):
                    try:
                        h = float(t['height'].split()[0])
                    except ValueError:
                        pass
                if t.get('building:levels'):
                    try:
                        lv = int(float(t['building:levels']))
                    except ValueError:
                        pass
                if kind == 'roof':
                    # OSM building=roof: 벽 없는 지붕 (승강장 지붕, 차고·택시 승강장 차양, 둥근 통로 지붕). 높이를 몰라 6 ~ 18m 통짜 건물로 서 있었다.
                    # 수치지형도 무벽건물(아래 ngii_buildings 3)처럼 기둥 위 판으로. 높이: height 태그, 없으면 100㎡ 넘으면 4.5, 작으면 3m
                    buildings.append(make_building(e['id'], ring, name, kind, campus, part={'canopy': True, 'height': h or (4.5 if abs(a) >= 100 else 3.0)}))
                    continue
                buildings.append(make_building(e['id'], ring, name, kind, campus, h, lv))
        elif e['type'] == 'way' and 'highway' in t:
            hw = t['highway']
            pts = ring_from(e.get('geometry', [])) if e.get('geometry') else []
            if e.get('geometry') and e['geometry'][0] == e['geometry'][-1]:
                pts.append(pts[0])
            if len(pts) >= 2:
                rd = {'t': hw, 'name': t.get('name'), 'pts': pts, 'area': t.get('area') == 'yes'}
                if t.get('service'):
                    rd['sv'] = t['service']  # parking_aisle, driveway …
                # 일방통행: 캠퍼스 순환로(정문에서 전농관 남쪽으로 들어가 한 바퀴, 사용자 2026-12 확인), 정문 회전 교차로, 동네 골목,
                # 그리고 큰길(primary, secondary …)에서 오가는 차도를 따로 그린 한쪽 (전농로, 서울시립대로 정문 앞, 망우로 일부).
                # 큰길은 차로 수(lanes)도 둔다: 왕복이면 양쪽을 합친 수, 일방이면 그 차도의 수 (사용자 2026-12: "4차선인데 3차선, 중앙선이 두 개")
                if hw in BIG_ROADS and t.get('lanes'):
                    try:
                        rd['lanes'] = max(1, min(8, int(float(t['lanes'].split(';')[0]))))
                    except ValueError:
                        pass
                if hw in ('service', 'residential', 'living_street', 'unclassified') or hw in BIG_ROADS:
                    if t.get('oneway') in ('yes', 'true', '1') or t.get('junction') in ('roundabout', 'circular'):
                        rd['oneway'] = 1
                    elif t.get('oneway') == '-1':
                        rd['pts'] = pts[::-1]
                        rd['oneway'] = 1
                if t.get('tunnel') not in (None, 'no'):
                    rd['tn'] = 1  # 지하 (차도는 땅 위에 그리지 않고 달리는 차만 지나간다)
                if t.get('bridge') and t['bridge'] != 'no':
                    rd['br'] = 1  # 다리 (땅 위가 아니라 판 위로)
                    if t.get('surface') == 'wood':
                        rd['sf'] = 'wood'
                roads.append(rd)
        elif e['type'] == 'way' and e.get('geometry'):
            cat = None
            for k in ('leisure', 'landuse', 'natural', 'amenity'):
                if k in t:
                    cat = f'{k}={t[k]}'
                    break
            if cat in (None, 'amenity=university', 'landuse=residential', 'landuse=construction'):
                continue
            if cat == 'amenity=parking' and (t.get('parking') in ('underground', 'multi-storey') or 'building' in t):
                continue  # 지하, 주차 건물은 바닥에 그리지 않는다
            ring = ring_from(e['geometry'])
            if len(ring) < 3:
                continue
            if e['geometry'][0] != e['geometry'][-1]:
                continue  # 닫히지 않은 선(울타리 등)은 면이 아님
            if area(ring) < 0:
                ring = ring[::-1]
            ar = {'t': cat, 'name': t.get('name'), 'pts': ring, 'c': centroid(ring),
                  'campus': inside(centroid(ring), uni_ring)}
            for k in ('sport', 'surface'):
                if t.get(k):
                    ar[k] = t[k]
            areas.append(ar)
        elif e['type'] == 'node':
            p = to_xz(e['lat'], e['lon'])
            if t.get('natural') == 'tree':
                trees.append(p)
            elif t.get('natural') == 'peak':
                pois.append({'cat': 'peak', 'name': t.get('name') or '배봉산', 'ele': t.get('ele'), 'p': p,
                             'campus': False})
            elif t.get('name') and ('amenity' in t or 'shop' in t):
                cat = t.get('amenity') or t.get('shop')
                pois.append({'cat': cat, 'name': t['name'], 'p': p, 'campus': inside(p, uni_ring),
                             'cuisine': t.get('cuisine')})

    # 덮어쓰기 파일: 건물로 올라 있지 않은 면을 건물로, 지도에 없는 건물 추가
    names = {b['name'] for b in buildings if b['name']}
    for fa in ov.get('fromAreas', []):
        for a in areas:
            if a['name'] == fa['area'] and a['t'] == fa.get('tag', a['t']) and fa['area'] not in names:
                buildings.append(make_building(-1 - len(buildings), [tuple(p) for p in a['pts']], a['name'], 'yes', a['campus']))
                names.add(fa['area'])
    for i, ad in enumerate(ov.get('add', [])):
        ring = [tuple(p) for p in ad['pts']]
        # campus/kind: 캠퍼스 경계선(OSM)이 담 밖 집까지 덮은 곳은 "campus": false 로 동네 집처럼 (외관은 kind 로 고른다)
        b = make_building(-100000 - i, ring, ad.get('name'), ad.get('kind', 'yes'), ad['campus'] if 'campus' in ad else inside(centroid(ring), uni_ring), part=ad)
        buildings.append(b)

    # 한 건물을 여러 덩어리로: OSM 윤곽은 base(낮은 받침)로 두고 그 위에 blocks 를 세운다.
    # 덩어리는 0.25m 넓혀서 받침 벽과 같은 면에 겹쳐 깜빡이지 않게 한다.
    def grow(ring, d):
        if area(ring) < 0:
            ring = ring[::-1]
        n, out = len(ring), []
        for i in range(n):
            p0, p1, p2 = ring[i - 1], ring[i], ring[(i + 1) % n]
            ns = []
            for a_, b_ in ((p0, p1), (p1, p2)):
                dx, dz = b_[0] - a_[0], b_[1] - a_[1]
                L = math.hypot(dx, dz) or 1
                ns.append((dz / L, -dx / L))  # 바깥쪽
            k = 1 + ns[0][0] * ns[1][0] + ns[0][1] * ns[1][1]
            k = max(k, 0.3)
            out.append((round(p1[0] + d * (ns[0][0] + ns[1][0]) / k, 2), round(p1[1] + d * (ns[0][1] + ns[1][1]) / k, 2)))
        return out

    ngii_alleys(roads, uni_ring, (xmin, zmin, xmin + (nx - 1) * step, zmin + (nz - 1) * step), buildings)
    # 캠퍼스 밖: 수치지형도 건물로 층수와 빠진 건물 채우기
    tagged = {e['id'] for e in els if e.get('tags', {}).get('building:levels') or e.get('tags', {}).get('height')}
    ngii_buildings(buildings, roads, uni_ring, (xmin, zmin, xmin + (nx - 1) * step, zmin + (nz - 1) * step), make_building,
                   lambda b: b['id'] in tagged or (b['name'] and b['name'] in ovb) or b['id'] < 0,
                   [tuple(c['near']) for c in ov.get('noCanopy', [])])

    # 여러 고리 건물의 한 고리만 고치기 (생활관 둥근 로비 2층 등): buildings 항목 위에 덧씌운다
    for rg in ov.get('rings', []):
        hit = [i for i, b in enumerate(buildings) if b['name'] == rg['name'] and inside(rg['near'], b['pts'])]
        if len(hit) != 1:
            print('  rings: 고리를 못 찾음', rg['name'], rg['near'], len(hit))
            continue
        b0 = buildings[hit[0]]
        spec = {**ovb.get(rg['name'], {}), **{k: v for k, v in rg.items() if k not in ('name', 'near', 'source')}}
        buildings[hit[0]] = make_building(b0['id'], b0['pts'], b0['name'], b0['kind'], b0['campus'], part=spec)

    # 한 건물을 손으로 그린 조각들로 나누기 (21세기관: 7층 동, 3층 동, 1층을 뚫은 통로 위 다리 조각). 조각은 같은 이름과 id.
    # 여러 고리 건물(국제학사, 생활관)은 고리를 모두 빼고 조각으로 바꾼다 (같은 id 의 고리만: 이름이 같은 다른 건물이면 건너뜀)
    # remove: OSM 에는 남았지만 수치지형도에도 항공사진에도 없는 건물 (헐린 자리). id 로 뺀다
    gone = {r['id'] for r in ov.get('remove', [])}
    if gone:
        n0 = len(buildings)
        buildings[:] = [b for b in buildings if b['id'] not in gone]
        if n0 - len(buildings) != len(gone):
            print('  remove: 못 찾은 건물', len(gone) - (n0 - len(buildings)))
    for sname, spec in ov.get('split', {}).items():
        idx = [i for i, b in enumerate(buildings) if b['name'] == sname]
        if not idx or len({buildings[i]['id'] for i in idx}) != 1:
            print('  split: 건물이 하나가 아님', sname, len(idx))
            continue
        b0 = buildings[idx[0]]
        for i in reversed(idx):
            buildings.pop(i)
        for pc in spec['pieces']:
            part = {**ovb.get(sname, {}), **{k: v for k, v in pc.items() if k not in ('pts', 'source')}}
            buildings.append(make_building(b0['id'], [tuple(q) for q in pc['pts']], sname, b0['kind'], b0['campus'], part=part))

    nid = -200000
    for pname, spec in ov.get('parts', {}).items():
        idx = [i for i, b in enumerate(buildings) if b['name'] == pname]
        if not idx:
            print('  parts: 건물 없음', pname)
            continue
        b0 = buildings[max(idx, key=lambda i: buildings[i]['area'])]
        if spec.get('base'):
            # base.pts: 받침 윤곽을 따로 정한 것 (예: 수치지형도 건물 윤곽). 없으면 OSM 윤곽
            bpts = [tuple(p) for p in spec['base']['pts']] if spec['base'].get('pts') else b0['pts']
            nb = make_building(b0['id'], bpts, pname, b0['kind'], b0['campus'], part=spec['base'])
            buildings[buildings.index(b0)] = nb
        for blk in spec.get('blocks', []):
            nb = make_building(nid, grow([tuple(p) for p in blk['pts']], 0.25), pname, b0['kind'], b0['campus'], part=blk)
            nid -= 1
            buildings.append(nb)

    # 출입구: OSM 의 entrance 점 [x, z, 종류(main, yes, ...)]
    entrances = []
    for e in fetch_entrances(refresh)['elements']:
        if e.get('type') != 'node':
            continue
        x, z = to_xz(e['lat'], e['lon'])
        entrances.append([round(x, 1), round(z, 1), e.get('tags', {}).get('entrance', 'yes')])

    ngii_fit_roads(roads, uni_ring)

    # 면 고치기 (building_overrides.json 의 areas): 없어진 시설 등
    for fx in ov.get('areas', []):
        for ar in areas:
            if ar['t'] == fx['t'] and ar.get('sport') == fx.get('sport') and math.hypot(ar['c'][0] - fx['near'][0], ar['c'][1] - fx['near'][1]) < 15:
                if fx.get('pts'):  # 모양 바꾸기 (수치지형도 경계로)
                    ar['pts'] = [tuple(q) for q in fx['pts']]
                    ar['c'] = centroid(ar['pts'])
                if fx.get('set'):
                    ar['t'] = fx['set']
                    ar.pop('sport', None)
    # 지형: 정수(10cm 단위)로 저장
    hgrid = [[int(round((v - base) * 10)) for v in row] for row in grid]
    sidewalks = ngii_sidewalks(xmin, zmin, nx * step, nz * step)

    data = {
        'meta': {
            'origin': [LAT0, LON0], 'bbox': [S, W, N, E],
            'attribution': '© OpenStreetMap contributors (ODbL), 고도: ' + terrain_attr,
            'baseElevation': round(base, 1),
            'osmTimestamp': osm.get('osm3s', {}).get('timestamp_osm_base'),
        },
        'terrain': {'x0': xmin, 'z0': zmin, 'step': step, 'nx': nx, 'nz': nz, 'h': hgrid},
        'campus': uni_ring,
        'buildings': buildings, 'roads': roads, 'areas': areas, 'pois': pois, 'trees': trees,
        'entrances': entrances, 'rails': rails, 'sidewalks': sidewalks,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{OUT}: 건물 {len(buildings)}, 길 {len(roads)}, 면 {len(areas)}, 장소 {len(pois)}, 나무 {len(trees)}, 출입구 {len(entrances)}, 선로 {len(rails)}, '
          f'지형 {nx}x{nz}, {os.path.getsize(OUT) // 1024}KB')


if __name__ == '__main__':
    main()
