"""Check public verification, linked data consistency and crawlable editorial content."""
from pathlib import Path
from html.parser import HTMLParser
from html import unescape
import json,re
R=Path(__file__).resolve().parents[1];C=json.loads((R/'site.config.json').read_text())
P=json.loads((R/('seo.pages.json' if (R/'seo.pages.json').exists() else 'pages.json')).read_text())
E=json.loads((R/'seo.content.json').read_text());count=0
class Text(HTMLParser):
 def __init__(self,s):super().__init__();self.parts=[];self.guides=[];self.skip=0;self.feed(s)
 def handle_starttag(self,t,a):
  if t=='link':
   a=dict(a)
   if 'alternate' in a.get('rel','').split() and a.get('type')=='application/json':
    self.guides.append(a.get('href'))
  if t in ['script','style']:self.skip+=1
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip-=1
 def handle_data(self,d):
  if not self.skip:self.parts.append(d)
assert (R/'docs/favicon.ico').read_bytes().startswith(b'\x00\x00\x01\x00'), 'Missing ICO fallback'
for route,p in P.items():
 if p.get('redirect'):continue
 f=R/'docs'/route if route.endswith('.html') else R/'docs'/route/'index.html'
 if p.get('storeOrigin'): f=R/'dist'/route/'index.html'
 s=f.read_text();page=Text(s);visible=' '.join(page.parts)
 assert f'name="google-site-verification" content="{C["googleVerification"]}"' in s,route+' Google proof'
 assert f'name="naver-site-verification" content="{C["naverVerification"]}"' in s,route+' Naver proof'
 g=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',s)[1])['@graph']
 web=next(x for x in g if x['@type']=='WebPage');assert web['url']==p.get('storeOrigin',C['baseUrl']+route)
 if p.get('file')=='partner.html':
  assert page.guides==['/guide.json']
  place=json.loads((f.parent/'guide.json').read_text())
  assert place['name'] in visible and place['address'] in visible and place['map'] in s
  assert web['mainEntity']==web['about'] and place['url']==web['url']
  menu=re.findall(r'<nav class="udo-route".*?</nav>',s,re.S)
  assert len(menu)==1 and menu[0].count('<a ')==6
  body=s.split('<main id="main"',1)[1]
  assert all(name not in body for name in ('코코나라','달콤아재','가맹점 지원','smartstore.naver.com','udo-strip','udo-mini'))
  assert s.count('class="udo-panorama"')==1
  assert C['operator']['registration'] not in s and C['operator']['email'] not in s
 else:
  assert page.guides==['/guide.json'],route+' one public guide for agents'
  owner=next(x for x in g if x.get('@id')==web['publisher']['@id'])
  assert owner['address']['postalCode']=='63365' and (not route or '63365' in visible),route+' postal code'
  assert owner['telephone'] in visible and owner['name'] in visible,route+' publisher identity'
  op=C['operator']
  assert owner['name']==owner['brand']['name']==C['name'] and owner['url']==C['baseUrl']
  assert owner['@id']==C['baseUrl']+'#organization' and owner['taxID']==op['registration']
  assert owner['email']==op['email'] and owner['telephone']==op['phone']
  if route:
   footer=s.split('<footer>',1)[1].split('</footer>',1)[0]
   assert '통신판매 당사자가 아닌 중개 플랫폼' in footer
  else:
   initial=s.split('<div class="opening">',1)[1].split('</section>',1)[0]
   assert 'id="business"' in initial and 'www.ftc.go.kr' in initial
   assert '우도 시그니처는 중개 플랫폼으로 예약과 구매를 돕습니다.' in initial and '우도 시그니처는 통신판매 당사자가 아니며 판매자는 달콤아재입니다.' in initial
   assert all(op[field] in initial for field in ('phone','email','registration','representative','region','city','street','host'))
   assert all(f'href="/{path}/"' in initial for path in ('terms','privacy'))
   footer=initial
  assert 'id="business"' in footer and 'www.ftc.go.kr/www/bizContents.do?key=253' in footer
  assert all(v in footer for k,v in op.items() if route or k!='postalCode'), route+' incomplete operator details'
  assert 'mailto:'+op['email'] in footer and 'tel:'+op['phone'].replace('-','') in footer
  assert '중개 플랫폼으로 예약과 구매를 돕습니다.' in footer
  assert '101-34-52349' not in footer and '제주우도-0011' not in footer and '코코나라에서 운영' not in visible
 assert web['name']==p['title'] and web['description']==p['description'],route+' snippet/schema drift'
 for q,a in E.get(route,{}).get('faq',[]):assert q in visible and a in visible,route+' hidden FAQ'
 for x in g:
  if x['@type']=='FAQPage':
   for q in x['mainEntity']:assert q['name'] in visible and q['acceptedAnswer']['text'] in visible,route+' FAQ drift'
 if C.get('theme') in ['peanut','cafe']:
  assert not any(x['@type'] in ['LocalBusiness','Product','Store','CafeOrCoffeeShop'] for x in g),'Unopened shop claims'
 assert 'name="keywords"' not in s,'Do not substitute keyword stuffing for useful content'
 count+=1
key=C['indexNowKey'];assert (R/'docs'/(key+'.txt')).read_text()==key
assert 'Sitemap: '+C['baseUrl']+'sitemap.xml' in (R/'docs/robots.txt').read_text()
print(f'SEO verification: {count} pages, visible FAQ parity, canonical graph, 2 search verification tags, IndexNow proof OK')

# Parse the exact discovery payload, including its file terminator, before publishing.
guide=json.loads((R/'docs/guide.json').read_text())
assert guide['url']==C['baseUrl'] and guide['language']=='ko'

# Check that different customer questions no longer share one preview.
previews=set()
for route,meta in P.items():
 if meta.get('noindex') or meta.get('redirect'):continue
 base=R/'dist'/route if meta.get('storeOrigin') else R/'docs'
 source=(base/('' if meta.get('storeOrigin') else route)/'index.html').read_text()
 link=re.findall(r'<meta property="og:image" content="([^"]+)">',source)
 assert len(link)==1 and link[0] not in previews,route+' needs its own preview'
 previews.add(link[0])
 filename=base/link[0].removeprefix(meta.get('storeOrigin',C['baseUrl']))
 assert filename.stat().st_size>5000 and filename.suffix in {'.webp','.jpg'}
 mime='image/webp' if filename.suffix=='.webp' else 'image/jpeg'
 assert f'property="og:image:type" content="{mime}"' in source
 assert f'name="twitter:image" content="{link[0]}"' in source
