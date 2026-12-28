"""Build each store from its own photos, on-site visitor guide and local menu."""
from html import escape
from urllib.parse import quote

CONTENT = {
    'seomsonai': {
        'order': (0, 2, 1),
        'captions': ('톳을 넣어 반죽한 면과 새우, 홍합, 전복', '매콤한 국물에 해물을 담은 우짬', '여럿이 나누기 좋은 소섬피자와 짬뽕'),
        'lead': ('바다를 담은', '톳 해물짬뽕'),
        'about': '톳을 넣고 반죽한 면에 새우와 홍합을 듬뿍 올려요. 매콤한 우짬 옆에 우도땅콩을 올린 소섬피자 한 판은 어때요?',
        'look': '메뉴 소개', 'browse': '메뉴와 식사비', 'item': '밀키트', 'shop': '섬소나이 밀키트',
        'notice': '집에서도 섬소나이 짬뽕을 맛보실 수 있도록 준비하고 있어요. 구성과 가격, 배송 방법은 판매를 시작할 때 알려드릴게요.',
        'journal': '짬뽕 세 가지와 소섬피자',
        'detail': '소섬피자에는 토마토와 파인애플, 우도땅콩을 올려요.',
        'before': '하고수동해수욕장 정류장 앞에 있어요. 점심에는 대기가 길어질 수 있으니 출발 전에 캐치테이블에서 ‘섬소나이 우도본점’을 검색해 대기 현황을 확인해 보세요.',
        'drawing': """<path d="M25 51h50c-2 14-12 22-25 22S27 65 25 51ZM40 76h20" fill="#fff9ef"/>
        <path d="M37 44c-8-9 6-10 0-17m10 17c-8-9 6-10 0-17M56 51l10-29m-3 29 8-21M40 58v2m20-2v2m-15 3q5 6 10 0"/>""",
    },
    'hundertwasser': {
        'order': (0, 1, 2),
        'captions': ('파란 돔 너머로 펼쳐진 우도', '금빛 돔과 파란 돔 사이를 잇는 산책길', '해 질 무렵, 불이 들어온 파크의 전경'),
        'lead': ('그림 속을', '걷는 시간'),
        'about': '오스트리아 예술가 훈데르트바서의 그림 속 곡선을 따라 걸어 보세요. 파란 돔과 금빛 돔 사이, 나무 곁으로 담장이 휘어져요.',
        'look': '공원 둘러보기', 'browse': '관람 코스', 'item': '티켓', 'shop': '훈데르트바서파크 입장권',
        'notice': '온라인 티켓 판매를 준비하고 있어요. 입장권 종류와 가격, 사용 방법은 판매를 시작할 때 알려드릴게요.',
        'journal': '전시부터 바닷가 카페까지',
        'detail': '해 질 무렵, 우도 남쪽 해안에서 바라본 두 돔.',
        'before': '공원은 오전 9시 30분부터 오후 6시까지, 매표는 오후 5시까지예요. 관람일의 운영 시간과 전시 일정을 먼저 확인해 주세요.',
        'drawing': """<path d="M50 18v8m-17 31h34v15H33Z"/>
        <path d="M50 25c-2 8-22 9-22 21 0 6 4 10 11 11h22c7-1 11-5 11-11 0-12-20-13-22-21Z" fill="#ffe56d"/>
        <path d="M50 25c-9 12-16 18-9 32m9-32c9 12 16 18 9 32M45 72v-5a5 5 0 0 1 10 0v5M24 74q14-5 26 0t26 0"/>""",
    },
}

# In-store reference prices supplied in the shop guide. These are not meal-kit offers.
MENU = (
    ('우짬', '매콤한 빨간짬뽕', 16000),
    ('백짬', '부드러운 크림짬뽕', 17000),
    ('땡짬', '시원한 맑은짬뽕', 15000),
    ('소섬피자', '우도땅콩을 올린 피자', 15000),
)
WALK = (
    ('훈데르트바서뮤지엄', '회화와 판화부터 작가의 생애, 환경건축, 파크 이야기까지 다섯 전시관을 차례로 둘러보세요.'),
    ('우도갤러리와 산책길', '전시를 보고 밖으로 나오면 담장 너머로 색색의 돔이 보여요. 두 돔이 나란히 보이는 길에서 사진을 남겨 보세요.'),
    ('훈데르트윈즈 카페', '우도 바다와 성산일출봉이 내다보이는 자리에서 커피와 시그니처 우도넛을 즐겨 보세요.'),
)
ARROWS = """<div class="stop-arrows">
  <button type="button" data-shift="-1" aria-label="이전 사진">[[icon:arrow-left]]</button>
  <span class="stop-count" aria-live="polite" aria-atomic="true"></span>
  <button type="button" data-shift="1" aria-label="다음 사진">[[icon:arrow-right]]</button>
</div>"""


