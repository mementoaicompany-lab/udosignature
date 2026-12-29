"""Build each store from its own photos, on-site visitor guide and local menu."""
from html import escape
from urllib.parse import quote

CONTENT = {
    'seomsonai': {
        'order': (0, 2, 1),
        'captions': ('톳을 넣어 반죽한 면과 새우, 홍합, 전복', '매콤한 국물에 해물을 담은 우짬', '여럿이 나누기 좋은 소섬피자와 짬뽕'),
        'lead': ('바다를 담은', '톳 해물짬뽕'),
        'about': '톳을 넣고 반죽한 면에 새우와 홍합을 듬뿍 올려요. 매콤한 우짬 옆에 우도땅콩을 올린 소섬피자 한 판은 어때요?',
        'look': '매장 메뉴', 'browse': '메뉴와 식사비', 'item': '밀키트', 'shop': '섬소나이 밀키트',
        'notice': '매장 메뉴로 미리 꾸민 밀키트 예시예요. 좋아하는 맛을 담아 보세요. 출시할 맛과 구성, 가격은 아직 정해지지 않았어요.',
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
        'look': '관람 코스', 'browse': '관람 코스', 'item': '티켓', 'shop': '훈데르트바서파크 입장권',
        'notice': '방문 날짜는 천천히 정하세요. 유효기간 안에 원하는 날 쓸 수 있는 티켓을 준비하고 있어요.',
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


# Drawn in bowl coordinates so the chopsticks stay aligned across breakpoints.
def noodle_art():
    noodles = ''.join(
        f'<path class="som-strand" d="M{x} {y} C{x-5} 157 {x+30} 189 {x+7} 250 Q{x-4} 273 {x+18} {end}" stroke="{tone}" />'
        for x,y,end,tone in (
            (201,122,265,'#ffc14c'),(218,119,274,'#ffe599'),(235,117,282,'#ffae30'),
            (252,113,260,'#ffe495'),(269,111,266,'#ffb840'),(286,108,274,'#ffe9a0')
        ))
    drawing = '''
      <svg class="som-lift" viewBox="0 0 600 300" fill="none" aria-hidden="true" stroke-linecap="round">
        <g class="som-glints" stroke="#fff6bc" stroke-width="6">
          <path d="M99 181l-21-11m42-10-16-24m58 13-4-19"/>
          <path d="M404 144v37m-17-18h34m26-45v18m-9-9h18"/>
        </g>
        <g class="som-sticks">
          <path d="M157 130L564 43" stroke="#341a1a" stroke-width="16"/>
          <path d="M159 128L563 42" stroke="#784534" stroke-width="7"/>
          <path d="M160 138L579 75" stroke="#361819" stroke-width="18"/>
          <path d="M160 135L579 72" stroke="#a45530" stroke-width="7"/>
          <path d="M494 51l3 13m13-16 3 13m-7 18 2 14m14-16 2 13" stroke="#ffddb0" stroke-width="5"/>
        </g>
        <g stroke-width="15">''' + noodles + '''</g>
      </svg>
      <svg class="som-fire" viewBox="0 0 100 110" fill="none" aria-hidden="true">
        <path d="M13 95C-20 55 64 40 22 8M49 90C18 52 93 45 62 15M80 98C64 68 102 58 88 32" stroke="#fff6dc" stroke-width="7" stroke-linecap="round"/>
      </svg>
      <svg class="som-orbit" viewBox="0 0 500 500" fill="none" aria-hidden="true">
        <circle cx="250" cy="250" r="246" stroke="#ffdf84" stroke-width="3" stroke-dasharray="1 12" stroke-linecap="round"/>
      </svg>'''
    swash = '''<svg class="som-swell" viewBox="0 0 1440 54" fill="none" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12Q180-10 360 18T720 18T1080 18T1440 18V54H0Z" fill="#fff1d6"/>
        <path d="M0 18Q180-4 360 24T720 24T1080 24T1440 24V54H0Z" fill="#fff"/>
    </svg>'''
    return swash, drawing


def park_art():
    """Draw the facade as a continuous line and a band of hand-set tiles."""
    scenery = """<svg aria-hidden="true" class="park-frieze" viewBox="0 0 1440 86" fill="none" preserveAspectRatio="none">
      <path d="M-8 66C155 114 303 10 487 60S840 3 1010 49S1304 81 1448 9V96H-8Z" fill="#fff"/>
      <path d="M-8 40C155 88 303 -16 487 34S840 -23 1010 23S1304 55 1448 -17" stroke="var(--sun)" stroke-width="4"/>
      <path d="M-8 54C155 102 303 -2 487 48S840 -9 1010 37S1304 69 1448 -3" stroke="var(--coral)" stroke-width="14" stroke-dasharray="19 3 8 3 30 4"/>
    </svg>"""
    detail = """<button type="button" class="park-lens" aria-expanded="false" aria-controls="park-observation" hidden>
       <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"><path d="M3 12h18M12 3v18"/></svg>
       <span></span>
     </button>
     <div class="park-observation" id="park-observation" role="status" hidden><h2></h2><p></p></div>
     <svg class="park-window" aria-hidden="true" viewBox="0 0 700 500" fill="none" preserveAspectRatio="none">
       <defs>
         <clipPath id="park-arch" clipPathUnits="objectBoundingBox">
           <path transform="scale(0.00142857,0.002)" d="M31 500C30 447 24 218 61 151C116 64 215 36 314 39S531 80 609 48Q656 31 700 38V500Z"/>
         </clipPath>
       </defs>
       <path pathLength="1" d="M8 497C8 435 1 204 39 136C94 42 209 13 315 15S527 56 601 27Q648 8 700 16" stroke="var(--sun)" stroke-width="4"/>
       <path pathLength="1" d="M21 501C20 442 15 212 51 144C106 54 213 27 314 29S531 70 605 39Q654 21 700 28" stroke="var(--coral)" stroke-width="6"/>
     </svg>"""
    return scenery, detail


# Three original prints mark the itinerary. The active colour follows the
# landmark, while the caption next to it describes the actual photograph.
PARK_PATH = """<svg viewBox="0 0 408 105" class="walk-line" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path class="walk-trail" d="M47 81C102 125 146 52 202 81S315 111 360 81" stroke-width="3" stroke-dasharray="1 9"/>
  <g class="walk-tower">
    <path d="M29 45H65V78H29Z" fill="#fed760"/>
    <path d="M46 8V3M46 8C40 23 17 22 17 35Q17 47 32 47H60Q77 47 77 35C77 21 53 22 46 8Z" fill="#8fd2fc"/>
    <path d="M46 8Q26 35 39 47M46 8Q66 35 53 47M40 77V63A7 7 0 0 1 54 63V77M25 78H70"/>
  </g>
  <g class="walk-garden">
    <path d="M180 74V44Q190 35 204 43T230 41V75Z" fill="#ff946d"/>
    <path d="M176 75V46M158 56C155 48 165 25 178 14C182 28 203 60 176 60Q160 60 158 56Z" fill="#ace6ac"/>
    <path d="M194 53h7v8h-7zM211 55h10v9h-10z" fill="#fff"/>
    <path d="M158 78Q182 70 200 76T243 77" />
  </g>
  <g class="walk-cafe">
    <path d="M331 44H378Q377 65 369 70H344Q334 66 331 44Z" fill="#ffd85e"/>
    <path d="M378 47C400 39 394 65 376 63M329 75Q354 80 382 75M346 35C351 29 337 24 344 17M358 34C367 27 350 23 358 10M371 34C376 29 363 24 370 17"/>
  </g>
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
        return ('''<p class="meal-tip" hidden>매장에서 드실 메뉴의 예상 식사비예요. 밀키트 장바구니와 따로 계산해요.</p>'''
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
            f'{PARK_PATH}<ol class="stop-walk">{items}</ol>')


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


BAG = """<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M5 7h14l1.5 13H3.5L5 7Zm3 2V6a4 4 0 0 1 8 0v3"/></svg>"""

# All choices are illustrative and independent of the on-site MENU prices.
# There are no live offers or prices for cart lines. Dates are never assigned
# at cart time. Only a future issued pass could have a confirmed expiration.
PREVIEW = {
    'seomsonai': {
        'unit': '개',
        'items': (('red', '우짬 밀키트', '매콤한 빨간 국물'),
                  ('cream', '백짬 밀키트', '부드러운 크림 국물'),
                  ('clear', '땡짬 밀키트', '시원하고 맑은 국물')),
        'note': '택배 배송을 준비하고 있어요. 지금은 장바구니에만 담을 수 있어요.',
        'delivery': '택배 배송 안내',
        'terms': (('상품 구성·가격', '미정'), ('배송비·출고일', '판매 시작 전 안내')),
        'zones': (('일반 지역', '택배로 보내 드릴 예정이에요. 상품별 보관 방법은 판매 전에 안내할게요.'),
                  ('제주·도서산간', '제주·도서산간은 배송 가능 지역과 추가 운임이 아직 정해지지 않았어요.')),
    },
    'hundertwasser': {
        'unit': '장',
        'items': (('admission', '파크 입장권', '방문일 미지정'),),
        'note': '장바구니에 담아도 입장권은 발급되지 않아요.',
        'delivery': '티켓 이용 안내',
        'terms': (('티켓 가격', '미정'), ('방문일', '날짜 지정 없이 사용 예정'),
                  ('유효기간', '구매일 기준 · 기간 미정'),
                  ('미사용 티켓', '환불 예정 · 세부 조건 미정')),
    },
}


def pouch():
    """Original concept packaging. The ink and broth change with the flavour."""
    return """<svg aria-hidden="true" class="kit-pouch" viewBox="0 0 192 180" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="97" cy="162" rx="72" ry="7" fill="#4d230f" opacity=".12"/>
      <g stroke="var(--ink)" stroke-width="2.5">
        <path d="M44 13H148L145 43L155 153Q96 170 37 153L47 43Z" fill="var(--packet)"/>
        <path d="M45 23H147M47 32H145M39 144Q98 157 153 144"/>
        <path d="M55 52Q96 43 137 52L143 132Q96 142 49 132Z" fill="#fffcdf"/>
        <path d="M72 95C87 80 105 88 114 83L132 100H65Z" fill="var(--broth)"/>
        <path d="M67 98L78 82L83 93L92 81L106 95L121 83L128 98" stroke="#ffbf38" stroke-width="4"/>
        <path d="M97 98L116 60M108 98L128 62"/>
        <path d="M60 97H132Q128 125 96 125T60 97Z" fill="var(--packet)"/>
        <path d="M85 106V108M107 106V108M92 112Q96 117 100 112M78 75C83 69 71 66 77 60M90 75C95 69 83 66 89 60"/>
        <path d="M26 72v16m-8-8h16m129 18v22m-11-11h22" stroke="var(--broth)" stroke-width="4"/>
      </g>
    </svg>"""


def shelf(store, photos, picture):
    shop = PREVIEW[store]
    products, lines = [], []
    for code, name, detail in shop['items']:
        add = f'''<button type="button" class="shelf-add" data-add="{code}" hidden
          aria-label="{name} 장바구니 담기" aria-haspopup="dialog" aria-controls="basket">{BAG} 장바구니 담기</button>'''
        if store == 'seomsonai':
            products.append(f'''<li class="kit-card taste-{code}">
              <div class="kit-ink">{pouch()}</div>
              <div><h3>{name}</h3><p>{detail}</p>{add}</div>
            </li>''')
        else:
            photo = picture('ride/'+photos[-1][0]+'.webp', photos[-1][1])
            products.append(f'''<li class="park-pass">
              <div class="pass-picture">{photo}<span>{detail}</span></div>
              <div class="pass-notice">
                <h3>{name}</h3>
                <p>구매일 기준으로 사용 기한을 정하고, 쓰지 않은 티켓은 환불해 드릴 예정이에요.</p>
                <p>가격과 유효기간, 환불 조건은 판매 전에 안내할게요.</p>
                {add}
              </div>
            </li>''')
        lines.append(f'''<li data-sku="{code}" hidden>
          <div class="basket-label"><strong>{name}</strong>
            <button type="button" data-remove aria-label="{name} 삭제">삭제</button>
          </div>
          <div class="basket-edit">
            <span>{detail}</span>
            <div role="group" aria-label="{name} 수량">
              <button type="button" data-minus aria-label="{name} 수량 줄이기">−</button>
              <b data-quantity></b>
              <button type="button" data-plus aria-label="{name} 수량 늘리기">+</button>
            </div>
          </div>
        </li>''')
    delivery = ''
    if 'zones' in shop:
        buttons = ''.join(
            f'<button type="button" aria-pressed="{str(index == 0).lower()}" '
            f'data-note="{escape(note)}">{escape(name)}</button>'
            for index, (name, note) in enumerate(shop['zones']))
        delivery = (f'<div class="parcel-options" role="group" aria-label="배송 지역 미리보기">{buttons}</div>'
                    f'<p class="parcel-note" aria-live="polite">{escape(shop["zones"][0][1])}</p>')
    return {
        'PARCEL': delivery,
        'BAG': BAG, 'UNIT': shop['unit'], 'DELIVERY': shop['delivery'], 'SHELF_NOTE': shop['note'],
        'PRODUCTS': '<ul class="shelf-items">' + ''.join(products) + '</ul>',
        'LINES': ''.join(lines),
        'TERMS': ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in shop['terms']),
    }


def render(source, stop, picture):
    guide = CONTENT[stop['id']]
    photos = [stop['photos'][i] for i in guide['order']]
    address = '제주시 우도면 ' + stop['address']
    values = {
        'ID': stop['id'], 'NAME': stop['name'], 'AREA': stop['area'], 'ADDRESS': address,
        'ABOUT': guide['about'], 'PLACE': stop['place'], 'SOURCE': stop['url'],
        'GOOGLE': 'https://www.google.com/maps/search/?api=1&query=' + quote(stop['name']+' '+address),
        'JOURNAL': guide['journal'], 'BEFORE': guide['before'],
        'BROWSE': guide['browse'], 'ITEM': guide['item'],
        'SHOP_NAME': guide['shop'], 'SHOP_NOTE': guide['notice'],
    }
    fields = {k: escape(v) for k, v in values.items()}
    slides = []
    for i, ((key, alt), caption) in enumerate(zip(photos, guide['captions'])):
        file = 'ride/' + key + '.webp'
        slides.append(f'<a href="/assets/{file}" data-caption="{escape(caption)}" '
                      f'aria-label="{escape(caption)} 사진 크게 보기">{picture(file, alt, i == 0)}</a>')
    lead, label = guide['look'].split()
    fields['LOOK'] = f'<span>{escape(lead)}</span> {escape(label)}'
    fields.update(shelf(stop['id'], photos, picture))
    fields['SCENERY'], fields['ART'] = noodle_art() if stop['id']=='seomsonai' else park_art()
    fields.update(DRAWING=guide['drawing'], LEAD=' '.join(f'<span class="lead-line">{escape(line)}</span>' for line in guide['lead']),
                  ACCENT=SHRIMP if stop['id']=='seomsonai' else SPIRAL,
                  JOURNAL_MARK='매장 메뉴' if stop['id']=='seomsonai' else '관람 코스',
                  GUIDE=journal(stop['id']), SLIDES=''.join(slides), ARROWS=ARROWS,
                  JOURNAL_ART=journal_art(stop['id'], photos, picture))
    for key, value in fields.items():
        source = source.replace('{{' + key + '}}', value)
    return source
