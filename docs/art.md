# 2027 근하신년의 자개 설경

![작성 화면](screens/write.jpg)

겨울 아침의 해와 호수 사이에 얇은 자개 산과 구름을 여러 겹 세웠다. 한옥과 소나무도 얇은 단면을 겹쳐 구성했다. 가까운 매화 가지와 까치, 봉투와 서안은 입체 모형이다. [메신저 공유용 사진](../public/art/post.jpg)은 보내는 사람과 받는 사람의 이름, 편지 내용이 드러나지 않게 ‘근하신년’으로 촬영했다.

## 겨울 풍경과 나전 문양

나전 공예 사진에서 부채꼴 솔잎과 구름, 청록과 분홍빛 자개 결을 참고했다. 능선에 새긴 선과 물가의 구도는 [일월오봉도 나전 쟁반](https://www.letao.com.hk/yahoojp/auctions/item.php?aID=p1164976361)과 [산수문 나전상](https://2022.koreanart21.com/column/history/view?id=4710&page=1)도 살펴봤다. 참고 사진은 앱에 포함하지 않는다.

- [네 겹의 능선](../src/scene/ranges.ts)은 카메라에서 가까울수록 짙은 청록빛을 띤다. 봉우리마다 흰 자개로 눈을 얹고 그 아래 푸른 은빛 그늘을 냈다. 옻칠 선이 능선을 따라 굽어지다가 가늘게 끝난다.
- [자개 구름](../src/scene/clouds.ts)은 곡선으로 그린 몸체와 꼬리를 나눠 오리고 금테를 둘렀다. [자개 결](../src/scene/shell.ts)은 조각에 고정하고 빛깔은 보는 각도에 따라 바뀌게 했다.
- [해 양옆의 구름](../src/scene/landscape.ts)은 가느다란 금선을 길게 뻗은 뒤 둥글게 접고, 굽이 안쪽에 짧은 반원을 덧댔다. 긴 구름과 짧은 구름을 서로 다른 거리에 두어 풍경을 움직일 때 조금씩 어긋나게 했다.
- [물가](../src/scene/bank.ts)에는 눈에 덮인 둔덕과 솔잎을 부채꼴로 펼친 소나무를 배치했다. [쌓인 눈](../src/scene/snow.ts)은 가지와 기와의 굴곡에 맞춰 가장자리로 갈수록 얇아진다.

## 서안과 편지꽂이

조선시대에는 편지를 인편에 맡기거나 전달을 전담할 사람을 보내기도 했다. [조선시대 한글 편지의 전달 양상 고찰](https://www.kci.go.kr/kciportal/landing/article.kci?arti_id=ART002303228)에서 여러 전달 방식을 살펴봤다.

![까치가 편지를 내려놓은 서안](screens/desk.jpg)

국립중앙박물관의 [서안](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=2194&schM=view&searchId=search)에서 낮은 책상의 비례, 서랍 앞면의 국화 장식과 고리 손잡이를 참고했다. 까치가 편지를 이곳에 내려놓는 장면과 봉투를 세우는 홈은 이번 연하장을 위해 상상한 부분이다.

[고비](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=882&schM=view&searchId=search)는 편지와 두루마리를 끼워 두던 벽걸이 가구다. [받은 편지](screens/received.webp)에서는 위아래로 나뉜 칸에 봉투를 꽂고, 앞쪽 가로대에 난간과 서안에 쓰인 매화 무늬를 반복했다.

## 모델링 전후 비교

같은 수신 링크를 390 × 844 브라우저 화면에서 열었다. 비행 중에는 날갯짓의 시점이 다르다.

| 이전 | 현재 |
| --- | --- |
| ![이전 까치](screens/before/arrival.webp) | ![현재 까치와 매화 난간](screens/arrival.webp) |
| ![이전 날갯짓](screens/before/flight.webp) | ![현재 날갯짓](screens/flight.webp) |
| ![이전 마루](screens/before/delivery.webp) | ![현재 매듭과 서안](screens/delivery.webp) |

[이전 작성 화면](screens/before/write.jpg) · [현재 작성 화면](screens/write.jpg) · [배경 세부 모습](screens/scenery.jpg)

## 장면 구성

- [까치](../src/scene/bird.ts)는 가슴과 목에서 머리까지 이어지는 하나의 곡면을 두 개의 뼈로 움직인다. 눈과 위아래 부리, 봉투를 물고 있는 지점이 고개와 함께 움직인다.
- [깃털](../src/scene/plumage.ts)은 양 날개에 50장씩, 꼬리에 10장을 배치했다. 깃대와 양쪽 깃판의 높이를 달리하고 날개가 펼쳐지면 안쪽의 연한 깃이 드러난다.
- [매화](../src/scene/blossom.ts)는 꽃술과 봉오리, 잎맥과 금테를 따로 만든다. 난간과 한지 모서리에도 같은 문양을 쓴다.
- [난간과 마루](../src/scene/veranda.ts)를 한 그룹으로 묶어 [봉투가 열리는 동안](screens/opening.webp)에도 두 부재가 맞닿게 했다. 카메라가 움직일 때 난간의 긴 모서리를 화면의 가로축에 맞추고 시야에 따라 난간의 칸 수를 조절한다.
- [붉은 매듭](../src/scene/knot.ts)은 서로 교차하는 두 겹의 끈과 중앙 자개 장식으로 구성한다. [서안](../src/scene/desk.ts) 위에 봉투가 닿으면 그림자가 진해지고 매듭을 풀 때는 봉투 아랫면이 홈 안에서 회전한다.
- [landscape.ts](../src/scene/landscape.ts)는 일출과 물결, 능선과 구름, 매화 가지를 한 장면에 두고 서로 다른 거리에서 잔눈이 내리게 한다.
- [pavilion.ts](../src/scene/pavilion.ts)는 창호, 기둥, 눈 덮인 처마와 기와, 돌과 소나무를 서로 다른 깊이의 얇은 자개 조각으로 표현한다. 먼 물가와 가까운 한옥에 같은 부채꼴 솔잎 무늬를 쓴다.
- [finish.ts](../src/scene/finish.ts)는 물체 표면 좌표에 자개 결을 새긴다. 시선과 표면이 이루는 각에 따라 색이 달라진다. 움직이지 않는 부분은 재질별로 합쳐 그린다.
- [lettering.ts](../src/scene/lettering.ts)는 제목과 연도 윤곽을 입체로 만들고 옆에 [붉은 양 낙관](../src/ram.svg)을 새긴다. 열어 본 연하장의 서명과 브라우저 아이콘에도 같은 양을 쓴다.
- [paper.ts](../src/scene/paper.ts)는 한지 두 장을 접는 선에서 연결한다. 처음에는 한지와 금테, 자개 매화, 본문 줄과 단추가 한 덩어리로 올라온다. 글을 입력하거나 읽을 때는 한지 위에 브라우저의 텍스트와 입력란을 맞춘다. 두 단추의 금테는 1px로 고정하고 마우스를 올리면 표면의 색만 바꾼다.
- [편지가 펼쳐질 때](screens/unfolding.webp)는 [읽기 화면](screens/preview.webp)과 같은 글을 접힌 선 위아래로 나누어 각 면에 맞춘다. 한지가 다 펴지면 서체와 줄바꿈이 그대로 이어진다. 한지 아래의 그림자는 단추에 닿기 전에 끝난다.
- [Scene.tsx](../src/scene/Scene.tsx)는 카메라와 까치, 봉투, 종이의 위치를 한 장면에서 조정한다. 좁은 화면에서는 카메라를 기울여 편지지 위로 풍경을 보여 준다.

## 글꼴

‘근하신년’은 국립한글박물관의 [덕온공주체](https://hanfont.hangeul.go.kr/relaxfont/font/deokon.do)로 썼다. 네 글자의 윤곽을 따라 옻칠 면과 금빛 옆면을 입체로 만들었다. 편지 제목과 운세 제목은 [눈누에 안내된 웹폰트](https://noonnu.cc/font_page/885)를 불러온다. 편지와 운세 본문은 [마루 부리](https://noonnu.cc/font_page/487)로 썼다. [저장하는 운세](screens/fortune-card.png)도 같은 두 글꼴을 쓴다.

Google Fonts의 [나눔손글씨 붓](https://github.com/google/fonts/tree/main/ofl/nanumbrushscript)과 [나눔명조 Bold](https://github.com/google/fonts/tree/main/ofl/nanummyeongjo)를 시제품 문구에 맞게 일부 글자만 추려 PlumBrush와 PlumSerif로 이름을 바꿨다. 사용자 이름에 포함된 다른 글자는 기기 글꼴로 보완한다. OFL과 원 저작권 표기는 `public/fonts`에 포함했다.

