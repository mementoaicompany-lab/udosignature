"""The destination names, links, order and imagery must agree without WebGL or JS."""
from pathlib import Path
import json
import re
from html import escape
from html.parser import HTMLParser
from urllib.parse import quote, urljoin, urlsplit

repo = Path(__file__).resolve().parents[1]
docs = repo / 'docs'
html = (docs / 'index.html').read_text()
guide = json.loads((docs / 'guide.json').read_text())
graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html)[1])['@graph']
items = next(node['itemListElement'] for node in graph if node.get('@id') == guide['url'] + '#island')
stops = json.loads((repo / 'src/island/stops.json').read_text())

config = json.loads((repo / 'site.config.json').read_text())
proofs = config['storeIndexNowKeys']
assert len(set([*proofs.values(), config['indexNowKey']])) == len(proofs)+1

class TourLinks(HTMLParser):
    """Read the published anchors with JS disabled, regardless of attribute order."""
    def __init__(self):
        super().__init__()
        self.hrefs = {}
        self.progress = []
        self.in_progress = False

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        classes = attrs.get('class', '').split()
        if tag == 'nav':
            self.in_progress = 'tour-progress' in classes
        if tag == 'a':
            if self.in_progress:
                self.progress.append(attrs.get('href'))
            for name in classes:
                self.hrefs.setdefault(name, []).append(attrs.get('href'))

    def handle_endtag(self, tag):
        if tag == 'nav':
            self.in_progress = False


links = TourLinks()
links.feed(html)
links.close()
destinations = [s.get('page') or s['url'] for s in stops]
for name in ('port-link', 'store-hit', 'glass'):
    assert links.hrefs[name] == destinations, name
assert links.hrefs['stop-more']==[urljoin(dest,s['more']) for dest,s in zip(destinations[:2],stops[:2])]
assert links.hrefs['gift-link']==['https://dalkom-aje.udosignature.com/shop/#magnets']
pins=re.findall(r'<a class="port-link [^"]+"[^>]*>(.*?)</a>', html)
panels=re.findall(r'<article [^>]*data-stop="[^"]+"[^>]*>(.*?)</article>',html,re.S)
assert len(pins)==len(panels)==len(stops)
motifs=set()
for i,(s,pin,panel,dest) in enumerate(zip(stops,pins,panels,destinations)):
    assert escape(s.get('nav',s['name'])) in pin
    for field in ('pin','compactPin','category'):
        assert f'>{escape(s[field])}</small>' in pin, (s['id'],field)
    assert f'<small>{escape(s["category"])}</small>' in html.split('</header>',1)[0]
    where=re.search(r'<p class="where">(.*?)</p>',panel,re.S)[1]
    assert escape(s['area']) in where and f'0{i+1} / 04' in where
    motif,=re.findall(r'<svg class="souvenir" [^>]*aria-hidden="true"[^>]*>(.*?)</svg>',where,re.S)
    assert '<path ' in motif
    motifs.add(motif)
    assert escape(s['headline']) in panel and escape(s['about']) in panel
    if s.get('highlight'):
        assert escape(s['highlight']) in panel
    actions=re.search(r'<div class="story-links">(.*?)</div>',panel,re.S)[1]
    if i < 2:
        assert not s.get('coming') and '예약' in s['link']
        assert f'href="{urljoin(dest,s["target"])}" class="action">{escape(s["link"])}' in actions
    else:
        assert s['coming'] and '<a ' not in actions and '<button' not in actions
        assert f'<span class="coming">{escape(s["link"])} <b>준비 중</b></span>' in actions
assert len(motifs)==4
assert '사진과 안내' not in html and '식사비 미리' not in html
assert all(text in panels[1] for text in ('예약금 1,000원','전액 환불','일행 모두','15%','20%'))
for name in ('boat-hit', 'ferry-link'):
    assert links.hrefs[name] == ['https://trip.udosignature.com/?lang=ko'], name
