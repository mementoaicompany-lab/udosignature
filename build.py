"""Static pages for a single island brand. No build dependencies or runtime CMS."""
import hashlib
import json
import re
import shutil
from html import escape
from pathlib import Path
from island_family import account_links, family, DESTINATIONS, ICONS
import partner
from urllib.parse import urlparse
from editorial import partners, prepare, graph_entities, public_data, nav_items, nav_categories, logo
from visitor_widget import widget
from symbols import symbols

ROOT=Path(__file__).resolve().parent
def load(name):
    return json.loads((ROOT/name).read_text(encoding='utf-8'))
def html(name):
    return (ROOT/'src'/name).read_text(encoding='utf-8')
def e(s):
    return escape(str(s),quote=True)
def js(obj):
    return json.dumps(obj,ensure_ascii=False).replace('<','\\u003c')
C=load('site.config.json')
P=load('pages.json')
EDITORIAL=load('seo.content.json')
IMAGES=load('image-sizes.json')
D=ROOT/'docs'
BASE=C['baseUrl']
assert urlparse(BASE).path=='/' and urlparse(BASE).hostname==C['domain']
PUBLIC=public_data(C,P,EDITORIAL)
if D.exists():
    shutil.rmtree(D)
D.mkdir()
shutil.copytree(ROOT/'assets',D/'assets')
shutil.copyfile(ROOT/'favicon.ico',D/'favicon.ico')
def inline_ui(*names):
    # Only local UI sources. No page data or strings supplied by visitors.
    source='\n'.join((ROOT/'assets'/name).read_text() for name in names)
    assert '</script' not in source.lower()
    return '<script data-ui="'+' '.join(names)+'">\n'+source+'\n</script>'

def asset(name):
    path=ROOT/'assets'/name
    return '/assets/'+name+'?v='+hashlib.sha256(path.read_bytes()).hexdigest()[:12]
def picture(name,alt,eager=False):
    w,h=IMAGES[name]
    priority='loading="eager" fetchpriority="high"' if eager else 'loading="lazy"'
    return f'<img src="/assets/{name}" width="{w}" height="{h}" alt="{e(alt)}" {priority}>'
def render(route,page):
    title,desc=map(e,(page['title'],page['description']))
    if page.get('redirect'):
        dest=page['redirect']
        fallback=dest
        script=f'location.replace({js(dest)}+location.search+location.hash)'
        if route=='guide/':
            # Resolve old bookmarks in one hop. URL fragments never reach the server.
            fallback=dest+'#driver-check'
            script=f'''const hash=location.hash;
const target=new URL({js(fallback)});
if (hash==="#arrival") {{
  target.pathname="/location/";
  target.hash="#voyage";
}} else if (hash && !/^#(?:pickup|return-time)$/.test(hash)) {{
  if (/^#(?:training$|lesson-)/.test(hash)) target.pathname="/training/";
  target.hash=hash;
}}
target.search=location.search;
location.replace(target.href)'''
        return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><meta name="robots" content="noindex,follow"><link rel="canonical" href="{e(dest)}">
