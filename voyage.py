"""Use the same stops for the printed guide, animation, search and agent feed."""
import json
from html import escape as esc
from pathlib import Path
from urllib.parse import urljoin
from island_family import DESTINATIONS, ICONS
icons={url:ICONS[key] for key,url in DESTINATIONS.items()}
stops=json.loads((Path(__file__).parent/'src/island/stops.json').read_text())
def dest(s):
    """Brand websites and the two local partner guides share one navigation."""
    return s.get('page') or s['url']


def guide(base):
    result=[]
    for s in stops:
        item={'name':s['name'],'address':'제주시 우도면 '+s['address'],
              'url':urljoin(base,dest(s)),'description':s['about'],
              'anchor':s['id'],'image':'ride/'+s['photos'][0][0]+'.webp'}
        if s.get('page'):
            item.update(map=s['place'],source=s['url'])
        result.append(item)
    return result


def place(base,stop):
    item={'@type':'Place','@id':base+'#'+stop['anchor'],'name':stop['name'],
          'url':stop['url'],'address':stop['address'],'description':stop['description'],
          'image':base+'assets/'+stop['image']}
    if 'map' in stop:
        item.update(hasMap=stop['map'],sameAs=stop['source'])
    return item


def entities(base):
    return {'@type':'ItemList','name':'우도 해안길에서 만나는 네 곳','@id':base+'#island',
            'itemListElement':[{'@type':'ListItem','position':i,'item':place(base,stop)}
                               for i,stop in enumerate(guide(base),1)]}


def render(source,picture):
    pins=panels=nav=targets=''
    for i,s in enumerate(stops,1):
        key=s['id']
        name=esc(s['name'])
        short=esc(s.get('nav',s['name']))
        hint, compact=esc(s['pin']), esc(s['compactPin'])
        symbol=icons[dest(s)]
        icon=(f'<svg aria-hidden="true" width="20" height="20" viewBox="-1 -1 26 26" fill="none" stroke="currentColor" '
              f'stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1"><path d="{symbol}"/></svg>')
        website=esc(dest(s))
        pins+=f'<a class="store-hit" href="{website}" aria-hidden="true" tabindex="-1" title="{name} · {hint}"></a>'
        pins+=(f'<a class="port-link port-{i}" href="{website}"><span><b>{icon}{short}</b>'
               f'<small class="pin-full">{hint}</small><small class="pin-compact">{compact}</small>'
               f'<small class="pin-kind">{esc(s["category"])}</small></span></a>')
        nav+=f'<a href="#{key}" aria-label="{i} {name}" title="{name}">{i}</a>'
        targets+=f'<div class="tour-mark" data-key="{key}" style="--stop:{i}"></div>'
        movie=(f'<video aria-hidden="true" muted playsinline loop preload="none" disablepictureinpicture data-film="/assets/ride/{s["movie"]}.mp4"></video>' if s.get('movie') else '')
        album=''.join(f'<figure>{picture("ride/"+img+".webp",alt)}{movie if index==0 else ""}<figcaption>{esc(alt)}</figcaption></figure>' for index,(img,alt) in enumerate(s['photos']))
        primary=f'<a href="{website}{s["target"]}" class="action">{s["link"]} [[icon:arrow-up-right]]</a>'
        extra=f'<a class="stop-more" href="{website}{s["more"]}">{s["extra"]} [[icon:arrow-up-right]]</a>'
        highlight=f'<p class="offer-term">[[icon:check]] {s["highlight"]}</p>' if s.get('highlight') else ''
        shop=''
        photo_icon=('<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
                    '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.45"/><path d="m4 18 5-5 3 3 5-6 4 4"/></svg>')
        if key=='coconara':
            secondary=(f'<a href="{website}udo-scooter/">1인승 스쿠터 코코</a>'
                       f'<a href="{website}udo-electric-car/#fami">2인승 파미</a>'
                       f'<a href="{website}udo-electric-car/#open">2인승 오픈카</a>'
                       '<a href="https://m.place.naver.com/place/1159900207/review/visitor">네이버 방문자 후기</a>')
        elif key=='dalkom':
            shop=(f'<a class="gift-link" href="{website}shop/#magnets">'
                  '<svg width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M3 7h18v4H3zM5 11v10h14V11M12 7v14M12 7C9 7 5 7 5 4.5 5 1 10 1 12 7ZM12 7c3 0 7 0 7-2.5 0-3.5-5-3.5-7 2.5Z"/></svg>'
                  '<strong>마그넷 온라인샵</strong><span>택배 주문 준비 중</span> [[icon:arrow-right]]</a>')
            secondary=f'<a href="{website}shop/">우도 마그넷 9종</a><a href="{website}visit/">달콤아재 오시는 길</a>'
        else:
            secondary=f'<a href="{s["place"]}">네이버 지도</a><a href="{s["url"]}">비짓제주 소개</a>'
        if key=='hundertwasser':
            secondary='<a href="https://coconara.udosignature.com/#benefits">코코나라 예약 고객 할인 안내</a>'+secondary
        panels+=f'''<article id="{key}" class="journey-stop port-{i}" aria-labelledby="{key}-name" data-stop="{key}">
          <div class="story-letter">
            <p class="where">[[icon:map-pin]] {s["area"]} <span>0{i} / 04</span></p>
            <h2 id="{key}-name" tabindex="-1"><a href="{website}">{name}</a></h2>
            <p class="offer-line">{esc(s['headline'])}</p>
            <p class="blurb">{esc(s['about'])}</p>{highlight}
            <div class="story-links">{primary}{extra}<button type="button" class="see" hidden aria-haspopup="dialog" aria-label="{name} 사진과 이야기" title="사진과 이야기">{photo_icon}</button></div>{shop}
          </div>
          <a class="glass" href="{website}" aria-label="{name} 바로가기"><span>[[icon:arrow-up-right]]</span></a>
          <div class="album"><div class="frames">{album}</div>
          <div class="album-text"><h3>{s["tag"]}</h3><p>{s["detail"]}</p><p>{s["note"]}</p>
          <p class="address">[[icon:map-pin]] 제주시 우도면 {s["address"]}</p>
          <a class="action album-go" href="{website}{s["target"]}">{s["album"]} [[icon:arrow-up-right]]</a>
          <div class="references">{secondary}</div></div></div>
        </article>'''
    return (source.replace('{{PINS}}',pins).replace('{{TOUR}}',panels).replace('{{DOTS}}',nav)
            .replace('{{MARKS}}',targets))
