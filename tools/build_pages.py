"""index.html로 regions.html, media.html 등 주소별 페이지를 만듭니다.

GitHub Pages는 regions.html을 /regions 주소로 보여 줍니다.
index.html을 고친 뒤에는 저장소 맨 위 폴더에서 다시 실행하세요.

    python3 tools/build_pages.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://projectagrivision.com/'
# 주소: (화면, 검색과 공유에 쓰는 설명)
PAGES = {
    'regions': ('region', 'Compare irrigation efficiency, crop growth and yield outlook across six regions of South Korea. Demonstration data.'),
    'photo-analysis': ('photo', 'Upload a color drone photo to calculate its vegetation index (VARI). The photo stays in your browser.'),
    'reports': ('report', 'Create farm reports and policy memos by region and flight date, and download them as PDF files. Demonstration data.'),
    'media': ('media', 'Photos and short videos from a drone flight over rice fields on September 21, 2026.'),
    'methods': ('guide', 'How AgriVision combines drone imaging, vegetation analysis and regional data, with definitions of each index.'),
    'about': ('about', 'AgriVision supports farmers in Seosan with drone imaging and data, in partnership with 귀농인의 마을. Background, goals and 14-month plan.'),
    'privacy': ('privacy', 'What AgriVision stores in your browser, what it does not collect, and how to delete saved notes.'),
}


def one(pattern, new, text):
    text, n = re.subn(pattern, lambda m: new, text)
    assert n == 1, (n, pattern)
    return text


home = (ROOT / 'index.html').read_text(encoding='utf-8')
for path, (view, desc) in PAGES.items():
    page = one(r'<meta name="description" content="[^"]*"', f'<meta name="description" content="{desc}"', home)
    page = one(r'<meta property="og:description" content="[^"]*"', f'<meta property="og:description" content="{desc}"', page)
    page = one(r'<link rel="canonical" href="[^"]*"', f'<link rel="canonical" href="{SITE}{path}"', page)
    page = one(r'<meta property="og:url" content="[^"]*"', f'<meta property="og:url" content="{SITE}{path}"', page)
    page = one(r'<section id="v-map">', '<section id="v-map" hidden>', page)
    page = one(rf'<section id="v-{view}" hidden>', f'<section id="v-{view}">', page)
    page = page.replace('<!doctype html>', '<!doctype html>\n<!-- tools/build_pages.py가 만든 파일입니다. index.html을 고치세요. -->', 1)
    (ROOT / f'{path}.html').write_text(page, encoding='utf-8')
    print(path + '.html')