<meta http-equiv="refresh" content="0;url={e(fallback)}"></head><body><h1>{title}</h1><p>주소가 바뀌었어요.</p>
<a href="{e(fallback)}">{desc}</a><script>{script}</script></body></html>"""
    date=page.get('updatedAt',C['designUpdatedAt'])
    canonical=page.get('storeOrigin',BASE+route)
    img=page.get('image',P['']['image'])
    w,h=IMAGES[img]
    photo=page.get('storeOrigin',BASE)+'assets/'+img
    mime={'webp':'image/webp','jpg':'image/jpeg'}[img.rsplit('.',1)[1]]
    alt=page.get('alt',P['']['alt'])
    questions=EDITORIAL.get(route,{}).get('faq',[])
    org,entities,main=graph_entities(route,C,P,PUBLIC)
    website={'@type':'WebSite','@id':BASE+'#website','name':C['name'],'alternateName':C['alternateName'],'url':BASE,
             'inLanguage':'ko-KR','publisher':{'@id':org['@id']}}
    webpage={'@type':'WebPage','@id':canonical+'#webpage','name':page['title'],'description':page['description'],'url':canonical,
             'inLanguage':'ko-KR','isPartOf':{'@id':website['@id']},'publisher':{'@id':org['@id']},'dateModified':date,
             'primaryImageOfPage':{'@type':'ImageObject','url':photo,'encodingFormat':mime,'width':w,'height':h,'caption':alt},'about':{'@id':org['@id']}}
    standalone=page['file']=='partner.html'
    if standalone:
        website.update(name=page['label'],url=canonical,**{'@id':canonical+'#website'})
        website.pop('alternateName')
        website.pop('publisher')
        webpage.pop('publisher')
        webpage['isPartOf']={'@id':website['@id']}
    if not route:
        webpage['about']=[{'@type':'Place','name':'우도','containedInPlace':{'@type':'Place','name':'제주특별자치도'}},
                          {'@id':BASE+'#brand'}]
    elif page.get('file')=='partner.html':
        webpage['about']={'@id':main}
    if main: webpage['mainEntity']={'@id':main}
    if route and not standalone and not page.get('noindex'):
        entities.append({'@type':'BreadcrumbList','@id':canonical+'#navigation','itemListElement':[
            {'@type':'ListItem','position':1,'name':C['name'],'item':BASE},
            {'@type':'ListItem','position':2,'name':page['label'],'item':canonical}]})
        webpage['breadcrumb']={'@id':canonical+'#navigation'}
    faq=''
    if questions:
        entities.append({'@type':'FAQPage','@id':canonical+'#questions','inLanguage':'ko-KR','isPartOf':{'@id':canonical+'#webpage'},
            'mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in questions]})
        faq='<section class="wrap questions" id="questions"><h2>자주 묻는 질문</h2><div>'+''.join(
             f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q,a in questions)+'</div></section>'
    graph=js({'@context':'https://schema.org','@graph':[website,webpage,*([] if standalone else [org]),*entities]})
    nav=''
    illustrations={url:ICONS[key] for key,url in DESTINATIONS.items()}
    for href,label in nav_items:
        current=' aria-current="page"' if '/'+route==href else ''
        icon=f'<svg aria-hidden="true" class="destination-icon" viewBox="-1 -1 26 26" width="20" height="20" stroke="currentColor" fill="none" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="{illustrations[href]}"/></svg>'
        caption=e(label)
        if not route:
            kind=e(nav_categories[href])
            caption=f'<span class="route-label">{caption}<small>{kind}</small></span>'
        nav+=f'<a href="{e(href)}"{current}>{icon}{caption}</a>'
    body,styles,scripts=prepare(html(page['file']),route,PUBLIC,picture)
    if not route:
        body=body.replace('{{HOME_FAQ}}',faq)
    elif not standalone and not page.get('noindex'):
        body+=faq+f'<p class="wrap signature-date">{C["name"]} · <time datetime="{date}">{date}</time> 수정</p>'
    layout=html('layout.html')
    if not route:
        # The opening scene carries the operator details. End the tour at the park.
        layout=layout.split('<footer>',1)[0].rstrip()
        styles.append('postcard.css')
    if '{{JOIN}}' in body: body=body.replace('{{JOIN}}',html('join.html'))
    if standalone:
        # Local pages contain only this destination's text, map and sources.
        layout=(layout.split('<header class="mast">')[0]+family(route.strip('/'),True)
                +'<main id="main" tabindex="-1">{{BODY}}</main>')
        styles.append('island-family.css')
        scripts.extend(['island-family.js','partner.js','account.js'])
        body=account_links(body, canonical)
    content=layout.replace('{{BODY}}',body)
    if not standalone:
        # One public platform identity across the footer, itinerary and join dialog.
        fields=dict(C['operator'],name=C['name'],tel=C['operator']['phone'].replace('-',''))
        for field,value in fields.items():
            content=content.replace('{{operator.'+field+'}}',e(value))
        styles.append('operator.css')
    for key,value in [('ROOT','/'),('NAV',nav),('LOGO',logo),('VISITS',widget(C['visitorCounter']['site'],'/',route=='404.html')),
                      ('FERRY',C['ferryUrl']),('MAP',C.get('map',''))]:
        content=content.replace('{{'+key+'}}',value)
    content=re.sub(r'\{\{IMG:([^|}]+)\|([^|}]+)(?:\|(eager))?\}\}',lambda m:picture(m[1],m[2],bool(m[3])),content)
    def dimensions(m):
        if 'width=' in m[0]: return m[0]
        name=re.search(r'src="/assets/([^"]+)"',m[0])[1]
        iw,ih=IMAGES[name]
        return m[0].rstrip('/>')+f' width="{iw}" height="{ih}">'
    content=re.sub('<img\\b[^>]*>',dimensions,content)
    content=symbols(content).replace('data-engine="island"','data-engine="'+asset('ride/island.js')+'"')
    css=''.join(f'<link rel="stylesheet" href="{asset(s)}">' for s in (['brand.css',*styles] if standalone else ['visitor-count.css','brand.css',*styles]))
    # Activate the navigation and first selector when their HTML is parsed,
    # before the browser paints the expanded, script-free fallback.
    if page.get('file')!='partner.html':
        content=content.replace('</header>','</header>'+inline_ui('navigation.js'),1)
    late=[] if standalone else ['visitor-count.js','brand.js','reveal.js']
    if 'day.js' in scripts:
        assert content.count('<!-- SELECTOR -->')==1
        content=content.replace('<!-- SELECTOR -->',inline_ui('island.js','day.js'))
        scripts.remove('day.js')
    elif not standalone:
        late.append('island.js')
    defer=''.join(f'<script src="{asset(s)}" defer></script>' for s in [*late,*scripts])
    robots='noindex,nofollow' if C['private'] else 'noindex,follow' if page.get('noindex') else 'index,follow,max-image-preview:large'
    assert '{{' not in content,route
    site_name=e(website['name'])
    discovery='/guide.json'
    return f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="description" content="{desc}"><meta name="robots" content="{robots}">
<link rel="canonical" href="{canonical}"><link rel="alternate" type="application/json" title="{site_name} 공개 안내" href="{discovery}">
<meta name="naver-site-verification" content="{C["naverVerification"]}"><meta name="google-site-verification" content="{C["googleVerification"]}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="{site_name}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{canonical}">
<meta property="og:image" content="{photo}"><meta property="og:image:type" content="{mime}"><meta property="og:image:width" content="{w}"><meta property="og:image:height" content="{h}">
<meta property="og:image:alt" content="{e(alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{photo}"><meta name="twitter:image:alt" content="{e(alt)}">
<meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}"><meta name="theme-color" content="{C['color']}">
<link rel="icon" href="{asset(C['icon'])}"><link rel="preload" href="/assets/fonts/{C['displayFont']}" as="font" type="font/woff2" crossorigin>
{css}{defer}<script type="application/ld+json">{graph}</script></head>
<body class="{C['theme']}" data-route="{e(route)}" data-site="{e(C['project'])}">{content}</body></html>"""

