#!/usr/bin/env python3
"""학교 공지 받기: 서울시립대 누리집 UOS공지(일반공지, 학사공지) 첫 쪽 목록을 받아 JSON 으로 내보낸다.

    python3 tools/fetch_notices.py > notices.json

게임 게시판(학생회관 앞, src/notices.js)이 읽는다. .github/workflows/notices.yml 이 매일 아침 돌려
notices 브랜치에 덮어쓴다 (main 에는 커밋하지 않는다). 제목, 작성 부서, 날짜, 글 번호만 담고 본문은 담지 않는다.
누리집은 주소에 identified=anonymous 를 붙여야 로그인 창으로 넘기지 않고 목록을 준다.
표준 라이브러리만 쓴다.
"""
import html, json, re, sys, urllib.request
from datetime import datetime, timedelta, timezone

BOARDS = [('FA1', '일반공지'), ('FA2', '학사공지')]
LIST = 'https://www.uos.ac.kr/korNotice/list.do?list_id={}&identified=anonymous'
ROW = re.compile(r'<li>\s*<div>\s*<p class="num">(.*?)</p>.*?fnView\(\'\d+\',\s*\'(\d+)\'\);">\s*(.*?)</a>'
                 r'.*?<div class="da">\s*<span>(.*?)</span>\s*<span>\s*([\d-]+)</span>', re.S)


def text(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()


def board(list_id):
    req = urllib.request.Request(LIST.format(list_id), headers={'User-Agent': 'Mozilla/5.0 (UoS-Online notice board)'})
    with urllib.request.urlopen(req, timeout=30) as r:
        page = r.read().decode('utf-8', 'replace')
    items, seen = [], set()
    for num, seq, title, dept, date in ROW.findall(page):
        if seq in seen:  # 위에 고정한 공지가 아래 번호 목록에 한 번 더 나온다
            continue
        seen.add(seq)
        items.append({'title': text(title), 'dept': text(dept), 'date': date, 'seq': seq, 'pinned': '공지' in text(num)})
    return items


def main():
    out = {'updated': datetime.now(timezone(timedelta(hours=9))).isoformat(timespec='minutes'), 'boards': []}
    for list_id, name in BOARDS:
        items = board(list_id)
        if not items:
            sys.exit(f'{name}({list_id}) 목록을 읽지 못했다 (누리집 모양이 바뀌었나?)')
        out['boards'].append({'id': list_id, 'name': name, 'items': items})
    json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
    print()


if __name__ == '__main__':
    main()
