#!/usr/bin/env python3
"""업데이트 내역: git 기록(커밋 제목, 본문)으로 data/changelog.json 을 만든다. 게임의 '📝 업데이트 내역' 메뉴가 읽는다.

    python3 tools/changelog.py

.githooks/post-commit 이 커밋마다 돌려 그 커밋에 함께 넣는다 (git config core.hooksPath .githooks).
제목 끝의 '(사용자: ...)' 는 반영한 의견(q)으로 따로 둔다. 공동 작성자 줄과 이메일은 넣지 않는다.
캡처 화면(i): 본문의 '캡처: 파일이름.jpg | 설명' 줄 (data/shots/ 안 게임 화면, 본문에서는 뺀다).
이미 올린 커밋은 data/shots/past.json {"커밋 앞 7자리": [["파일이름.jpg", "설명"], ...]} 으로 붙인다.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'changelog.json')
LIMIT = 400  # 최근 커밋 수

DROP = re.compile(r'^(co-authored-by|signed-off-by|🤖 generated with)', re.I)
EMAIL = re.compile(r'[\w.+-]+@[\w-]+\.[\w.-]+')
ASK = re.compile(r'\s*\((?:사용자|사용자 요청)\s*[:：]\s*(.+)\)\s*$')
SHOT = re.compile(r'^\s*캡처\s*[:：]\s*([\w.-]+\.(?:jpg|jpeg|png|webp))\s*(?:\|\s*(.*))?$', re.I)
SHOTS = os.path.join(ROOT, 'data', 'shots')


def shot(name, cap):  # 있는 파일만 (게임이 읽는 경로, 설명)
    if not os.path.isfile(os.path.join(SHOTS, name)):
        return None
    return [f'data/shots/{name}', (cap or '').strip()]


def main():
    fmt = '%cI%x1f%h%x1f%B%x1e'  # 제목은 첫 줄 (빈 줄 없이 이어 쓴 본문이 제목에 붙지 않게)
    try:
        past = json.load(open(os.path.join(SHOTS, 'past.json'), encoding='utf-8'))
    except (OSError, ValueError):
        past = {}
    try:
        raw = subprocess.run(['git', '-C', ROOT, 'log', '--no-merges', f'-n{LIMIT}', f'--format={fmt}'],
                             capture_output=True, text=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError) as e:
        print('업데이트 내역: git 기록을 못 읽음', e, file=sys.stderr)
        return 1
    items = []
    for rec in raw.split('\x1e'):
        rec = rec.strip('\n')
        if not rec.strip():
            continue
        date, sha, raw = (rec.split('\x1f') + ['', ''])[:3]
        subj, _, body = raw.strip('\n').partition('\n')
        subj = EMAIL.sub('', subj).strip()
        it = {'d': date[:16], 's': subj}
        m = ASK.search(subj)
        if m:
            it['s'], it['q'] = subj[:m.start()].strip(), m.group(1).strip()
        lines = [EMAIL.sub('', ln).rstrip() for ln in body.splitlines()]
        lines = [ln for ln in lines if ln.strip() and not DROP.match(ln.strip())]
        shots = [shot(m.group(1), m.group(2)) for m in map(SHOT.match, lines) if m]
        shots += [shot(*(e + [''])[:2]) for e in past.get(sha[:7], [])]
        lines = [ln for ln in lines if not SHOT.match(ln)]
        if lines:
            it['b'] = lines
        if any(shots):
            it['i'] = [x for x in shots if x]
        items.append(it)
    text = json.dumps(items, ensure_ascii=False, separators=(',', ':'))
    text = text.replace('},{', '},\n{')  # 커밋 하나에 한 줄 (diff 보기 쉽게)
    old = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else None
    if old != text + '\n':
        with open(OUT, 'w', encoding='utf-8') as f:
            f.write(text + '\n')
    print(f'업데이트 내역: {len(items)}개 -> data/changelog.json')
    return 0


if __name__ == '__main__':
    sys.exit(main())
