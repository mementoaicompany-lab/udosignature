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


def souvenir(key):
    # Small animated illustrations in the margin of each travel ticket.
    motifs={
        'coconara': """<g class="chime"><path fill="#ffd64e" d="M29 8V5a3 3 0 0 1 6 0v3M28 30a4 4 0 0 0 8 0"/>
            <path d="M20 26c6-5-1-19 12-19s6 14 12 19v3H20z" fill="#ffd750"/><path d="M26 18q0-6 5-7" stroke="white"/></g>
            <path class="rays" d="m17 9-4-4m2 11-7-1m9 8-5 3M47 9l4-4m-2 11 7-1m-9 8 5 3"/>""",
        'dalkom': """<path d="m24 20 8 15 8-15z" fill="#ffb549"/><path d="m30 23 4 6m1-6-4 6" opacity=".54"/>
            <g class="swirl"><path d="M23 22c-5-1-4-7 0-8q-2-5 5-7L33 2q7 4 5 8 6 1 3 5c5 2 4 6 0 7Z" fill="#fff7db"/>
            <path d="M23 14q11 2 15-4m-10 8q10 1 13-3"/></g>
            <path class="rays" d="M12 9v8m-4-4h8M51 18v11m-5-6h10"/>""",
        'seomsonai': """<g class="steam"><path d="M19 13C23 9 15 8 19 4M26 12C30 8 22 7 26 3M33 13C37 9 29 8 33 4"/></g>
            <path d="M38 18 49 3m-6 16L56 8M26 31v3h12v-3"/><path fill="#ff835d" d="M12 17q3 15 20 15t20-15Z"/>
            <path d="M16 21h32" stroke="white"/>""",
        'hundertwasser': """<path d="M8 34h49M16 33V23h14v10m2 0V21h16v12m-11 0v-5a3 3 0 0 1 6 0v5"/>
            <g class="dome"><path fill="#69b3ff" d="M32 21Q25 14 40 4q15 10 8 17ZM40 2v2"/><path d="M40 6q-5 7-2 12" stroke="white"/></g>
            <path fill="#ffd650" d="M16 23q-5-6 7-14 12 8 7 14ZM23 8V6"/><path class="rays" d="M54 4v7m-3-3h6M10 10v6m-3-3h6"/>"""
    }
    return ('<svg class="souvenir" viewBox="0 0 64 38" width="64" height="38" aria-hidden="true" '
            'stroke="currentColor" fill="none" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">'
            +motifs[key]+'</svg>')


def copy_for(stop,key):
    regular=esc(stop[key])
    compact=stop.get('short'+key.capitalize())
    if not compact:
        return regular
    return f'<span class="full-copy">{regular}</span><span class="short-copy">{esc(compact)}</span>'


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
        if s.get('coming'):
            primary=f'<span class="coming">{esc(s["link"])} <b>준비 중</b></span>'
        if not s.get('extra'):
            extra=''
        highlight=f'<p class="offer-term">[[icon:check]] {copy_for(s,"highlight")}</p>' if s.get('highlight') else ''
        shop=''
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
        panels+=f'''<article id="{key}" class="journey-stop port-{i}" aria-labelledby="{key}-name" data-stop="{key}">
          <div class="story-letter">
            <p class="where">[[icon:map-pin]] {s["area"]} <span>{souvenir(key)}0{i} / 04</span></p>
            <h2 id="{key}-name" tabindex="-1"><a href="{website}">{name}</a></h2>
            <p class="offer-line">{copy_for(s,'headline')}</p>
            <p class="blurb">{copy_for(s,'about')}</p>{highlight}
            <div class="story-links">{primary}{extra}</div>{shop}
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
