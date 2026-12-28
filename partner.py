"""Static partner guides linked to the two island chapters."""
from html import escape

# In the food chapter the noodle close-up complements the bowl before the shared pizza.
CONTENT = {
    'seomsonai': {
        'order': (0, 2, 1),
        'lead': '톳 짬뽕과 소섬피자',
        'look': '메뉴 소개', 'item': '밀키트', 'shop': '섬소나이 밀키트',
        'notice': '집에서도 섬소나이의 맛을 즐기실 수 있도록 준비하고 있어요. 구성과 가격, 배송 방법은 판매를 시작할 때 안내할게요.',
        'first': '톳을 넣어 반죽한 면',
        'second': '둘이라면 소섬피자도 한 판',
        'tip': '토마토와 파인애플, 우도땅콩을 올린 소섬피자예요. 뜨끈한 짬뽕 국물 한 숟갈에 달콤하고 고소한 피자 한 조각을 곁들여 보세요.',
        'before': '하고수동해수욕장 정류장 앞에 있어요. 배를 타고 나가는 날에는 네이버 지도에서 영업시간과 마지막 주문 시간을 먼저 확인하세요.',
        'drawing': """<path d="M25 51h50c-2 14-12 22-25 22S27 65 25 51ZM40 76h20" fill="#fff9ef"/>
        <path d="M37 44c-8-9 6-10 0-17m10 17c-8-9 6-10 0-17M56 51l10-29m-3 29 8-21M40 58v2m20-2v2m-15 3q5 6 10 0"/>""",
    },
    'hundertwasser': {
        'order': (0, 1, 2),
        'lead': '두 돔 사이, 바다로 난 산책길',
        'look': '공원 둘러보기', 'item': '티켓', 'shop': '훈데르트바서파크 입장권',
        'notice': '온라인 티켓 판매를 준비하고 있어요. 입장권 종류와 가격, 사용 방법은 판매를 시작할 때 안내할게요.',
        'first': '굽이진 길을 따라 전시실로',
        'second': '해 질 녘, 두 돔에 켜지는 불빛',
        'tip': '우도에서 하룻밤 머문다면 낮에 걸었던 길을 해 질 무렵 다시 바라보세요. 하늘이 보랏빛으로 물들면 파란 돔과 금빛 돔의 윤곽이 또렷해져요.',
        'before': '관람일의 개관 시간과 입장 마감 시간을 확인해 주세요. 전시실을 둘러본 뒤 바닷가 산책길을 걸을 시간도 남겨 두세요.',
        'drawing': """<path d="M50 18v8m-17 31h34v15H33Z"/>
        <path d="M50 25c-2 8-22 9-22 21 0 6 4 10 11 11h22c7-1 11-5 11-11 0-12-20-13-22-21Z" fill="#ffe56d"/>
        <path d="M50 25c-9 12-16 18-9 32m9-32c9 12 16 18 9 32M45 72v-5a5 5 0 0 1 10 0v5M24 74q14-5 26 0t26 0"/>""",
    },
}


def render(source, stop, picture):
    guide = CONTENT[stop['id']]
    hero, left, right = [stop['photos'][i] for i in guide['order']]
    values = {
        'ID': stop['id'], 'NAME': stop['name'], 'LEAD': guide['lead'], 'AREA': stop['area'],
        'ABOUT': stop['about'], 'ADDRESS': '제주시 우도면 ' + stop['address'],
        'PLACE': stop['place'], 'SOURCE': stop['url'], 'DETAIL': stop['detail'],
        'FIRST': guide['first'], 'SECOND': guide['second'],
        'TIP': guide['tip'], 'BEFORE': guide['before'],
        'LOOK': guide['look'], 'ITEM': guide['item'], 'SHOP_NAME': guide['shop'], 'SHOP_NOTE': guide['notice'],
    }
    fields = {k: escape(v) for k, v in values.items()}
    fields.update(DRAWING=guide['drawing'], HERO=picture('ride/' + hero[0] + '.webp', hero[1], True),
                  PHOTO_A=picture('ride/' + left[0] + '.webp', left[1]),
                  PHOTO_B=picture('ride/' + right[0] + '.webp', right[1]))
    for key, value in fields.items():
        source = source.replace('{{' + key + '}}', value)
    return source
