#!/usr/bin/env python3
"""서울시립대 캠퍼스 데이터 만들기.

OpenStreetMap(Overpass)과 AWS Terrain Tiles(Terrarium)에서 받은 자료를
게임이 바로 쓰는 data/campus.json 으로 바꾼다.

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

LAT0, LON0 = 37.5831, 127.0595          # 캠퍼스 한가운데쯤
S, W, N, E = 37.5790, 127.04647, 37.59033, 127.0650   # 서쪽은 청량리역, 북쪽은 회기역까지
UNI_WAY = 1012785889                     # OSM: 서울시립대학교 캠퍼스 경계
OVERPASS = [
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter',
]
TERRAIN_Z = 15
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
def main():
    refresh = '--refresh' in sys.argv
    osm = fetch_osm(refresh)
    elev = load_terrain(refresh)

    els = osm['elements']
    uni = next(e for e in els if e['type'] == 'way' and e['id'] == UNI_WAY)
    uni_ring = ring_from(uni['geometry'])

    # 지형 격자 (5m 간격). 위성 고도는 건물과 나무 높이가 섞여 거칠어서 한 번 부드럽게 편다.
    step = 5.0
    xmin, zmin = to_xz(N, W)
    xmax, zmax = to_xz(S, E)
    xmin, zmin = math.floor(xmin / step) * step, math.floor(zmin / step) * step
    nx = int(math.ceil((xmax - xmin) / step)) + 1
    nz = int(math.ceil((zmax - zmin) / step)) + 1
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
    grid = dtm or grid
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
        a = area(ring)
        if a < 0:  # 반시계 방향(x 동, z 남 기준)으로 맞춘다
            ring = ring[::-1]
        c = centroid(ring)
        o = (ovb.get(name, {}) if name else {}) if part is None else part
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
        for k in ('style', 'roof', 'roofColor', 'facade', 'floor', 'pitch', 'entrances'):
            if o.get(k):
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
                name = rename.get(t.get('name'), t.get('name'))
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
        b = make_building(-100000 - i, ring, ad.get('name'), 'yes', inside(centroid(ring), uni_ring), part=ad)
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

    nid = -200000
    for pname, spec in ov.get('parts', {}).items():
        idx = [i for i, b in enumerate(buildings) if b['name'] == pname]
        if not idx:
            print('  parts: 건물 없음', pname)
            continue
        b0 = buildings[max(idx, key=lambda i: buildings[i]['area'])]
        if spec.get('base'):
            nb = make_building(b0['id'], b0['pts'], pname, b0['kind'], b0['campus'], part=spec['base'])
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

    # 면 고치기 (building_overrides.json 의 areas): 없어진 시설 등
    for fx in ov.get('areas', []):
        for ar in areas:
            if ar['t'] == fx['t'] and ar.get('sport') == fx.get('sport') and math.hypot(ar['c'][0] - fx['near'][0], ar['c'][1] - fx['near'][1]) < 15:
                ar['t'] = fx['set']
                ar.pop('sport', None)
    # 지형: 정수(10cm 단위)로 저장
    hgrid = [[int(round((v - base) * 10)) for v in row] for row in grid]

    data = {
        'meta': {
            'origin': [LAT0, LON0], 'bbox': [S, W, N, E],
            'attribution': '© OpenStreetMap contributors (ODbL), 고도: AWS Terrain Tiles (Mapzen/Tilezen)',
            'baseElevation': round(base, 1),
            'osmTimestamp': osm.get('osm3s', {}).get('timestamp_osm_base'),
        },
        'terrain': {'x0': xmin, 'z0': zmin, 'step': step, 'nx': nx, 'nz': nz, 'h': hgrid},
        'campus': uni_ring,
        'buildings': buildings, 'roads': roads, 'areas': areas, 'pois': pois, 'trees': trees,
        'entrances': entrances, 'rails': rails,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{OUT}: 건물 {len(buildings)}, 길 {len(roads)}, 면 {len(areas)}, 장소 {len(pois)}, 나무 {len(trees)}, 출입구 {len(entrances)}, 선로 {len(rails)}, '
          f'지형 {nx}x{nz}, {os.path.getsize(OUT) // 1024}KB')


if __name__ == '__main__':
    main()
