"""One itinerary per time budget, with matching visible stops and ordered links."""
from pathlib import Path
from html import escape
import json
import voyage
import partner

nav_items=[(voyage.dest(s), s.get('nav',s['name'])) for s in voyage.stops]+[('https://trip.udosignature.com/?lang=ko','우도 안내')]
nav_categories={voyage.dest(s):s['category'] for s in voyage.stops}
nav_categories[nav_items[-1][0]]='배시간·지도'
partners={s['id']+'/':s for s in voyage.stops if 'page' in s}
logo='<svg viewBox="0 0 54 49" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true" width="50" height="45"><path d="M4 20C8 48 41 50 48 20M43 15q4 6 9 5" stroke-width="4"/><path d="M16 8l-1 5m18-8-1 5" stroke-width="6"/></svg><span>우도 시그니처</span>'
src=Path(__file__).parent/'src'

def public_data(c,p,editorial):
    return {'name':c['name'],'url':c['baseUrl'],'language':'ko','updated':p[''].get('updatedAt',c['designUpdatedAt']),
        'places':json.loads(src.with_name('places.json').read_text()),
        'routes':json.loads(src.with_name('routes.json').read_text()),
        'timing':'차량 이용 시간별 예시입니다. 승선 대기와 대여 절차는 별도입니다. 마지막 배 1시간 전까지 매장에 반납하고 당일 항구와 매장 안내를 확인하세요.',
        'ferry':c['ferryUrl'],'islandTour':voyage.guide(c['baseUrl']),'locations':[
        {'name':'코코나라','url':'https://coconara.udosignature.com/','address':'제주시 우도면 우목길 105','postalCode':'63365','phone':'0507-1373-2359','port':'하우목동항'},
        {'name':'달콤아재','url':'https://dalkom-aje.udosignature.com/','address':'제주시 우도면 우도해안길 810','postalCode':'63365','phone':'0507-1322-3829'}],
        'map':c['ferryUrl']+'#island-map'}

def graph_entities(route,c,p,public):
    base=c['baseUrl']
    operator=c['operator']
    org={'@type':'Organization','@id':base+'#organization','name':c['name'],'url':base,
         'telephone':operator['phone'],'email':operator['email'],'taxID':operator['registration'],
         'logo':base+'assets/signature-logo.png',
         'address':{'@type':'PostalAddress','streetAddress':operator['street'],'addressLocality':operator['city'],
                    'addressRegion':operator['region'],'addressCountry':'KR','postalCode':operator['postalCode']},
         'brand':{'@type':'Brand','@id':base+'#brand','name':c['name'],'alternateName':c['alternateName'],
                  'url':base,'logo':base+'assets/signature-logo.png',
                  'description':'우도의 해안 여행과 코코나라, 달콤아재 등 지역 브랜드를 소개합니다.'}}
    if route in partners:
        entry=next(s for s in public['islandTour'] if s['anchor']==partners[route]['id'])
        place=voyage.place(base,entry)
        place.update({'@id':entry['url']+'#place','image':entry['url']+'assets/'+entry['image']})
        if entry['anchor']=='seomsonai':
            place.update({'@type':'Restaurant','servesCuisine':['짬뽕','피자'],
                          'hasMenu':{'@type':'Menu','@id':entry['url']+'#journal','url':entry['url']+'#journal',
                                     'name':'섬소나이 매장 메뉴','inLanguage':'ko-KR','hasMenuItem':[
                                         {'@type':'MenuItem','name':dish,'description':detail,
                                          'offers':{'@type':'Offer','price':price,'priceCurrency':'KRW'}}
                                         for dish,detail,price in partner.MENU]}})
        else:
            place['@type']='TouristAttraction'
            place['containsPlace']=[{'@type':'Place','name':name,'description':info} for name,info in partner.WALK]
        return org,[place],place['@id']
    if route=='places/':
        url=base+route
        listing={'@type':'ItemList','@id':url+'#sights','name':'우도 가볼 만한 곳','itemListElement':[]}
        for index,sight in enumerate(public['places'],1):
            anchor=url+'#'+sight['slug']
            item={'@type':'TouristAttraction','@id':anchor,'url':anchor,'name':sight['name'],
                  'description':sight['description'],'image':base+'assets/'+sight['photo'],
                  'containedInPlace':{'@type':'Place','name':'제주특별자치도 제주시 우도면'}}
            listing['itemListElement'].append({'@type':'ListItem','position':index,'item':item})
        return org,[listing],listing['@id']
    if route: return org,[],org['@id']
    trips=[]
    for index,item in enumerate(public['routes'],1):
        trip={'@type':'TouristTrip','@id':base+'#'+item['key'],'name':item['title'],'description':item['time']+' · '+item['description'],
              'image':base+'assets/'+item['photo'],'url':base+'#'+item['key'],
              'itinerary':{'@type':'ItemList','itemListOrder':'https://schema.org/ItemListOrderAscending','itemListElement':[
                {'@type':'ListItem','position':i,'name':stop} for i,stop in enumerate(item['stops'],1)]}}
        trips.append({'@type':'ListItem','position':index,'item':trip})
    entity={'@type':'ItemList','name':'우도 여행 코스','@id':base+'#day','itemListElement':trips}
    tour=voyage.entities(base)
    return org,[tour,entity],tour['@id']

