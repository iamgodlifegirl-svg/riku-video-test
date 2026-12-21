# 모여봐요 리쿠의 숲 — 독립 웹 영상 재생 테스트 (1차)

iPhone / iPad Safari 에서 배경 모션 영상 9개가 끊김 없이 재생·전환되는지 확인하는
**영상 재생 테스트용 정적 웹 앱**입니다. 빌드 도구·외부 라이브러리 없이 HTML/CSS/JS 세 파일과
미디어 폴더만으로 동작합니다.

> 이 페이지에는 **데모 데이터만** 들어 있습니다(실제 개인 일정·정보 없음).
> 바꾼 내용은 그 기기의 브라우저 `localStorage` 에만 저장됩니다.

## 구성

```
index.html      화면 구조 (로고 · 16:9 게임 화면 · 4탭 메뉴 · 탭별 상세 영역 · 다이얼로그)
styles.css      반응형 스타일 (아이폰 세로 ~ 아이패드 가운데 정렬, 16:9 고정)
app.js          상태(localStorage) · <video> 1개 전환 · 말풍선 타자기 · 아코디언 · GoogleSync 훅
media/          라이트 화질 영상 9개(640×360 · 24fps · H.264 Main · 무음 · faststart) + 로고 이미지 2개
media-hd/       고화질 영상 9개(960×540 · 원본 fps · H.264 Main · 무음 · faststart)
.nojekyll       GitHub Pages 에서 Jekyll 처리 없이 그대로 서빙
```

### 영상 화질 2단계 (상단 "화질" 버튼)

| 단계 | 폴더 | 해상도 | 특징 | 영상 9개 합계 |
|---|---|---|---|---|
| 라이트 (기본) | `media/` | 640×360 · 24fps | WebKit/iOS 부담 최소, 첫 장면 즉시 재생 | 약 3.5 MB |
| 고화질 | `media-hd/` | 960×540 · 원본 fps (24/30) | 아이패드에서 선명 | 약 8.1 MB |

- 모든 영상: `libx264 -profile:v main -pix_fmt yuv420p -movflags +faststart -an` (소리 제거), 키프레임 2초 간격.
- 장면을 바꾸면 `<video>` **1개**의 `src` 만 교체하고 `load()` → `play()` 합니다(9개 동시 디코딩 안 함).
- `<video muted loop playsinline autoplay>` 로 iOS Safari 인라인 자동 재생. 저전력 모드 등으로
  자동 재생이 막히면 화면 가운데 **"▶ 탭해서 재생"** 버튼이 나타납니다.

## 화면 구성

- **상단**: 로고 프레임 (`로고: 리쿠의 숲 → 도아의 숲 → 숨김` 토글), `화질` 토글, `영상만`(오버레이 숨김) 토글
- **게임 화면(16:9 고정, `object-fit: contain`)**: 영상 위에
  - 좌상단: 디데이 배지(`D-11 새해`) + 카운트다운 배지(`11일 전`)
  - 좌하단: 실시간 날짜·시간 (`AM 10:48 / 12월 21일 (월)`, 1초마다 갱신)
  - 하단: 이름표(리쿠=노랑 / 쿠리=분홍) + 타자기 말풍선 (탭하면 다음 대사)
  - 말풍선은 장면별로 위치가 달라 캐릭터를 가리지 않습니다(주민센터·운동·대화·완료·집).
    옷장(`wardrobe`)과 집 게시판(`house-board`)은 화면 전체가 UI라 오버레이를 숨깁니다.
- **4탭 메뉴**: `메인(주민센터)` · `홈(집)` · `운동` · `공부(대화)`
- **메인**: 디데이·카운트다운 관리 버튼, `아침 방송 ↔ 브리핑` 전환(화면 위 + 아래 모두),
  접이식 카드 `오늘의 일정` / `오늘의 할 일` / `이번 주 일정` (접힘=제목만, 펼침=항목·시간/종일·메모·추가/수정/삭제)
- **홈**: 장면 테스트 버튼 `집 앞 · 집 게시판 · 집 내부 · 옷장 · 완료 축하`.
  집 앞 화면에서 우체통 탭 → 집 게시판, 리쿠 탭 → 집 내부. 같은 접이식 카드 3종.
  남은 할 일이 0개가 되면 `complete.mp4` + 축하 말풍선 + 파티클.
- **운동**: `exercise.mp4` + "오늘 운동 끝나셨나요? [예!]" + 오늘 운동 시간(분) 기록 저장(1~300분)
- **공부**: `dialogue.mp4` + 쿠리 말풍선("오늘은 얼마나 똑똑해졌엉?") + 체크리스트.
  모두 체크하면 박수 리액션 + "오늘도 해냈다!" 말풍선(배경 비율 고정).

## 올리는 법

1. **Netlify Drop**: <https://app.netlify.com/drop> 에 `riku-forest-web.zip`(또는 이 폴더)을 끌어다 놓기
2. **GitHub Pages**: 새 저장소(공개)에 이 폴더 내용을 올리고 Settings → Pages → Branch `main` / root(`/`)
3. **로컬 확인**: 이 폴더에서 `python3 -m http.server 8000` 실행 후 브라우저로 `http://localhost:8000`
   (파일을 더블클릭하면 영상 경로가 막힐 수 있어요)

아이폰 사파리에서 열고 **공유 → 홈 화면에 추가**하면 앱처럼 전체 화면으로 열립니다.

## 다음 단계 (Google Calendar / Tasks 연동 훅)

`app.js` 맨 아래 `GoogleSync` 블록(검색: `GOOGLE SYNC HOOK`)에 자리만 잡아 두었습니다.

- `GoogleSync.enabled = true` 로 바꾸고 `config.GOOGLE_CLIENT_ID` 입력 (Google Cloud Console → OAuth 2.0 클라이언트 ID, 승인된 JavaScript 원본에 배포 도메인 등록, Calendar API · Tasks API 사용 설정)
- `pull()`: Calendar `events.list` → `state.events`(오늘) / `state.weekEvents`(이번 주), Tasks `tasks.list`(목록 `할 일` → `state.todos`, `공부` → `state.study`)
- `pushTodoDone()` / `pushStudyDone()`: 체크 시 Tasks `tasks.patch`
- `pushEvent()`: 일정 추가/수정/삭제 시 Calendar `events.insert` / `patch` / `delete`

지금은 모든 상태가 `localStorage`(`riku-forest-web-test/v1`)에만 저장됩니다.
