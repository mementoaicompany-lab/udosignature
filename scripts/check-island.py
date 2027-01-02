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
assert links.hrefs['stop-more']==[urljoin((s.get('page') or s['url']),s['more']) for s in stops]
assert links.hrefs['gift-link']==['https://dalkom-aje.udosignature.com/shop/#magnets']
pins=re.findall(r'<a class="port-link [^"]+"[^>]*>(.*?)</a>', html)
assert len(pins)==len(stops)
for s,pin in zip(stops,pins):
    assert escape(s.get('nav',s['name'])) in pin
    for field in ('pin','compactPin','category'):
        assert f'>{escape(s[field])}</small>' in pin, (s['id'],field)
    assert f'<small>{escape(s["category"])}</small>' in html.split('</header>',1)[0]
    assert s['headline'] in html and f'href="{urljoin(s.get("page") or s["url"],s["target"])}" class="action">{s["link"]}' in html
assert '사진과 안내' not in html and '예약금 1,000원은 100% 환불' in html
for name in ('boat-hit', 'ferry-link'):
    assert links.hrefs[name] == ['https://trip.udosignature.com/?lang=ko'], name
assert '<button class="sun-link" type="button" commandfor="signature-intro"' in html
intro = html.split('id="signature-intro"',1)[1].split('</dialog>',1)[0]
assert '우도 여행 플랫폼' in intro and '<a ' not in intro and '<nav' not in intro
assert len(stops) == len(items) == len(guide['islandTour']) == 4
anchors = [stop['id'] for stop in stops]
fragments = ['#' + key for key in anchors]
assert [href for href in links.progress if href in fragments] == fragments
assert anchors == re.findall(r'<article id="([^"]+)" class="journey-stop', html)
assert anchors == re.findall(r'class="tour-mark" data-key="([^"]+)"', html)
assert 'smartstore.naver.com' not in html
assert links.hrefs['join-link']==['/about/#join']
for filename in ('index.html','about/index.html'):
    text=(docs/filename).read_text()
    assert 'id="join"' in text and 'tel:01044282349' in text and 'sms:01044282349' in text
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
for asset in ('ride/island.js', 'tour.js', 'tour.css', 'ride/udo-foam.mp3'):
    assert (repo / 'assets' / asset).read_bytes() == (docs / 'assets' / asset).read_bytes()
print('Island tour: 4 stops, 12 photos, partner guides, ferry, about, merchant contact, HTML, JSON-LD and guide.json agree.')
