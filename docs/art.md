# 2027 근하신년의 겨울 아침과 한지 연하장

![작성 화면](screens/write.jpg)

한지의 흰 여백을 살려 해와 물가 사이에 농담이 다른 능선을 겹치고 민화의 구름을 띄웠다. 한옥과 소나무도 얇은 단면을 겹쳐 구성했다. 가까운 매화 가지와 까치, 봉투와 서안은 입체 모형이다. [메신저 공유용 사진](../public/art/post.jpg)은 보내는 사람과 받는 사람의 이름, 편지 내용이 드러나지 않게 ‘근하신년’으로 촬영했다.

## 겨울 풍경과 나전 문양

나전 공예 사진에서 부채꼴 솔잎과 구름, 검은 옻칠 위로 빛나는 자개 결을 참고했다. 능선에 새긴 선과 물가의 구도는 [일월오봉도 나전 쟁반](https://www.letao.com.hk/yahoojp/auctions/item.php?aID=p1164976361)과 [산수문 나전상](https://2022.koreanart21.com/column/history/view?id=4710&page=1)도 살펴봤다. 참고 사진은 앱에 포함하지 않는다.

- [네 겹의 능선](../src/scene/ranges.ts)은 가까울수록 먹빛이 짙다. [한지 결](../src/scene/wash.ts)을 함께 쓰면서 봉우리마다 눈이 덮인 폭과 물감이 번진 모양을 달리했다.
- [구름](../src/scene/clouds.ts)은 옅은 회청색으로 채운 뒤 둥글게 말린 가장자리와 길게 뻗은 꼬리에 먹선을 그었다.
- [해와 호수](../src/scene/landscape.ts)에는 옅은 주홍빛을 남겼다. 해 가장자리에는 물감이 고인 흔적을 내고 물결은 간격을 두고 가로로 그었다.
- [물가](../src/scene/bank.ts)에는 눈에 덮인 둔덕과 솔잎을 부채꼴로 펼친 소나무를 배치했다. [쌓인 눈](../src/scene/snow.ts)은 가지와 기와의 굴곡에 맞춰 가장자리로 갈수록 얇아진다.

## 서안과 편지꽂이

조선시대에는 편지를 인편에 맡기거나 전달을 전담할 사람을 보내기도 했다. [조선시대 한글 편지의 전달 양상 고찰](https://www.kci.go.kr/kciportal/landing/article.kci?arti_id=ART002303228)에서 여러 전달 방식을 살펴봤다.

![까치가 편지를 내려놓은 서안](screens/desk.jpg)

국립중앙박물관의 [서안](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=2194&schM=view&searchId=search)에서 낮은 책상의 비례, 서랍 앞면의 국화 장식과 고리 손잡이를 참고했다. 까치가 편지를 이곳에 내려놓는 장면과 봉투를 세우는 홈은 이번 연하장을 위해 상상한 부분이다.

[고비](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=882&schM=view&searchId=search)는 편지와 두루마리를 끼워 두던 벽걸이 가구다. [받은 편지](screens/received.webp)에서는 위아래로 나뉜 칸에 봉투를 꽂고, 앞쪽 가로대에 난간과 서안에 쓰인 매화 무늬를 반복했다.

## 모델링 전후 비교

같은 수신 링크를 390 × 844 브라우저 화면에서 열었다. 비행 중에는 날갯짓의 시점이 다르다. [대전에서 찍은 까치의 옆모습](https://commons.wikimedia.org/wiki/File:Korean_magpie_in_Daejeon_%28side_profile%29.jpg)과 [한라산의 까치](https://commons.wikimedia.org/wiki/File:Pica_serica,_Halla,_Korea.jpg)를 참고해 검은 가슴과 흰 배의 경계, 어깨의 흰 깃, 긴 꼬리의 각도를 다듬었다.

| 이전 | 현재 |
| --- | --- |
| ![이전 까치](screens/before/arrival.webp) | ![현재 까치와 매화 난간](screens/arrival.webp) |
| ![이전 날갯짓](screens/before/flight.webp) | ![현재 날갯짓](screens/flight.webp) |
| ![이전 마루](screens/before/delivery.webp) | ![현재 매듭과 서안](screens/delivery.webp) |

[이전 작성 화면](screens/before/write.jpg) · [현재 작성 화면](screens/write.jpg) · [초기 풍경 보기 화면](screens/scenery.jpg)

## 장면 구성

[붓결을 그리는 셰이더](../src/scene/brush.ts)는 모형이 움직이기 전의 표면 좌표에 먹의 번짐과 한지 결을 입힌다. 까치가 날개를 펴도 붓결이 깃털을 따라 움직인다. 카메라에서 비스듬히 보이는 면에는 먹을 더 모으고, 붓에 남은 물기와 누르는 힘에 따라 선의 굵기와 농도를 달리했다. 가지의 갈라지는 붓끝은 가느다란 면을 따로 붙여 표현했다.

- [까치](../src/scene/bird.ts)는 가슴과 목에서 머리까지 이어지는 하나의 곡면을 두 개의 뼈로 움직인다. 머리 양쪽에 눈자리를 얕게 파고 그 곡면에 홍채와 반사광을 표현했다. 눈을 깜빡이면 위아래 눈꺼풀이 동공을 덮는다. 봉투와 복주머니의 끈은 위아래 부리가 맞닿는 끝에 매달린다.
- [깃털](../src/scene/plumage.ts)은 양 날개에 50장씩, 꼬리에 10장을 배치했다. 날개를 접으면 어깨의 흰 깃과 푸른 날개깃이 길게 포개지고, 펼치면 바깥 날개깃 안쪽의 흰 무늬가 드러난다. 가장 긴 가운데 꼬리깃 한 쌍은 착지할 때 눈 쌓인 난간 위로 들어 올린다.
- [매화](../src/scene/blossom.ts)는 가지에 핀 꽃과 가구에 새긴 꽃의 모양을 공유한다. 가지의 꽃봉오리에는 붉은빛을 살리고, 난간과 서안의 꽃잎과 꽃술, 봉오리, 잎맥은 모두 자개의 명암으로 구분한다. 꽃 사이로 검은 옻칠 면이 드러나도록 여백을 두었다.
- [난간과 마루](../src/scene/veranda.ts)를 한 그룹으로 묶어 [봉투가 열리는 동안](screens/opening.webp)에도 두 부재가 맞닿게 했다. 카메라가 움직일 때 난간의 긴 모서리를 화면의 가로축에 맞추고 시야에 따라 난간의 칸 수를 조절한다.
- [붉은 매듭](../src/scene/knot.ts)은 서로 교차하는 두 겹의 끈과 중앙 자개 장식으로 구성한다. [서안](../src/scene/desk.ts) 위에 봉투가 닿으면 그림자가 진해지고 매듭을 풀 때는 봉투 아랫면이 홈 안에서 회전한다.
- [landscape.ts](../src/scene/landscape.ts)는 일출과 물결, 능선과 구름, 매화 가지를 한 장면에 두고 서로 다른 거리에서 잔눈이 내리게 한다.
- [pavilion.ts](../src/scene/pavilion.ts)는 창호, 기둥, 눈 덮인 처마와 기와, 돌과 소나무를 서로 다른 깊이에 놓인 얇은 부조로 표현한다. 먼 물가와 가까운 한옥에 같은 부채꼴 솔잎 무늬를 쓴다.
- [finish.ts](../src/scene/finish.ts)는 옻칠과 자개에 아침 햇빛의 밝기만 반영한다. 은백색 자개 결에는 보는 각도에 따라 청록빛과 푸른빛이 비친다. 받은 편지함에도 같은 빛깔의 [매화 문양](../src/plum-inlay.svg)을 쓴다.
- [lettering.ts](../src/scene/lettering.ts)는 제목과 연도 윤곽을 입체로 만들고 옆에 [붉은 양 낙관](../src/ram.svg)을 새긴다. 열어 본 연하장의 서명과 브라우저 아이콘에도 같은 양을 쓴다.
- [paper.ts](../src/scene/paper.ts)는 한지 두 장을 접는 선에서 연결한다. 종이의 두 면이 하나의 좌표계를 공유해 펼치는 중에도 닥섬유와 그림이 이어진다. 단추와 본문 줄도 한지와 함께 올라온다. 글을 입력하거나 읽을 때는 한지 위에 브라우저의 텍스트와 입력란을 맞춘다. 두 단추의 금테는 1px로 고정하고 마우스를 올리면 표면의 색만 바꾼다.
- [편지가 펼쳐질 때](screens/unfolding.webp)는 [읽기 화면](screens/preview.webp)과 같은 글을 접힌 선 위아래로 나누어 각 면에 맞춘다. 한지가 다 펴지면 서체와 줄바꿈이 그대로 이어진다. 한지 아래의 그림자는 단추에 닿기 전에 끝난다.
- [Scene.tsx](../src/scene/Scene.tsx)는 카메라와 까치, 봉투, 종이의 위치를 한 장면에서 조정한다. 좁은 화면에서는 카메라를 기울여 편지지 위로 풍경을 보여 준다.

## 편지지와 글꼴

[말투를 고르면](screens/tone.webp) 글씨와 편지지가 함께 바뀐다. 이미 쓴 글은 그대로 둔다. 편지지의 색과 글꼴은 [stationery.css](../src/stationery.css)에서 정하고, 공유 링크와 받은 편지에서는 인사말 ID로 같은 조합을 찾는다.

| 따뜻하게 · 기본 | 친근하게 | 정중하게 |
| --- | --- | --- |
| ![나팔꽃과 노란 덩굴](screens/paper-warm.webp) | ![눈길을 달리는 아이들](screens/paper-casual.webp) | ![옥빛 한지와 가는 겹선](screens/paper-formal.webp) |
| [그리운 덕순씨](https://noonnu.cc/font_page/1927) | 본문 [그녀-길원옥](https://noonnu.cc/font_page/301) · 제목 [그녀-이옥선](https://noonnu.cc/font_page/300) | [교보손글씨 2020 박도연](https://noonnu.cc/font_page/782) |

한지 표면과 나팔꽃은 [제작 과정과 프롬프트](stationery-assets.md)에 기록했다. ‘친근하게’의 [눈길 삽화](../src/new-year-print.svg)는 벡터로 그렸다.

‘근하신년’은 국립한글박물관의 [덕온공주체](https://hanfont.hangeul.go.kr/relaxfont/font/deokon.do)로 썼다. 네 글자의 윤곽을 따라 먹빛 앞면과 금빛 옆면을 입체로 만들었다. ‘따뜻하게’와 운세의 제목에는 [덕온공주체 웹폰트](https://noonnu.cc/font_page/885)를 불러온다. 운세 카드의 이름은 [마루 부리](https://noonnu.cc/font_page/487), 본문과 귀띔은 그리운 덕순씨로 썼다.

마루 부리는 [네이버에서 배포하는 원본 파일](https://hangeul.pstatic.net/hangeul_static/webfont/MaruBuri/MaruBuri-Regular.woff2)을 그대로 사이트에 포함했다. [네이버 글꼴 이용 안내](https://help.naver.com/service/30016/contents/18088?osType=PC)에 따라 [저작권 표기와 라이선스 전문](../public/fonts/MaruBuri-LICENSE.txt)을 함께 제공한다.

[운세 카드](screens/fortune-card.png)는 [인쇄용 그림 도구](../tools/render-pouches.html)로 만든 한지에 매화와 해, 산을 담고 산 사이에 붉은 양 낙관을 찍었다. 낙관의 중심은 1080×1440 그림에서 가로 540px, 세로 1252px에 놓인다. 화면에 띄운 PNG를 그대로 내려받는다.

Google Fonts의 [나눔손글씨 붓](https://github.com/google/fonts/tree/main/ofl/nanumbrushscript)과 [나눔명조 Bold](https://github.com/google/fonts/tree/main/ofl/nanummyeongjo)를 시제품 문구에 맞게 일부 글자만 추려 PlumBrush와 PlumSerif로 이름을 바꿨다. 사용자 이름에 포함된 다른 글자는 기기 글꼴로 보완한다. OFL과 원 저작권 표기는 `public/fonts`에 포함했다.

