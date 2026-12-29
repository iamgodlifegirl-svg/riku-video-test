# 모여봐요 리쿠의 숲 — 탭 상호작용 테스트 (3차 · UI 수정 반영)

iPhone / iPad Safari 에서 **진짜 탭 상호작용**이 동작하는지 확인하는 정적 웹 앱입니다.
빌드 도구·외부 라이브러리 없이 HTML/CSS/JS 세 파일과 `media/` 폴더만으로 동작합니다.

> 이 페이지에는 **데모 데이터만** 들어 있습니다(실제 개인 일정·정보 없음).
> 바꾼 내용은 그 기기의 브라우저 `localStorage` 에만 저장됩니다.

## 구성

```
index.html   화면 구조 (로고 · 16:9 게임 화면 · 4탭 메뉴 · 탭별 패널 · 다이얼로그)
styles.css   반응형 스타일 (아이폰 세로 ~ 아이패드 가운데 정렬, 16:9 고정)
app.js       상태(localStorage) · <video> 1개 + 클립 큐 재생 · PNG 말풍선 · 핫스팟 · 게시판 · 옷장
media/       깨끗한(UI 없는) 클립 20개 + 리액션 8개 (960×540 · 24fps · H.264 · 무음)
             + logo-transparent.png · speech-bubble.png (이름표 없는 말풍선) · speech-bubble-nametag.png(미사용)
minimal/     1차 "영상 재생 테스트" 페이지 (그대로 보존)
```

## 3차 UI 수정 요약 (도아 님 요청 반영)