def prepare(source,route,public,picture):
    if route in partners:
        return partner.render(source,partners[route],picture),['partner.css'],[]
    if route=='places/':
        source=source.replace('{{map-story}}',(src/'map-story.html').read_text())
        links=sections=''
        for place in public['places']:
            key=place['slug']
            route=next(v for v in public['routes'] if v['key']==place['route'])
            links+=f'<a href="#{key}">{place["name"]}</a>'
            sections+=f'''<article id="{key}" class="sight">
              <figure data-reveal="photo">{picture(place['photo'],place['alt'],key=='hagosudong')}</figure>
              <div><p class="district">{place['theme']}</p><h2>{place['name']}</h2>
              <p>{place['description']}</p><p>{place['tip']}</p>
              <div class="actions"><a class="action" href="/#{place['route']}">{route['choice']} 코스</a><a href="{escape(place['source'])}">비짓제주 안내 [[icon:arrow-up-right]]</a></div></div>
            </article>'''
        return source.replace('{{PLACE_LINKS}}',links).replace('{{PLACE_SECTIONS}}',sections),[],[]
    if route: return source,[],[]
    source=voyage.render(source,picture)
    controls=panels=''
    for i,v in enumerate(public['routes']):
        key=v['key']
        controls+=f'<button type="button" data-plan="{key}" aria-controls="{key}" aria-pressed="{str(i==0).lower()}" aria-label="{v["choice"]} {escape(v["tab"])} 코스">{escape(v["choice"])}</button>'
        stops=''.join('<li>'+escape(stop)+'</li>' for stop in v['stops'])
        panels+=f'''<article class="journey" id="{key}" data-journey="{key}">
        <figure>{picture(v["photo"],v["alt"])}<figcaption>[[icon:map-pin]] {v["caption"]}</figcaption></figure>
        <div class="schedule"><div><p class="trip-time">[[icon:clock-3]] {v["time"]}</p><h3>{v["title"]}</h3>
        <ol>{stops}</ol><p>{v["description"]}</p><p class="advice">마지막 배 1시간 전까지 코코나라에 반납해 주세요.</p></div>
        <div class="actions"><button class="copy link" type="button" aria-describedby="{key}-done" aria-controls="{key}-manual" hidden>[[icon:copy]] 일정 복사</button>
        <a href="{public['map']}">[[icon:map]] 관광 지도</a><span role="status" id="{key}-done"></span></div>
        <textarea id="{key}-manual" rows="6" readonly hidden aria-label="{v['choice']} 코스와 공유 링크" aria-describedby="{key}-done"></textarea></div></article>'''
    source=source.replace('{{CONTROLS}}',controls)
    data='<script type="application/json" id="trip-data">'+json.dumps(public,ensure_ascii=False).replace('<','\\u003c')+'</script>'
    source=source.replace('{{JOURNEYS}}',panels).replace('{{TRIP_DATA}}',data)
    return source,['tour.css'],['day.js','tour.js']