# Motifs drawn for the cover. The animated strokes also work as static ink.
SHRIMP = """<svg class="cover-doodle" viewBox="0 0 164 143" fill="none" stroke="#692515" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M34 53C7 13 92 5 81 31c-7 14-30-7-1-18 31-12 46 18 73 5M35 53Q17 32 8 40" stroke="#ffcf80" stroke-width="3"/>
  <path d="M102 108c-26-7-28 21-24 26q17 2 23-12c0 12 14 16 18 13 11-13 4-20-2-25" fill="#ff9369"/>
  <path d="M25 53 15 42 39 46C66 25 107 33 122 55c12 17 14 46-12 62l-12-11C119 69 83 74 67 86 42 106 14 85 25 53Z" fill="#ff9061"/>
  <path d="M66 35q16 11 13 43M98 39q13 17 2 41m3 6q7-12 28-10m-25 20q15-3 17 8M67 84l-3 11m12-14-3 12m11-14-2 11"/>
  <circle cx="36" cy="63" r="3" fill="#552214"/><circle cx="59" cy="58" r="3" fill="#552214"/>
  <path d="M44 68q5 8 10-2"/><path d="M29 75l6-1m26-4 6-2" stroke="#e93a19" stroke-width="6"/>
  <path d="M15 92v17m-9-8h18m116-63v12m-6-6h12" stroke="#ffe373" stroke-width="4.5"/>
</svg>"""
SPIRAL = """<svg class="cover-doodle" viewBox="0 0 160 150" fill="none" stroke-linecap="round" aria-hidden="true">
  <path d="M128 116C76 168 6 109 35 48 48 15 110 12 126 56c19 47-52 86-71 35C39 53 93 31 104 67 114 98 66 98 79 71" stroke="#ffce48" stroke-width="10"/>
  <path d="M51 138Q0 113 10 67m108-38q43 31 22 74" stroke="#ff8068" stroke-width="6"/>
  <path d="M26 14v17m-8-8h17m102 99v18m-9-9h18" stroke="#fff" stroke-width="5"/>
</svg>"""


def journal(store):
    if store == 'seomsonai':
        items = ''.join(
            f'''<div data-price="{price}"><dt><b>{name}</b><span>{blurb}</span></dt><dd>{price:,}원</dd>
               <dd class="meal-quantity" hidden>
                 <button type="button" data-by="-1" aria-label="{name} 수량 줄이기" disabled>−</button>
                 <span aria-live="polite">0</span>
                 <button type="button" data-by="1" aria-label="{name} 수량 늘리기">+</button>
               </dd></div>''' for name, blurb, price in MENU)
        return ('''<p class="meal-tip" hidden>메뉴별 수량을 선택해 예상 식사비를 계산해 보세요.</p>'''
                f'<dl class="stop-menu">{items}</dl>'
                '''<div class="meal-total" hidden>
                     <div><b>예상 식사비</b><button type="button" disabled>초기화</button></div>
                     <output aria-live="polite">0원</output>
                   </div>
                   <p class="stop-small">매장 참고 가격이며 실제 주문은 접수되지 않아요. 당일 가격은 매장에서 확인해 주세요.</p>''')
    items = ''.join(
        f'''<li><h3><span>{name}</span></h3>
            <p id="walk-{i}">{info}</p></li>''' for i, (name, info) in enumerate(WALK, 1))
    return ('''<p class="stop-hours">[[icon:clock-3]] 09:30 – 18:00 <span>매표 마감 17:00</span></p>'''
            f'<ol class="stop-walk">{items}</ol>')


def journal_art(store, photos, picture):
    guide = CONTENT[store]
    if store == 'seomsonai':
        return (f'<figure class="journal-picture">{picture("ride/"+photos[-1][0]+".webp",photos[-1][1])}'
                f'<figcaption>{escape(guide["detail"])}</figcaption></figure>')
    scenes = ''.join(
        f'<figure class="journal-picture"{"" if i==0 else " hidden"}>'
        f'{picture("ride/"+key+".webp",alt)}'
        f'<figcaption><span>0{i+1}</span> {escape(label)}</figcaption></figure>'
        for i, ((key, alt), label) in enumerate(zip(photos, guide['captions'])))
    return f'<div class="walk-scenes">{scenes}</div>'


def render(source, stop, picture):
    guide = CONTENT[stop['id']]
    photos = [stop['photos'][i] for i in guide['order']]
    address = '제주시 우도면 ' + stop['address']
    values = {
        'ID': stop['id'], 'NAME': stop['name'], 'AREA': stop['area'], 'ADDRESS': address,
        'ABOUT': guide['about'], 'PLACE': stop['place'], 'SOURCE': stop['url'],
        'GOOGLE': 'https://www.google.com/maps/search/?api=1&query=' + quote(stop['name']+' '+address),
        'JOURNAL': guide['journal'], 'BEFORE': guide['before'],
        'LOOK': guide['look'], 'BROWSE': guide['browse'], 'ITEM': guide['item'],
        'SHOP_NAME': guide['shop'], 'SHOP_NOTE': guide['notice'],
    }
    fields = {k: escape(v) for k, v in values.items()}
    slides = []
    for i, ((key, alt), caption) in enumerate(zip(photos, guide['captions'])):
        file = 'ride/' + key + '.webp'
        slides.append(f'<a href="/assets/{file}" data-caption="{escape(caption)}" '
                      f'aria-label="{escape(caption)} 사진 크게 보기">{picture(file, alt, i == 0)}</a>')
    fields.update(DRAWING=guide['drawing'], LEAD=' '.join(f'<span class="lead-line">{escape(line)}</span>' for line in guide['lead']),
                  ACCENT=SHRIMP if stop['id']=='seomsonai' else SPIRAL,
                  JOURNAL_MARK='매장 메뉴' if stop['id']=='seomsonai' else '관람 코스',
                  GUIDE=journal(stop['id']), SLIDES=''.join(slides), ARROWS=ARROWS,
                  JOURNAL_ART=journal_art(stop['id'], photos, picture))
    for key, value in fields.items():
        source = source.replace('{{' + key + '}}', value)
    return source
