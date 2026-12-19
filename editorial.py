"""One itinerary per time budget, with matching visible stops and ordered links."""
from pathlib import Path
from html import escape
import json
from channel import product_link

nav_items=[('/#day','여행 코스'),('/#brands','로컬 브랜드'),('https://ferry.udosignature.com/','배시간'),('/about/','소개')]
logo='<img src="/assets/signature-logo.png" width="328" height="196" alt="우도 시그니처">'
src=Path(__file__).parent/'src'

def public_data(c,p,editorial):
    return {'name':c['name'],'url':c['baseUrl'],'language':'ko','updated':c['designUpdatedAt'],
        'routes':json.loads(src.with_name('routes.json').read_text()),
        'timing':'차량 이용 시간별 예시입니다. 승선 대기와 대여 절차는 별도입니다. 마지막 배 1시간 전까지 매장에 반납하고 당일 항구와 매장 안내를 확인하세요.',
        'ferry':c['ferryUrl'],'locations':[
        {'name':'코코나라','url':'https://coconara.udosignature.com/','address':'제주시 우도면 우목길 105','postalCode':'63365','phone':'0507-1373-2359','port':'하우목동항',
         'vehicleBooking':product_link(c['bookingUrl'],c['bookingSource'],'guide')},
        {'name':'달콤아재','url':'https://dalkom-aje.udosignature.com/','address':'제주시 우도면 우도해안길 810','postalCode':'63365','phone':'0507-1322-3829'}],
        'map':'https://udo.udosignature.com/#map'}

def graph_entities(route,c,p,public):
    base=c['baseUrl']
    # The travel brand is Udo Signature. Coconara publishes the guide.
    operator=next(loc for loc in public['locations'] if loc['name']=='코코나라')
    site=operator['url']
    org={'@type':'Organization','@id':site+'#organization','name':operator['name'],'url':site,
         'telephone':operator['phone'],'image':site+'assets/store.webp','logo':site+'assets/coconara-symbol.svg',
         'address':{'@type':'PostalAddress','streetAddress':'우도면 우목길 105','addressLocality':'제주시',
                    'addressRegion':'제주특별자치도','addressCountry':'KR','postalCode':operator['postalCode']},
         'brand':{'@type':'Brand','@id':base+'#brand','name':c['name'],'alternateName':c['alternateName'],
                  'url':base,'logo':base+'assets/signature-logo.png',
                  'description':'우도의 해안 여행과 코코나라, 달콤아재 등 지역 브랜드를 소개합니다.'}}
    if route: return org,[],org['@id']
    trips=[]
    for index,item in enumerate(public['routes'],1):
        trip={'@type':'TouristTrip','@id':base+'#'+item['key'],'name':item['title'],'description':item['time']+' · '+item['description'],
              'image':base+'assets/'+item['photo'],'url':base+'#'+item['key'],
              'itinerary':{'@type':'ItemList','itemListOrder':'https://schema.org/ItemListOrderAscending','itemListElement':[
                {'@type':'ListItem','position':i,'name':stop} for i,stop in enumerate(item['stops'],1)]}}
        trips.append({'@type':'ListItem','position':index,'item':trip})
    entity={'@type':'ItemList','name':'우도 여행 코스','@id':base+'#day','itemListElement':trips}
    return org,[entity],entity['@id']

def prepare(source,route,public,picture):
    if route: return source,[],[]
    source=source.replace('{{map-story}}',(src/'map-story.html').read_text())
    controls=panels=''
    for i,v in enumerate(public['routes']):
        key=v['key']
        controls+=f'<button type="button" data-plan="{key}" aria-controls="{key}" aria-pressed="{str(i==0).lower()}">{v["choice"]}</button>'
        stops=''.join('<li>'+escape(stop)+'</li>' for stop in v['stops'])
        panels+=f'''<article class="journey" id="{key}" data-journey="{key}">
        <figure>{picture(v["photo"],v["alt"])}<figcaption>{v["caption"]}</figcaption></figure>
        <div class="schedule"><div><h3>{v["title"]}</h3><p class="trip-time">{v["time"]}</p>
        <ol>{stops}</ol><p>{v["description"]}</p><p class="advice">마지막 배 1시간 전까지 코코나라에 반납해 주세요.</p></div>
        <div class="actions"><button class="copy link" type="button" aria-describedby="{key}-done" aria-controls="{key}-manual" hidden>일정 복사</button>
        <a href="https://udo.udosignature.com/#map">관광 지도</a>{{{{BOOK:차량 예약|trip-{key}}}}}<span role="status" id="{key}-done"></span></div>
        <textarea id="{key}-manual" rows="6" readonly hidden aria-label="{v['choice']} 코스와 공유 링크" aria-describedby="{key}-done"></textarea></div></article>'''
    source=source.replace('{{CONTROLS}}',controls).replace('{{JOURNEYS}}',panels)
    source+='<script type="application/json" id="trip-data">'+json.dumps(public,ensure_ascii=False).replace('<','\\u003c')+'</script>'
    return source,['home-motion.css'],['day.js','home-motion.js']
