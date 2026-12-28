"""Use the same stops for the printed guide, animation, search and agent feed."""
import json
from html import escape as esc
from urllib.parse import quote
from pathlib import Path
stops=json.loads((Path(__file__).parent/'src/island/stops.json').read_text())
def guide():
    return [{'name':s['name'],'address':'제주시 우도면 '+s['address'],'url':s['url'],
             'description':s['about'],'anchor':s['id'],'image':'ride/'+s['photos'][0][0]+'.webp'} for s in stops]
def entities(base):
    return {'@type':'ItemList','name':'우도 해안길에서 만나는 네 곳','@id':base+'#island',
       'itemListElement':[{'@type':'ListItem','position':i,'item':{'@type':'Place','@id':base+'#'+stop['anchor'],
       'name':stop['name'],'url':base+'#'+stop['anchor'],'sameAs':stop['url'],'address':stop['address'],
       'description':stop['description'],'image':base+'assets/'+stop['image']}} for i,stop in enumerate(guide(),1)]}
def render(source,picture):
    pins=panels=nav=targets=''
    for i,s in enumerate(stops,1):
        key=s['id']
        name=esc(s['name'])
        short=name.removesuffix('파크')
        icon=['car-front','ice-cream-cone','sun','compass'][i-1]
        pins+=f'<a class="port-link port-{i}" href="#{key}" aria-label="{short} 둘러보기"><span>[[icon:{icon}]]{short}</span></a>'
        nav+=f'<a href="#{key}" aria-label="{i} {name}" title="{name}">{i}</a>'
        targets+=f'<div class="tour-mark" data-key="{key}" style="--stop:{i}"></div>'
        dest='https://map.naver.com/p/search/'+quote(s['map']) if s.get('map') else s['url']
        image=s['photos'][0]
        movie=(f'<video aria-hidden="true" muted playsinline loop preload="none" disablepictureinpicture data-film="/assets/ride/{s["movie"]}.mp4"></video>' if s.get('movie') else '')
        album=''.join(f'<figure>{picture("ride/"+img+".webp",esc(alt))}{movie if index==0 else ""}<figcaption>{esc(alt)}</figcaption></figure>' for index,(img,alt) in enumerate(s['photos']))
        primary='{{BOOK:네이버 차량 예약|island}}' if i==1 else f'<a href="{esc(dest)}" class="action">{s["link"]} [[icon:arrow-up-right]]</a>'
        secondary=('<a href="https://coconara.udosignature.com/">가격·이용 조건</a><a href="https://m.place.naver.com/place/1159900207/review/visitor">네이버 방문자 후기</a>' if i==1 else
            '<a href="https://coconara.udosignature.com/partners/">코코나라 제휴 혜택</a>' if i==2 else f'<a href="{s["url"]}">비짓제주 소개</a>')
        panels+=f'''<article id="{key}" class="journey-stop port-{i}" aria-labelledby="{key}-name" data-stop="{key}">
          <div class="story-letter">
            <p class="where">[[icon:map-pin]] {s["area"]} <span>0{i} / 04</span></p>
            <h2 id="{key}-name" tabindex="-1">{name}</h2>
            <p class="blurb">{s["about"]}</p>
            <div class="story-links">{primary}<button type="button" class="see" hidden aria-haspopup="dialog" aria-label="사진과 안내 · {name}">사진과 안내 [[icon:arrow-right]]</button></div>
          </div>
          <button type="button" class="glass" hidden aria-label="{name} 화면 크게 보기" aria-haspopup="dialog"><span>[[icon:arrow-up-right]]</span></button>
          <div class="album"><div class="frames">{album}</div>
          <div class="album-text"><h3>{s["tag"]}</h3><p>{s["detail"]}</p><p>{s["note"]}</p>
          <p class="address">[[icon:map-pin]] 제주시 우도면 {s["address"]}</p><div class="references">{secondary}</div></div></div>
        </article>'''
    return (source.replace('{{PINS}}',pins).replace('{{TOUR}}',panels).replace('{{DOTS}}',nav)
            .replace('{{MARKS}}',targets))
