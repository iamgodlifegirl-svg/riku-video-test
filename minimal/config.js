// 독립 웹에서 Google 연동을 붙일 때 채울 값 (이름만 안내 — 실제 값은 아직 없음)
// Google Cloud Console에서 발급: OAuth 2.0 클라이언트 ID (웹 애플리케이션)
// 승인된 자바스크립트 원본에 배포 도메인(예: https://내사이트.netlify.app)을 등록해야 함
// 사용 설정할 API: Google Calendar API, Google Tasks API
window.RIKU_FOREST_CONFIG = {
  GOOGLE_CLIENT_ID: "",        // 예: "1234567890-xxxx.apps.googleusercontent.com"
  GOOGLE_CALENDAR_ID: "primary",
  GOOGLE_TASKS_LISTS: ["할 일", "공부"],
};
