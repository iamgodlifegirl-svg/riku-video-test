# 모여봐요 リク의 숲 — 독립 웹 영상 재생 테스트

아까 ZIP에는 미디어 원본만 있고 앱 소스가 빠져 있어서, 바로 올려서 테스트할 수 있는
최소 소스를 따로 조립했어요.

## 구성
- `index.html` — 테스트 페이지 전체 (HTML/CSS/JS 한 파일, 프레임워크 없음)
  - `<video>` 태그 1개만 사용, 장면 전환 시 이전 영상을 메모리에서 해제
  - 장면 9개 버튼 + 최적화/원본 토글 + 재생/드롭 프레임 표시
- `optimized/` — 640×360·24fps·Baseline·무음·faststart로 줄인 영상 9개 (합계 약 3.3MB)
- `media/` — 영상 원본 9개 + 캐릭터/로고 이미지 원본
- `config.js` — Google 연동 설정 자리 (아래 참고)

## 올리는 법 (셋 중 하나)
1. Netlify Drop (app.netlify.com/drop)에 이 폴더를 통째로 끌어다 놓기
2. GitHub Pages / Cloudflare Pages에 폴더 업로드
3. 로컬 확인: 이 폴더에서 `python3 -m http.server 8000` 후 브라우저로 접속
   (파일을 직접 더블클릭하면 영상 경로가 막힐 수 있어요)

아이폰에서는 사파리로 열고 공유 → 홈 화면에 추가하면 앱처럼 실행돼요.

## Google Calendar / Tasks 연동 (독립 웹용)
Muse 공간 안에서는 연결된 계정으로 바로 읽었지만, 독립 웹에서는 별도 설정이 필요해요.
채워야 할 값은 `config.js`에 이름만 적어뒀어요:
- `GOOGLE_CLIENT_ID` — Google Cloud Console에서 발급하는 OAuth 2.0 클라이언트 ID (웹 애플리케이션)
- 승인된 자바스크립트 원본에 배포 도메인 등록 필요
- 사용 설정할 API: Google Calendar API, Google Tasks API
- 캘린더 ID(기본 `primary`), Tasks 목록 이름(`할 일`, `공부`)

이 값들이 준비되면 index.html에 Google Identity Services 로그인 + Calendar/Tasks
REST 호출을 붙이는 단계로 넘어가면 돼요. 지금 버전은 영상 재생 테스트 전용이라
일정 데이터는 들어 있지 않아요.