assert '<button class="sun-link" type="button" commandfor="signature-intro"' in html
intro = html.split('id="signature-intro"',1)[1].split('</dialog>',1)[0]
assert all(text in intro for text in ('우도 시그니처', '우도를 대표하는', '시그니처 매장', '여행자에게 그 여유', '합리적인 가격', '서비스'))
assert not any(text in intro for text in ('중개', '가게마다', '그곳만의 시그니처', '우리, 또 오자', '분홍 전기차로 해안길', '우도 가볼 만한 곳', '여행 지도', 'guide-links'))
assert 'href="/places/"' not in intro and '#island-map' not in intro
assert html.count('id="business"')==1 and links.hrefs['open-info']==['/about/#business']
strip=html.split('id="business"',1)[1].split('</section>',1)[0]
assert 'class="identity"' not in intro and '사업자 정보' not in intro
assert 'data-visitor-count' in intro
details=(docs/'about/index.html').read_text().split('<footer>',1)[1].split('</footer>',1)[0]
assert 'id="business"' in details
operator=config['operator']
phone=operator['phone'].replace('-','')
assert all(operator[field] not in intro for field in ('registration','street','phone','email','host'))
for region in (strip,details):
    assert escape(config['name']) in region
    for field in ('registration','representative','region','city','street','host','phone','email'):
        assert escape(operator[field]) in region,field
    for href in ('tel:'+phone,'mailto:'+operator['email'],'/terms/','/privacy/',
                 'https://www.ftc.go.kr/www/bizContents.do?key=253'):
        assert f'href="{href}"' in region,href
assert 'href="/about/#platform"' in strip
summary=strip.split('<summary class="seller-notice">',1)[1].split('</summary>',1)[0]
assert '<span>우도 시그니처는 중개 플랫폼으로 예약과 구매를 돕습니다.</span>' in summary and '각 브랜드의 사업주' not in summary
assert '할인·마그넷' not in strip and '판매자는 달콤아재' not in strip
assert '달콤아재 예약·배송' not in strip and 'dalkom-notice' not in strip
assert 'href="/terms/#orders"' in strip and 'class="seller-sheet"' in strip
assert '판매자는 달콤아재입니다.' in (docs/'about/index.html').read_text()
assert '통신판매 당사자가 아닌 중개 플랫폼' in details and 'href="/terms/#orders"' in details and 'href="/about/#platform"' in details
assert len(stops) == len(items) == len(guide['islandTour']) == 4
anchors = [stop['id'] for stop in stops]
fragments = ['#' + key for key in anchors]
assert [href for href in links.progress if href in fragments] == fragments
assert anchors == re.findall(r'<article id="([^"]+)" class="journey-stop', html)
assert anchors == re.findall(r'class="tour-mark" data-key="([^"]+)"', html)
assert 'smartstore.naver.com' not in html
assert links.hrefs['join-link']==['/about/#join']
assert '제휴문의</a>' in html.split('</header>',1)[0] and 'kakao-quick' not in html
assert '<dialog class="sun-card join-card" aria-labelledby="join">' in html
for filename in ('index.html','about/index.html'):
    text=(docs/filename).read_text()
    contact=text.split('class="join-info"',1)[1].split('</p>\n</div>',1)[0]
    assert 'mailto:'+operator['email'] in contact
    assert 'id="join">제휴문의</h2>' in contact and 'tel:'+phone in contact and 'sms:' not in contact and '?subject=' in contact and '&amp;body=' in contact
    assert 'href="/about/#platform"' in contact
