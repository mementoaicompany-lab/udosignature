"""The destination names, links, order and imagery must agree without WebGL or JS."""
from pathlib import Path
import json
import re
from urllib.parse import urlsplit

repo = Path(__file__).resolve().parents[1]
docs = repo / 'docs'
html = (docs / 'index.html').read_text()
guide = json.loads((docs / 'guide.json').read_text())
graph = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html)[1])['@graph']
items = next(node['itemListElement'] for node in graph if node.get('@id') == guide['url'] + '#island')
stops = json.loads((repo / 'src/island/stops.json').read_text())

assert len(stops) == len(items) == len(guide['islandTour']) == 4
anchors = [stop['id'] for stop in stops]
assert anchors == re.findall(r'<article id="([^"]+)" class="journey-stop', html)
assert anchors == re.findall(r'class="tour-mark" data-key="([^"]+)"', html)
assert 'data-placement="island" href="https://smartstore.naver.com/' in html
for i, (stop, entry, info) in enumerate(zip(stops, items, guide['islandTour']), 1):
    item = entry['item']
    assert entry['position'] == i and item['@id'] == guide['url'] + '#' + info['anchor']
    assert stop['name'] == info['name'] == item['name']
    assert stop['about'] == info['description'] == item['description']
    assert item['address'] == info['address'] and item['address'] in html
    assert item['image'] == guide['url'] + 'assets/' + info['image']
    assert html.count('href="#' + stop['id'] + '"') >= 2
    for key, alt in stop['photos']:
        assert (docs / 'assets/ride' / (key + '.webp')).is_file() and alt in html
for path in re.findall(r'data-(?:engine|film)="([^"]+)"', html):
    assert (docs / urlsplit(path).path.lstrip('/')).is_file(), path
for asset in ('ride/island.js', 'tour.js', 'tour.css', 'ride/udo-foam.mp3'):
    assert (repo / 'assets' / asset).read_bytes() == (docs / 'assets' / asset).read_bytes()
print('Island tour: 4 stops, 12 photos, booking, HTML, JSON-LD and guide.json agree.')
