#!/usr/bin/env python3
"""바닥 겹침 검사: 길, 보도, 광장, 코트, 차선이 같은 높이로 겹치거나 땅에 묻혀 깨져 보이는 곳을 찾는다.

    python3 tools/check_ground.py            # 검사하고, 기준을 넘으면 실패(종료 코드 1)
    python3 tools/check_ground.py --all      # 문제 자리를 모두 보여 준다

저장소를 잠깐 띄운 로컬 서버로 열어 크롬(헤드리스)에서 세상을 만든 뒤 window.__uos.checkGround() 를 부른다.
.githooks/pre-push 가 푸시 전마다 돌린다 (git config core.hooksPath .githooks).
필요한 것: pip install playwright, 그리고 크롬 (또는 playwright install chromium).
"""
import asyncio, functools, http.server, json, os, socketserver, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 기준 (m²): 이보다 넓으면 실패. 0.25m 격자라 점 하나가 0.06m²
LIMIT = {'fightM2': 0.5, 'pokeM2': 1.0}


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


async def run(port, show_all):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        try:
            b = await p.chromium.launch(channel='chrome', headless=True, args=['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
        except Exception:
            b = await p.chromium.launch(headless=True, args=['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 640, 'height': 400})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://127.0.0.1:{port}/index.html?season=summer&gfx=high')
        await pg.wait_for_selector('#title:not(.hidden)', timeout=240000)
        r = await pg.evaluate(f"window.__uos.checkGround({{ top: {1000 if show_all else 25} }})")
        await b.close()
    return r, errs


def main():
    show_all = '--all' in sys.argv
    httpd = serve()
    try:
        r, errs = asyncio.run(run(httpd.server_address[1], show_all))
    finally:
        httpd.shutdown()
    print(f"바닥 면 {r['tris']:,}개 삼각형 ({r['meshes']} 메시), 덮인 넓이 {r['coveredM2']:,}m²")
    print(f"  겹쳐 깨지는 넓이 {r['fightM2']}m²  (기준 {LIMIT['fightM2']})")
    print(f"  땅이 비치는 넓이 {r['pokeM2']}m²  (기준 {LIMIT['pokeM2']})")
    for w in r['worst']:
        print(f"  ({w['x']:7.1f}, {w['z']:7.1f})  겹침 {w['fight']:.2f}  비침 {w['poke']:.2f}  " + ' | '.join(w['what']))
    if errs:
        print('페이지 오류:', *errs, sep='\n  ')
    bad = [k for k, v in LIMIT.items() if r[k] > v] or (['pageerror'] if errs else [])
    if bad:
        print('실패:', ', '.join(bad))
        sys.exit(1)
    print('통과')


if __name__ == '__main__':
    main()