for i, (stop, entry, info) in enumerate(zip(stops, items, guide['islandTour']), 1):
    item = entry['item']
    assert entry['position'] == i and item['@id'] == guide['url'] + '#' + info['anchor']
    assert stop['name'] == info['name'] == item['name']
    assert stop['about'] == info['description'] == item['description']
    assert item['address'] == info['address'] and item['address'] in html
    assert item['image'] == guide['url'] + 'assets/' + info['image']
    assert info['anchor'] == stop['id']
    assert item['url'] == info['url'] == urljoin(guide['url'], destinations[i - 1])
    if stop.get('page'):
        legacy=(docs / stop['id'] / 'index.html').read_text()
        assert stop['page'] in legacy and 'location.replace' in legacy
        home=repo/'dist'/stop['id']
        proof=proofs[stop['id']]
        assert (home/(proof+'.txt')).read_text()==proof
        standalone=(home/'index.html').read_text()
        assert '<button type="button" disabled>' in standalone and '판매 준비 중' in standalone
        assert '<form' not in standalone and 'smartstore' not in standalone
        for fragment in ('', '#basket', '#store'):
            destination=quote(stop['page']+fragment,safe='')
            assert standalone.count('href="https://account.udosignature.com/?returnTo='+destination+'"')==1
        assert 'href="https://account.udosignature.com/privacy/"' in standalone
        assert "connect-src 'self' https://account.udosignature.com/api/session;" in (home/'_headers').read_text()
        feed=json.loads((home/'guide.json').read_text())
        body, directions = standalone.split('<section class="directions" id="visit"',1)
        directions = directions.split('</section>',1)[0]
        assert not feed['onlineSales']['enabled'] and feed['visitTip'] in body
        assert f'id="directions-address">{info["address"]}</span>' in directions
        assert re.findall(r'href="([^"]+)"',directions) == [stop['place']]
        assert 'data-copy="directions-address"' in directions and 'id="directions-status"' in directions
        assert 'google.com/maps' not in standalone and '비짓제주 소개' not in standalone
        assert len(feed['photos'])==3 and all((home/urlsplit(v['url']).path.lstrip('/')).is_file() for v in feed['photos'])
        structured=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',standalone,re.S).group(1))
        store=next(node for node in structured['@graph'] if node['@id']==stop['page']+'#place')
        if stop['id']=='seomsonai':
            menu=feed['dineInMenu']['items']
            dishes=store['hasMenu']['hasMenuItem']
            assert len(menu)==len(dishes)==4
            for item_data,dish in zip(menu,dishes):
                assert item_data['name']==dish['name'] and item_data['name'] in standalone
                assert item_data['price']==dish['offers']['price'] and f"{item_data['price']:,}원" in standalone
        else:
            assert len(feed['walk'])==len(store['containsPlace'])==3
            assert all(v['name'] in standalone and v['description'] in standalone for v in feed['walk'])
        assert stop['page'] in (home/'sitemap.xml').read_text()
        for resource in re.findall(r'(?:href|src|data-wave)="(/[^"]+)"',standalone):
            assert (home/urlsplit(resource).path.lstrip('/')).is_file(),resource
        assert item['hasMap'] == info['map'] == stop['place']
        assert item['sameAs'] == info['source'] == stop['url']
    for key, alt in stop['photos']:
        assert (docs / 'assets/ride' / (key + '.webp')).is_file()
        assert f'alt="{escape(alt)}"' in html and f'<figcaption>{escape(alt)}</figcaption>' in html
for root in (docs, repo/'dist'/'seomsonai', repo/'dist'/'hundertwasser'):
    for file in (*root.rglob('*.html'), root/'guide.json'):
        assert not re.search(r'AI(?:로)?\s*연출|브랜드 화보|매장 사진으로 만든 영상|film-note', file.read_text()), file
for path in re.findall(r'data-(?:engine|film)="([^"]+)"', html):
    assert (docs / urlsplit(path).path.lstrip('/')).is_file(), path
pops = [f'ride/port-pop-{i}.mp3' for i in range(1,5)]
assert len({(docs/'assets'/p).read_bytes() for p in pops})==4
assert all(0 < (docs/'assets'/p).stat().st_size < 16384 for p in pops)
for asset in ('ride/island.js', 'tour.js', 'tour.css', 'postcard.css', 'ride/udo-foam.mp3', *pops):
    assert (repo / 'assets' / asset).read_bytes() == (docs / 'assets' / asset).read_bytes(), asset
print('Island tour: 4 stops and motifs, 2 upcoming products, 4 hover sounds, 12 photos, partner guides, ferry, operator and contact details, HTML, JSON-LD and guide.json agree.')
