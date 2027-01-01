# 구조적 원리 | 명일방주 흑류수해 길잡이

명일방주 통합 전략(로그라이크) **침몰자의 블랙 플로우, 흑류수해**의 맵 길찾기 오버레이예요. 게임 화면을 읽어서 맵과 행동력, 부품을 알아보고, 어디로 가면 좋을지 게임 위에 그려 줍니다.

> 팬이 만든 비공식 도구입니다. Hypergryph, Yostar와 관계가 없으며 승인이나 후원을 받지 않았습니다.
>
> 개인이 독립적으로 제작한 프로그램입니다. **Team Keo는 이 프로그램의 개발에 관여하지 않았습니다.** 가이드 영상은 Team Keo의 허락을 받아 참고했으며, 참고한 영상은 [출처](#출처)에 적었습니다.

## 하는 일

- **경로 추천**: 남은 행동력으로 갈 수 있는 가장 좋은 길을 계산해 게임 맵 위에 표시
- **맵 자동 입력**: 노드, 길, 현재 위치, 행동력, 이동 방식을 화면에서 읽음
- **가공품 안내**: 언제 무엇을 써야 하는지 표시하고 남은 횟수를 셈
- **소장품과 부품**: 등급 표시, 지금 경로에 쓰지 않는 부품부터 버릴 것 추천
- **버프 탭**: 가진 소장품의 효과를 한데 모아 보여 줌
- **이벤트 선택지**: 결과를 선택지 옆에 표시
- **목표 엔딩**: 강제 재가동, 차원 재구축, 얽힘·조화 가운데 고르면 필요한 재료와 노드를 거치는 길로 안내
- **각뿔런**: 1층 상점까지 전투 없이 가는 길과 할 일을 안내하고, 투자한 각뿔과 판 수를 셈. 클릭은 직접 함
- **인식 기록**: 획득, 소모, 각뿔처럼 읽은 내용을 차례로 보여 줌
- **전체화면**: 게임이 화면을 꽉 채우면 가장자리 손잡이(또는 F8)로 길잡이 창을 열고 닫기

게임 창 옆에 붙는 길잡이 창과, 클릭이 통과하는 게임 위 표시로 나뉩니다.

## 지원 환경

- Windows 10/11 (64비트)
- 명일방주 공식 PC 클라이언트, 한국 서버

## 작동 방식

게임 창을 캡처해 내 컴퓨터 안에서만 글자와 그림을 인식합니다. 게임 메모리를 읽거나, 파일을 고치거나, 키보드와 마우스를 대신 누르지 않습니다. 그래도 외부 도구를 쓰는 데 따른 판단과 책임은 사용자에게 있습니다.

## 내려받아 쓰기

1. [Releases](https://github.com/gerudarudal/blackflow-guide/releases/latest)에서 `BlackflowGuide-버전.zip`을 받습니다.
2. 압축을 풉니다. 압축 파일 안에서 바로 실행하면 동작하지 않습니다.
3. `BlackflowGuide.exe`를 실행합니다. 설치는 필요 없습니다.
4. 명일방주를 켜고 흑류수해 맵을 열면 자동으로 읽습니다. 자세한 사용법은 앱의 **사용법** 탭에 있습니다.

처음 실행할 때 Windows가 "PC 보호" 창을 띄울 수 있습니다. 코드 서명을 하지 않은 프로그램이라 나오는 안내입니다. 이 저장소의 Releases에서 받은 파일이 맞는지 확인한 뒤 **추가 정보 > 실행**을 누르세요.

지우려면 폴더를 삭제하면 됩니다. 저장된 기록은 `%APPDATA%\BlackflowGuide`에 있습니다.

## 소스에서 실행

[Node.js](https://nodejs.org)가 필요합니다.

```
cd overlay
npm install
npm start
```

배포용 압축 파일은 `npm run dist`로 만들고, 결과는 `overlay/dist`에 생깁니다.

## 화면 고치기

길잡이 화면(`overlay/overlay.html`)은 만들어지는 파일이라 직접 고치지 않습니다. `page.html`, `solver.js`, `overlay/make.py`, `overlay/skin.py`를 고친 뒤 다시 만드세요. Python 3와 Pillow가 필요합니다.

```
pip install pillow
python build.py
cd overlay
python make.py
```

| 파일 | 하는 일 |
|---|---|
| `page.html` | 길잡이의 데이터와 동작 |
| `solver.js` | 경로 계산 |
| `maps.json`, `overlay/maps.json` | 층별 맵 모양. 둘을 함께 고쳐야 함 |
| `overlay/main.js`, `winapi.js`, `dock.js` | 창 관리와 게임 창 따라가기 |
| `overlay/scan.js` | 화면 캡처와 게임 위 표시 |
| `overlay/ocr.js`, `mapread.js`, `barread.js`, `sense.js` | 글자, 맵, 아래쪽 막대, 이벤트 인식 |
| `overlay/*_src.py` | 소장품, 등급, 이벤트 원본 데이터 |

## 알려진 한계

- 한국 서버 PC 클라이언트 화면에 맞춰져 있어 다른 서버나 앱플레이어는 확인하지 않았습니다.
- 맵 자료 일부는 실제 화면과 대조하지 못했습니다. 화면에 보이는 길과 다르면 앱이 화면을 우선합니다.
- 비밀통로는 밟는 순간 반대편으로 옮겨지는 것으로 계산합니다. 짝이 되는 통로가 화면에 보여야 경로에 넣습니다.

## 라이선스

코드는 공개되어 있지만 **오픈소스가 아닙니다.** 프로그램은 개인이 비상업적으로 자유롭게 쓸 수 있지만, 코드와 디자인을 허락 없이 복사, 수정, 재배포할 수 없습니다. 자세한 내용은 [`LICENSE`](LICENSE)를 보세요. 함께 들어 있는 다른 사람의 라이브러리, 모델, 글꼴, 맵 자료는 [각자의 라이선스](licenses)를 따릅니다.

## 출처

### 제작과 테스트

[gerudarudal](https://github.com/gerudarudal)이 기획하고 개발·배포하는 개인 팬 프로젝트입니다. 한국 서버 PC판에서 직접 플레이하며 경로 추천, 가공품 사용 판정, 화면 인식 결과를 확인했습니다.

- **AI 도구**를 코드 작성, 오류 분석, 테스트, 시연 영상 편집에 활용했습니다. 앱 아이콘은 매커니스트의 소환물 ‘구조적 원리’를 참고해 생성형 AI로 제작했습니다.
- **명일방주 채널**에서 한국 서버로 직접 사용해 보고 시연 영상과 앱 내 설문을 제안해 주신 분께 감사드립니다. 사용 후기는 [구글 설문지](https://docs.google.com/forms/d/e/1FAIpQLSd0FH184CvxFIwvReaCwMxXKrYs4BdJ491AlgxW5Y23lxBADQ/viewform)에서 받고 있습니다.

### 경로와 게임 데이터

| 참고 자료 | 길잡이에 활용한 내용 |
| --- | --- |
| [kamisamax9의 arknights-blacksea-route](https://github.com/kamisamax9/arknights-blacksea-route) | 맵 구조와 중국 서버 점수 자료를 참고했습니다. [MIT 라이선스](licenses/arknights-blacksea-route.txt) |
| [테라 아카이브](https://terra-archive.net) | 소장품과 부품의 이름, 효과, 아이콘 견본을 참고했습니다. |
| [절인것 님의 명일방주 채널 게시글](https://arca.live/b/arknights/193361521) | 각뿔런에서 1층 상점까지 전투를 피해서 이동하는 방법을 참고했습니다. |

### 공략과 등급 기준

[Team Keo](https://www.youtube.com/@Team_Keo)의 허락을 받아 아래 가이드 영상을 참고했습니다. **Team Keo는 이 프로그램의 개발에 관여하지 않았습니다.**

| 영상 | 참고한 내용 |
| --- | --- |
| [1편 · 용어, 메타, 그리고 기본 운영법](https://www.youtube.com/watch?v=yfiQpR57Ofc) | 흑류수해 용어와 기본 운영법 |
| [3편 · 층계별 할 일, 루트 설계](https://www.youtube.com/watch?v=cobqsQg5NVk) | 노드 가치와 층별 진행 요령 |
| [4편 · 부품 관련 잡기술과 팁](https://www.youtube.com/watch?v=Xlts2Vz0Pu8) | 부품 30개의 등급 |
| [5편 · 유물 활용 티어표](https://www.youtube.com/watch?v=ME6mTG8Qyqo) | 소장품 59개의 등급 |

**테두리만 있는 등급**은 나머지 소장품 180개에 대해 앱에서 비슷한 효과를 비교해 추정한 값입니다. 이 등급은 Team Keo의 평가에 포함되지 않습니다.

### 사용한 기술과 글꼴

| 구성 요소 | 역할 | 라이선스 |
| --- | --- | --- |
| PaddleOCR PP-OCRv4 | 화면에서 글자가 있는 영역 검출 | [Apache 2.0](licenses/Apache-2.0.txt) |
| EasyOCR korean_g2 | 검출한 영역의 한국어 글자 인식 | [Apache 2.0](licenses/Apache-2.0.txt) |
| ONNX Runtime Web | 사용자 PC에서 인식 모델 실행 | [MIT](licenses/onnxruntime-web-MIT.txt) |
| Koffi | Windows API를 통해 게임 창 위치와 크기 확인 | [MIT](licenses/koffi-MIT.txt) |
| Electron · electron-builder | PC용 보조창과 오버레이 구현 및 Windows 배포 패키지 제작 | [Electron](https://github.com/electron/electron) · [electron-builder](https://github.com/electron-userland/electron-builder) |
| Pretendard · Barlow Condensed | 화면 안내 문구와 숫자 표시 | SIL OFL 1.1 · [Pretendard](licenses/Pretendard-OFL.txt) · [Barlow Condensed](licenses/BarlowCondensed-OFL.txt) |

게임 이름, 용어, 이미지에 대한 권리는 Hypergryph와 각 권리자에게 있습니다. 아이콘 인식용 데이터(`icons.bin`, `bands.bin`, `marks.json`)는 게임 그림에서 만들었습니다.