- **홈 첫 진입 말풍선 없음** — 집 앞에 들어가면 말풍선 없이 핫스팟만. 리쿠를 탭하면 그 순간의 남은 할 일 개수를 말함(`오늘의 할 일이 N개 남았어!`, 0개면 `모두 끝냈어! 최고야!`).
- **우체통 → 집 게시판** — 상단 아이콘 탭 `🏠 오늘 / 🗓️ 주간(월~일) / 📆 월간(1일~말일)`, 오늘 화면은 `오늘의 할 일`·`오늘의 일정` 구분. 오른쪽 맨 위 `전체 선택·해제` 체크박스, ● 나열, 항목 체크 시 취소선 + 우체통 배지 즉시 차감, 오른쪽 아래 `뒤로` 버튼.
- **우체통 배지** — 우체통 위에 파란 메일 아이콘(#4a90e2) + 남은 개수 배지(#e94f4f). 남은 할 일이 0개면 숨김.
- **이월** — 날짜가 지난 미완료 할 일은 오늘 날짜로 이월(완료한 것은 그대로). 할 일에 `date`가 생겼습니다.
- **점선 힌트·핫스팟 라벨·말풍선 이름표 제거** — 핫스팟은 투명하게 누를 수만 있음. 말풍선은 이름표 없는 `speech-bubble.png`.
- **말풍선 디자인** — 뮤즈 원본 ui.css 규격 `left 8% / top 64% / width 84% / height 28%`, 배경을 `100% 100%`로 늘려 채움. 화살표(▼)는 작은 노란 화살표.
- **메인 방송 흐름** — 드롭다운 버튼 없이 말풍선 4줄이 이어짐(`여러분~! 좋은 아침이에요!` → `오늘의 일정을 알려드릴게요!` → `오늘의 할 일은 N개 남았어요!` → `브리핑 메뉴를 열어볼게!`) → 탭하면 바로 `03` + 브리핑 메뉴. 오른쪽 위 초록 둥근 **건너뛰기** 버튼 누르면 인사를 건너뛰고 바로 `03` + 메뉴.
- **브리핑 메뉴 항목 탭** — "잠깐만~ 브리핑을 열어 줄게!" 말풍선 없이 **`05` 없이 바로** 브리핑 게시판(2026-12-23부터). 배경은 고민 루프 `03t`가 끊기지 않고 반복된다.
- **축하 장면은 홈에서만** — 메인(주민센터) 탭에서 마지막 할 일을 완료해도 집·광장 축하 클립(08/16/17)을 틀지 않고, 방송 복귀 + 말풍선만 표시. `03`/`05` 는 마지막 프레임(메뉴를 가리키는 자세)에서 정지.
- **시계·디데이 배지** — 뮤즈 원본 좌표(디데이 2%/2%/12%/8%, 카운트다운 2%/11%/12%/6%, 시계 2%/82%/18%/14%)에 이전 디자인(상자·주황 시각·분홍 점) 그대로.
- **공부 탭** — 쿠리 말풍선(16종 `STUDY_KURI_LINES` 중 랜덤)을 탭하면 (리쿠 핫스팟 없이) 바로 `15` 클립 + `오늘 공부 N개 중 M개 했어!`.
- **운동 탭** — `예!` 버튼이 말풍선 박스 안 오른쪽에 들어감.

> 뮤즈 ui.css 의 `브리핑 메뉴 68%/8%/28%/40%`·`우체통 배지 3%/52%/10%/22%` 좌표는 이 클립(깨끗한 960×540) 실측과 달라서, 메뉴는 왼쪽(Riku가 오른쪽에서 왼쪽을 가리킴) / 메일 배지는 실제 우체통 자리(15.5%/56%/12.5%/27%)에 맞췄습니다. 색·형태는 ui.css 규격을 따랐습니다.

## 클립 (media/)

| 번호 | 파일 | 쓰임 |
|---|---|---|
| 01 | 01_resident-center_broadcast-start.mp4 | 메인 탭 진입: 아침 방송 시작 (이전 클립 — 지금은 아래 01u 사용) |
| 01u | 01_broadcast-unified.mp4 | 통합 아침 방송: 말하기(0~17.65s) → 박수(17.65~22.30s) → 메뉴 등장(22.30~25.29s)을 한 파일로 이어 붙인 960×540·24fps·무음 클립 |
| 02 | 02_resident-center_broadcast-talk.mp4 | 아침 방송 루프 (이전 클립 — 지금은 01u 사용) |
| 03 | 03_briefing_menu-appear.mp4 | 방송 말풍선 ④/건너뛰기 → 메뉴 등장 (마지막 프레임에서 정지) |
| 04 | 04_briefing_check-clap.mp4 | (메인 탭) 항목 체크 → 박수 — 게시판은 잠깐 내려가 박수를 보여줌. **홈 탭에서는 쓰지 않음**(2026-12-23) |
| 05 | 05_briefing_panel-open.mp4 | 사용 안 함 — 메뉴 탭 시 05 없이 바로 게시판 열림 (2026-12-23) |
| 06 | 06_house_idle-greet.mp4 | 홈(집 앞) 대기 루프 |
| 07 | 07_house_mailbox-idle.mp4 | 우체통 게시판이 열려 있는 동안의 배경 |
| 08 | 08_house_celebrate.mp4 | 홈: 할 일 0개 축하 / 홈에서의 박수·리액션(2026-12-23부터 홈의 04 대체) |
| 09 | 09_house_enter.mp4 | 집 문 탭 → 들어가기 |
| 10 | 10_house-interior_idle.mp4 | 집 안 대기 (0.12초부터 재생) |
| 11 | 11_house_exit.mp4 | 나가기 → 집 앞으로 |
| 12 | 12_exercise_loop.mp4 | 운동 대기 루프 |
| 13 | 13_exercise_ask.mp4 | 운동 질문 구간 |
| 14 | 14_dialogue_kuri-talk.mp4 | 공부: 쿠리 말풍선 구간 |
| 15 | 15_dialogue_riku-talk.mp4 | 공부: 리쿠 답변 구간 |
| 16 | 16_complete_jump.mp4 | 사용 안 함 — 광장 완료 영상(2026-12-23 제거) |
| 17 | 17_complete_celebrate.mp4 | 사용 안 함 — 광장 완료 영상(2026-12-23 제거) |
| 18 | 18_wardrobe_preview.mp4 | 옷장 미리보기 (기본 복) |
| 19 | 19_wardrobe_change.mp4 | 옷 갈아입기 (기본 복 → 민트 후드) |
| 20 | 20_wardrobe_done.mp4 | 갈아입기 완료 (민트 후드) |
| reaction_* | reaction_*.mp4 | 랜덤/상황 리액션 8종 |

## 탭 상호작용 (투명 핫스팟 · HTML 오버레이)

### 메인 탭 (주민센터)
- 진입: 통합 아침 방송 `01u`(`media/01_broadcast-unified.mp4`, 25.29초)를 `loop` 없이 한 번 재생. 말하기(0~17.65s) → 박수(17.65~22.30s) → 메뉴 등장(22.30~25.29s)이 한 파일 안에 이어져 있어 방송 중 `<video src>`를 바꾸지 않는다(깜빡임 없음).
- 말풍선 4줄(탭으로 넘김): ① 랜덤 인사(4종) → ② `오늘의 일정은 N개!`(0개면 `오늘은 나의 인생처럼 쵼쵸~니~`) → ③ `할 일은 N개 있어요!`(0개면 `할 일을 모두 끝냈어요!`) → ④ 랜덤 마무리(3종). ④줄이 뜰 때 같은 `<video>` 안에서 박수 구간(17.65s)으로 이동(서버가 Range 요청을 지원해 seek 가능할 때만).
- 영상이 끝나면 마지막 프레임(메뉴를 가리키는 자세)에서 멈춰 대기한다(자동으로 메뉴가 열리지 않음). ④줄을 탭하거나 오른쪽 위 초록 둥근 **건너뛰기** 버튼을 누르면 브리핑 메뉴가 열린다. 이미 메뉴 등장 구간(22.30s~)에 들어와 있으면 `03`으로 다시 바꾸지 않고 그 화면에서 메뉴를 보여 준다. 그 전에 건너뛰면 `03` + 메뉴.
- 브리핑 메뉴 3개(오늘의 일정 · 오늘의 할 일 · 이번 주 일정).
- 항목 탭 → **`05` 없이 바로 브리핑 게시판**(배경은 `03t` 루프 그대로, 2026-12-23). 체크 → 게시판이 잠깐 내려가며 `04` 박수 → 게시판 복귀.

### 홈 탭 (집)
- 집 앞: `06` 루프. 말풍선 없음, 핫스팟만 (투명).
  - **우체통** 탭 → `07` + **집 게시판** (`뒤로` 버튼으로 복귀).
  - **리쿠** 탭 → 리액션 → `06` + 남은 할 일 개수 말풍선.
  - **집 문** 탭 → `09` → `10` **집 내부**.
- 집 안(`10` 루프): **옷장** 탭 → `18` 미리보기 + 옷장 카드(민트 후드 → `19` → `20`), **나가기**(왼쪽 위 투명 핫스팟) → `11` → `06`.
- 할 일이 0개가 되면 홈에서 `08` 집 앞 축하 클립만 재생하고 끝나면 `06` 으로 복귀한다(광장 영상 `16`·`17` 은 2026-12-23 제거). 홈 탭에서는 주민센터 `04` 를 절대 틀지 않고, 우체통 게시판·전체 선택에서 항목을 체크하면 `08`(게시판은 잠깐 peek) 뒤 `07`/`06` 으로 돌아간다. (메인 탭에서는 `04` 박수 그대로, 축하 클립 없음)

### 운동 탭
- 진입: `13` 질문 → `12` 루프. 말풍선 `오늘 운동 끝나셨나요?` 안 오른쪽 **「예!」** 버튼 탭 → `reaction_exercise-clap` → `12`. 리쿠 탭 → 다시 질문. 시간 기록 폼 유지.

### 공부 탭
- 진입: `14` 루프 + 쿠리 말풍선(`STUDY_KURI_LINES` 16종 중 랜덤). 말풍선 탭 → `15` + 리쿠 답변 `오늘 공부 N개 중 M개 했어!`. 체크리스트 항목 체크 → `reaction_dialogue-smile`.

## 좌표 (화면 기준 %, 960×540 클립 실측 · 뮤즈 원본 규격)

| 요소 | left | top | width | height |
|---|---|---|---|---|
| 말풍선(공통) | 8% | 64% | 84% | 28% |
| 디데이 배지 | 2% | 2% | 12% | 8% |
| 카운트다운 배지 | 2% | 11% | 12% | 6% |
| 시계·날짜 | 2% | 82% | 18% | 14% |
| 운동 「예!」(말풍선 안) | right 13% | 71.5% | 19% | 13% |
| 집 우체통 | 15.5% | 56% | 12.5% | 27% |
| 집 문 | 41.5% | 32% | 17% | 30% |
| 집 리쿠 | 46% | 42% | 11.5% | 26% |
| 집 내부 옷장 | 66% | 1% | 21% | 31% |
| 나가기(집 내부) | 2% | 2% | 14% | 8% |
| 대화 쿠리 | 56% | 31% | 20% | 36% |
| 대화 리쿠 | 34% | 11% | 23% | 56% |

## 올리는 법 (이미 GitHub Pages에 연결됨)
- 이 저장소는 `https://github.com/iamgodlifegirl-svg/riku-video-test` 이고, `main` 에 푸시하면
  `https://iamgodlifegirl-svg.github.io/riku-video-test/` 로 서빙됩니다.
- 로컬 확인: 이 폴더에서 `python3 -m http.server 8000` 후 `http://localhost:8000`
- Playwright 테스트: `work/riku-forest-web-shots3/test-runner-playwright.py` (스크린샷도 같은 폴더)

## 2026-12-21 추가 — 가쿠란 옷장·드레스룸 개편 (요약)
- **메인 홈 화면은 기존 clean 클립 그대로다.** 옷(기본 복·민트 후드·가쿠란) 갈아입기는 드레스룸 미리보기(`media/v2char/`)에서만 반영되며, 메인 홈 옷 반영은 v3 합성 구조 복원이 필요해 보류했다.
- 드레스룸: 상의/하의/모자/신발 탭 바 제거, 옷 칸 = 옷 한 벌 3D 썸네일(`media/dressroom/{basic,mint,gakuran}.png`, 176×176 투명 PNG). 옷이 늘면 그리드만 세로 스크롤.
- **2026-12-21 도아 님 지시 반영 — 회전 연출 제거**: 옷 카드를 누르면 19(빙글)·20(완료 포즈)·미세 바운스 없이 그 옷의 idle 클립(`media/v2char/{basic,mint,gakuran}-idle.mp4`)으로 바로 바뀌어 정면으로 서 있다. 19/20 클립 파일은 남겨 두고 드레스룸 전환 참조만 끊었다(20은 민트 옷장 배경 `previewClip()`에만 사용).
- 대기 화면은 실제 idle 클립(`media/v2char/{basic,mint,gakuran}-idle.mp4` = `10_house-interior_idle` 레이어를 v2 프레이밍으로 맞춤)을 루프 재생. 가쿠란 19·20은 `riku-gakuran` 세트에서 v2 프레이밍으로 맞춰 넣음.
- 오프닝 레이어(`work/opening-layers/.../characters/riku-gakuran/opening_char.mp4`)는 추가만 해 두었고 앱 오프닝 흐름에는 미연결.

## 2026-12-21 추가 2 — 드레스룸 정지 이미지 · 가쿠란 아이콘 통일 · 옷별 장면 영상 훅 (요약)
- **드레스룸 가운데 캐릭터 = 움직이지 않는 정면 정지 이미지**: `<img id="drStill">`(`media/characters/riku-{basic,mint,gakuran}/front-still.png`, 400×768 투명 PNG)로 교체. 회전(19)·완료 포즈(20)·바운스·`*-idle.mp4`·드레스룸 크로마 캔버스는 드레스룸에서 더 이상 참조하지 않는다(영상 파일은 삭제하지 않고 남겨 둠). 옷 카드를 누르면 그 옷의 정지 이미지로 즉시 교체(애니메이션 없음), 저장·토스트·“지금 입은 옷” 라벨 유지.
- 미리보기 틀(`.dr-preview`) 안에 `.dr-still`(width 60%, `object-fit: contain`, 원본 400:768 비율) — 머리~발이 다 들어오고 좌우 여백을 남긴다(팔·손 잘림 없음).
- **가쿠란 옷 카드 아이콘 통일**: `media/dressroom/gakuran.png` 를 머리(학생모) 꼭대기~가슴 아래를 잘라 기본 복·민트 후드와 같은 상반신 얼굴 중심 구도로 다시 제작(176×176 RGBA, 투명 배경). 생성 스크립트 `work/dressroom-icon/build_gakuran_icon.py`.
- **옷별 장면 영상 교체 훅**: 장면 재생(`setVideo`)이 `state.outfit` 에 맞춰 `media/NN_…_<옷이름>.mp4`(옷 이름 `basic`·`mint`·`gakuran`, 나중에 `red-raglan`)를 쓸 수 있도록 준비했다. 어떤 클립에 옷 버전이 있는지는 `media/scene-outfits.json` 의 `outfits[<옷이름>]` 배열에 원래 클립 파일명으로 적는다(지금은 비어 있어 동작·요청 모두 이전과 같고, 없는 파일을 찔러 보는 404 요청도 없다). 적은 파일이 없어 영상 오류가 나면 토스트 없이 원래 클립으로 조용히 폴백한다.
- 테스트: `work/riku-forest-web-shots3/test-runner-playwright.py` 105건 · `work/_iris-verify/verify_final.py` 30건 · `work/gakuran/verify_gakuran.py` 25건 · 훅 검증 `work/outfit-scene-hook/verify_hook.py` 7건 모두 통과.

## 2026-12-21 추가 3 — 편집자 모드 · 배포 모드 분리
- **편집자 모드**: 주소에 `?edit=1` 을 붙여 연다(예: `https://iamgodlifegirl-svg.github.io/riku-video-test/?edit=1`). **2026-12-28(추가 20)부터 편집자 모드는 URL 의 `?edit=1` 로만 켜진다** — 일반 링크(?edit 없음)는 이전에 편집자 링크를 열었던 저장값(`localStorage['riku-editor']`)이 남아 있어도 항상 일반 모드로 열고 그 저장값을 지운다(새로고침해도 편집자 링크는 주소에 `?edit=1` 이 남아 그대로 유지된다). 켜지면 `localStorage['riku-editor']='1'` 도 기록하고 `body.is-editor` 클래스가 붙는다.
  - 편집자 모드에서만: 드레스룸 옷 카드를 탭하면 그 옷으로 실제로 갈아입고(`state.outfit` 저장·토스트·말풍선), 브리핑 메뉴 왼쪽 위 **연필(메뉴 글자 편집)** 버튼이 보인다.
  - 헤더 오른쪽 위 **편집자 모드 해제** 버튼(`#editorOff`)을 누르면 저장값과 URL 의 `edit` 값을 지우고 배포 모드로 돌아간다. `?edit=0` 으로 열어도 꺼진다.
- **배포 모드(일반 링크, 플래그 없음)**: 드레스룸·옷 카드·돌아가기/갈아입기 버튼은 그대로 보이지만, 옷 카드나 `갈아입기` 를 눌러도 옷이 바뀌지 않고 토스트 **"아직 준비 중입니다"** 만 2.4초 뜬다(선택 테두리·저장·말풍선·축하 효과 없음). 연필 편집 버튼과 편집자 모드 해제 버튼은 숨겨진다.
- 옷별 장면 영상 훅(`state.outfit` + `media/scene-outfits.json` + `_<옷이름>.mp4`)은 그대로 유지된다.



## 2026-12-21 추가 4 — 오프닝 영상 연결 · 로고 알약 박스 제거
- **오프닝 영상** *(아래 추가 6에서 화면 전체 오버레이 → 스테이지(16:9) 안 재생으로 변경됨)*: 앱을 열면 `media/opening/opening-basic.mp4`(기본 복, 1280×720·60fps·약 6.97초)가 재생되고, 끝나면 지금의 첫 장면(통합 아침 방송 01u)으로 넘어간다. 오프닝 끝에 아이리스 클로즈가 영상 안에 이미 들어 있어 앱의 아이리스를 다시 적용하지 않는다.
  - 영상은 16:9 원본 비율 그대로 `object-fit: contain`(잘림 없음). 세로 화면의 남는 위아래는 같은 대표 프레임(`media/opening/opening-poster.jpg`)을 흐리게 깐 backdrop 으로 채운다. 앱 본문의 높이·비율·여백은 바꾸지 않았다.
  - 영상이 끝나기 약 0.62초 전에 아래 01 첫 장면을 시작하고 오버레이를 0.42초에 걸쳐 fade-out(크로스페이드)한다.
  - 오프닝 중 탭(클릭·Enter/Space)하면 건너뛰고 바로 첫 장면으로 간다. `muted playsinline autoplay` + 자동재생이 막히면(iOS 저전력 모드 등) "탭해서 재생" 안내가 뜨고 첫 탭으로 재생을 시작한다(그 다음 탭이 건너뛰기). 영상 로드 실패 시 오버레이를 닫고 첫 장면으로 폴백한다.
  - 한 번 보면 `sessionStorage['riku-opening-seen']='1'` 로 기억해 같은 세션 재방문에서는 건너뛴다. 강제로 다시 볼 때는 `?opening=1`(편집자 모드는 `?opening=1&edit=1`).
  - 오프닝 `<video id="openingVideo">` 는 재생 중에만 JS가 만들어 붙이고 끝나면 제거하므로 평소 페이지의 `<video>` 는 `#bgVideo` 1개 그대로다.
- **상단 로고 알약 박스 제거**: `.logo-pill` 의 배경 그라데이션·테두리·그림자·둥근 상자를 없앴다(테두리 두께와 안쪽 여백은 투명하게 유지해 로고 크기·아래 레이아웃 위치는 그대로).
- 테스트: 오프닝 스모크 `work/opening-verify/opening_smoke.py`(로컬/라이브), 회귀 4종(`test-runner-playwright.py`·`verify_final.py`·`verify_gakuran.py`·`verify_hook.py`)은 오프닝을 이미 본 세션(`sessionStorage`)으로 보고 실행한다. 캐시 버스터 `21a80897`.

## 2026-12-21 추가 5 — 통합 아침 방송(01u) · 4줄 대사 개편
- **통합 클립 `01u`**: `media/01_broadcast-unified.mp4`(960×540 · 24fps · H.264 · 무음 · 25.29초, 원본 `work/broadcast-demo/rc_join/broadcast-one-video.mp4`를 `scale=960:540:flags=lanczos -an -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart`로 변환). 말하기(0~17.65s) → 박수(17.65~22.30s) → 메뉴 등장 `03`(22.30~25.29s)이 한 파일 안에 들어 있어 방송 중 `<video src>` 교체가 없다.
- **방송 4줄 대사** (`getBroadcastLines`): ① 랜덤 인사 4종(`여러분~! 좋은 아침이에요!` / `좋은 아침이에요! 오늘도 반가워요!` / `안녕~! 상쾌한 아침이에요!` / `좋은 아침! 오늘 하루도 힘차게 시작해요!`) → ② `오늘의 일정은 N개!`(0개면 `오늘은 나의 인생처럼 쵼쵸~니~`) → ③ `할 일은 N개 있어요!`(0개면 `할 일을 모두 끝냈어요!`) → ④ 랜덤 마무리 3종(`자, 오늘의 브리핑 메뉴를 열어볼게!` / `오늘 일정이랑 할 일, 같이 확인해 보자!` / `준비됐으면 메뉴에서 골라 줘!`).
- **동작**: `playMainBroadcastOnce()`가 `01u`를 `loop:false`로 한 번 재생. 끝나면 마지막 프레임에서 멈춰 대기하며 자동으로 메뉴를 열지 않는다. ④줄이 뜰 때(같은 `<video>` 안에서, 서버가 Range 요청을 지원해 seek 가능할 때만) 박수 구간 17.65초로 이동. ④줄 탭·초록 건너뛰기는 `openBriefingMenu()` — 이미 메뉴 등장 구간(22.30s~)이면 `src`를 바꾸지 않고 그 클립 끝에서 메뉴를 보여 주고, 그 전이면 `03`을 재생한다.
- 바뀐 파일: `app.js`, `index.html`(캐시 버스터 `62b82ef6`), `styles.css`(오프닝을 스테이지 안으로 옮긴 스타일), `media/01_broadcast-unified.mp4`(신규), `README.md`. 시험용으로만 만들었던 임시 클립(`02talk`·`04_clap-*`·`04_to_05` 등)은 저장소에서 빼고 `work/broadcast-demo/removed-temp-clips/`로 옮겨 두었다.

## 2026-12-21 추가 6 — 오프닝 영상을 스테이지(16:9) 안에서 재생 (도아 님 지시)
- **전체 화면 어두운 오버레이(`position: fixed; inset: 0`) 제거**: 앱을 열어도 크림 점선 배경과 상단 `모여봐요 리쿠의 숲` 로고·상단 버튼은 그대로 보인다.
- 오프닝 영상은 `.stage` 상자(16:9) **안에서만** 재생된다(`#opening` 을 `#stage` 안으로 이동, `position:absolute; inset:0; z-index:100`). 재생 중에는 `body.is-opening` 으로 스테이지 아래 영역(`.tabs`·`.panels`·`.foot` → 4탭·`디데이·카운트다운 관리`/`+ 일정/할 일 추가` 줄·`.hint`·아코디언·푸터)을 숨기고, 스테이지 안의 다른 오버레이(디데이/시계·말풍선·건너뛰기·메뉴·게시판)도 `visibility:hidden` 으로 가린다(오프닝 영상 위에 아무것도 얹히지 않음).
- 오프닝이 끝나거나 튭하면 `body.is-opening` 을 빼고 `opening-reveal`로 아래 영역이 0.42초에 걸쳐 부드럽게 나타난다. 기존 동작(마무트·playsinline·autoplay, 탭/Enter/Space 건너뛰기, `sessionStorage['riku-opening-seen']`, `?opening=1` 강제 재생, 자동재생 차단 시 "탭해서 재생", 로드 실패 폴백, `<video>` 1개 규칙)은 그대로다.
- 오프닝 스모크 `work/opening-verify/opening_smoke.py` 를 새 레이아웃 기준으로 갱신: 오프닝 박스 = 스테이지 상자, 로고·크림 점선 배경 보임, 재생 중 아래 영역·스테이지 오버레이 숨김과 종료 후 드러남 확인 (로컬 24 / 24 PASS).

## 2026-12-21 추가 7 — 오프닝 영상 원본 화질(크로마키 없는 확정 원본)으로 교체
- `media/opening/opening-basic.mp4` 를 레이어 합성본(크로마키 테두리 있음) 대신 **확정 원본 `work/opening-final/opening-preview.mp4`**(`opening-preview-confirmed.mp4` 와 동일 파일, 1280×720 · 60fps · 418프레임 · 6.967초 · H.264 · 무음 · 1,728,297B · MD5 `5fea426545fc86064a7141776dd029f6`)으로 교체했다.
- `media/opening/opening-poster.jpg` 도 같은 원본 영상의 5.5초 프레임(타이틀·리본·리쿠가 보이는 기존 포스터와 같은 구도, 크로마키 테두리 없음)으로 다시 뽑았다(1280×720 JPEG, 156,613B).
- **캐시 버스터 `798b48d8`**: `index.html` 의 `styles.css?v=`·`app.js?v=` 와 `app.js` 의 `OPENING_SRC`·`OPENING_POSTER` URL 에도 `?v=798b48d8` 을 붙여 iOS Safari 가 이전 mp4/jpg 를 캐시에서 쓰지 않고 새 원본을 받도록 했다.
- 바뀐 파일: `app.js`, `index.html`, `media/opening/opening-basic.mp4`, `media/opening/opening-poster.jpg`, `README.md`.

## 2026-12-21 추가 8 — 아침 방송 자동 넘김 · 영상 싱크 (도아 님 지시)
- 도아 님 지시: "여기서부터 말한 순서랑 영상 싱크 맞춰야돼 말풍선 가만히 냅둬도 자동으로 넘어가게"
- **자동 넘김**: `startBroadcastChain()` 이 더 이상 탭을 기다리지 않는다(`sticky:false`). `broadcastSync` 가 `bgVideo.currentTime`(rAF + `timeupdate`)을 기준으로 01u 영상 박자에 맞춰 말풍선 4줄을 넘긴다.
  - ① 인사 0.00s~ → ② `오늘의 일정은 N개!` **5.80s**~ → ③ `할 일은 N개 있어요!` **11.70s**~ → ④ 마무리 줄 **17.65s**(박수 시작)~ → 01u 가 끝나면(**25.29s**, `ended`) `openBriefingMenu()` 로 **브리핑 메뉴가 저절로 열린다**(22.30~25.29s 영상 속 03 메뉴 등장 구간이 이미 끝난 뒤라 `<video src>` 교체·깜빡임 없음).
  - 영상이 흐르지 않을 때(자동재생 차단·일시정지 등)는 체인 시작 시각 기준 예비 타이머(5.80 → 11.70 → 17.65 → 25.29초)가 대신 넘긴다.
- **수동 조작 유지**: 말풍선을 탭하면 이전처럼 타이핑 완성 → 다음 줄 → (④줄) 메뉴 열기. ④줄로 넘어갈 때 같은 `<video>` 안에서 박수 구간(17.65s)으로 탐색(seekable일 때만). 초록 건너뛰기(`>>`)는 즉시 `openBriefingMenu()`(22.30s~ 구간이면 01u 그대로 끝에서 메뉴).
- **정리**: 탭 전환·건너뛰기·게시판/메뉴 열기·다른 말풍선 표시 등에서 `hideBubble()`/`showBubble()` 이 `stopBroadcastSync()` 로 예비 타이머와 rAF 감시를 멈춘다. `영상만` 토글을 껐다 켜면 방송 싱크를 다시 붙인다.
- 바뀐 파일: `app.js`, `index.html`(캐시 버스터 `f03a7a40` — `styles.css`·`app.js`·`OPENING_SRC`·`OPENING_POSTER`), `README.md`.
- 테스트: `work/broadcast-verify/broadcast_verify.py` 를 자동 넘김(무탭) 중심으로 갱신(로컬 30/30) — ①→②→③→④→메뉴 자동 전환의 영상 시각(5.8/11.7/17.65/25.29s), 수동 탭·`>>` 건너뛰기, 탭 전환 정리, 일시정지 예비 타이머. 회귀: `test-runner-playwright.py` 121건 · `verify_final.py` 30건 · `verify_gakuran.py` 25건 · `verify_hook.py` 7건 · `opening_smoke.py` 24건 모두 통과.

## 2026-12-21 추가 9 — 아침 인사·박수 마무리 멘트 확장 + 공부 탭 쿠리 랜덤 멘트 (도아 님 지시)
- `BROADCAST_GREETINGS` 4→**13종**(1줄 인사), `BROADCAST_CLOSINGS` 3→**8종**(4줄 박수 구간) — 도아 님 제공 문구 그대로(공백·가오모지·역슬래시·일본어 포함).
- 공부 탭 쿠리 질문: 고정 `얼마나 똑똑해졌어?` → **`STUDY_KURI_LINES` 16종 중 랜덤**(`getKuriLines()`).
- 맞춤법 공백만 정리: `나 사랑 많아`, `세상에 시간이 있는 거 신기하다`, `인간은 계속 성장할 수 있는 게 아름답네` (나머지 의도된 말투는 그대로).
- `fitBubble()` 37종 전부 390×844 dpr2에서 넘침·잘림·이름표/화살표 겹침 없음(`work/broadcast-verify/bubble_fit_check.py` 12/12).
- 바뀐 파일: `app.js`, `index.html`(캐시 버스터 `4caccbad` — `styles.css`·`app.js`·`OPENING_SRC`·`OPENING_POSTER`), `README.md`.

## 2026-12-21 추가 10 — 운동 완료 시 박수 유지 · 해제 시 운동 영상 복귀 + 말풍선 이름표 “リク” (도아 님 지시)
- **운동 완료 체크(`done`) 중에는 계속 박수**: `"오늘 운동 했어요"` 체크(말풍선 속 `예!` 또는 기록 카드 오른쪽 체크박스)를 켜면 `reaction_exercise-clap.mp4`(`r-exercise`)를 `{ loop: true }`로 반복 재생한다. 기존에는 박수 리액션 1회(4초) 뒤 `12_exercise_loop.mp4`로 넘어갔다.
- **운동 탭 재진입**: 완료가 체크된 상태로 다른 탭에 갔다가 운동 탭으로 돌아오면 `enterExerciseTab()`도 `['r-exercise']`를 `{ loop: true }`로 재생한다(운동 영상 12 대신) + “오늘 운동 완료! 정말 멋져!” 말풍선.
- **체크 해제**: 기록 카드 오른쪽 체크박스를 해제하면 완료 기록을 지우고, 질문 말풍선(“오늘 운동 끝나셨나요?” + 말풍선 안 `예!` 버튼)은 그대로 보여 주면서 `12_exercise_loop.mp4`를 `{ loop: true }`로 **즉시** 반복 재생해 원래 운동 화면으로 돌아간다(`resumeExerciseLoop()`, 질문 클립 13을 거치지 않음). 처음 운동 탭에 들어올 때 / 리쿠 핫스팟을 누를 때는 기존처럼 `askExercise()`가 13 질문 클립 → 12 운동 루프를 재생한다.
- **리쿠 말풍선 이름표 “リク”**: 말풍선 노란 알약 이름표(`#bubbleName`)에 들어가는 리쿠 이름을 `'리쿠'` → **`'リク'`** 로 모든 대사 정의(`getBroadcastLines`·`getRikuHomeLines`·`getInteriorLines`·`getWardrobeLines`·`getExerciseQuestionLines`·`getRikuStudyLines`·`playCelebrate`·옷 갈아입기 완료·운동 완료·공부 완료 등)에서 통일했다. 쿠리 이름표(`'쿠리'`)·브리핑 게시판 이름표(`#boardNametag`)·대사 속 “리쿠” 문구는 그대로.
- 바뀐 파일: `app.js`, `index.html`(캐시 버스터 `fe23199e` — `styles.css`·`app.js`·`OPENING_SRC`·`OPENING_POSTER`, `#bubbleName` 초기 글자 `リク`), `README.md`.
- 테스트: `work/riku-forest-web-shots3/test-runner-playwright.py` — 완료 중 박수 4초 넘게 반복 유지, 체크 해제 즉시 12 반복 복귀, 체크 상태 재진입 시 박수 반복, 말풍선 이름표 `リク` 검증으로 갱신·추가.

## 2026-12-21 추가 11 — 스테이지 아래 UI 동물의 숲 스타일 개편 (도아 님 참조 디자인)
- 도아 님 첨부 참조 디자인(`attachments/2026-12-21/image-15f97453265e462e9b28036fd61c25a5.jpg`)에 맞춰 스테이지 아래 영역을 다시 디자인했다. `.stage`·`.opening`·`.tabs`·`#mainMenu`·`#board` 와 기존 ID·클래스·동작은 그대로다.
- **별무늬 배경(`body`)**: 크림 점선(`radial-gradient`) → 밑색 `#F7F0DF`(`--bg`, rgb 247,240,223) + 작은/중간 5각 별이 섞인 인라인 SVG data-URI 타일(240×240, `#F2E4BE`·`#EBD9AC`). `opening_smoke.py` 의 배경 검사도 새 별무늬 기준으로 갱신.
- **상단 버튼(`.action-row`)**: 왼쪽 `디데이 · 카운트다운 관리` = 크림 알약(`#FFFDF7`·테두리 `#DFC89D`·아래 입술 `0 3px 0 #E5D4B3`·글자 `#5A4228`), 오른쪽 `＋ 일정 / 할 일 추가` = 글로시 초록 알약(그라데이션 `#86D25E→#6DC24B→#56AB35`, 윗면 하이라이트·대각 광택, 아래 입술 `#448C28`, 흰 굵은 글씨). 390px 폭에서도 한 줄로 들어가도록 `white-space: nowrap`·여백 조정.
- **힌트(`.hint`)**: `건너뛰기`·`박수(04)` 는 `<b class="hl">` 로 연노랑 형광펜 강조(`#FBE7A8`).
- **아코디언(`.acc`)**: `#FFFDF7→#FBF5E6` 그라데이션·`border-radius: 22px`·`1.5px solid #E2CCA5`·아래 입술+부드러운 그림자, 열림 상태에 점선 내곽선(`::after`). 머리는 초록 삼각형(열림 ▼, 접힘 ▶는 크림 원 안), 짙은 갈색 제목 + 연갈색 개수, 접힘 시 오른쪽 `접힘 · 제목만`.
- **아이템 카드(`.item`)**: `#FFFDF9`·`border-radius: 16px`·`1.5px solid #EBDAB8`·아래 입술. 체크박스(`.item .chk`)는 체크 시 기존 잎 에셋(`media/leaf/leaf-press.png`) 위 흰 `✓`, 미체크 시 크림 원 + 옅은 잎 실루엣. 시간/종일 배지는 연노랑 알약(`#F3E5BA`·글자 `#7A5C2E`)에 `종일 ☀️` / `🕒 09:30 ~ 10:00` 형태. 완료 항목은 참조 디자인대로 취소선 없이 초록 잎으로만 구분. `수정` 은 크림 알약, `삭제` 는 연분홍 알약(`#FDECEC`·`#F0B7B7`·`#B94A48`). `+ 일정 추가` 는 전체 너비 점선 알약(`#FBF3E0`·`1.5px dashed #DEC79E`)에 초록 `+`.
- **푸터(`.foot`)**: 가운데 정렬 갈색 문구, `데모 데이터 처음으로 되돌리기` 는 물결 밑줄(`underline wavy #C9B28B`).
- 바뀐 파일: `styles.css`, `app.js`, `index.html`(캐시 버스터 `d686e076` — `styles.css`·`app.js`·`OPENING_SRC`·`OPENING_POSTER`), `README.md`, `work/opening-verify/opening_smoke.py`(배경 검사 갱신).
- 테스트: `test-runner-playwright.py` 123/123 · `verify_final.py` 30/30 · `verify_gakuran.py` 25/25 · `verify_hook.py` 7/7 · `opening_smoke.py` 24/24 · `broadcast_verify.py` 30/30 모두 PASS. 390×844 dpr2 스크린샷 `work/ui-redesign-verify/shots/below-390.png`.

## 2026-12-21 추가 12 — 홈·운동·공부 탭 UI 통일 (동물의 숲 스타일) + 기본 버튼 광택 제거
- 스테이지 아래 남은 탭(홈 `[data-panel="home"]`·운동 `[data-panel="exercise"]`·공부 `[data-panel="study"]`)과 공용 스타일을 메인 탭 참조 디자인에 맞춰 통일했다. `.stage`·`.opening`·`.tabs`·`#mainMenu`·`#board` 와 기존 ID·클래스·동작은 그대로다.
- **카드(`.card`)**: 옷장(`#wardrobeCard`)·운동 카드(`.exercise-card`)·운동 기록 폼(`#exForm`)·공부 카드(`.study-card`)에 아코디언과 같은 크림 카드(`#FFFDF7→#FBF5E6` 그라데이션·`border-radius: 22px`·`1.5px solid #E2CCA5`·아래 입술 `0 3px 0 #E9D5AE` + 부드러운 그림자)와 점선 내곽선(`::after`, `pointer-events: none`)을 적용. 자식 요소는 `position: relative; z-index: 1` 로 점선 위에 올린다.
- **버튼(`.btn-primary` / `.btn-soft`)**: 모든 기본·보조 버튼을 크림 알약·초록 알약으로 통일(메인 상단 `+ 일정 / 할 일 추가`, 운동 `기록 저장`, 다이얼로그 `저장`/`취소`, 옷장 카드 버튼). 도아 님 지시(2026-12-21)로 윗면 흰 하이라이트·대각선 광택(`::before`/`::after`)은 넣지 않고 깔끔한 초록 그라데이션 `#74C752→#56AB35` + 아래 입술 `0 3px 0 #448C28` 만 쓴다.
- **홈 탭 장면 바로가기(`.scene-switch`)**: 크림 3D 알약(`#FFFDF7`·`1.5px solid #DFC89D`·`0 2px 0 #E5D4B3`·글자 `#7A5329`)과 선택 상태(`.is-active`)는 초록 알약(광택 없는 `#74C752→#56AB35` 그라데이션·`0 2px 0 #448C28`·흰 굵은 글씨).
- **운동 탭**: 완료 체크박스(`.ex-chk`)를 메인 `.item .chk` 와 같은 나뭇잎 체크박스로 통일(체크 = `media/leaf/leaf-press.png` + 흰 `✓`, 미체크 = 크림 원 + 옅은 잎 실루엣). `#exMinutes` 입력칸은 크림 서브카드(`#FFFDF9`·`1.5px solid #EBDAB8`·`border-radius: 16px`·아래 입술) + 초록 포커스 링. 질문·상태·체크박스는 한 줄(질문 왼쪽·상태+나뭇잎 체크 오른쪽) 유지, 상태 글씨에 `word-break: keep-all`.
- **공부 탭**: `.study-item` 을 `.item` 과 같은 크림 서브카드(`#FFFDF9`·`1.5px solid #EBDAB8`·`border-radius: 16px`·아래 입술)로, 체크박스는 나뭇잎 체크박스, `쿠리` 배지는 핑크 그라데이션 입술 알약, 진행률(`2 / 4 완료`)은 노란 알약 칩, `오늘 공부 체크 초기화` 는 크림 알약 버튼.
- **다이얼로그(`.dlg`)**: 크림 그라데이션·`22px` 둥근 모서리·아래 입술, 입력칸(`.field input`·`select`)은 크림 서브카드 + 초록 포커스 링.
- **힌트(`.hint`)**: 홈(`#homeHint`)·운동·공부 힌트의 핵심 낱말(`우체통`·`리쿠`·`집 문`·`옷장`·`나가기` / `예!`·`나뭇잎 체크`·`리쿠` / `쿠리 말풍선`·`체크`)에 `<b class="hl">` 연노랑 형광펜 강조(`#FBE7A8`), `.hint` 에 `word-break: keep-all`.
- 참고: 이 앱에는 `+ 공부 추가` 버튼과 `.ex-history`(운동 기록 목록) 요소가 원래 없어 해당 스타일은 추가하지 않았다(새 기능은 만들지 않음).
- 바뀐 파일: `styles.css`, `index.html`(힌트 `.hl` 3곳·캐시 버스터 `3a3561a2`), `app.js`(캐시 버스터 `3a3561a2` — `OPENING_SRC`·`OPENING_POSTER`), `README.md`, `work/riku-forest-web-shots3/test-runner-playwright.py`(운동 완료 체크박스 검사를 나뭇잎 스타일로 갱신).
- 테스트: `test-runner-playwright.py` 123/123 · `verify_final.py` 30/30 · `verify_gakuran.py` 25/25 · `verify_hook.py` 7/7 · `opening_smoke.py` 24/24 · `broadcast_verify.py` 30/30 모두 PASS. 390×844 dpr2 스크린샷 `work/ui-tabs-verify/shots/final/`.

## 2026-12-22 추가 13 — 30초 아침 방송(기본 복 바지) · 4초 고민 루프(03t) (도아 님 지시)
- **통합 아침 방송 `01u` 교체**: `media/01_broadcast-unified.mp4` 를 새 30.00초 영상(`attachments/2026-12-22/morning-broadcast-30s-briefing-pants-integrated-6927434d90324e7ba736d8e28109fbf6.mp4`, 1280×720 · 24fps · H.264 + AAC, MD5 `e1ca4caa7772232e6ae504f097381f27`)으로 교체했다. 화면은 그대로 `<video muted playsinline autoplay>` 라서 음성 트랙이 있어도 자동재생이 막히지 않는다(앱은 소리를 내지 않음).
  - 실측 타임라인: 말하기·리액션 `0~18.50s`(0~4s 꽃·음표 리액션) → 박수 `18.50~21.50s` → 손 내리고 일어나 이동 `21.50~25.50s`(약 24.25s 일어섬) → 책상 오른쪽에서 메뉴를 가리킴 `25.50~30.00s`.
  - 말풍선 자동 넘김 경계: ① 인사 `0.00s` → ② 오늘의 일정 `6.00s` → ③ 오늘의 할 일 `12.20s` → ④ 박수 마무리 `18.50s` → 브리핑 메뉴 `26.85s`. 예비 타이머(영상이 흐를 때 멈춘 경우)도 `[6000, 12200, 18500, 26850]ms`.
  - ④줄이 뜰 때 같은 `<video>` 안에서 박수 구간 `18.50s` 로 이동(seekable일 때만) — 이전과 동일.
- **고민 루프 `03t` 신규**: `media/03_briefing_menu-thinking-loop.mp4`(4.00s · 1280×720 · 24fps · 무음 · 이음새 없는 루프, MD5 `fca00ec5b71fc12812f2e2e971c2cf83`). 브리핑 메뉴 배경·대기 영상으로 `loop:true` 로 계속 반복 재생한다. 첫 프레임이 01u 의 `26.85s` 포인팅 자세와 같아 그 시점에 `<video src>` 를 03t 로 바꾸면 자세가 튀지 않는다. 교체 중 빈 화면을 덮도록 첫 프레임 JPEG 포스터(`media/03_briefing_menu-thinking-loop-poster.jpg`)를 붙인다.
  - 자동: 01u 가 `26.85s` 에 들어오면(또는 `ended`) `openBriefingMenu()` → 03t 루프로 넘기고 브리핑 메뉴를 연다(루프 첫 프레임이 준비되면 표시, 최대 1.5초 뒤 표시).
  - 건너뛰기 `>>`·말풍선 ④줄 탭: 곧바로 03t 루프 + 브리핑 메뉴(예전 `03_briefing_menu-appear.mp4` 재생은 끊음, 파일은 남겨 둠).
  - 메뉴 화면에서 항목 체크 → `04` 박수 뒤 다시 `03t` 루프 반복(`player.play(['04','03t'], {loop:true})`).
  - `03_briefing_menu-thinking-loop-poster.jpg` 외 `media/` 의 다른 클립은 그대로다.
- **캐시 버스터 `c8a1f3d2`**: `index.html` 의 `styles.css?v=`·`app.js?v=`, `app.js` 의 `ASSET_VER`(OPENING_SRC·OPENING_POSTER·01u·03t URL 의 `?v=`). 같은 파일명으로 내용이 바뀐 01u 는 `media/01_broadcast-unified.mp4?v=c8a1f3d2` 로 요청해 iOS Safari 가 이전 영상을 캐시에서 쓰지 않게 했다.
- 바뀐 파일: `app.js`, `index.html`, `media/01_broadcast-unified.mp4`, `media/03_briefing_menu-thinking-loop.mp4`(신규), `media/03_briefing_menu-thinking-loop-poster.jpg`(신규), `README.md`.
- 테스트(로컬): `broadcast_verify.py` 34/34 · `test-runner-playwright.py` 123/123 · `opening_smoke.py` 24/24 · `bubble_fit_check.py` 12/12 · `verify_final.py` 30/30 · `verify_gakuran.py` 25/25 · `verify_hook.py` 7/7 모두 PASS. (`test-runner-playwright.py` 의 디데이·이월 검사는 2026-12-21 하드코딩을 실행일 기준 날짜 계산으로 바꿔 12-22 이후에도 통과한다.)
- 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-22 추가 14 — 아잉(민트) 날개옷 12종 장면·오프닝 반영
- **민트 후드(`state.outfit === 'mint'`) 장면 세트**: `media/scene-outfits.json` 의 `outfits.mint` 에 아잉(민트) 날개옷 세트 클립 14개를 등재했다(원본 클립 파일명 → `media/NN_…_mint.mp4` 로 재생). 원본 12종 세트 중 2종은 같은 영상을 재사용한다: `reaction_dialogue-smile_mint.mp4` ← `15_dialogue_riku-talk_mint.mp4`(리쿠 웃음), `reaction_wave_mint.mp4` ← `06_house_idle-greet_mint.mp4`(집 앞 손 흔들기).
  - 등재 클립: `01_broadcast-unified.mp4`, `03_briefing_menu-thinking-loop.mp4`, `04_briefing_check-clap.mp4`, `06_house_idle-greet.mp4`, `07_house_mailbox-idle.mp4`, `08_house_celebrate.mp4`, `09_house_enter.mp4`, `12_exercise_loop.mp4`, `13_exercise_ask.mp4`, `14_dialogue_kuri-talk.mp4`, `15_dialogue_riku-talk.mp4`, `reaction_exercise-clap.mp4`, `reaction_dialogue-smile.mp4`, `reaction_wave.mp4`.
  - **아직 없는 클립은 기본 클립 그대로**: `10_house-interior_idle.mp4`, `11_house_exit.mp4`, `18_wardrobe_preview.mp4` 은 세트에 없어 목록에 넣지 않았다(민트 상태에서도 요청·재생 모두 기본 `media/NN_….mp4`, 404 요청 없음). 민트 옷장 미리보기 배경은 기존처럼 `previewClip()` 이 `20_wardrobe_done.mp4`(기본 파일)를 쓴다.
  - **포스터도 옷별로**: `setVideo` 가 `03t` 처럼 `poster` 가 있는 클립은 `outfitScenePoster()` 로 `media/03_briefing_menu-thinking-loop_mint-poster.jpg`(루프 첫 프레임에서 추출)를 붙인다. `?v=` 가 붙은 클립(01u·03t)도 영상 오류 시 원래 클립으로 폴백하도록 오류 핸들러의 파일 비교에서 쿼리스트링을 뺐다.
- **민트 오프닝**: `state.outfit === 'mint'` 이면 오프닝이 `media/opening/opening_mint.mp4`(1280×720·60fps·6.97초, 아잉 날개옷)와 `media/opening/opening_mint-poster.jpg`(5.5초 프레임)로 재생된다. 민트 오프닝 로드 실패 시 기본 오프닝으로 한 번 폴백한다. 기본 복 오프닝(`opening-basic.mp4`)은 그대로다.
- **원본 파일**: 모두 `work/slack-muse-review/mint-wing*` 의 검증된 원본을 변환 없이 그대로 복사했다(예: `01_broadcast-unified_mint.mp4` MD5 `98f1a228174a1432df5884b0a7840435`, `opening_mint.mp4` MD5 `f4cc9d68db1259a652101102babc09d9`).
- **캐시 버스터 `750ec415`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`(OPENING_SRC·OPENING_SRC_MINT·OPENING_POSTER·OPENING_POSTER_MINT·01u·03t 의 `?v=`).
- 바뀐 파일: `app.js`, `index.html`, `media/scene-outfits.json`, `README.md`, 신규 미디어 17개(장면 `*_mint.mp4` 14개 + `opening/opening_mint.mp4` 1개 + 포스터 `*_mint-poster.jpg` 1개·`opening/opening_mint-poster.jpg` 1개).
- 테스트(로컬): 새 검증 `work/mint-outfit-verify/verify_mint.py` 29/29 PASS · `test-runner-playwright.py` 123/123 · `broadcast_verify.py` 34/34 · `opening_smoke.py` 24/24 · `verify_final.py` 30/30 · `verify_gakuran.py` 25/25 · `verify_hook.py` 6/7(실패 1건은 "매니페스트가 비어 있다"는 이전 기준선 단언 — 이제 민트 세트가 등재되어 의도대로 바뀐 것).
- 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-23 추가 15 — 홈 완료 리액션(04 제거·08만) · 광장 완료 영상(16·17) 제거 · 전환 깜빡임 수정
- **홈 탭에서 주민센터 `04` 금지**: `handleTodoChange`(마지막 할 일)·`playTodoClap`·`toggleAllBoard`(전체)·`toggleEvent` 모두 `ui.tab === 'home'` 이면 `04_briefing_check-clap` 을 틀지 않고 집 앞 축하 `08_house_celebrate` 로 반응한다.
  - 홈 우체통 게시판에서 할 일/일정 체크(마지막이 아닐 때): 게시판 peek → `08` → peek 해제 + `07` 우체통 앞 루프.
  - 홈에서 마지막 할 일 체크·전체 선택: 바로 `playCelebrate()` → `08` (게시판은 조용히 닫힘) → 끝나면 `resumeBase()` → `06`.
  - 홈·게시판 닫힘 `playTodoClap()`: `['08', '06']` 루프. 메인 탭 `04` 박수는 그대로.
- **광장 완료 영상 `16`·`17` 제거**: `playCelebrate()` 는 홈에서 `['08']` 하나만 재생한다(기본 복 광장 영상 2개가 연달아 나오던 문제). CLIPS 정의는 남겨 두되 어디서도 재생하지 않는다.
- **전환 깜빡임 제거**: `setVideo()` 의 `video.removeAttribute('src'); video.load();` 를 제거하고, src 를 바꾸기 전 `freezeCurrentFrame()` 이 지금 `#bgVideo` 프레임을 `.stage` 안 `#freezeCanvas`(DOM 상 `#bgVideo` 바로 다음, `pointer-events: none`, 오버레이 UI 아래)에 복사해 덮는다. 새 클립이 `playing` 하면 `requestAnimationFrame` 한 번 뒤 캔버스를 숨기고, 재생이 시작되지 않아도 1.5초 안전 타이머가 숨긴다. `drawImage` 는 try/catch(준비 안 됨·제약 시 캔버스 없이 기존 전환).
- **캐시 버스터 `e3b7d6a2`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `index.html`, `styles.css`, `README.md`.
- 테스트(로컬): 새 검증 `work/finish-reaction-verify/verify_fix.py` 20/20 PASS · `work/mint-outfit-verify/verify_mint.py` · `work/riku-forest-web-shots3/test-runner-playwright.py` · `broadcast_verify.py` · `opening_smoke.py` 결과는 handoff 보고 참조.

## 2026-12-23 추가 16 — 메뉴 탭 시 05 없이 바로 브리핑 게시판
- **`openBriefing(tabKey)` 정리**: 브리핑 메뉴 버튼(`오늘의 일정`·`오늘의 할 일`·`이번 주 일정`)을 누르면 `05_briefing_panel-open.mp4` 를 재생하지 않고 곧바로 `openBoard('briefing', tabKey)` 로 게시판을 연다. `ui.mainPhase='panel'`·`ui.menuVisible=false`·`hideBubble()`·`applyOverlays()` 는 그대로 두며, 배경은 지금 재생 중인 고민 루프 `03t`(기본 복·민트 후드 모두 포함)가 끊김 없이 계속 반복된다.
- **`CLIPS['05']`**: 사용 안 함 주석 추가(파일·정의는 남김). `16`·`17` 과 같은 처리.
- **캐시 버스터 `5d0a7f3c`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `index.html`, `README.md`.
- 테스트(로컬): `work/broadcast-verify/broadcast_verify.py` 34/34 · `work/riku-forest-web-shots3/test-runner-playwright.py` 125/125 · `work/finish-reaction-verify/verify_fix.py` 21/21 · `work/mint-outfit-verify/verify_mint.py` 30/30 PASS. (각 스크립트의 `05` 기대값을 "05 없이 바로 게시판 + 03t 루프 유지"로 수정)

## 2026-12-28 추가 17 — 뮤즈 새 영상 5종 중 통과 3종(2·3·4번) 반영
- **2번 홈 집 실내(민트 날개옷) → `media/10_house-interior_idle_mint.mp4`(신규)**: 원본 `work/slack-muse-review/1798421317.527279/home-indoor-mint-wing-outfit-final-v2.mp4`(1280×720 · 24fps · 8.00s · 192프레임 · 무음, MD5 `bbeb81427069a74cfc74478080f8fc06`)를 변환 없이 그대로 복사. `media/scene-outfits.json` 의 `outfits.mint` 에 `10_house-interior_idle.mp4` 를 등재해 민트 후드일 때 홈 실내가 `_mint` 클립으로 재생된다.
- **3번 옷장 갈아입기 완료(기본형) → `media/20_wardrobe_done.mp4` 교체**: 원본 `final-1280x720-24fps-4s-silent.mp4`(1280×720 · 24fps · 4.00s · 96프레임 · 무음, MD5 `34eb55d2cb6d2e770d22e5ee62d5ce2a`). 기존 `20_wardrobe_done.mp4`(민트 옷장 클립)는 `media/20_wardrobe_done_mint.mp4` 로 남기고 `outfits.mint` 에 `20_wardrobe_done.mp4` 를 등재해, 민트 후드의 옷장 미리보기 배경(`previewClip()` → `20`)은 기존처럼 민트 클립으로 재생된다.
- **4번 기본형 옷장 대기(무한루프) → `media/18_wardrobe_preview.mp4` 교체**: 원본 `wardrobe-idle-loop-final.mp4`(1280×720 · 24fps · 4.00s · 96프레임 · 무음, MD5 `76a17d6cafba0fe3e0f8daa5e048daa9`, 루프 MAE 1.32/255). 기본 복·가쿠란 옷장 배경(`previewClip()` → `18`)이 이 클립으로 바뀐다.
- **캐시 버스터 `92fa6e2d`**: `index.html`(`styles.css?v=`·`app.js?v=`), `app.js` 의 `ASSET_VER`, 바뀐 클립 `CLIPS['10']`·`CLIPS['18']`·`CLIPS['20']` 에 `v: ASSET_VER`(`?v=`), `OUTFIT_SCENE_MANIFEST` 에도 `?v=${ASSET_VER}`.
- 바뀐 파일: `app.js`, `index.html`, `media/scene-outfits.json`, `README.md`, `media/10_house-interior_idle_mint.mp4`(신규), `media/20_wardrobe_done_mint.mp4`(신규·기존 민트 클립 보존), `media/20_wardrobe_done.mp4`(교체), `media/18_wardrobe_preview.mp4`(교체).

## 2026-12-28 추가 18 — 탭 이름 수정·기록하기 개편·탭 이름 연동·하단 접기/펼치기(위츄)
도아 님 지시(스크린샷 `IMG_4369`·`IMG_4370`·`IMG_4371` + 추가 요청 5번)를 반영했다.

- **상단 `영상만` 버튼 제거**: `#overlayToggle` 버튼과 `renderOverlayToggle()`·클릭 핸들러를 삭제했다. 오버레이는 항상 켜짐으로 고정(`loadState()` 에서 `settings.overlays = true`)이라 예전에 `overlays:false` 가 저장돼 있던 기기에서도 화면이 복구된다. 일반 모드에서는 `.top-actions` 줄 자체를 숨기고, 편집자 모드(`?edit=1`)에서는 `편집자 모드 해제` 버튼만 보인다.
- **나뭇잎 탭 이름 수정 (연필 버튼)**: 4탭 행(`.tabs-wrap`) 오른쪽 위에 30×30 원형 연필 버튼(`#tabEdit`)을 추가했다. 누르면 확인창(`#tabEditConfirm`, 제목 `수정하시겠습니까?`, `예`/`아니오`)이 뜨고, `아니오`(또는 바깥 탭·Esc)는 그대로 닫히며, `예` 는 이름 입력 상태를 연다.
  - 입력 상태: 나뭇잎 위에 4개 이름 입력칸(`.tab-name-input`, 최대 8자)이 열리고, 연필 버튼과 같은 오른쪽 위 자리가 초록 `수정 저장하기` 버튼(`#tabEdit`)으로 바뀐다. `수정 저장하기` 또는 Enter 로 저장, Esc 로 취소. 저장 중에는 탭 전환이 잠긴다.
  - 저장값: `state.tabLabels = { main, home, exercise, study }` (기본 `메인`·`홈`·`운동`·`공부`) → `localStorage` 에 저장되어 새로고침 뒤에도 유지. 빈 값은 직전 값으로 되돌린다. 긴 이름은 탭 칸 안에 맞게 글자 크기를 자동으로 줄인다(`fitTabTitle`).
- **탭 이름 자동 연동**: 탭 이름을 바꾸면 아래 문구가 모두 바뀐 이름으로 자동 반영된다.
  - **운동 탭**: 말풍선 질문 `오늘 {운동} 끝나셨나요?`, 카드 질문 `.ex-q`, 완료 말풍선 `와! 오늘 {운동} 완료! 정말 멋져요!`·`오늘 {운동} 완료! 정말 멋져!`, 완료/취소 토스트, 체크박스 `aria-label`, 기록 오류 문구.
  - **공부 탭**: 말풍선 `오늘 {공부} N개 중 M개 했어!`·`오늘 {공부} 항목이 아직 없어!`·`오늘 {공부} 전부 끝냈어! 정말 대단해! 🎉`, 초기화 버튼 `오늘 {공부} 체크 초기화`, 안내 문구 `오늘 {공부}를 몇 개 했는지`, 빈 목록 문구, 초기화 토스트.
  - **홈 탭**: `{홈} 장면 바로가기`(라벨 + 그룹 aria-label).
  - 구현: 정적 문구는 `[data-tab-name="<탭>"]` 스팬을 `renderTabLabels()` 가 채우고, 말풍선 줄은 `text: () => ...` 함수로 `tabLabel(tab)` 을 부른다. 저장 직후 화면에 떠 있는 말풍선도 `refreshBubbleText()` 로 즉시 바꾼다.
- **운동 탭 개편**:
  - 오른쪽 위 상태 문구를 **`전체완료`** 로 바꿨다(`#exStatus`, 테두리 없는 글자 버튼). 나뭇잎 체크(`#exChk`)와 같은 상태로 토글된다(글자를 눌러도 켜고 꺼짐, `aria-pressed`/`.is-done` 연동). 안내 설명 박스(`말풍선 안 예! ...`)는 삭제했다.
  - 하단 카드 제목을 **`기록하기`** 로 바꾸고 `항목 작성` 텍스트 입력칸(`#exText`) + `시간(분)` 입력칸(`#exMinutes`) + `기록 저장` 버튼으로 개편했다.
  - 저장한 기록은 `state.exercise['YYYY-MM-DD'].records = [{ id, text, minutes }]` 에 쌓여 `localStorage` 에 영구 저장된다. 목록(`#exLog`) 각 항목에 `수정`/`삭제` 버튼이 있고, 수정은 그 자리에서 항목·시간 입력칸 + `저장`/`취소`, 삭제는 확인창 뒤 삭제. 빈 항목·1~300 밖 시간은 오류 문구를 보여 준다. 전체완료를 해제해도 기록 목록은 남는다.
- **공부 탭**: 하단 카드 상단의 `쿠리` 뱃지 + `오늘은 얼마나 똑똑해졌엉?` 줄(`.kuri-row`)을 삭제해 체크리스트가 바로 나온다.
- **하단 영역 접기/펼치기 (위츄 느낌 토글)**: 나뭇잎 메뉴 바로 아래 중앙에 테두리 없는 작은 날개 + 별 + 날개 SVG 버튼(`#panelsToggle`, `.wichu`, 104×44 터치 영역)을 두었다.
  - 누르면 하단 패널 `<main id="panels">` 이 접히고/펼쳐진다. 4개 탭 모두에서 동작하며 접힘 상태는 `state.settings.panelsCollapsed` 로 `localStorage` 에 저장된다.
  - 접힘 상태 피드백: `is-collapsed` 일 때 양쪽 날개가 살짝 내려가고 가운데 별이 45° 회전·축소되며 은은한 노란 빛이 돈다. 누를 때 `wichuPop` 팝, 작은 반짝별은 은은하게 트윙클(모션 최소화 설정 시 정지). 접혀 있어도 버튼은 화면에 남아 다시 눌러 펼칠 수 있다.
- **캐시 버스터 `7c4e2a91`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `index.html`, `styles.css`, `README.md`.
- 테스트(로컬 390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-tab-verify/verify_tabs.py` 110/110 PASS (스크린샷 `work/riku-tab-verify/shots/local/`). 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 19 — 별 토글 교체 · 일반 모드 민트 후드 갈아입기 · 영상 프레임 빈틈 제거
도아 님 선택·지시 3건을 반영했다. (추가 18의 위츄 날개+별+날개 토글은 아래 2D 별 버튼으로 교체)

- **접기/펼치기 토글을 2D 코코아 브라운 별로 교체**: `#panelsToggle` 안의 기존 위츄 SVG(날개+별+날개·그라데이션·반짝별)를 삭제하고, 단일 `<path>` 의 2D 플랫 5각 별 SVG(`.toggle-star`, `viewBox="0 0 50 50"`, 25×25px, 시각 크기 약 23px)로 바꿨다.
  - 색은 도아 님이 고른 3번 코코아 브라운 `#A89272`(fill·stroke 동일). 입체감·그라데이션·그림자·테두리 박스 없음. 모서리는 `stroke-linejoin="round"`(stroke-width 5)로 살짝 둥글게 했다.
  - 터치 영역은 기존 104×44 그대로(나뭇잎 바로 아래 중앙). 접힘 상태 피드백은 `rotate: 180deg` + `opacity: 0.72` 의 미세한 회전·투명도 변화만 두고, 누를 때 살짝 커지는 `starPop`(scale 1→1.16→1)만 유지했다(모션 최소화 설정 시 정지).
  - 4개 탭 접기/펼치기 동작·`aria-expanded`·`state.settings.panelsCollapsed` 저장·새로고침 유지는 그대로다.
- **일반 모드(편집자 모드 해제)에서도 민트 후드 갈아입기 허용**: `canWearOutfit(id)` 를 추가해 편집자 모드가 아니어도 `default`(기본 복)·`mint`(민트 후드) 카드는 누르면 바로 갈아입는다.
  - 민트 후드는 완성된 옷이라 일반 링크에서도 바로 갈아입힌다. 기본 복도 함께 허용해 민트로 갈아입은 뒤 기본 복으로 되돌아올 수 있게 했다(민트에 갇히지 않음).
  - 가쿠란처럼 아직 준비 중인 옷은 일반 모드에서 계속 `아직 준비 중입니다` 토스트만 띄우고 옷을 바꾸지 않는다. 편집자 모드(`?edit=1`)에서는 기존처럼 세 옷 모두 갈아입힌다.
  - 일반 모드에서 민트로 갈아입으면 `state.outfit='mint'` 로 저장되어 새로고침 뒤에도 민트(배경 클립 `20_wardrobe_done_mint.mp4`, 정지 이미지 `riku-mint/front-still.png`)가 유지된다.
- **모든 영상 프레임 테두리-영상 간 1px 빈틈 제거**:
  - 원인: `.stage` 의 `border: 2px` 때문에 영상이 padding box 안에서만 그려지고, `aspect-ratio: 16/9` 상자에서 테두리 두께를 뺀 내용 영역의 비율이 16:9 와 달라져 `object-fit: contain` 이 좌우에 약 1.5px 여백(#E8DFC8)을 남겼다(모서리에도 틈).
  - 수정: `.stage` 의 실제 border 를 없애고 `.stage::after`(inset 0, `border-radius: inherit`, `box-shadow: inset 0 0 0 2px var(--line-strong)`, `pointer-events: none`, `z-index: 120`)로 2px 테두리 링을 모든 스테이지 내부 레이어(영상·오프닝(100)·오버레이) 위에 덮는다. `.bg-video`·`.freeze-canvas`·`.opening-video` 는 `inset: -1px`, `width/height: calc(100% + 2px)`, `object-fit: cover` 로 스테이지 밖으로 1px 씩 넘치게(bleed) 깔아 `overflow: hidden` 과 링 아래로 감춘다.
  - 메인·홈(집 앞·집 안·옷장)·운동·공부·드레스룸·오프닝까지 모두 같은 `.stage` 프레임을 쓰므로 한 번에 적용된다. 모바일 레티나에서도 링이 영상 위를 덮어 둥근 모서리까지 빈틈이 보이지 않는다.
- **캐시 버스터 `d47a2b9e`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `index.html`, `styles.css`, `README.md`.
- 테스트(로컬 390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-star-verify/verify_star_gap_mint.py` 41/41 PASS — 별 토글 마크업·색·크기(확대 실측 23.0×22.3px)·4탭 접기/펼치기/새로고침 유지, 일반 모드 민트 후드 갈아입기·가쿠란 차단·기본 복 복귀·새로고침 유지·편집자 모드 가쿠란 유지, 메인/홈 3장면/드레스룸/운동/공부/오프닝/메인 dpr3 확대에서 테두리 안쪽 빈틈(#E8DFC8) 0픽셀. 스크린샷 `work/riku-star-verify/shots/local/`. 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 20 — 일반 모드 가쿠란 차단 보강(원인 수정) · 오프닝 중 연필·별 버튼 숨김
도아 님이 일반 링크에서 가쿠란을 눌렀을 때 `가쿠란으로 갈아입었어요` 토스트가 뜨고 실제로 갈아입혀진 문제를 고쳤다.

- **원인 1 — 편집자 모드 저장값이 일반 링크까지 편집자 모드로 열었음**: 예전에는 `?edit=1` 로 한 번 열면 `localStorage['riku-editor']='1'` 이 남아, `?edit` 이 없는 일반 링크(`?v=d47a2b9e`)도 `editorOn=true`(편집자 모드)로 열렸다. 같은 메시지로 받은 편집자 링크(`?edit=1&v=…`)를 한 번이라도 열면 그 뒤 일반 링크에서 가쿠란이 갈아입혀졌다.
  - 수정: `editorOn` 을 URL 의 `?edit=1` 로만 켠다. `?edit` 이 없는 일반 링크·`?edit=0` 은 항상 일반 모드로 열고 남아 있던 `localStorage['riku-editor']` 저장값을 지운다(새로고침해도 편집자 링크는 주소에 `?edit=1` 이 남아 유지됨). `[편집자 모드 해제]` 버튼은 그대로 저장값과 URL 의 `edit` 값을 지운다.
- **원인 2 — 편집자 모드에서 입었던 가쿠란이 저장값(`state.outfit='gakuran'`)에 남아 일반 링크에서도 입혀짐**: 일반 모드로 열 때 `state.outfit` 이 기본 복·민트 후드가 아니면 `default` 로 되돌리고 저장한다. 편집자 모드에서 `[편집자 모드 해제]` 를 눌러 일반 모드로 돌아오는 순간에도 같게 기본 복으로 되돌린다.
- **원인 3 — `[data-outfit]` 위임 클릭 핸들러가 권한 확인 없이 `ui.wardrobeSel` 에 가쿠란을 넣었음**: `canWearOutfit()` 확인을 추가해 일반 모드에서는 가쿠란을 선택조차 하지 않게 했다. 카드 클릭(`.dr-outfit` → `changeOutfit({fromCard:true})`)·`[갈아입기]` 버튼(`changeOutfit()`) 모두 `changeOutfit()` 첫 줄에서 다시 `canWearOutfit()` 을 확인하므로 일반 모드에서는 어느 경로로도 옷이 바뀌지 않고 `아직 준비 중입니다` 토스트만 뜬다. 일반 모드에서 갈아입을 수 있는 옷은 기본 복(`default`)·민트 후드(`mint`)뿐이다.
- **오프닝 영상 재생 중 연필·별 버튼 숨김**: `body.is-opening` 일 때 `.tabs`(나뭇잎 줄)와 `.panels`·`.foot` 은 이미 `display:none` 이었지만, `.tabs` 밖에 있는 탭 이름 연필 버튼(`#tabEdit`, `.tab-edit`)과 접기/펼치기 별 버튼(`#panelsToggle`, `.panels-toggle-row`)이 남아 있었다. `body.is-opening .tab-edit, body.is-opening .tab-edit-fields, body.is-opening .panels-toggle-row { display:none !important; }` 를 추가해 오프닝 중에는 함께 숨긴다.
- **캐시 버스터 `e6a1c4f9`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `styles.css`, `index.html`, `README.md`.
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-gakuran-verify/verify_gakuran_lock.py` 로컬 27/27 PASS · 라이브(`?v=e6a1c4f9`) 27/27 PASS — 일반 링크 가쿠란 카드/`[갈아입기]`/`changeOutfit()` 직접 호출 모두 `아직 준비 중입니다`만 뜨고 옷 유지, `riku-editor=1`+`outfit=gakuran` 저장값이 남은 일반 링크도 일반 모드·기본 복으로 정리, 편집자 링크를 먼저 연 뒤 같은 브라우저에서 일반 링크로 가도 차단, 편집자 모드 가쿠란 갈아입기·편집자 모드 해제 시 기본 복 복귀, 일반 모드 민트/기본 복 전환·새로고침 유지, 오프닝 재생 중 연필·별 버튼 숨김(일반·편집자 모두)과 오프닝 끝난 뒤 복귀. 기존 검증 `work/riku-star-verify/verify_star_gap_mint.py` 라이브 41/41 PASS. 스크린샷 `work/riku-gakuran-verify/shots/local/`·`shots/live/`. 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 21 — 🎵 BGM·효과음 입히기 + 사운드 버튼(음량 조절 · 음소거 · 배경음악 선택)
도아 님이 고르신 다음 단계(**BGM·효과음 먼저 앱에 입히기**)와 추가 요청(**BGM 음량 조절 + 음소거 버튼**, **왼쪽 위 스피커 버튼 → 눌러서 음량 조절 탭 열기 → 다시 누르면 닫히며 저장**)을 반영했다.
같은 날 도아 님이 완성한 **`NCT WISH Ode to Love`** 도 바로 추가해 달라고 하셔서, 음량 조절 탭 안에 **배경음악 선택 목록(🎲 랜덤 · NCT WISH STEADY · NCT WISH Ode to Love)** 을 함께 넣었다(랜덤은 곡이 끝날 때마다 등록된 곡 중 다른 곡을 골라 이어 재생, 첫 재생도 랜덤).

- **BGM 2곡 — `NCT WISH STEADY` · `NCT WISH Ode to Love` (`media/audio/bgm/`)**
  - `nct-wish-steady.m4a` ← `downloads/NCT WISH STEADY.m4a`(44.1kHz 스테레오 AAC 199k · 2분 57.7초)를 웹용 **128k AAC m4a + faststart**(2.9MB)로 변환.
  - `nct-wish-ode-to-love.m4a` ← `downloads/NCT WISH Ode to Love.m4a`(AAC 200k · 3분 15.3초)를 같은 **128k AAC m4a + faststart**(3.1MB)로 변환.
  - `BGM_TRACKS = [{ id:'steady', title:'NCT WISH STEADY', file }, { id:'ode', title:'NCT WISH Ode to Love', file }]` — 곡이 더 늘면 여기에만 추가하면 선택 목록·랜덤 추첨에 자동으로 들어간다. 선택 항목은 `BGM_OPTIONS`(`random` 🎲 랜덤 + 곡별).
  - **배경음악 모드 (`audioSet.bgmTrack`, 기본 `random`)** — `random`: 첫 재생부터 등록된 곡 중 랜덤, 곡이 끝나면(`ended`) 직전 곡을 뺀 다른 곡을 랜덤으로 골라 바로 이어 재생(`<audio loop=false>`). `steady` / `ode`: 그 곡만 루프 재생(`<audio loop=true>`). 선택하는 즉시 `setBgmTrack()` 이 `src` 를 바꿔 끊김 없이 새 곡을 재생한다.
  - 기본 음량 **30%**(`BGM_DEFAULT_VOLUME = 30`, 영상·효과음을 덮지 않는 은은한 볼륨).
- **Web Audio API 믹싱 (iPhone Safari `<audio>.volume` 읽기 전용 대응)**
  - BGM: `<audio>` → `MediaElementAudioSourceNode` → `bgmGain` → `master` → `destination` (STEADY·Ode to Love 두 곡 모두 같은 파이프라인).
  - 효과음: 첫 로드 때 `fetch` + `decodeAudioData` 로 6종을 미리 받아 두고 `AudioBufferSourceNode` → (효과음별 볼륨 GainNode) → `sfxGain` → `master` 로 재생한다(지연 적은 프리로드 풀).
  - 음량·음소거는 모두 `GainNode.gain` 으로 조절한다 — 슬라이더를 움직이는 대로 `setTargetAtTime` 으로 실시간 반영된다.
  - **첫 사용자 터치 unlock**: `pointerdown`·`touchstart`·`keydown`·`click`(capture) 에서 `AudioContext.resume()` + BGM `play()`. 오프닝 영상 중에는 BGM 을 시작하지 않고, 오프닝이 끝나거나 건너뛸 때 BGM 을 시작한다. 첫 터치 직후 `resume()` 을 기다리는 동안 들어온 효과음(그 터치가 누른 버튼)은 `pendingSfx` 에 잠깐 모았다가 이어서 재생한다.
  - 설정은 `localStorage['riku-audio/v1']` = `{ bgmVolume(0~100), muted, sfx, bgmTrack }` 에 저장한다(데모 데이터 초기화와 무관).
- **사운드 버튼(상단 로고 줄 왼쪽 위) · 음량 조절 탭**
  - 크림(#FFFDF6)·브라운(#6B5638)·초록(#6FBF68) 톤의 38×38 원형 스피커 버튼 `#soundBtn` — `.topbar` 왼쪽 위에 절대 배치라 로고·스테이지·나뭇잎 탭 등 컨펌 디자인을 가리지 않는다(390px 실측: 버튼 9,16~47,54 / 로고 94,12~296,135 겹침 없음). 오프닝 중에는 `body.is-opening .sound-ctl { display:none }` 로 함께 숨긴다.
  - **스피커 버튼 누르기 → 음량 조절 탭(`#soundPop`) 열림**, **다시 누르기 → 닫히면서 저장**(탭 바깥을 눌러도 닫히며 저장). 슬라이더를 움직일 때도 즉시 저장·반영된다.
  - 탭 내용: 지금 재생 중인 곡(`#soundTrack`, `♫ NCT WISH …`) · **배경음악 선택 목록**(`#soundTracks` — `🎲 랜덤` · `NCT WISH STEADY` · `NCT WISH Ode to Love`, 고른 항목만 초록 `is-on`/`aria-pressed=true`, 목록이 두 줄로 접혀도 탭 안에 들어감) · **BGM 음량 슬라이더 0~100% + % 표시** · **음소거 토글**(`#muteBtn`, 누르면 BGM·효과음 모두 0, 라벨 `음소거 ↔ 음소거됨`, 아이콘 🔊↔🔇, 스피커 버튼도 음소거 아이콘 `is-quiet`) · **효과음 토글**(`#sfxBtn`, 꺼짐/켜짐).
- **효과음 매핑 (`media/audio/sfx/` — 원본 `work/riku-sound/` 는 그대로 보존)**
  - `btn.wav` ← `btn_clean.wav` 그대로: 나뭇잎 4탭 전환, 일반 버튼(수정/삭제/저장/돌아가기/건너뛰기 등), 별 토글(`#panelsToggle`), 브리핑 메뉴 버튼, 탭 이름 연필 편집 버튼 등 (문서 클릭 위임으로 `<button>` 공통 적용, 말풍선·핫스팟·나뭇잎 체크박스·사운드 설정 버튼은 제외).
  - `ding.wav` ← `ding_clean_v2.wav`(앞 멜로디를 걷어낸 더 깔끔한 쪽): 오늘의 할 일·일정·공부 체크 완료, 운동 체크 완료(첫 타격).
  - `talk.m4a` ← `talk_voice.wav`(44.1kHz 모노 AAC 96k): 말풍선 대사 표시·넘김(`typeLine`)마다 14.4초 원본 안의 문장 8구간(`TALK_PHRASES`) 중 하나를 번갈아 짧게(0.4~2.0초) 재생. **0.7초 쿨다운**(`TALK_COOLDOWN_MS`)과 직전 말소리 페이드아웃으로 빠르게 넘겨도 겹치지 않는다.
  - `shabang.wav` ← `shabang.wav`(앞뒤 무음 컷 + 피크 0.85 보정): 드레스룸에서 옷 갈아입기 완료(`changeOutfit` 성공).
  - `flower.m4a` ← `flower.wav`(앞 무음 컷 + 피크 0.85 보정): 오늘의 할 일 전부 완료 축하(`playCelebrate`).
  - `sinbaram.m4a` ← `sinbaram.wav`(피크 0.85 보정): 운동 완료(`exerciseDone`), 공부 전부 완료.
  - 긴 리액션(flower·sinbaram·shabang)은 한 채널(`audio.big`)만 써서 새 리액션이 오면 앞의 것을 짧게 페이드아웃한다. 원본 녹음 중 `shabang`(피크 -30.7dB)·`flower`(-24.3dB)·`sinbaram`(-19.2dB)은 너무 작아서 웹용 사본을 피크 0.85 로 보정했다(빌드 스크립트 `work/riku-audio-build/build_sfx.py`).
- **캐시 버스터 `c5f8a3d1`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`(BGM 2곡·효과음 URL 에도 `?v=` 부착).
- 바뀐 파일: `app.js`, `styles.css`, `index.html`, `README.md`, `media/audio/**`(새 폴더 — `bgm/nct-wish-steady.m4a`, `bgm/nct-wish-ode-to-love.m4a`, `sfx/` 6종).
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-audio-verify/verify_audio.py` 로컬 105/105 PASS · 라이브(`?v=c5f8a3d1`) 105/105 PASS — 오프닝 중 버튼 숨김·터치 전 suspended/BGM 정지, 효과음 6종 프리로드, 첫 터치(오프닝 건너뛰기) unlock·기본 랜덤 모드 BGM 재생·기본 gain 0.30, 스피커 버튼 위치/크기/로고 비겹침, 탭 열기/닫기(저장)/바깥 터치 닫기, 슬라이더 실시간 gain 반영·키보드 조작·localStorage 저장, 음소거(aria·gain 0·저장·아이콘)·효과음 토글, 새로고침 뒤 저장값 복원·첫 터치 unlock, **배경음악 선택(STEADY↔Ode↔랜덤 즉시 전환·loop·랜덤은 곡이 끝나면 다른 곡으로 자동 전환·헤더 표시 갱신·선택값 저장 및 새로고침 유지)**, 효과음 매핑(btn·ding·talk 쿨다운·sinbaram·flower·shabang), 콘솔/404 오류 0, iPad 820×1180 레이아웃, 편집자 모드. 회귀 `work/riku-star-verify/verify_star_gap_mint.py` 41/41 · `work/riku-gakuran-verify/verify_gakuran_lock.py` 27/27 PASS (로컬·라이브 모두). 스크린샷 `work/riku-audio-verify/shots/local/`·`shots/live/`. 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 22 — 아침인사(아침 방송) 기본형 고정 — 민트 후드로도 기본형 `01_broadcast-unified.mp4`
도아 님이 뮤즈 아침인사 v8 검수 후 **아침인사 영상은 착장별로 만들지 않고 기본형(`01_broadcast-unified.mp4`) 하나로 고정**하기로 결정했다(민트 아침인사는 눈 합성 방식의 구조적 한계로 추가 수정 없이 여기서 종료).

- **원인**: `media/scene-outfits.json` 의 `outfits.mint` 목록에 `01_broadcast-unified.mp4` 가 있어서, 민트 후드를 입으면 아침 방송(01u)이 `media/01_broadcast-unified_mint.mp4` 로 바뀌어 재생됐다(민트 오프닝·03t 고민 루프·홈 등도 같은 옷별 세트 규칙).
- **수정 1 — 매니페스트**: `outfits.mint` 에서 `01_broadcast-unified.mp4` 를 뺐다. `media/01_broadcast-unified_mint.mp4` 파일은 지우지 않고 미사용 보관(다른 민트 클립과 같은 방식). 홈 실내(`10_house-interior_idle_mint.mp4`)·집 앞·옷장(`20_wardrobe_done_mint.mp4`)·03t 고민 루프 등 나머지 민트 장면은 그대로.
- **수정 2 — 코드 구조**: `const OUTFIT_SCENE_BASE_ONLY = new Set(['01_broadcast-unified.mp4'])` 를 추가하고 `hasOutfitScene(clip)` 첫 줄에서 이 클립이면 `false` 를 돌려준다. 앞으로 새 옷(가쿠란·빨간 래글런 등)의 세트를 매니페스트에 적거나 실수로 01u 가 들어가도, 어느 착장에서도 아침인사(방송)는 기본형 한 종류로만 재생된다(홈·운동·공부 등 다른 장면은 착장별 유지).
- **캐시 버스터 `f4c2a9e7`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `index.html`, `media/scene-outfits.json`, `README.md`.
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-morning-fix-verify/verify_morning_base_only.py` 로컬 17/17 PASS — 기본 복·민트 후드 모두 아침 방송(01u)이 `media/01_broadcast-unified.mp4?v=f4c2a9e7` 재생, 민트 상태에서 `01_broadcast-unified_mint.mp4` 요청 0건, 방송 말풍선·건너뛰기 정상, 건너뛰기 뒤 고민 루프는 민트(`03_briefing_menu-thinking-loop_mint.mp4`), 홈 집 앞(`reaction_wave_mint.mp4`)·홈 실내(`10_house-interior_idle_mint.mp4`)·옷장(`20_wardrobe_done_mint.mp4`)은 민트 유지, 기본 복 홈 실내는 기본 클립, 매니페스트에 01u 를 넣은 모의 상태에서도 민트·가쿠란·빨간 래글런 모두 01u 는 기본형(다른 클립 10 은 착장별), 콘솔·404 오류 0. 회귀 `work/riku-gakuran-verify/verify_gakuran_lock.py` 27/27 · `work/riku-star-verify/verify_star_gap_mint.py` 41/41 PASS. 라이브(`?v=f4c2a9e7`) 17/17 PASS — 커밋 `cd32fd9` GitHub Pages 배포 후 같은 검증으로 민트 상태 아침인사 기본형 재생(`01_broadcast-unified.mp4?v=f4c2a9e7`)·`01_broadcast-unified_mint.mp4` 요청 0건·민트 홈 실내/옷장/03t 유지 확인. 스크린샷 `work/riku-morning-fix-verify/shots/local/`·`shots/live/`. 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 23 — 🎵 배경음악 선택 UI를 알약 버튼 3개 → 드롭다운(`<select>`)으로 변경
도아 님 지시로 소리 설정 팝오버(`#soundPop`) 안 `배경음악` 선택 UI를 알약 버튼 3개(`🎲 랜덤`·`NCT WISH STEADY`·`NCT WISH Ode to Love`, 두 줄로 접혀 나오던 부분)에서 **네이티브 `<select>` 드롭다운**으로 바꿨다.

- **마크업 (`index.html`)**: `<div class="sp-sec">` 안에 `<label class="sp-label" for="soundTracks">배경음악</label>` + `.sp-select-wrap` 안 `<select class="sp-select" id="soundTracks" name="bgmTrack">` (선택지 `random`=`🎲 랜덤`, `steady`=`NCT WISH STEADY`, `ode-to-love`=`NCT WISH Ode to Love`) + 우측 화살표 SVG(`.sp-select-arrow`, 코코아 브라운 `#6B5638` 셰브론). 기존 알약 버튼(`.sp-track-btn`·`data-bgm-track`) 마크업·스타일·클릭 핸들러는 삭제했다. 네이티브 `<select>` 라 iOS Safari 터치·접근성이 좋고 팝오버 밖으로 잘리지 않는다.
- **디자인 (`styles.css`)**: 동물의 숲 톤 — 크림 배경 `#FBF6E9`, 코코아 브라운 테두리 `var(--line-strong)` `#C9AE7C` 1.5px, 둥근 모서리 12px, 최소 높이 36px(터치), 글자 12px·800, 우측 패딩 32px 안쪽에 커스텀 화살표 14px. `appearance: none` 으로 네이티브 화살표를 숨기고 커스텀 화살표를 띄운다. `:focus-visible` 초록 아웃라인. `.sp-tracks`·`.sp-track-btn*` 스타일은 제거.
- **동작 (`app.js`)**:
  - `BGM_OPTIONS` 에서 `<option>` 을 만들고(곡을 `BGM_TRACKS` 에 추가하면 드롭다운에도 자동 반영) 현재 모드(`bgmModeId()`)를 선택값으로 맞춘다(`renderSoundTracks()`, `renderSoundUI()`).
  - `change` 이벤트 → `setBgmTrack(select.value)` — 고르는 즉시 그 곡으로 전환(`src` 교체·루프 여부 설정·재생 유지), 헤더 `♫ 현재 곡` 즉시 갱신, `localStorage['riku-audio/v1'].bgmTrack` 저장. `random` 은 첫 재생 랜덤 · 직전 곡 제외 · 곡이 끝나면(`ended`) 다른 곡으로 자동 전환(드롭다운 값은 `random` 유지), `steady`·`ode-to-love` 는 그 곡 루프.
  - **id 변경 호환**: Ode to Love 곡 id 를 `ode` → `ode-to-love` 로 바꾸면서, 예전에 저장된 `bgmTrack: 'ode'` 는 `loadAudioSettings()` 에서 `ode-to-love` 로 매핑한다(다음 저장 때 새 id 로 정리).
  - BGM 음량 슬라이더·음소거·효과음 토글·스피커 버튼 열기/닫기(닫으며 저장)·바깥 터치 닫기·아침인사 기본형 고정 등 다른 기능은 그대로.
- **캐시 버스터 `9b7e4d2c`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `styles.css`, `index.html`, `README.md`.
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-bgm-dropdown-verify/verify_bgm_dropdown.py` 로컬 61/61 PASS — `<select id="soundTracks">`·선택지 3개 값/문구·알약 버튼 제거·크림/코코아 브라운/12px 둥근 모서리/우측 화살표/높이 36px·팝오버 안 들어옴·접근 가능한 label, 드롭다운으로 `steady`→`ode-to-love`→`random` 전환(즉시 곡 전환·재생·loop·헤더 ♫·저장), 랜덤 `ended` 자동 다음 곡, 볼륨 슬라이더·음소거·효과음 토글·닫기/바깥 터치 닫기, 새로고침 뒤 선택값(ode-to-love/steady)·음량 45% 유지, 예전 저장값 `'ode'` 매핑, 키보드 ArrowDown 변경, iPad 820×1180·편집자 모드, 아침인사 기본형 `01_broadcast-unified.mp4?v=9b7e4d2c` 유지, 콘솔·404 오류 0. 회귀 `work/riku-audio-verify/verify_audio.py`(드롭다운 UI 로 수정) 105/105 · `work/riku-morning-fix-verify/verify_morning_base_only.py` 17/17 · `work/riku-gakuran-verify/verify_gakuran_lock.py` 27/27 · `work/riku-star-verify/verify_star_gap_mint.py` 41/41 PASS. 라이브(`?v=9b7e4d2c`, 커밋 `ebdf862` GitHub Pages 배포 후) — 같은 드롭다운 검증 61/61 PASS · 회귀 `verify_audio.py` 105/105 · `verify_morning_base_only.py` 17/17 · `verify_gakuran_lock.py` 27/27 · `verify_star_gap_mint.py` 41/41 PASS. 스크린샷 `work/riku-bgm-dropdown-verify/shots/local/`·`shots/live/`. 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 24 — 🏠 민트 홈 나오기 클립(`11_house_exit_mint.mp4`) 반영·배포
도아 님 승인·검수 통과에 따라 민트 후드 홈 나오기 24fps 재출력본을 앱에 반영했다.

- **영상 (`media/11_house_exit_mint.mp4`)**: 원본 `work/slack-muse-review/1798447813.665689/home-exit-mint-wing-24fps-111f.mp4`(MD5 `9a24a61af32b925524fc0755aee5566f`, 1280×720 · 24fps · 111프레임 · 4.625초)을 변환 없이 그대로 복사했다. 라이브 파일도 같은 MD5·규격 확인.
- **매니페스트 (`media/scene-outfits.json`)**: `outfits.mint` 에 `11_house_exit.mp4` 추가(민트 16클립 세트). `18_wardrobe_preview.mp4` 만 아직 미제작이라 기본 클립으로 폴백한다.
- **코드 (`app.js`)**: `CLIPS['11']` 에 민트 버전 참고 주석 추가, `hasOutfitScene` 주석의 `11·18` 폴백 문구를 `18 만 아직 미제작`으로 정리. 동작 로직 변경 없음.
- **캐시 버스터 `f5e18a06`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `index.html`, `media/scene-outfits.json`, `media/11_house_exit_mint.mp4`, `README.md`.
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-home-exit-verify/verify_home_exit_mint.py` 로컬 17/17 PASS · 라이브(`?v=f5e18a06`) 17/17 PASS — 일반 링크에서 드레스룸 민트 후드 카드 탭 → `state.outfit=mint` 저장, 민트 옷장 미리보기 `20_wardrobe_done_mint.mp4`, 집 나가기 → `11_house_exit_mint.mp4` 요청·206 응답·실제 재생(1280×720 · 4.625초 · 시간 진행) → 종료 후 `06_house_idle-greet_mint.mp4` 자동 전환·house 복귀, 기본 `11_house_exit.mp4` 요청 0건. 기본 복 회귀: 집 나가기 `11_house_exit.mp4`(960×540) → `06_house_idle-greet.mp4`, `11_house_exit_mint.mp4` 요청 0건. 편집자 링크(`?edit=1&v=f5e18a06`) 편집자 모드·첫 화면 재생 확인, 콘솔·404·실패 요청 0. 스크린샷 `work/riku-home-exit-verify/shots/local/`·`shots/live/`. 실제 iPhone Safari 실기기 확인은 헤드리스 Chromium 검증 범위 밖이다.

## 2026-12-28 추가 25 — 🚀 프리뷰 UI·폰트 이식 + 실제 Google OAuth/양방향 연동 + 월간 달력 팝업 모달 (커밋 `32852a4`)
도아 님 승인에 따라 로컬 프리뷰(`work/riku-howto-preview/site/`)의 UI·폰트 변경을 라이브에 이식하고, 실제 Google OAuth 2.0(Calendar·Tasks 양방향)과 월간 달력 팝업 모달을 추가했다. 민트 1번(`11_house_exit_mint.mp4`, `media/scene-outfits.json`)은 그대로 보존했다.

- **1) 프리뷰 UI·폰트 이식 (모두 라이브 반영)**
  - `★ how to` 화면 맨 하단 접기/펼치기(기본 접힘 · 별 SVG `#A89272` + 작은 `how to`), 테두리 없는 작은 연필(`#tabEdit`, 아이콘 13px · 터치 40×40), 30×30 스피커·구글 `G` 아이콘 버튼(아이콘 15px · `::after` 터치 영역 44×44), 확대 시계(17px)+날씨 이모티콘(Open-Meteo)+시계 설정 팝오버(시간대 6개·날씨 ON/OFF, `riku-clock/v1` 저장), 로고 터치 → 오프닝 다시 재생, `오늘의 일정` 기본 접힘, 일반 모드 홈 `Closet` 버튼 하나(누르면 바로 드레스룸), 무료 웹폰트 SUIT(대사 자막 `.bubble-text`)·NanumSquareRound(나머지 UI)와 2차 축소 글씨(10.5px/11px/12px/9.5px) 모두 이식.
  - `media/scene-outfits.json`·`media/11_house_exit_mint.mp4`·`CLIPS['11']` 민트 주석·`hasOutfitScene` 주석(18 만 폴백)은 그대로 유지(프리뷰 사본으로 덮이지 않게 이식 후 재적용).
- **2) 실제 Google OAuth 2.0 (`Calendar` + `Tasks`, 양방향)**
  - 클라이언트 ID `521255930117-6doug4s7538hgn43m5aumbdegmbfu1jm.apps.googleusercontent.com`, GIS `https://accounts.google.com/gsi/client` `initTokenClient` 사용. scope: `https://www.googleapis.com/auth/calendar.events` · `https://www.googleapis.com/auth/tasks`.
  - **G 버튼 → 선택 팝업(`#googlePop`)**: `[✓] 구글 캘린더 (일정 보기·추가)` · `[✓] 구글 할 일 (Tasks 보기·추가·완료)` 체크한 항목만 합친 scope 로 `requestAccessToken`. 하나도 안 고르면 안내 문구. 연결된 상태면 상태 표시(연결됨/재연결 필요) · 체크 변경 시 `항목 변경 적용` · `재연결` · `연결 해제`(토큰 revoke, 서버 목록 비움).
  - 토큰은 메모리에만 두고(저장 안 함) 연결 항목만 `localStorage['riku-google/v1']` 에 저장. 새로고침 뒤에는 `connected + tokenExpired` 로 남아 팝업에서 `재연결` 안내.
  - **구글 캘린더**: 연결 시 `GET /calendars/primary/events`(`singleEvents=true&orderBy=startTime`, 달력 그리드 범위=이번 달·이번 주·오늘 포함)로 불러와 `state.googleEvents` 에 저장 → `오늘의 일정`·`이번 주 일정`·`오늘의 할 일`(아니라 일정)·달력에 노랑(로컬)/초록(구글) 알약으로 표시. 앱에서 `+ 일정 추가` → `POST /calendars/primary/events`(종일은 `date`, 시간은 `dateTime`+기기 `timeZone`), 달력 `+ 이 날 일정 추가`(주 제한 없음)도 같은 POST. 구글 일정 삭제 → `DELETE /calendars/primary/events/{id}`, 수정 → `PATCH`. 실패 시 토스트(`구글 캘린더에서 삭제하지 못했어요` / 추가 실패는 `…기기에만 저장했어요`).
  - **Google Tasks**: 연결 시 `GET /tasks/v1/lists/@default/tasks?showCompleted=true&showHidden=true` 로 미완료 + 오늘 완료/오늘 마감만 골라 `state.googleTasks` 에 저장 → `오늘의 할 일`(아코디언·브리핑 게시판·우체통·달력 상세)에 합쳐 표시. 할 일 추가 → `POST /lists/@default/tasks`, 완료 체크 → `PATCH {status:'completed'|'needsAction'}`, 삭제 → `DELETE`, 전체 선택/해제도 연결 항목은 PATCH.
  - 연결 전에는 기존 localStorage 데모 데이터로 그대로 동작. 푸터 문구를 "구글 버튼으로 구글 캘린더·할 일을 연결하면 실제 계정과 오가요. 연결 전에는 데모 데이터로 동작해요."로 갱신.
- **3) 월간 달력 팝업 모달**
  - `이번 주 일정` 아코디언 헤더 오른쪽(접기/펼치기 옆, `acc-head` 의 형제 버튼이라 아코디언이 토글되지 않음)에 작은 달력 SVG 버튼(`.acc-cal-btn`, 32px).
  - 참조 사진(`attachments/2026-12-28/IMG_6700-…jpg`)의 둥근 카드형 7열(일~토) 월간 달력 + 날짜 아래 색상 알약(`| 제목`)을 크림(`#FFFDF6`/`#FBF6E9`)·코코아 브라운(`#C9AE7C`/`#6B5638`) 톤으로 구현. 오늘 칸 강조(크림 음영+초록 링), 일요일 빨간빛·토요일 파랑빛·다른 달 날짜 연한 회색.
  - 상단 `◀ 2026년 12월 ▶`: 화살표로 앞뒤 달 이동, `2026년 12월` 을 누르면 연·월 선택기(해 ‹ › + 1~12월 미니 월 그리드)가 열려 원하는 달로 바로 점프.
  - 날짜 칸을 누르면 아래 상세 영역에 그날 일정·할 일(체크·삭제 포함)과 `+ 이 날 일정 추가` 버튼. 닫기는 ✕·배경 탭·Esc.
  - 칸에는 최대 4알약 + `+N` 더보기: 노랑=로컬 일정, 초록 `.cal-pill-gcal`=구글 캘린더, 라일락=할 일.
- **캐시 버스터 `fe286a88`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `app.js`, `styles.css`, `index.html`, `README.md` (`media/**` 변경 없음 — 민트 11 포함 그대로).
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-google-cal-verify/verify_google_cal.py` **로컬 76/76 PASS · 라이브(`?v=fe286a88`) 76/76 PASS** — 프리뷰 UI/폰트/아코디언/Closet/★how to/스피커·시계 팝오버/로고 재생/편집자 모드 회귀, 달력 팝업 열기(아코디언 비토글)·월 이동·연/월 선택기 점프·날짜 클릭 상세·`+ 이 날 일정 추가`·닫기 3종, G 선택 팝업(둘 다 체크/캘린더만/할 일 추가)·GIS `initTokenClient` client_id·scope 확인·가짜 토큰 콜백(구글 API는 Playwright 라우트 모의 응답), Calendar GET/POST/PATCH/DELETE·Tasks GET/POST/PATCH(status completed/needsAction)/DELETE 양방향 반영, 실패 시 토스트, 연결 해제, 새로고침 뒤 재연결 필요 표시·토큰 없을 때 API 미호출, 콘솔·페이지 오류 0. 회귀 `work/riku-google-cal-verify/verify_home_exit_regression.py`(민트 11 홈 나오기) **로컬 17/17 · 라이브 17/17 PASS**. 스크린샷 `work/riku-google-cal-verify/shots/local/`·`shots/live/`(`01-calendar-open.png` 달력 팝업, `05-main-after-connect.png` 메인, `03-google-popup.png` G 선택 팝업 등). 실제 구글 계정 로그인·실제 API 응답과 iPhone Safari 실기기 확인은 헤드리스 검증 범위 밖이다.

## 2026-12-29 추가 26 — 📅 메인 브리핑 메뉴 달력 버튼 · 시계 z-index 최상단 · 말풍선 축소·오른쪽 배치 (커밋 `a77b40a`)
도아 님 실기기 캡처 3장(`attachments/2026-12-29/IMG_6715`·`IMG_6716`·`IMG_6717`) 요청에 따라 3가지를 반영했다.

- **1) 브리핑 메뉴 달력 버튼 (`#menuCalBtn`, IMG_6715 빨간 동그라미)**: `#mainMenu` 안 3번째 버튼(`이번 주 일정`) 오른쪽 옆(간격 8px, 세로 가운데 정렬)에 22px 원형 달력 버튼(`.main-menu .menu-cal`, 크림 `#fff8ec`·코코아 테두리 `#E2C98F`, `::after` inset -11px 로 터치 44×44). `data-action="open-calendar"` 라서 기존 클릭 위임 → `openCalendar()` 로 같은 월간 달력 팝업(`#calModal`)이 열린다. 기존 `이번 주 일정` 아코디언 옆 `.acc-cal-btn` 도 그대로 유지. 연필(`#menuEdit`)은 편집자 모드에서만, 둘은 서로 겹치지 않는다(달력 버튼은 오른쪽, 연필은 왼쪽 위).
- **2) 시계 최상단 (IMG_6716)**: `.chrome` 의 `z-index: 1` 을 제거(스태킹 컨텍스트 해제, `.dday-group` 은 `z-index: 1` 로 기존 층 유지)하고 `.clock` 을 `z-index: 4 → 7` 로 올림. 이제 시계는 말풍선(6)·브리핑 메뉴 버튼(6)·건너뛰기(7)·핫스팟(4~5) 위에 그려진다. 게시판(8)·드레스룸(11)·아이리스(40)·오프닝(100)·`.stage::after` 테두리(120)와 달력 모달(120)·구글/시계/소리 팝오버(60)·toast(50) 는 그대로 시계 위(전체 패널·모달 계층 유지).
- **3) 말풍선 축소·오른쪽 배치 (IMG_6717 빨간 괄호)**: `.bubble` 을 `left: 16% · width: 68%` → `left: 22% · width: 56%`(오른쪽 끝 78%, 높이는 1200:250 비율대로 43.3px)로 줄여 왼쪽 시계·날씨(390px 기준 오른쪽 끝 약 21%)와 겹치지 않게 함(여유 4.5px). 이름표 글씨 `max(6px, var(--px)*16)` 로 비례 축소, 운동 `예!` 버튼(`.ex-yes`)을 새 말풍선 기준으로 재환산(`right 31.2% · top 84.2% · w/h 8.1%`). 긴 문장은 기존 `fitBubble()` 자동 축소로 2줄 안에 들어간다(31자 일본어 문장 2줄 확인).
- **캐시 버스터 `a9d3f6c2`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- 바뀐 파일: `styles.css`, `index.html`, `app.js`, `README.md` (`media/**` 변경 없음 — 민트 11 포함 그대로).
- 테스트(390×844 iPhone UA 헤드리스 Chromium): 새 검증 `work/riku-cal-clock-verify/verify.py` **로컬 45/45 PASS · 라이브(`?v=a9d3f6c2`) 45/45 PASS** — 달력 버튼 위치·크기·44px 터치·`#calModal` 열기/월 이동/연·월 점프/날짜 상세/닫기 3종, 기존 `.acc-cal-btn` 유지, z-index 값(clock 7 > bubble/menu 6, board 8·dressroom 11·iris 40·opening 100·cal-modal 120 > 7), 메뉴·홈 말풍선·강제 겹침에서 시계 중심 지점이 `#clockBtn`, 말풍선 22%/56%/78%·시계와 여유 4.5px·비율 4.8, 긴 문장 자동 축소, 운동 `예!` 버튼 위치(오른쪽에서 16.4%·위에서 33.4%), 아침 방송 말풍선, 편집자 모드(연필+달력 버튼, 편집 중에도 달력 열림), 콘솔·페이지 오류 0·4xx/5xx 0·가로 넘침 없음. 스크린샷 `work/riku-cal-clock-verify/shots/local/`·`shots/live/`(`01-main-menu-calendar-btn.png`, `02-calendar-modal-from-menu.png`, `04-home-bubble-clock-right.png`, `05-force-overlap-clock-on-top.png`, `06-long-text-in-smaller-bubble.png`, `07-exercise-bubble-yes.png`, `09-broadcast-bubble.png` 등). 실제 iPhone Safari 실기기 확인은 헤드리스 검증 범위 밖이다.

## 2026-12-29 추가 27 — 📚 Google Tasks 모든 목록 연동 + 공부 탭·오늘의 할 일 목록 선택 (커밋 `8aa0da4`)
도아 님 제보("공부 칸에 구글 태스크 연동이 안 되는 거 같던데")와 추가 요청("공부 탭·메인 오늘의 할 일에서 구글 태스크의 어느 목록을 연동할지 고를 수 있게")에 따라 Google Tasks 연동을 고쳤다.

- **원인**: ① `googleSyncTasks()` 가 `GET /lists/@default/tasks` 한 목록만 불러와 `공부` 목록(`UWpUZzZuMlE2VHpReWN2aw`)의 할 일은 아예 받아 오지 않았고, ② 공부 탭 체크리스트(`state.study`)는 구글과 연결되지 않은 기기 로컬 데모 4개였으며, ③ 추가·체크·수정·삭제가 모두 `/lists/@default/tasks/...` 로 고정돼 있었고, ④ 구글 동기화 뒤 `renderAllAfterGoogle()` 이 공부 탭을 다시 그리지 않았다.
- **수정 (`app.js`·`index.html`·`styles.css`)**
  - **모든 목록 불러오기**: `GOOGLE_API.tasks = https://tasks.googleapis.com/tasks/v1`. `googleSyncTasks()` 가 `GET /users/@me/lists`(페이지 이어받기) → `GET /lists/@default`(기본 목록 실제 id 확인) → 각 목록의 `GET /lists/{id}/tasks?showCompleted=true&showHidden=true&maxResults=100` 을 모두 불러와 `state.googleTasks` 에 합친다(미완료 + 오늘 완료/오늘 마감만 유지). 각 항목에 `googleTaskListId`·`googleTaskListTitle` 을 붙이고 id 는 `gt:<목록id>:<할일id>`.
  - **공부 탭**: 구글 할 일이 연결돼 있으면 공부 탭 체크리스트가 `state.googleTasks` 중 **공부 탭 목록**(사용자가 고른 `studyListId` → 없으면 이름에 `공부`/`study` 가 든 목록 → 없으면 기본(`@default`) 목록 → 첫 목록)의 항목을 보여 준다. 카드 맨 위에 `구글 할 일 목록` 드롭다운(`#studyListSelect`) + `↻` 새로고침(`#studySyncBtn`), 목록 아래 `할 일 추가` 폼(`#studyAddForm`: 선택한 목록으로 `POST /lists/{id}/tasks`). 체크는 `PATCH {status:'completed'|'needsAction'}`, `오늘 공부 체크 초기화` 는 완료 항목을 `needsAction` 으로 되돌린다. 진행 칩·리쿠 말풍선 개수도 `studyTasks()` 기준. 연결 전·해제 후에는 기존 로컬 `state.study` 4개 그대로.
  - **메인 `오늘의 할 일`**: `오늘의 할 일` 아코디언 본문 맨 위에 `구글 할 일 목록` 드롭다운(`#mainTodoListSelect`) — `전체 목록`(기본) 또는 `할 일`/`공부`/`기타` 같은 특정 목록. `allTodos()` 가 `googleMainTasks()`(= 전체 또는 선택 목록) 기준이라 아코디언·브리핑 게시판·우체통·달력 상세·남은 개수 배지까지 함께 따라간다. 새 할 일 추가는 선택 목록(전체 목록이면 기본 목록)으로 `POST /lists/{id}/tasks`.
  - **양방향 경로 수정**: 체크·수정·삭제·전체 선택/해제 모두 항목의 `googleTaskListId` 로 `/lists/{id}/tasks/{taskId}` 호출(`googleTaskPath()`).
  - **G 버튼 팝업**: 구글 할 일이 연결되면 `오늘의 할 일`/`공부 탭` 목록 선택 두 줄(`#googleListSelects`, `#gpMainList`, `#gpStudyList`)이 보인다.
  - **저장**: `localStorage['riku-google/v1']` 에 `studyListId`·`mainListId`·`taskLists` 캐시·`defaultListId` 를 함께 저장해 새로고침 뒤에도 유지(토큰은 기존처럼 메모리에만). 연결 해제 시 목록 캐시는 비우고 선택 값은 남긴다.
  - UI 톤: 기존 `.sp-select`(크림 `#FBF6E9`·코코아 테두리 `#C9AE7C`·12px 라운드·chevron)와 같은 스타일. 공부 탭 선택 줄 `.study-src-row` / 아코디언 선택 줄 `.todo-src-row` / 팝업 `.gp-lists` 추가.
- **캐시 버스터 `08f15cc5`**: `index.html`(`styles.css?v=`·`app.js?v=`)와 `app.js` 의 `ASSET_VER`.
- **바뀐 파일**: `app.js`, `index.html`, `styles.css`, `README.md` (`media/**` 변경 없음).
- **테스트(390×844 iPhone UA 헤드리스 Chromium · Tasks API 모의 응답 3목록)**: 새 검증 `work/riku-google-tasks-verify/verify_tasklists.py` **로컬 51/51 PASS · 라이브(`?v=08f15cc5`) 51/51 PASS** — 연결 전 로컬 데모, tasks scope 연결 시 `GET /users/@me/lists`·`/lists/@default`·3목록 각각 GET, `state.googleTasks` 8개 합계(어제 완료 1건 제외), 공부 탭 자동 선택=`공부` 목록(4개·1/4 완료), 전체 목록 기본(12개·10개 남음), 공부 탭 체크/해제 PATCH(공부 목록 경로), 공부 탭 추가 POST, ↻ 재동기화, 초기화 PATCH, 공부 목록을 `할 일` 로 변경+localStorage 저장, 메인 목록 `공부`/`할 일`/`전체 목록` 전환·추가·체크·수정·삭제가 모두 해당 목록 경로로 호출·남은 개수 갱신, G 팝업 두 선택 줄·변경 반영, 새로고침 뒤 선택·캐시 유지(토큰 없을 때 API 미호출·재연결 토스트), 연결 해제 뒤 로컬 복귀, 콘솔·페이지 오류 0·4xx/5xx 0·가로 넘침 없음. 스크린샷 `work/riku-google-tasks-verify/shots/local/`·`shots/live/`(`01-study-google-list.png`, `02-main-today-all.png`, `04-study-list-todo.png`, `05-main-only-study.png`, `08-google-popup-lists.png`, `09-after-reload-study.png`, `10-disconnected-study-local.png` 등). 실제 구글 계정 로그인·실제 API 응답·iPhone Safari 실기기 확인은 헤드리스 검증 범위 밖이다.
- **미니앱**: `🌳 리쿠의 숲`(`147b6e9d-30c2-4287-8468-d5c5731aced9`) 링크를 `?v=08f15cc5` 로 갱신하고 이번 업데이트·앞으로 할 일 문구 반영.