def build_store(route,page):
    # Ship only the chosen brand's independent root and its own static files.
    name=route.rstrip('/')
    output=ROOT/'dist'/name
    if output.exists(): shutil.rmtree(output)
    output.mkdir(parents=True)
    home=page['storeOrigin']
    assert home=='https://'+name+'.udosignature.com/'
    (output/'index.html').write_text(render(route,page))
    # IndexNow checks the proof on the exact hostname of the submitted URL.
    proof=C['storeIndexNowKeys'][name]
    assert re.fullmatch(r'[a-fA-F0-9-]{8,128}',proof)
    (output/(proof+'.txt')).write_text(proof,encoding='ascii')
    record=next(v for v in PUBLIC['islandTour'] if v['anchor']==name)
    info={k:v for k,v in record.items() if k!='anchor'}
    info.update(image=home+'assets/'+record['image'],onlineSales={'enabled':False,'item':'밀키트' if name=='seomsonai' else '입장권','status':'판매 준비 중'})
    info['photos']=[{'url':home+'assets/ride/'+slug+'.webp','alt':alt} for slug,alt in partners[route]['photos']]
    info['visitTip']=partner.CONTENT[name]['before']
    if name=='seomsonai':
        info['dineInMenu']={'url':home+'#journal','currency':'KRW','note':'당일 매장 가격을 확인하세요.',
                            'items':[{'name':dish,'description':detail,'price':price} for dish,detail,price in partner.MENU]}
    else:
        info['walk']=[{'name':stop,'description':detail} for stop,detail in partner.WALK]
    (output/'guide.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
    (output/'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{home}</loc><lastmod>{page["updatedAt"]}</lastmod></url></urlset>\n')
    (output/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+home+'sitemap.xml\n')
    (output/'404.html').write_text(f'<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>{info["name"]}</title><h1>페이지를 찾을 수 없어요</h1><a href="/">{info["name"]} 홈으로</a></html>')
    (output/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Content-Security-Policy: default-src \'self\'; connect-src \'self\' https://account.udosignature.com/api/session; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'none\'\n')
    files=['brand.css','partner.css','partner.js','account.js','island-family.css','island-family.js','favicon.svg','library-notices.txt',
           'udo/cloud-isle.webp','udo/udo-title.woff2','udo/udo-title-license.txt']
    files.extend('udo/'+name+'-'+kind+'.webp' for kind in ['isle','wave','still'])
    for mask in ['IslandText*.woff2','Manrope*.woff2','OFL-*.txt']:
        files.extend('fonts/'+f.name for f in (D/'assets/fonts').glob(mask))
    files.extend('ride/'+k+'.webp' for k,alt in partners[route]['photos'])
    for f in files:
        target=output/'assets'/f
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(D/'assets'/f,target)
    shutil.copyfile(ROOT/'src/audio'/(name+'.mp3'), output/'assets/island-radio.mp3')

for route,p in P.items():
    target=D/route if route.endswith('.html') else D/route/'index.html'
    target.parent.mkdir(parents=True,exist_ok=True)
    if p.get('storeOrigin'):
        build_store(route,p)
        p={**p,'redirect':p['storeOrigin'],'description':p['label']+' 홈페이지로 이동합니다.'}
    target.write_text(render(route,p),encoding='utf-8')
key=C.get('indexNowKey')
if key:
    assert re.fullmatch(r'[a-fA-F0-9-]{8,128}',key)
    (D/(key+'.txt')).write_text(key,encoding='utf-8')
(D/'guide.json').write_text(json.dumps(PUBLIC,indent=2,ensure_ascii=False)+'\n')
targets=[(BASE+r,p.get('updatedAt',C['designUpdatedAt'])) for r,p in P.items() if not p.get('noindex') and not p.get('redirect') and not p.get('storeOrigin') and not C['private']]
(D/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
    ''.join(f'<url><loc>{e(u)}</loc><lastmod>{d}</lastmod></url>' for u,d in targets)+'</urlset>\n')
(D/'robots.txt').write_text('User-agent: *\n'+('Disallow: /\n' if C['private'] else 'Allow: /\nSitemap: '+BASE+'sitemap.xml\n'))
(D/'.nojekyll').touch()
if C['domain'] and not C['private']: (D/'CNAME').write_text(C['domain']+'\n')
print(C['name'],len(P),'pages /',len(targets),'public URLs',C['domain'])
