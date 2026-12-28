"""Build each store from its own photos, on-site visitor guide and local menu."""
from html import escape
from urllib.parse import quote

CONTENT = {
    'seomsonai': {
        'order': (0, 2, 1),
        'captions': ('톳을 넣어 반죽한 면과 새우, 홍합, 전복', '매콤한 국물에 해물을 담은 우짬', '여럿이 나누기 좋은 소섬피자와 짬뽕'),
        'lead': ('하고수동 바다 앞,', '톳 해물짬뽕'),
        'about': '톳을 넣고 반죽한 면에 새우와 홍합을 듬뿍 올려요. 매콤한 우짬 옆에 우도땅콩을 올린 소섬피자 한 판은 어때요?',
        'look': '메뉴 소개', 'browse': '메뉴와 가격', 'item': '밀키트', 'shop': '섬소나이 밀키트',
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
        'lead': ('두 돔 사이로', '굽이치는 산책길'),
        'about': '오스트리아 예술가 훈데르트바서의 그림 속 곡선을 따라 걸어 보세요. 파란 돔과 금빛 돔 사이, 나무 곁으로 담장이 휘어져요.',
        'look': '공원 둘러보기', 'browse': '관람 코스', 'item': '티켓', 'shop': '훈데르트바서파크 입장권',
        'notice': '온라인 티켓 판매를 준비하고 있어요. 입장권 종류와 가격, 사용 방법은 판매를 시작할 때 알려드릴게요.',
        'journal': '전시에서 바닷가 카페까지',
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


def journal(store):
    if store == 'seomsonai':
        items = ''.join(
            f'<div><dt><b>{name}</b><span>{blurb}</span></dt><dd>{price:,}원</dd></div>'
            for name, blurb, price in MENU
        )
        return (f'<dl class="stop-menu">{items}</dl>'
                '<p class="stop-small">매장 참고 가격이에요. 당일 메뉴와 가격은 매장에서 확인해 주세요.</p>')
    items = ''.join(f'<li><h3>{name}</h3><p>{info}</p></li>' for name, info in WALK)
    return ('<p class="stop-hours">[[icon:clock-3]] 09:30 – 18:00 <span>매표 마감 17:00</span></p>'
            f'<ol class="stop-walk">{items}</ol>')


def render(source, stop, picture):
    guide = CONTENT[stop['id']]
    photos = [stop['photos'][i] for i in guide['order']]
    address = '제주시 우도면 ' + stop['address']
    values = {
        'ID': stop['id'], 'NAME': stop['name'], 'AREA': stop['area'], 'ADDRESS': address,
        'ABOUT': guide['about'], 'PLACE': stop['place'], 'SOURCE': stop['url'],
        'GOOGLE': 'https://www.google.com/maps/search/?api=1&query=' + quote(stop['name']+' '+address),
        'JOURNAL': guide['journal'], 'DETAIL_CAPTION': guide['detail'], 'BEFORE': guide['before'],
        'LOOK': guide['look'], 'BROWSE': guide['browse'], 'ITEM': guide['item'],
        'SHOP_NAME': guide['shop'], 'SHOP_NOTE': guide['notice'],
    }
    fields = {k: escape(v) for k, v in values.items()}
    slides = []
    for i, ((key, alt), caption) in enumerate(zip(photos, guide['captions'])):
        file = 'ride/' + key + '.webp'
        slides.append(f'<a href="/assets/{file}" data-caption="{escape(caption)}" '
                      f'aria-label="{escape(caption)} 사진 크게 보기">{picture(file, alt, i == 0)}</a>')
    fields.update(DRAWING=guide['drawing'], LEAD='<br> '.join(map(escape, guide['lead'])),
                  GUIDE=journal(stop['id']), SLIDES=''.join(slides), ARROWS=ARROWS,
                  DETAIL_PHOTO=picture('ride/' + photos[-1][0] + '.webp', photos[-1][1]))
    for key, value in fields.items():
        source = source.replace('{{' + key + '}}', value)
    return source
