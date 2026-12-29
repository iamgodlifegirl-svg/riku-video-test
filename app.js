'use strict';

/* ============================================================================
 *  모여봐요 리쿠의 숲 — 탭 상호작용 테스트 웹 앱  ·  app.js
 *  ---------------------------------------------------------------------------
 *  · 목적: iPhone / iPad Safari 에서 진짜 "탭"이 동작하는지 확인하는 정적 웹 앱
 *          (우체통 → 게시판, 캐릭터 → 말풍선 대사, 집 문 → 집 안, 옷장 → 갈아입기)
 *  · 순수 vanilla JS · 빌드 도구 없음 · 외부 라이브러리 없음
 *  · <video> 태그 1개만 사용. 장면이 바뀌면 이전 src 를 메모리에서 해제한 뒤
 *    새 영상을 불러와 재생합니다(여러 디코딩 스트림을 동시에 올리지 않음).
 *  · 말풍선은 뮤즈가 디자인한 PNG(speech-bubble-nametag.png / speech-bubble.png)를
 *    그대로 배경으로 쓰고, PNG 안쪽 영역에 글자를 넣습니다(긴 문장은 자동 축소).
 *  · 말풍선 왼쪽 위 노란 알약 이름표에는 대사 줄의 name(리쿠/쿠리)을 넣습니다.
 *  · 상태 저장: localStorage (STORAGE_KEY). 데모 데이터만 들어 있으며 실제 개인
 *    일정/정보는 포함하지 않습니다.
 * ========================================================================== */

/* ─────────────────────────── 상수 · 설정 ─────────────────────────── */

const STORAGE_KEY = 'riku-forest-web-test/v2';

/* ── 편집자 모드 / 배포 모드 ──
   · 편집자 모드: URL 에 ?edit=1 이 있을 때만 — 옷 카드로 실제 갈아입기(가쿠란 포함), 메뉴 글자 연필 편집.
   · 배포 모드(일반 모드): ?edit=1 이 없는 모든 주소(일반 링크 ?v=… 포함) — 드레스룸은 그대로 보이고, 완성된 기본 복·민트 후드 카드는
     누르면 바로 갈아입는다(2026-12-28 도아 님 지시). 가쿠란처럼 아직 준비 중인 옷만 "아직 준비 중입니다" 토스트를 띄우고
     옷을 바꾸지 않는다. 편집자 전용 UI(연필 편집 버튼)는 숨긴다.
   · 2026-12-28 수정: 예전에는 ?edit=1 로 한 번 열면 localStorage(riku-editor)에 남아 일반 링크도 편집자 모드로 열렸고,
     그 때문에 일반 링크에서 가쿠란이 갈아입혀졌다. 이제 편집자 모드는 URL 의 ?edit=1 로만 켜지고, 일반 링크로 열면
     남아 있던 저장값을 지운다(새로고침해도 편집자 링크는 주소에 ?edit=1 이 남아 그대로 유지된다).
     [편집자 모드 해제] 버튼은 저장값과 URL 의 edit 값을 함께 지운다. */
const EDITOR_KEY = 'riku-editor';
const DEPLOY_NOTICE = '아직 준비 중입니다';

/* ── 오프닝 영상 ──
   · 앱을 열면 스테이지(16:9 .stage 상자) 안에서 media/opening/opening-basic.mp4(1280×720 · 60fps · 약 6.97초)를 재생하고,
     끝나면 지금의 첫 장면(통합 아침 방송 01u)으로 자연스럽게 잇는다.
     (2026-12-21 도아 님 지시: 전체 화면 어두운 오버레이가 아니라 스테이지 안에서만 재생, 로고·크림 배경은 그대로 보임)
   · 재생 중에는 body.is-opening 으로 스테이지 아래 영역(.tabs·.panels)과 스테이지 안의 다른 오버레이를 숨긴다.
   · 오프닝 끝 6.3~7.0초에 아이리스 클로즈가 영상 안에 이미 들어 있으므로 앱의 아이리스(runWithIris)는 다시 적용하지 않는다.
   · 한 번 보면 sessionStorage(riku-opening-seen=1)로 기억해 같은 세션 재방문에서는 건너뛴다.
     ?opening=1 이면 이미 본 세션이어도 항상 재생(?edit=1 편집자 모드에서도 동일).
   · 영상 요소는 필요할 때만 JS로 만들어 붙이고 끝나면 제거한다(앱 <video> 는 #bgVideo 1개 유지). */
/* 캐시 버스터 — iOS Safari 가 이전 styles.css·app.js·영상·포스터를 캐시에서 쓰지 않도록 배포마다 바꾼다 */
const ASSET_VER = '08f15cc5';
/* 오프닝 영상 — 기본 복은 opening-basic.mp4, 민트 후드(state.outfit === 'mint')는 opening_mint.mp4(아잉 날개옷) */
const OPENING_SRC = `media/opening/opening-basic.mp4?v=${ASSET_VER}`;
const OPENING_SRC_MINT = `media/opening/opening_mint.mp4?v=${ASSET_VER}`;
const OPENING_POSTER = `media/opening/opening-poster.jpg?v=${ASSET_VER}`;
const OPENING_POSTER_MINT = `media/opening/opening_mint-poster.jpg?v=${ASSET_VER}`;
const OPENING_KEY = 'riku-opening-seen';
const OPENING_CROSS_SEC = 0.62;    // 영상 끝나기 이만큼 전에 아래 통합 아침 방송(01u)을 시작하고 오프닝을 fade-out(크로스페이드)
const OPENING_FADE_MS = 420;       // 자연 전환 fade-out (styles.css .opening transition 0.42s 와 맞춤)
const OPENING_SKIP_FADE_MS = 180;  // 탭 건너뛰기 fade-out
let editorOn = (() => {
  let q = null;
  try { q = new URLSearchParams(location.search).get('edit'); } catch (err) { q = null; }
  // 2026-12-28 수정: 편집자 모드는 오직 URL 의 ?edit=1 로만. 일반 링크(?edit 없음·?edit=0)는 예전 편집자 링크에서 남은
  // localStorage riku-editor=1 저장값이 있어도 항상 일반 모드로 열고, 그 저장값도 여기서 지운다.
  try {
    if (q === '1') localStorage.setItem(EDITOR_KEY, '1');
    else localStorage.removeItem(EDITOR_KEY);
  } catch (err) { /* noop */ }
  return q === '1';
})();
function isEditorMode() { return editorOn; }
/* 2026-12-28 도아 님 지시: 민트 후드는 완성된 옷이라 일반 모드(편집자 모드 해제)에서도 누르면 바로 갈아입는다.
   기본 복은 민트로 갈아입은 뒤 되돌아올 수 있어야 해서 함께 허용하고, 가쿠란처럼 아직 준비 중인 옷만
   편집자 모드에서만 갈아입는다(일반 모드에서 누르면 "아직 준비 중입니다" 토스트). */
const NORMAL_MODE_OUTFITS = new Set(['default', 'mint']);
function canWearOutfit(id) { return isEditorMode() || NORMAL_MODE_OUTFITS.has(id); }
function stripEditParam() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has('edit')) return;
    u.searchParams.delete('edit');
    history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
  } catch (err) { /* noop */ }
}

const TABS = ['main', 'home', 'exercise', 'study'];
/* 나뭇잎 4개 탭 이름 기본값 (2026-12-28) — 연필 버튼으로 바꾼 이름은 state.tabLabels 에 저장되고,
   말풍선·카드 문구에도 tabLabel(tab) 으로 그대로 불려 나온다 */
const TAB_DEFAULT_LABELS = { main: '메인', home: '홈', exercise: '운동', study: '공부' };
const TAB_LABEL_MAX = 8;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
/* 브리핑 메뉴 버튼 제목 기본값 — 연필 버튼으로 편집한 값은 state.menuLabels에 저장된다 */
const MENU_DEFAULT_LABELS = ['오늘의 일정', '오늘의 할 일', '이번 주 일정'];

/* 클립 정의 — work/riku-clips-clean/riku-forest-clips-clean 의 깨끗한 클립 그대로.
 *  startAt: 클립 첫 프레임(장면 전환 잔상)을 건너뛰기 위한 시작 오프셋(초) */
const CLIPS = {
  '01': { file: '01_resident-center_broadcast-start.mp4' },
  '02': { file: '02_resident-center_broadcast-talk.mp4' },
  /* 01u — 통합 아침 방송(기본 복 바지, 1280×720 · 24fps · 30.00s):
     말하기·리액션(0~18.50s) → 박수(18.50~21.50s) → 손 내리고 일어나 메뉴 쪽으로 이동(21.50~25.50s)
     → 책상 오른쪽에서 메뉴를 가리킴(25.50~30.00s). 26.85s 부터의 포인팅 자세는 고민 루프 03t 첫 프레임과 같다.
     방송 중에는 <video src> 교체 없이 재생하고, 26.85s 에 03t(고민 루프)로 넘기며 브리핑 메뉴를 연다.
     ?v= 는 같은 파일명으로 내용이 바뀐 영상의 캐시 버스터다. */
  '01u': { file: '01_broadcast-unified.mp4', v: ASSET_VER },
  /* 03t — 브리핑 메뉴 배경 · 고민(생각) 루프: 4.00s · 1280×720 · 24fps · 무음 · 이음새 없는 루프.
     loop:true 로 반복 재생하며, 첫 프레임이 01u 의 26.85s 자세와 이어진다. */
  '03t': { file: '03_briefing_menu-thinking-loop.mp4', v: ASSET_VER, poster: `media/03_briefing_menu-thinking-loop-poster.jpg?v=${ASSET_VER}` },
  /* 03 — 예전 메뉴 등장 클립(지금은 01u 에 포함 + 메뉴 배경은 03t). 파일은 남겨 둔다. */
  '03': { file: '03_briefing_menu-appear.mp4' },
  '04': { file: '04_briefing_check-clap.mp4' },
  '05': { file: '05_briefing_panel-open.mp4' },       // 사용 안 함 — 메뉴 탭 시 05 없이 바로 게시판 열림 (2026-12-23)
  '06': { file: '06_house_idle-greet.mp4' },
  '07': { file: '07_house_mailbox-idle.mp4' },
  '08': { file: '08_house_celebrate.mp4' },
  '09': { file: '09_house_enter.mp4' },
  '10': { file: '10_house-interior_idle.mp4', startAt: 0.12, v: ASSET_VER },
  '11': { file: '11_house_exit.mp4' },   // 민트 버전 11_house_exit_mint.mp4 (outfits.mint 등재)
  '12': { file: '12_exercise_loop.mp4' },
  '13': { file: '13_exercise_ask.mp4' },
  '14': { file: '14_dialogue_kuri-talk.mp4' },
  '15': { file: '15_dialogue_riku-talk.mp4' },
  '16': { file: '16_complete_jump.mp4' },        // 사용 안 함 — 광장 완료 영상(2026-12-23 제거)
  '17': { file: '17_complete_celebrate.mp4' },   // 사용 안 함 — 광장 완료 영상(2026-12-23 제거)
  '18': { file: '18_wardrobe_preview.mp4', v: ASSET_VER },
  '19': { file: '19_wardrobe_change.mp4' },
  '20': { file: '20_wardrobe_done.mp4', v: ASSET_VER },
  'r-flower': { file: 'reaction_flower-smile.mp4' },
  'r-music': { file: 'reaction_music-note.mp4' },
  'r-clap': { file: 'reaction_clap.mp4' },
  'r-jump': { file: 'reaction_jump.mp4' },
  'r-wave': { file: 'reaction_wave.mp4' },
  'r-celebrate': { file: 'reaction_celebrate-arms.mp4' },
  'r-exercise': { file: 'reaction_exercise-clap.mp4' },
  'r-smile': { file: 'reaction_dialogue-smile.mp4' },
};

/* 옷장 — 실제로 동작하는 옷은 기본 복 / 민트 후드 / 가쿠란 세 가지(클립이 있는 것만) */
const OUTFITS = [
  { id: 'default', name: '기본 복', desc: '노란 티 + 스커트', ok: true, emoji: '🧒', thumb: 'default' },
  { id: 'mint', name: '민트 후드', desc: '곰 후드 + 반바지', ok: true, emoji: '🐻', thumb: 'mint' },
  { id: 'gakuran', name: '가쿠란', desc: '검정 교복 + 학생모자', ok: true, emoji: '🎒', thumb: 'gakuran' },
  { id: 'coat', name: '겨울 코트', desc: '준비 중', ok: false, emoji: '🧥', thumb: 'coat' },
  { id: 'sport', name: '운동복', desc: '준비 중', ok: false, emoji: '👟', thumb: 'sport' },
];
const OUTFIT_NAME = { default: '기본 복', mint: '민트 후드', gakuran: '가쿠란' };
/* 드레스룸 미리보기 정지 이미지 접두어 (media/characters/riku-<base>/front-still.png) */
const OUTFIT_CHAR_BASE = { default: 'basic', mint: 'mint', gakuran: 'gakuran' };
/* 메인 홈 옷 반영은 v3 합성 구조 복원이 필요해 보류 — 현재 state.outfit은 드레스룸 미리보기(정지 이미지 front-still.png)에만 반영된다.
   (메인 화면은 배경·캐릭터가 합성된 960×540 clean 클립을 그대로 재생하므로 옷별 홈 클립이 없다) */

const DEFAULT_SETTINGS = { overlays: true, panelsCollapsed: false };

/* 장면별 핫스팟 (투명 탭 영역) */
const SCENE_HOTSPOTS = {
  'home-house': ['mailbox', 'door', 'riku-home'],
  'home-interior': ['wardrobe', 'exit'],
  'home-wardrobe-preview': ['exit'],
  'home-wardrobe-done': ['exit'],
  'ex-loop': ['riku-ex'],
  'ex-ask': ['riku-ex'],
  'study-kuri': ['kuri', 'riku-study'],
  'study-riku': ['kuri', 'riku-study'],
};

/* ─────────────────────────── 작은 유틸 ─────────────────────────── */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function pad2(n) { return String(n).padStart(2, '0'); }
function dateToKey(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function todayKey() { return dateToKey(new Date()); }
function addDays(d, n) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
function keyToDate(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); }
function startOfWeek(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x; }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ─────────────────────────── 데모 상태 (localStorage) ─────────────────────────── */

function buildSeedState() {
  const now = new Date();
  const mon = startOfWeek(now);
  const wk = (offset) => dateToKey(addDays(mon, offset));
  return {
    version: 2,
    /* 디데이: 데모 값(새해). "디데이 관리"에서 바꿀 수 있음 */
    dday: { title: '새해', date: '2027-01-01' },
    /* 오늘의 일정 (항상 "오늘"로 취급) */
    events: [
      { id: uid(), title: '아침 스탠드업 미팅', allDay: false, start: '09:30', end: '10:00', memo: '주간 진행 상황 공유', done: false },
      { id: uid(), title: '점심 약속', allDay: false, start: '12:00', end: '13:00', memo: '회사 근처 카페', done: false },
      { id: uid(), title: '분리수거의 날', allDay: true, start: '', end: '', memo: '플라스틱 · 유리 따로', done: true },
    ],
    /* 이번 주 일정 (이번 주 월~일 범위만 표시) */
    weekEvents: [
      { id: uid(), title: '치과 정기 검진', date: wk(1), allDay: false, start: '14:00', end: '15:00', memo: '보험증 챙기기', done: false },
      { id: uid(), title: '연말 휴가', date: wk(3), allDay: true, start: '', end: '', memo: '', done: false },
      { id: uid(), title: '가족 저녁 식사', date: wk(5), allDay: false, start: '19:00', end: '', memo: '레스토랑 예약 19시', done: false },
    ],
    /* 구글 캘린더 연동으로 받아 온 일정 (연결 전에는 빈 배열) — { id:'g:…', googleId, source:'google', title, date, allDay, start, end, memo, done } */
    googleEvents: [],
    /* 구글 할 일(Tasks) 연동으로 받아 온 모든 목록의 항목 — { id:'gt:<목록id>:…', googleTaskId, googleTaskListId, googleTaskListTitle, source:'google', text, done, date } */
    googleTasks: [],
    /* 오늘의 할 일 — date: 이 할 일이 속한 날짜(YYYY-MM-DD). 날짜가 지나면 못 끝낸 것만 오늘로 이월됨 */
    todos: [
      { id: uid(), text: '보고서 초안 작성하기', done: false, date: todayKey() },
      { id: uid(), text: '이메일 답장 정리', done: false, date: todayKey() },
      { id: uid(), text: '저녁 장보기 (계란, 우유)', done: false, date: todayKey() },
      { id: uid(), text: '스트레칭 10분', done: false, date: todayKey() },
    ],
    /* 공부 체크리스트 */
    study: [
      { id: uid(), text: '단어 20개 복습', done: false },
      { id: uid(), text: '문법 연습 1장', done: false },
      { id: uid(), text: '듣기 10분', done: false },
      { id: uid(), text: '숙제 제출', done: false },
    ],
    /* 운동 기록: { 'YYYY-MM-DD': { minutes: 30, done: true } } */
    exercise: {},
    /* 지금 입고 있는 옷: 'default' | 'mint' */
    outfit: 'default',
    /* 브리핑 메뉴 버튼 제목 (연필로 편집, 기본값은 지금 문구) */
    menuLabels: MENU_DEFAULT_LABELS.slice(),
    /* 나뭇잎 4개 탭 이름 (연필 버튼으로 편집) */
    tabLabels: { ...TAB_DEFAULT_LABELS },
    settings: { ...DEFAULT_SETTINGS },
  };
}

function loadState() {
  const seed = buildSeedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const s = JSON.parse(raw);
    const st = Object.assign({}, seed, s || {});
    st.dday = Object.assign({ title: '', date: '' }, (s && s.dday) || {});
    st.settings = Object.assign({}, DEFAULT_SETTINGS, (s && s.settings) || {});
    ['events', 'weekEvents', 'todos', 'study', 'googleEvents', 'googleTasks'].forEach((k) => { if (!Array.isArray(st[k])) st[k] = seed[k]; });
    if (!st.exercise || typeof st.exercise !== 'object') st.exercise = {};
    if (!OUTFIT_NAME[st.outfit]) st.outfit = 'default';
    // 메뉴 글자: 3개 문자열이 아니면 기본값으로 채움 (빈 문자열은 해당 기본값으로)
    const ml = Array.isArray(st.menuLabels) ? st.menuLabels : [];
    st.menuLabels = MENU_DEFAULT_LABELS.map((d, i) => {
      const v = typeof ml[i] === 'string' ? ml[i].replace(/\s+/g, ' ').trim().slice(0, 24) : '';
      return v || d;
    });
    // 탭 이름: 4개 탭 모두 빈 문자열이면 기본값으로 채움
    const tl = (s && s.tabLabels && typeof s.tabLabels === 'object') ? s.tabLabels : {};
    st.tabLabels = {};
    TABS.forEach((k) => {
      const v = typeof tl[k] === 'string' ? tl[k].replace(/\s+/g, ' ').trim().slice(0, TAB_LABEL_MAX) : '';
      st.tabLabels[k] = v || TAB_DEFAULT_LABELS[k];
    });
    // 운동 기록: 날짜별 { done, records: [{ id, text, minutes }] }
    Object.keys(st.exercise).forEach((k) => {
      const rec = st.exercise[k];
      if (!rec || typeof rec !== 'object') { delete st.exercise[k]; return; }
      if (!Array.isArray(rec.records)) rec.records = [];
      rec.records = rec.records.filter((r) => r && typeof r === 'object').map((r) => ({
        id: r.id || uid(),
        text: String(r.text == null ? '' : r.text).replace(/\s+/g, ' ').trim().slice(0, 40),
        minutes: Math.max(1, Math.min(300, Math.round(Number(r.minutes) || 0))) || 1,
      }));
      rec.done = !!rec.done;
    });
    // 2026-12-28: 상단 '영상만' 버튼을 없앴으므로 오버레이 숨김 상태는 항상 끈다 (예전 저장값 호환)
    st.settings.overlays = true;
    st.settings.panelsCollapsed = st.settings.panelsCollapsed === true;
    // 이전 저장분 호환: 할 일에 날짜가 없으면 오늘로
    st.todos.forEach((t) => { if (!t.date) t.date = todayKey(); });
    return st;
  } catch (err) {
    console.warn('[riku-forest] 저장된 상태를 읽지 못해 데모 상태로 시작합니다.', err);
    return seed;
  }
}

let state = loadState();

/* 2026-12-28 수정: 일반 모드에서는 완성된 옷(기본 복·민트 후드)만 입는다. 예전 편집자 모드에서 갈아입어 저장값에 남은
   가쿠란 등 준비 중인 옷은 일반 링크로 열 때 기본 복으로 되돌린다(일반 모드에서 가쿠란이 적용되는 경로 차단). */
if (!canWearOutfit(state.outfit)) {
  state.outfit = 'default';
  saveState();
}

/* 오늘 못 끝낸 할 일은 다음날로 이어짐: 날짜가 지난 미완료 할 일은 오늘 날짜로 이월 */
function rollOverTodos() {
  const t = todayKey();
  let changed = false;
  state.todos.forEach((x) => {
    if (!x.date) { x.date = t; changed = true; }
    else if (!x.done && x.date < t) { x.date = t; changed = true; }
  });
  if (changed) saveState();
  return changed;
}
rollOverTodos();

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (err) { /* Safari 사생활 보호 모드 등 저장이 막힌 경우: 이번 세션에서만 유지 */ }
}

/* 화면 전용 상태 (저장하지 않음) */
const ui = {
  tab: 'main',
  mainPhase: 'broadcast',      // broadcast | menu | panel
  menuVisible: false,
  mainStarted: false,
  homePhase: 'house',          // house | mailbox | enter | interior | wardrobe-preview | wardrobe-change | wardrobe-done | exit | celebrate
  exPhase: 'loop',             // ask | loop
  studyPhase: 'kuri',          // kuri | riku
  wardrobeSel: null,
  dressroom: false,            // 옷장 안내 말풍선을 탭하면 드레스룸 UI(IMG_4213) 표시
  dressroomTab: 'top',
  dressroomSel: null,
  drOverride: null,            // 사용 안 함(호환 필드) — 2026-12-21 도아 님 지시로 드레스룸 19→20 회전·포즈·바운스 전환을 없애고 항상 idle로 바로 바뀐다
  irisBusy: false,
  menuEditing: false,          // 브리핑 메뉴 글자 편집 중(연필 버튼으로 시작/완료)
  menuLabelsBackup: null,
  tabEditing: false,           // 나뭇잎 탭 이름 편집 중(확인창 예 → 저장하기)
  tabLabelsBackup: null,
  exEditingId: null,           // 기록하기 목록에서 수정 중인 항목 id
  panelsCollapsed: !!state.settings.panelsCollapsed,   // 하단 영역 접힘(별 토글 버튼으로 토글, localStorage 저장)
  howtoOpen: false,            // ★ how to 사용법 펼침 (2026-12-28 · 기본 접힘)
  clockPopOpen: false,         // 시계 설정 팝오버 열림
  cal: { open: false, year: 0, month: 0, selected: null, pickerOpen: false, pickYear: 0 },   // 월간 달력 팝업 모달
  celebrating: false,
  /* 2026-12-28 프리뷰: 메인 탭 오늘의 일정 아코디언도 기본 접힘 (오늘의 할 일·이번 주 일정과 동일) */
  open: { todayEvents: false, todos: false, weekEvents: false },
};

const board = { open: false, type: null, tab: 'todos' };

/* ─────────────────────────── DOM 참조 ─────────────────────────── */

const stage = $('#stage');
const video = $('#bgVideo');
const freezeCanvas = $('#freezeCanvas');
const charRiku = $('#charRiku');
const charKuri = $('#charKuri');
const charHamtaro = $('#charHamtaro');
const chromaCanvas = $('#chromaCanvas');
const interiorTap = $('#interiorTap');
const chrome = $('#chrome');
const bubbleEl = $('#bubble');
const bubbleName = $('#bubbleName');
const bubbleText = $('#bubbleText');
const bubbleInner = $('#bubbleInner');
const ddayNum = $('#ddayNum');
const badgeCount = $('#badgeCount');
const clockAm = $('#clockAm');
const clockTime = $('#clockTime');
const clockDate = $('#clockDate');
const skipBtn = $('#skipBtn');
const mainMenu = $('#mainMenu');
const menuEditBtn = $('#menuEdit');
const editorOffBtn = $('#editorOff');
const mmToday = $('#mmToday');
const mmTodos = $('#mmTodos');
const mmWeek = $('#mmWeek');
const boardEl = $('#board');
const boardTitle = $('#boardTitle');
const boardCount = $('#boardCount');
const boardTabs = $('#boardTabs');
const boardList = $('#boardList');
const boardAdd = $('#boardAdd');
const boardClose = $('#boardClose');
const boardAll = $('#boardAll');
const boardAllBox = $('#boardAllBox');
const boardAllLabel = $('#boardAllLabel');
const boardFoot = $('#boardFoot');
const boardBack = $('#boardBack');
const exYesBtn = $('#exYesBtn');
const boardMailPill = $('#boardMailPill');
const boardMailPillText = $('#boardMailPillText');
const boardMailScrolls = $('#boardMailScrolls');
const mailScrollUp = $('#mailScrollUp');
const mailScrollDown = $('#mailScrollDown');
const mailScrollThumb = $('#mailScrollThumb');
const dressroomEl = $('#dressroom');
const drTabs = $('#drTabs');
const drGridLeft = $('#drGridLeft');
const drGridRight = $('#drGridRight');
const drPreviewLabel = $('#drPreviewLabel');
const drBack = $('#drBack');
const drWear = $('#drWear');
const irisEl = $('#iris');
const mailBadge = $('#mailBadge');
const mailCount = $('#mailCount');
const burstLayer = $('#burstLayer');
const tapPlay = $('#tapPlay');
const openingEl = $('#opening');
const openingHint = $('#openingHint');
/* 2026-12-28: 상단 '영상만' 버튼(overlayToggle) 제거 — 오버레이는 항상 표시 */
const topActionsEl = $('.top-actions');
const tabsNav = $('#tabsNav');
const tabEditBtn = $('#tabEdit');
const tabEditFields = $('#tabEditFields');
const tabEditConfirm = $('#tabEditConfirm');
const tabEditYes = $('#tabEditYes');
const tabEditNo = $('#tabEditNo');
const panelsEl = $('#panels');
const panelsToggle = $('#panelsToggle');
const accHost = $('[data-acc-host="main"]');
const wardrobeCard = $('#wardrobeCard');
const wdNow = $('#wdNow');
const wdStep = $('#wdStep');
const wdOptions = $('#wdOptions');
const wdPrimary = $('#wdPrimary');
const wdSecondary = $('#wdSecondary');
const wdNote = $('#wdNote');
const studyList = $('#studyList');
const studyProgress = $('#studyProgress');
const studyResetBtn = $('#studyResetBtn');
/* 2026-12-29: 공부 탭 — 구글 할 일(Tasks) 목록 선택 줄 · 새로고침 · 추가 폼 */
const studySrcRow = $('#studySrcRow');
const studyListSelect = $('#studyListSelect');
const studySyncBtn = $('#studySyncBtn');
const studyAddForm = $('#studyAddForm');
const studyAddText = $('#studyAddText');
const exStatus = $('#exStatus');
const exChk = $('#exChk');
const exForm = $('#exForm');
const exText = $('#exText');
const exMinutes = $('#exMinutes');
const exErr = $('#exErr');
const exLog = $('#exLog');
const toastEl = $('#toast');
/* 사운드 버튼(왼쪽 위) · 음량 조절 탭 — 2026-12-28 */
const soundCtl = $('#soundCtl');
const soundBtn = $('#soundBtn');
const soundPop = $('#soundPop');
const soundTrack = $('#soundTrack');
const soundTracks = $('#soundTracks');
const bgmVol = $('#bgmVol');
const bgmVolVal = $('#bgmVolVal');
const muteBtn = $('#muteBtn');
const muteIco = $('#muteIco');
const sfxBtn = $('#sfxBtn');
const sfxIco = $('#sfxIco');
/* 2026-12-28 프리뷰 추가분: ★ how to · 시계 설정(시간대/날씨) · 구글 연동하기 · 로고(오프닝 다시 보기) */
const howtoEl = $('#howto');
const howtoToggle = $('#howtoToggle');
const howtoBody = $('#howtoBody');
const clockBtn = $('#clockBtn');
const clockPop = $('#clockPop');
const clockZone = $('#clockZone');
const clockPopZone = $('#clockPopZone');
const clockWeather = $('#clockWeather');
const clockWeatherBtn = $('#clockWeatherBtn');
const clockWeatherIco = $('#clockWeatherIco');
const clockWeatherLbl = $('#clockWeatherLbl');
const googleBtn = $('#googleBtn');
const googleCtl = $('#googleCtl');
const googlePop = $('#googlePop');
const googlePopState = $('#googlePopState');
const googlePopDesc = $('#googlePopDesc');
const gSvcCalendar = $('#gSvcCalendar');
const gSvcTasks = $('#gSvcTasks');
const googleErr = $('#googleErr');
/* 2026-12-29: 구글 연동 팝업 안 — 오늘의 할 일/공부 탭에 연동할 구글 할 일 목록 선택 */
const googleListSelects = $('#googleListSelects');
const gpMainList = $('#gpMainList');
const gpStudyList = $('#gpStudyList');
const googleConnectBtn = $('#googleConnectBtn');
const googleDisconnectBtn = $('#googleDisconnectBtn');
const logoPill = $('#logoPill');
/* 월간 달력 팝업 모달 */
const calModal = $('#calModal');
const calBackdrop = $('#calBackdrop');
const calPrev = $('#calPrev');
const calNext = $('#calNext');
const calYmBtn = $('#calYmBtn');
const calYmLabel = $('#calYmLabel');
const calClose = $('#calClose');
const calPicker = $('#calPicker');
const calYearPrev = $('#calYearPrev');
const calYearNext = $('#calYearNext');
const calPickYear = $('#calPickYear');
const calMonths = $('#calMonths');
const calGrid = $('#calGrid');
const calDetail = $('#calDetail');

const ddayDialog = $('#ddayDialog');
const ddayForm = $('#ddayForm');
const dTitle = $('#dTitle');
const dDate = $('#dDate');
const dErr = $('#dErr');
const dCancel = $('#dCancel');

const itemDialog = $('#itemDialog');
const itemForm = $('#itemForm');
const itemDlgTitle = $('#itemDlgTitle');
const fKindWrap = $('#fKindWrap');
const fKind = $('#fKind');
const fTitle = $('#fTitle');
const fDateWrap = $('#fDateWrap');
const fDate = $('#fDate');
const fAllDay = $('#fAllDay');
const fStart = $('#fStart');
const fEnd = $('#fEnd');
const fMemo = $('#fMemo');
const fErr = $('#fErr');
const itemCancel = $('#itemCancel');

const HOT_EL = {};
$$('.hotspot').forEach((el) => { HOT_EL[el.dataset.hot] = el; });

/* ─────────────────────────── 사운드 (BGM · 효과음) ───────────────────────────
 * · 2026-12-28 도아 님 지시: NCT WISH STEADY BGM + 효과음 입히기, BGM 음량 조절·음소거.
 * · iPhone Safari 는 <audio>.volume 이 읽기 전용이라 JS 로 바꿔도 음량이 줄지 않는다.
 *   그래서 BGM·효과음 모두 Web Audio API 의 GainNode 로 음량을 조절한다.
 *     BGM: <audio loop> → MediaElementAudioSourceNode → bgmGain → master → destination
 *     효과음: fetch + decodeAudioData 로 미리 받아 둔 AudioBuffer → AudioBufferSourceNode → sfxGain → master
 * · 오디오는 첫 사용자 터치(오프닝 건너뛰기·화면 탭·나뭇잎 탭 등)에서 unlock(ctx.resume + BGM play)한다.
 *   오프닝 영상이 끝나기 전에는 BGM 을 시작하지 않는다.
 * · 설정(음량 0~100 · 음소거 · 효과음 · 트랙)은 localStorage(AUDIO_KEY) 에 저장한다. */

const AUDIO_KEY = 'riku-audio/v1';
/* BGM 트랙 목록 — 곡이 늘면 여기에 추가한다(표시 이름은 title). */
const BGM_TRACKS = [
  { id: 'steady', title: 'NCT WISH STEADY', file: 'media/audio/bgm/nct-wish-steady.m4a' },
  { id: 'ode-to-love', title: 'NCT WISH Ode to Love', file: 'media/audio/bgm/nct-wish-ode-to-love.m4a' },
];
const BGM_RANDOM_ID = 'random';
/* 배경음악 선택 목록(음량 조절 탭 안) — 랜덤(곡이 끝날 때마다 랜덤으로 다음 곡) + 곡별 고정(루프) */
const BGM_OPTIONS = [
  { id: BGM_RANDOM_ID, title: '🎲 랜덤' },
  ...BGM_TRACKS.map((t) => ({ id: t.id, title: t.title })),
];
const DEFAULT_BGM_ID = BGM_RANDOM_ID;
const BGM_DEFAULT_VOLUME = 30;   // 0~100 — 기본 30%. 영상·효과음을 덮지 않는 은은한 볼륨
const SFX_MASTER = 0.9;
/* 효과음 정의 — src: 웹용 자산(media/audio/sfx, 원본은 work/riku-sound 보존) · gain: 재생 볼륨 */
const SFX_DEFS = {
  btn:      { src: 'media/audio/sfx/btn.wav',      gain: 0.42 },   // btn_clean.wav — 나뭇잎 탭·일반 버튼·별 토글·브리핑 메뉴
  ding:     { src: 'media/audio/sfx/ding.wav',     gain: 0.80 },   // ding_clean_v2.wav — 할 일·운동·공부 체크 완료
  talk:     { src: 'media/audio/sfx/talk.m4a',     gain: 0.55 },   // talk_voice.wav — 말풍선 대사(문장 구간만 잘라 재생)
  shabang:  { src: 'media/audio/sfx/shabang.wav',  gain: 0.50 },   // shabang.wav — 드레스룸 옷 갈아입기 완료
  flower:   { src: 'media/audio/sfx/flower.m4a',   gain: 0.55 },   // flower.wav — 오늘의 할 일·공부 전부 완료 축하
  sinbaram: { src: 'media/audio/sfx/sinbaram.m4a', gain: 0.55 },   // sinbaram.wav — 운동 완료
};
/* talk.m4a(14.4초) 안의 문장 8구간 — 말풍선 한 줄마다 짧은 구간 하나만 재생해 겹치지 않게 */
const TALK_PHRASES = [
  { at: 0.55, dur: 0.61 }, { at: 1.89, dur: 2.03 }, { at: 4.97, dur: 0.69 }, { at: 6.50, dur: 1.24 },
  { at: 8.74, dur: 0.39 }, { at: 9.90, dur: 0.74 }, { at: 11.37, dur: 1.50 }, { at: 13.33, dur: 0.85 },
];
const TALK_COOLDOWN_MS = 700;
const AUDIO_DEFAULTS = { bgmVolume: BGM_DEFAULT_VOLUME, muted: false, sfx: true, bgmTrack: DEFAULT_BGM_ID };

function loadAudioSettings() {
  const s = Object.assign({}, AUDIO_DEFAULTS);
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (!raw) return s;
    const o = JSON.parse(raw) || {};
    const vol = Number(o.bgmVolume);
    s.bgmVolume = Number.isFinite(vol) ? Math.max(0, Math.min(100, Math.round(vol))) : BGM_DEFAULT_VOLUME;
    s.muted = o.muted === true;
    s.sfx = o.sfx !== false;
    const track = ({ ode: 'ode-to-love' })[o.bgmTrack] || o.bgmTrack;   // 예전 저장값('ode') 호환 — 2026-12-28 드롭다운 개편
    if (BGM_OPTIONS.some((opt) => opt.id === track)) s.bgmTrack = track;
  } catch (err) { /* 저장값을 읽지 못하면 기본값 */ }
  return s;
}
const audioSet = loadAudioSettings();
function saveAudioSettings() {
  try { localStorage.setItem(AUDIO_KEY, JSON.stringify(audioSet)); }
  catch (err) { /* Safari 사생활 보호 모드 등 저장이 막힌 경우: 이번 세션에서만 유지 */ }
}

const audio = {
  ctx: null, master: null, bgmGain: null, sfxGain: null,
  unlocked: false, sfxLoading: false,
  bufs: {}, lastPlay: {}, lastTalkAt: -1e9, voiceSrc: null, voiceGain: null, voicePhrase: -1,
  big: null,                                // flower·sinbaram·shabang 같은 긴 리액션은 하나만 (새 리액션이 오면 앞의 것을 페이드아웃)
  bgmEl: null, bgmNode: null, bgmStarted: false, curTrackId: null,
  settings: audioSet,
};
window.__rikuAudio = audio;                 // 검증용(헤드리스 테스트에서 GainNode·currentTime 확인)

function assetUrl(path) { return `${path}?v=${ASSET_VER}`; }
function bgmTrackOf(id) { return BGM_TRACKS.find((t) => t.id === id) || BGM_TRACKS[0]; }
function bgmSrcOf(id) { const tr = bgmTrackOf(id); return tr ? assetUrl(tr.file) : ''; }
/* 선택된 배경음악 모드: 'random' 또는 곡 id */
function bgmModeId() { const m = audioSet.bgmTrack; return BGM_OPTIONS.some((o) => o.id === m) ? m : DEFAULT_BGM_ID; }
/* 랜덤 모드의 다음 곡 — 곡이 여러 개면 직전 곡(excludeId)은 빼고 고른다 */
function pickRandomTrack(excludeId) {
  const list = (BGM_TRACKS.length > 1 && excludeId) ? BGM_TRACKS.filter((t) => t.id !== excludeId) : BGM_TRACKS;
  return list[Math.floor(Math.random() * list.length)] || BGM_TRACKS[0];
}
function initialTrackForMode() {
  const mode = bgmModeId();
  return mode === BGM_RANDOM_ID ? pickRandomTrack(null).id : mode;   // 첫 재생도 랜덤
}
function bgmGainTarget() { return audioSet.muted ? 0 : Math.max(0, Math.min(100, audioSet.bgmVolume)) / 100; }
function sfxGainTarget() { return (audioSet.muted || !audioSet.sfx) ? 0 : SFX_MASTER; }

function applyAudioGains() {
  const ctx = audio.ctx;
  if (!ctx) return;
  const t = ctx.currentTime;
  [['bgmGain', bgmGainTarget()], ['sfxGain', sfxGainTarget()]].forEach(([key, v]) => {
    const g = audio[key];
    if (!g) return;
    try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, 0.02); }
    catch (err) { try { g.gain.value = v; } catch (e) { /* noop */ } }
  });
}

function loadSfxBuffers() {
  const ctx = audio.ctx;
  if (!ctx || audio.sfxLoading) return;
  audio.sfxLoading = true;
  Object.keys(SFX_DEFS).forEach((name) => {
    const def = SFX_DEFS[name];
    fetch(assetUrl(def.src))
      .then((r) => { if (!r.ok) throw new Error(`${r.status} ${def.src}`); return r.arrayBuffer(); })
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => { audio.bufs[name] = buf; })
      .catch((err) => { console.warn('[riku-forest] 효과음을 불러오지 못했어요:', name, err); });
  });
}

/* AudioContext · GainNode · BGM <audio> 준비 (첫 호출 때 한 번) */
function ensureAudio() {
  if (audio.ctx) return audio.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    const ctx = new AC();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = 1;
    audio.master.connect(ctx.destination);
    audio.bgmGain = ctx.createGain();
    audio.bgmGain.gain.value = bgmGainTarget();
    audio.bgmGain.connect(audio.master);
    audio.sfxGain = ctx.createGain();
    audio.sfxGain.gain.value = sfxGainTarget();
    audio.sfxGain.connect(audio.master);
    const el = new Audio();
    el.preload = 'auto';
    el.loop = bgmModeId() !== BGM_RANDOM_ID;   // 고정 곡 모드는 루프, 랜덤 모드는 ended 때 다음 곡으로
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    audio.curTrackId = initialTrackForMode();
    el.src = bgmSrcOf(audio.curTrackId);
    try {
      audio.bgmNode = ctx.createMediaElementSource(el);   // iOS Safari: GainNode 로 음량 조절
      audio.bgmNode.connect(audio.bgmGain);
    } catch (err) { audio.bgmNode = null; }
    el.addEventListener('error', () => { console.warn('[riku-forest] BGM 파일을 불러오지 못했어요:', el.src); });
    /* 랜덤 모드: 곡이 끝나면 등록된 곡 중(직전 곡 제외) 랜덤으로 골라 바로 이어서 재생 */
    el.addEventListener('ended', () => {
      if (bgmModeId() !== BGM_RANDOM_ID) { startBgmIfReady(); return; }   // (고정 곡은 loop=true 라 보통 안 옴)
      const next = pickRandomTrack(audio.curTrackId);
      audio.curTrackId = next.id;
      audio.bgmStarted = false;
      el.src = bgmSrcOf(next.id);
      try { el.load(); } catch (err) { /* noop */ }
      startBgmIfReady();
      renderSoundUI();
    });
    audio.bgmEl = el;
    loadSfxBuffers();
  } catch (err) {
    console.warn('[riku-forest] 오디오를 준비하지 못했어요.', err);
    audio.ctx = null;
  }
  return audio.ctx;
}

/* BGM 시작 — 오프닝 영상 중이거나, 아직 사용자 터치로 unlock 되지 않았으면 기다린다 */
function startBgmIfReady() {
  const el = audio.bgmEl;
  if (!el || !audio.ctx) return;
  if (openingActive) return;
  if (audio.ctx.state !== 'running') return;
  if (!el.paused) { audio.bgmStarted = true; return; }
  try {
    const p = el.play();
    audio.bgmStarted = true;
    if (p && typeof p.catch === 'function') p.catch(() => { audio.bgmStarted = false; });
  } catch (err) { audio.bgmStarted = false; }
}

/* 첫 사용자 터치에서 오디오 잠금 해제(iOS Safari: 터치 처리 안에서 resume·play 해야 재생된다).
   ctx.resume() 은 비동기라, 실행 상태가 되면(startBgmIfReady) 그때 BGM 을 시작하고,
   resume 를 기다리는 동안 들어온 첫 효과음(pendingSfx)도 이어서 재생한다. */
function flushPendingSfx() {
  if (!pendingSfx.length) return;
  const now = Date.now();
  const items = pendingSfx.splice(0, pendingSfx.length).filter((it) => now - it.at < 400);
  items.forEach((it) => playSfx(it.name, it.opts));
}
function resumeAudioContext() {
  const ctx = audio.ctx;
  if (!ctx) return;
  if (ctx.state === 'running') { startBgmIfReady(); flushPendingSfx(); return; }
  try {
    const p = ctx.resume();
    if (p && typeof p.then === 'function') p.then(() => { startBgmIfReady(); flushPendingSfx(); }).catch(() => {});
    else { startBgmIfReady(); flushPendingSfx(); }
  } catch (err) { /* noop */ }
}
function unlockAudio() {
  const ctx = ensureAudio();
  if (!ctx) return;
  audio.unlocked = true;
  resumeAudioContext();
}
['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => {
  window.addEventListener(ev, unlockAudio, { capture: true, passive: true });
});

function canPlaySfx() {
  return !!(audio.ctx && audio.unlocked && audio.ctx.state === 'running' && !audioSet.muted && audioSet.sfx);
}

function stopBigSfx(fade = 0.10) {
  const big = audio.big;
  audio.big = null;
  const ctx = audio.ctx;
  if (!big || !ctx) return;
  try {
    const t = ctx.currentTime;
    big.g.gain.cancelScheduledValues(t);
    big.g.gain.setValueAtTime(big.g.gain.value, t);
    big.g.gain.linearRampToValueAtTime(0.0001, t + fade);
    big.src.stop(t + fade + 0.03);
  } catch (err) { /* noop */ }
}

/* 효과음 재생 (말풍선 말소리는 playTalkVoice) */
const pendingSfx = [];    // 첫 터치 직후 ctx.resume() 을 기다리는 동안 들어온 효과음(예: 그 터치가 누뜬 버튼)
function playSfx(name, opts = {}) {
  const def = SFX_DEFS[name];
  if (!def) return null;
  const ctx = audio.ctx;
  if (ctx && audio.unlocked && ctx.state === 'suspended' && !audioSet.muted && audioSet.sfx) {
    if (pendingSfx.length < 4) pendingSfx.push({ name, opts, at: Date.now() });
    return null;
  }
  if (!canPlaySfx()) return null;
  const buf = audio.bufs[name];
  if (!buf) return null;
  const now = ctx.currentTime;
  if (opts.cooldown && audio.lastPlay[name] != null && (now - audio.lastPlay[name]) < opts.cooldown) return null;
  audio.lastPlay[name] = now;
  const big = (name === 'flower' || name === 'sinbaram' || name === 'shabang');
  if (big) stopBigSfx(0.08);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = def.gain * (opts.gain != null ? opts.gain : 1);
  src.connect(g);
  g.connect(audio.sfxGain);
  const when = Math.max(now, now + (opts.delay || 0.01));
  try { src.start(when); } catch (err) { return null; }
  if (big) {
    const node = { src, g };
    audio.big = node;
    src.onended = () => { if (audio.big === node) audio.big = null; };
  }
  return { src, g };
}

function stopTalkVoice(fade = 0.06) {
  const src = audio.voiceSrc;
  const g = audio.voiceGain;
  audio.voiceSrc = null; audio.voiceGain = null;
  const ctx = audio.ctx;
  if (!src || !ctx) return;
  try {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0.0001, t + fade);
    src.stop(t + fade + 0.02);
  } catch (err) { /* noop */ }
}

/* 말풍선 말소리(talk_voice): 14.4초 원본에서 짧은 문장 구간 하나를 골라 재생.
   0.7초 쿨다운 + 직전 말소리는 짧게 페이드아웃해 빠른 연속 탭에도 겹치지 않는다. */
function playTalkVoice() {
  const def = SFX_DEFS.talk;
  if (!def || !canPlaySfx()) return;
  const ctx = audio.ctx;
  const buf = audio.bufs.talk;
  if (!buf) return;
  const nowMs = (window.performance && performance.now) ? performance.now() : Date.now();
  if (nowMs - audio.lastTalkAt < TALK_COOLDOWN_MS) return;
  audio.lastTalkAt = nowMs;
  stopTalkVoice(0.05);
  const idx = (audio.voicePhrase + 1) % TALK_PHRASES.length;
  const ph = TALK_PHRASES[idx];
  const when = ctx.currentTime + 0.01;
  const end = when + ph.dur;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(def.gain, when + 0.03);
  g.gain.setValueAtTime(def.gain, Math.max(when + 0.04, end - 0.09));
  g.gain.linearRampToValueAtTime(0.0001, end);
  src.connect(g);
  g.connect(audio.sfxGain);
  try { src.start(when, ph.at, ph.dur); } catch (err) { return; }
  audio.voicePhrase = idx;
  audio.voiceSrc = src;
  audio.voiceGain = g;
  src.onended = () => { if (audio.voiceSrc === src) { audio.voiceSrc = null; audio.voiceGain = null; } };
}

/* ── 사운드 버튼 · 음량 조절 탭 UI ── */
/* 2026-12-28 도아 님 지시: 배경음악 선택 UI를 알약 버튼 3개 → 네이티브 <select> 드롭다운(#soundTracks)으로.
   선택지는 BGM_OPTIONS 에서 만들고(곡이 늘면 BGM_TRACKS 에만 추가하면 자동 반영), 현재 모드를 선택값으로 보여 준다. */
function renderSoundTracks() {
  if (!soundTracks) return;
  const mode = bgmModeId();
  const have = Array.from(soundTracks.options).map((opt) => opt.value);
  const want = BGM_OPTIONS.map((o) => o.id);
  if (have.length !== want.length || have.some((v, i) => v !== want[i])) {
    soundTracks.innerHTML = BGM_OPTIONS.map((o) => `<option value="${esc(o.id)}">${esc(o.title)}</option>`).join('');
  }
  if (soundTracks.value !== mode) soundTracks.value = mode;
}

function renderSoundUI() {
  const vol = audioSet.bgmVolume;
  if (bgmVol) bgmVol.value = String(vol);
  if (bgmVolVal) bgmVolVal.textContent = `${vol}%`;
  const quiet = audioSet.muted || vol === 0;
  if (soundBtn) {
    soundBtn.classList.toggle('is-quiet', quiet);
    soundBtn.setAttribute('aria-label', audioSet.muted ? '소리 설정 — 음소거됨' : `소리 설정 — BGM ${vol}%`);
    soundBtn.setAttribute('title', audioSet.muted ? '소리 설정 (음소거됨)' : '소리 설정');
  }
  if (muteBtn) {
    muteBtn.setAttribute('aria-pressed', String(audioSet.muted));
    muteBtn.classList.toggle('is-muted', audioSet.muted);
    if (muteIco) muteIco.textContent = audioSet.muted ? '🔇' : '🔊';
    const lbl = muteBtn.querySelector('.sp-tog-label');
    if (lbl) lbl.textContent = audioSet.muted ? '음소거됨' : '음소거';
  }
  if (sfxBtn) {
    sfxBtn.setAttribute('aria-pressed', String(audioSet.sfx));
    sfxBtn.classList.toggle('is-on', audioSet.sfx);
    if (sfxIco) sfxIco.textContent = audioSet.sfx ? '🔔' : '🔕';
    const lbl = sfxBtn.querySelector('.sp-tog-label');
    if (lbl) lbl.textContent = audioSet.sfx ? '효과음 켜짐' : '효과음 꺼짐';
  }
  if (soundTrack) { const tr = bgmTrackOf(audio.curTrackId || initialTrackForMode()); soundTrack.textContent = `♫ ${tr.title}`; }
  if (soundTracks && soundTracks.value !== bgmModeId()) soundTracks.value = bgmModeId();
}

function setSoundPopOpen(open) {
  if (!soundPop || !soundBtn) return;
  soundPop.hidden = !open;
  soundBtn.classList.toggle('is-open', open);
  soundBtn.setAttribute('aria-expanded', String(open));
}

/* 배경음악 선택(랜덤 / STEADY / Ode to Love) — 고르는 즉시 끊김 없이 그 곡으로 바꾸고 저장한다 */
function setBgmTrack(id) {
  const mode = BGM_OPTIONS.some((o) => o.id === id) ? id : null;
  if (!mode) return;
  if (mode === bgmModeId() && audio.bgmEl) { renderSoundTracks(); renderSoundUI(); return; }
  audioSet.bgmTrack = mode;
  saveAudioSettings();
  const el = audio.bgmEl;
  if (el) {
    el.loop = (mode !== BGM_RANDOM_ID);            // 고정 곡 = 루프 재생
    const nextId = (mode === BGM_RANDOM_ID) ? pickRandomTrack(audio.curTrackId).id : mode;
    const same = (audio.curTrackId === nextId) && (el.getAttribute('src') === bgmSrcOf(nextId));
    if (!same) {
      audio.curTrackId = nextId;
      audio.bgmStarted = false;
      el.src = bgmSrcOf(nextId);
      try { el.load(); } catch (err) { /* noop */ }
    }
    if (audio.unlocked && audio.ctx && audio.ctx.state === 'running' && !openingActive) startBgmIfReady();
  } else {
    audio.curTrackId = (mode === BGM_RANDOM_ID) ? pickRandomTrack(null).id : mode;
  }
  renderSoundTracks();
  renderSoundUI();
}

if (soundBtn) {
  soundBtn.addEventListener('click', () => {
    const willOpen = !!(soundPop && soundPop.hidden);
    setSoundPopOpen(willOpen);
    if (willOpen) { setClockPopOpen(false); setGooglePopOpen(false); renderSoundTracks(); renderSoundUI(); playSfx('btn'); }
    else { saveAudioSettings(); renderSoundUI(); playSfx('btn'); }   // 다시 누르면 닫으면서 값 저장
  });
}
if (bgmVol) {
  bgmVol.addEventListener('input', () => {
    audioSet.bgmVolume = Math.max(0, Math.min(100, Math.round(Number(bgmVol.value) || 0)));
    applyAudioGains();      // 슬라이더를 움직이는 동안 실시간 반영 (GainNode)
    saveAudioSettings();
    renderSoundUI();
  });
  bgmVol.addEventListener('change', () => { saveAudioSettings(); renderSoundUI(); });
}
if (muteBtn) {
  muteBtn.addEventListener('click', () => {
    audioSet.muted = !audioSet.muted;
    applyAudioGains();
    saveAudioSettings();
    renderSoundUI();
    if (!audioSet.muted) playSfx('btn');    // 음소거를 풀 때만 확인음(끌 때는 이미 소리가 꺼짐)
  });
}
if (sfxBtn) {
  sfxBtn.addEventListener('click', () => {
    audioSet.sfx = !audioSet.sfx;
    applyAudioGains();
    saveAudioSettings();
    renderSoundUI();
    if (audioSet.sfx && !audioSet.muted) playSfx('btn');
  });
}
if (soundTracks) {
  soundTracks.addEventListener('change', () => {
    setBgmTrack(soundTracks.value);   // 드롭다운에서 고르는 즉시 그 곡으로 전환 · 저장
  });
}
/* 음량 조절 탭 바깥을 누르면 닫으면서 저장 */
document.addEventListener('pointerdown', (e) => {
  if (!soundPop || soundPop.hidden) return;
  if (e.target && e.target.closest && e.target.closest('#soundCtl')) return;
  setSoundPopOpen(false);
  saveAudioSettings();
  renderSoundUI();
}, true);

/* ── 시계 설정 팝오버 (2026-12-28 프리뷰) — 시계를 탭하면 열리고, 다시 누르거나 바깥을 누르면 닫힌다 ── */
if (clockBtn) {
  clockBtn.addEventListener('click', () => {
    const willOpen = !!(clockPop && clockPop.hidden);
    if (willOpen) { setSoundPopOpen(false); setGooglePopOpen(false); }
    setClockPopOpen(willOpen);
  });
}
if (clockZone) {
  clockZone.addEventListener('change', () => {
    const id = clockZone.value;
    if (!CLOCK_ZONES.some((z) => z.id === id)) return;
    clockSet.zone = id;
    saveClockSettings();
    renderClock();            // 시계·날짜 즉시 해당 시간대 시차로 갱신
    renderClockUI();
    if (clockSet.weather !== false) fetchWeatherForZone(id);   // 날씨도 해당 도시 좌표로 연동 (OFF 면 조회 안 함)
  });
}
if (clockWeatherBtn) {
  clockWeatherBtn.addEventListener('click', () => {
    clockSet.weather = !(clockSet.weather !== false);
    saveClockSettings();
    renderClockUI();
    if (clockSet.weather !== false) fetchWeatherForZone(clockSet.zone);
  });
}
document.addEventListener('pointerdown', (e) => {
  if (!clockPop || clockPop.hidden) return;
  if (e.target && e.target.closest && (e.target.closest('#clockBtn') || e.target.closest('#clockPop'))) return;
  setClockPopOpen(false);
}, true);

/* ─────────────────────────── 구글 연동 (Google Identity Services · OAuth 2.0) — 2026-12-28 ───────────────────────────
 * · G 버튼 → 작은 선택 팝업(#googlePop): 구글 캘린더(일정 보기·추가) / 구글 할 일(Tasks 보기·추가·완료) 중 원하는 것만 체크해 연결.
 * · 연결하기 → GIS(accounts.google.com/gsi/client) initTokenClient 로 선택한 scope 만큼 팝업 로그인 토큰을 받는다.
 *   scope: https://www.googleapis.com/auth/calendar.events · https://www.googleapis.com/auth/tasks
 * · 토큰은 메모리에만 둔다(저장 안 함). 연결한 항목(GOOGLE_AUTH.services)만 localStorage('riku-google/v1')에 남긴다.
 * · 연결 시: 캘린더 primary 의 이번 달(달력 그리드 범위 = 오늘·이번 주·이번 달 포함) 일정 +
 *   Tasks 의 모든 목록('/users/@me/lists')에서 미완료·오늘 완료/오늘 마감 할 일을 불러와
 *   앱의 오늘의 일정·이번 주 일정·달력(월간)·오늘의 할 일·공부 탭에 합쳐 보여 준다.
 * · 2026-12-29: Tasks 는 @default 하나만이 아니라 사용자의 모든 목록을 불러온다.
 *   - 공부 탭: '구글 할 일 목록' 에서 고른 목록(기본 = 이름에 '공부'/'study' 가 든 목록 → 없으면 기본 목록)을
 *     state.googleTasks 에서 골라 보여 주고, 체크·추가가 그 목록과 양방향으로 오간다.
 *   - 메인 오늘의 할 일: '구글 할 일 목록' 에서 '전체 목록'(기본) 또는 특정 목록을 골라 그 목록들만 보여 준다.
 *   - 두 선택은 localStorage('riku-google/v1')의 studyListId / mainListId 에 저장되고,
 *     새 할 일 추가는 각각 선택한 목록(메인은 '전체 목록'이면 기본 목록)으로 POST 한다.
 * · 앱에서 일정 추가/수정/삭제 → Calendar API POST/PATCH/DELETE, 할 일 추가/완료/삭제 → Tasks API insert/PATCH/DELETE.
 *   실패하면 토스트로 알리고(추가 실패 시에만 기기에만 저장), 연결 전에는 기존 localStorage 데모 데이터 그대로 동작한다. */
const GOOGLE_KEY = 'riku-google/v1';
const GOOGLE_SCOPES = {
  calendar: 'https://www.googleapis.com/auth/calendar.events',
  tasks: 'https://www.googleapis.com/auth/tasks',
};
const GOOGLE_API = {
  calendar: 'https://www.googleapis.com/calendar/v3',
  tasks: 'https://tasks.googleapis.com/tasks/v1',
};
const GOOGLE_AUTH = {
  clientId: '521255930117-6doug4s7538hgn43m5aumbdegmbfu1jm.apps.googleusercontent.com',
  scope: '',                 // 연결 시 선택한 scope 문자열(공백 구분) — 요청 직전에 갱신
  gisSrc: 'https://accounts.google.com/gsi/client',
  discovery: {
    calendar: 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
    tasks: 'https://www.googleapis.com/discovery/v1/apis/tasks/v1/rest',
  },
  tokenClient: null,
  tokenClientScopes: '',
  gisLoaded: false,
  gisLoading: null,
  state: 'disconnected',     // disconnected | connecting | connected | error
  services: { calendar: false, tasks: false },
  accessToken: null,         // 메모리에만 둔다
  tokenExpired: false,
  receivedAt: 0,
  pendingServices: null,     // 로그인 응답을 기다리는 선택 항목
  lastSync: { calendar: null, tasks: null },
  /* 2026-12-29: 구글 할 일 목록(TaskList) — 연결 시 /users/@me/lists 로 모두 불러온다 */
  taskLists: [],             // [{ id, title }]
  defaultListId: '',         // @default 목록의 실제 id (GET /lists/@default)
  studyListId: '',           // 공부 탭에 연동할 목록 id (사용자가 고른 값 · 비면 자동: 공부 → 기본)
  mainListId: '',            // 오늘의 할 일에 연동할 목록 id · 'all' = 전체 목록(기본)
};
window.__rikuGoogleAuth = GOOGLE_AUTH;   // 검증용

function loadGoogleSaved() {
  const s = { services: { calendar: false, tasks: false }, taskLists: [], defaultListId: '', studyListId: '', mainListId: '' };
  try {
    const o = JSON.parse(localStorage.getItem(GOOGLE_KEY) || 'null') || {};
    s.services.calendar = !!(o.services && o.services.calendar);
    s.services.tasks = !!(o.services && o.services.tasks);
    s.studyListId = typeof o.studyListId === 'string' ? o.studyListId : '';
    s.mainListId = typeof o.mainListId === 'string' ? o.mainListId : '';
    s.defaultListId = typeof o.defaultListId === 'string' ? o.defaultListId : '';
    if (Array.isArray(o.taskLists)) {
      s.taskLists = o.taskLists.filter((l) => l && typeof l.id === 'string' && l.id).map((l) => ({ id: l.id, title: typeof l.title === 'string' ? l.title : '' }));
    }
  } catch (err) { /* noop */ }
  return s;
}
function saveGoogleSaved() {
  try {
    localStorage.setItem(GOOGLE_KEY, JSON.stringify({
      services: GOOGLE_AUTH.services,
      studyListId: GOOGLE_AUTH.studyListId || '',
      mainListId: GOOGLE_AUTH.mainListId || '',
      defaultListId: GOOGLE_AUTH.defaultListId || '',
      taskLists: (GOOGLE_AUTH.taskLists || []).map((l) => ({ id: l.id, title: l.title || '' })),
      savedAt: Date.now(),
    }));
  }
  catch (err) { /* noop */ }
}
(function initGoogleSaved() {
  const s = loadGoogleSaved();
  GOOGLE_AUTH.services = s.services;
  GOOGLE_AUTH.taskLists = s.taskLists;
  GOOGLE_AUTH.defaultListId = s.defaultListId;
  GOOGLE_AUTH.studyListId = s.studyListId;
  GOOGLE_AUTH.mainListId = s.mainListId;
  if (s.services.calendar || s.services.tasks) {
    GOOGLE_AUTH.state = 'connected';      // 연결 설정 유지(토큰은 새로고침 때 사라짐 → tokenExpired=true)
    GOOGLE_AUTH.tokenExpired = true;
  }
})();
function googleServiceList(sv = GOOGLE_AUTH.services) {
  const out = [];
  if (sv && sv.calendar) out.push('구글 캘린더');
  if (sv && sv.tasks) out.push('구글 할 일');
  return out;
}
function googleScopeString(sv) {
  const sc = [];
  if (sv && sv.calendar) sc.push(GOOGLE_SCOPES.calendar);
  if (sv && sv.tasks) sc.push(GOOGLE_SCOPES.tasks);
  return sc.join(' ');
}
function googleIsLinked(service) {
  return GOOGLE_AUTH.state === 'connected' && !!GOOGLE_AUTH.services[service];
}
function googleHasToken() { return !!GOOGLE_AUTH.accessToken && !GOOGLE_AUTH.tokenExpired; }
function googleCheckedServices() {
  return { calendar: !!(gSvcCalendar && gSvcCalendar.checked), tasks: !!(gSvcTasks && gSvcTasks.checked) };
}

/* ── 2026-12-29: 구글 할 일 목록(TaskList) 선택 도우미 ──
 * · googleTaskLists(): /users/@me/lists 로 불러온 [{id,title}] (localStorage 캐시 포함)
 * · 공부 탭: 사용자가 고른 studyListId → 없으면 이름에 '공부'/'study' 가 든 목록 → 기본(@default) 목록 → 첫 목록
 * · 오늘의 할 일: 'all'(전체 목록, 기본) 또는 고른 목록 id — 목록이 사라졌으면 'all' 로 되돌림
 * · 두 값 모두 localStorage('riku-google/v1') 에 저장되어 새로고침 뒤에도 유지된다. */
function googleTaskLists() {
  return Array.isArray(GOOGLE_AUTH.taskLists) ? GOOGLE_AUTH.taskLists : [];
}
function googleListExists(id) { return googleTaskLists().some((l) => l.id === id); }
function googleListTitleOf(id) {
  if (id === 'all') return '전체 목록';
  const l = googleTaskLists().find((x) => x.id === id);
  return l ? (l.title || '(제목 없음)') : '';
}
function googleStudyListId() {
  const lists = googleTaskLists();
  if (GOOGLE_AUTH.studyListId && (!lists.length || googleListExists(GOOGLE_AUTH.studyListId))) return GOOGLE_AUTH.studyListId;
  const match = lists.find((l) => /공부|study/i.test(l.title || ''));
  if (match) return match.id;
  if (GOOGLE_AUTH.defaultListId && (!lists.length || googleListExists(GOOGLE_AUTH.defaultListId))) return GOOGLE_AUTH.defaultListId;
  return lists.length ? lists[0].id : '';
}
function googleStudyListTitle() { return googleListTitleOf(googleStudyListId()); }
function googleMainListId() {
  const id = GOOGLE_AUTH.mainListId;
  if (!id || id === 'all') return 'all';
  const lists = googleTaskLists();
  if (lists.length && !googleListExists(id)) return 'all';
  return id;
}
function googleMainTasks() {
  const id = googleMainListId();
  return id === 'all' ? state.googleTasks : state.googleTasks.filter((t) => t.googleTaskListId === id);
}
/* 메인에서 새 할 일을 추가할 때 POST 할 목록 — '전체 목록'이면 기본(@default) 목록 */
function googleMainAddListId() {
  const id = googleMainListId();
  if (id !== 'all') return id;
  return GOOGLE_AUTH.defaultListId || '@default';
}
function googleTaskPath(todo, suffix = '') {
  const listId = (todo && todo.googleTaskListId) || '@default';
  return `/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(todo.googleTaskId)}${suffix}`;
}
function googleStudyUsesTasks() { return googleIsLinked('tasks') && !!googleStudyListId(); }
/* 공부 탭 체크리스트 — 구글 할 일 연결 시 '공부 탭 목록'의 구글 항목, 아니면 기존 로컬 state.study */
function studyTasks() {
  if (googleStudyUsesTasks()) {
    const id = googleStudyListId();
    return state.googleTasks.filter((t) => t.googleTaskListId === id);
  }
  return state.study;
}
function setGoogleMainList(id) {
  GOOGLE_AUTH.mainListId = (id && id !== 'all') ? id : 'all';
  saveGoogleSaved();
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  showToast(`오늘의 할 일을 ‘${googleListTitleOf(GOOGLE_AUTH.mainListId)}’ 기준으로 바꿨어요`);
}
function setGoogleStudyList(id) {
  if (!id) return;
  GOOGLE_AUTH.studyListId = id;
  saveGoogleSaved();
  renderStudy();
  renderGooglePopup();
  showToast(`공부 탭에 ‘${googleListTitleOf(id)}’ 목록을 연결했어요`);
}
/* G 팝업 안의 ‘오늘의 할 일 / 공부 탭’ 목록 선택 줄 */
function renderGoogleListSelects() {
  if (!googleListSelects || !gpMainList || !gpStudyList) return;
  const lists = googleTaskLists();
  const show = googleIsLinked('tasks') && lists.length > 0 && !!(gSvcTasks && gSvcTasks.checked);
  googleListSelects.hidden = !show;
  if (!show) return;
  const mainCur = googleMainListId();
  const mainOpts = [`<option value="all">전체 목록</option>`]
    .concat(lists.map((l) => `<option value="${esc(l.id)}">${esc(l.title || '(제목 없음)')}</option>`)).join('');
  if (gpMainList.dataset.opts !== mainOpts) { gpMainList.innerHTML = mainOpts; gpMainList.dataset.opts = mainOpts; }
  const studyCur = googleStudyListId();
  const studyOpts = lists.map((l) => `<option value="${esc(l.id)}">${esc(l.title || '(제목 없음)')}</option>`).join('');
  if (gpStudyList.dataset.opts !== studyOpts) { gpStudyList.innerHTML = studyOpts; gpStudyList.dataset.opts = studyOpts; }
  gpMainList.value = mainCur;
  gpStudyList.value = studyCur;
}

function renderGoogleUI() {
  if (!googleBtn) return;
  const st = GOOGLE_AUTH.state;
  googleBtn.dataset.state = st;
  if (googleCtl) googleCtl.dataset.state = st;
  const needReconnect = st === 'connected' && (GOOGLE_AUTH.tokenExpired || !GOOGLE_AUTH.accessToken);
  googleBtn.setAttribute('aria-label', st === 'connected' ? (needReconnect ? '구글 연결됨 — 재연결 필요 (눌러서 설정)' : '구글 연동됨 — 눌러서 연결 설정') : st === 'connecting' ? '구글 연동 중…' : st === 'error' ? '구글 연동 실패 — 다시 연동하기' : '구글 계정으로 캘린더·할 일 연동하기');
  googleBtn.title = st === 'connected' ? (needReconnect ? '구글 연결됨 (재연결 필요)' : '구글 연동됨') : st === 'connecting' ? '구글 연동 중…' : st === 'error' ? '다시 연동하기' : '구글 연동하기';
}
function renderGooglePopup() {
  if (!googlePop) return;
  const st = GOOGLE_AUTH.state;
  const on = st === 'connected';
  const needReconnect = on && (GOOGLE_AUTH.tokenExpired || !GOOGLE_AUTH.accessToken);
  if (googlePopState) {
    googlePopState.textContent = on ? (needReconnect ? '연결됨 · 재연결 필요' : '연결됨') : st === 'connecting' ? '연결 중…' : st === 'error' ? '연결 실패' : '연결 안 됨';
    googlePopState.classList.toggle('is-on', on && !needReconnect);
  }
  if (googlePopDesc) {
    googlePopDesc.textContent = on
      ? (needReconnect
        ? `${googleServiceList().join(' · ')} 연결 설정이 저장돼 있어요. 토큰이 만료됐으니 ‘재연결’을 눌러 다시 받아 주세요.`
        : `${googleServiceList().join(' · ')} 연결됨. 항목을 바꾸면 ‘항목 변경 적용’으로 다시 연결해요.`)
      : '원하는 항목만 골라 연결하면 구글 로그인 창이 열려요.';
  }
  const chosen = googleCheckedServices();
  const sameAsLinked = on && chosen.calendar === !!GOOGLE_AUTH.services.calendar && chosen.tasks === !!GOOGLE_AUTH.services.tasks;
  if (googleConnectBtn) {
    const label = !on ? '연결하기' : (sameAsLinked ? '재연결' : '항목 변경 적용');
    googleConnectBtn.textContent = st === 'connecting' ? '연결 중…' : label;
    googleConnectBtn.disabled = st === 'connecting';
  }
  if (googleDisconnectBtn) googleDisconnectBtn.hidden = !on;
  renderGoogleListSelects();
}
function setGooglePopOpen(open) {
  if (!googlePop || !googleBtn) return;
  googlePop.hidden = !open;
  googleBtn.classList.toggle('is-open', open);
  googleBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    // 팝업을 열 때 체크 상자를 현재 연결 상태로 맞춘다(연결 전 기본은 둘 다 체크)
    const linked = GOOGLE_AUTH.services.calendar || GOOGLE_AUTH.services.tasks;
    const sv = linked ? GOOGLE_AUTH.services : { calendar: true, tasks: true };
    if (gSvcCalendar) gSvcCalendar.checked = !!sv.calendar;
    if (gSvcTasks) gSvcTasks.checked = !!sv.tasks;
    if (googleErr) googleErr.hidden = true;
    renderGooglePopup();
    loadGoogleGis().catch(() => {});      // GIS 스크립트 미리 불러 두기(실패해도 팝업은 열림)
  }
}
function loadGoogleGis() {
  if (GOOGLE_AUTH.gisLoaded) return Promise.resolve();
  if (GOOGLE_AUTH.gisLoading) return GOOGLE_AUTH.gisLoading;
  GOOGLE_AUTH.gisLoading = new Promise((resolve, reject) => {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) { GOOGLE_AUTH.gisLoaded = true; resolve(); return; }
    const s = document.createElement('script');
    s.src = GOOGLE_AUTH.gisSrc; s.async = true; s.defer = true;
    s.onload = () => {
      GOOGLE_AUTH.gisLoading = null;
      GOOGLE_AUTH.gisLoaded = !!(window.google && window.google.accounts && window.google.accounts.oauth2);
      if (GOOGLE_AUTH.gisLoaded) resolve(); else reject(new Error('GIS unavailable'));
    };
    s.onerror = () => { GOOGLE_AUTH.gisLoading = null; reject(new Error('GIS script load failed')); };
    document.head.appendChild(s);
  });
  return GOOGLE_AUTH.gisLoading;
}
async function initGoogleAuth(scopeStr) {
  if (!GOOGLE_AUTH.clientId) return false;
  await loadGoogleGis();
  if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) return false;
  GOOGLE_AUTH.scope = scopeStr;
  GOOGLE_AUTH.tokenClientScopes = scopeStr;
  GOOGLE_AUTH.tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_AUTH.clientId,
    scope: scopeStr,
    include_granted_scopes: true,
    callback: (resp) => handleGoogleTokenResponse(resp),
    error_callback: (err) => handleGoogleTokenError(err),
  });
  return true;
}
function servicesFromScope(scopeStr) {
  const set = String(scopeStr || '').split(/\s+/).filter(Boolean);
  return {
    calendar: set.includes(GOOGLE_SCOPES.calendar) || set.includes('https://www.googleapis.com/auth/calendar'),
    tasks: set.includes(GOOGLE_SCOPES.tasks),
  };
}
function googleFallbackState() {
  return (GOOGLE_AUTH.services.calendar || GOOGLE_AUTH.services.tasks) ? 'connected' : (GOOGLE_AUTH.accessToken ? 'connected' : 'error');
}
function handleGoogleTokenError(err) {
  GOOGLE_AUTH.state = googleFallbackState();
  if (GOOGLE_AUTH.state === 'connected' && !GOOGLE_AUTH.accessToken) GOOGLE_AUTH.tokenExpired = true;
  renderGoogleUI(); renderGooglePopup();
  if (googleErr) {
    googleErr.textContent = (err && err.type === 'popup_closed') ? '로그인 창을 닫았어요. 다시 시도해 주세요.' : '구글 로그인을 완료하지 못했어요. 다시 시도해 주세요.';
    googleErr.hidden = false;
  }
  showToast('구글 연동을 완료하지 못했어요');
}
/* GIS 토큰 응답 처리 — 토큰은 메모리에만 둔다 */
function handleGoogleTokenResponse(resp) {
  if (!resp || resp.error || !resp.access_token) {
    handleGoogleTokenError(resp);
    return;
  }
  GOOGLE_AUTH.accessToken = resp.access_token;
  GOOGLE_AUTH.tokenExpired = false;
  GOOGLE_AUTH.receivedAt = Date.now();
  const requested = GOOGLE_AUTH.pendingServices || GOOGLE_AUTH.services;
  let sv = servicesFromScope(resp.scope);
  if (!sv.calendar && !sv.tasks) sv = { calendar: !!requested.calendar, tasks: !!requested.tasks };
  GOOGLE_AUTH.services = sv;
  saveGoogleSaved();
  GOOGLE_AUTH.state = 'connected';
  renderGoogleUI(); renderGooglePopup(); setGooglePopOpen(false);
  googleSyncAll({ announce: true });
}
/* 예전 이름 호환(검증·호출) */
function syncGoogleConnection(resp) { handleGoogleTokenResponse(resp); }
async function connectGoogle() {
  if (GOOGLE_AUTH.state === 'connecting') return;
  const chosen = googleCheckedServices();
  if (!chosen.calendar && !chosen.tasks) {
    if (googleErr) { googleErr.textContent = '구글 캘린더나 구글 할 일 중 하나 이상 체크해 주세요.'; googleErr.hidden = false; }
    return;
  }
  if (googleErr) googleErr.hidden = true;
  const scopeStr = googleScopeString(chosen);
  const prevState = GOOGLE_AUTH.state;
  GOOGLE_AUTH.pendingServices = chosen;
  GOOGLE_AUTH.scope = scopeStr;
  GOOGLE_AUTH.state = 'connecting';
  renderGoogleUI(); renderGooglePopup();
  try {
    if (!(await initGoogleAuth(scopeStr))) throw new Error('GIS init failed');
    const sameAsLinked = prevState === 'connected' && googleScopeString(GOOGLE_AUTH.services) === scopeStr;
    GOOGLE_AUTH.tokenClient.requestAccessToken({ prompt: (GOOGLE_AUTH.receivedAt && sameAsLinked) ? '' : 'consent' });
  } catch (err) {
    GOOGLE_AUTH.state = googleFallbackState();
    renderGoogleUI(); renderGooglePopup();
    if (googleErr) { googleErr.textContent = '구글 로그인 창을 열지 못했어요. 인터넷 연결을 확인해 주세요.'; googleErr.hidden = false; }
    showToast('구글 연동을 시작하지 못했어요');
  }
}
function disconnectGoogle() {
  const token = GOOGLE_AUTH.accessToken;
  if (token && window.google && window.google.accounts && window.google.accounts.oauth2 && google.accounts.oauth2.revoke) {
    try { google.accounts.oauth2.revoke(token, () => {}); } catch (err) { /* noop */ }
  }
  GOOGLE_AUTH.accessToken = null;
  GOOGLE_AUTH.tokenExpired = false;
  GOOGLE_AUTH.receivedAt = 0;
  GOOGLE_AUTH.pendingServices = null;
  GOOGLE_AUTH.services = { calendar: false, tasks: false };
  GOOGLE_AUTH.state = 'disconnected';
  GOOGLE_AUTH.lastSync = { calendar: null, tasks: null };
  GOOGLE_AUTH.taskLists = [];       // 서버 목록 캐시 비움 (studyListId/mainListId 선택은 다시 연결할 때를 위해 남겨 둔다)
  GOOGLE_AUTH.defaultListId = '';
  saveGoogleSaved();
  state.googleEvents = [];
  state.googleTasks = [];
  saveState();
  renderGoogleUI(); renderGooglePopup(); setGooglePopOpen(false);
  renderAccordions(); renderBoard(); renderCalendar(); renderStudy(); applyOverlays();
  showToast('구글 연결을 해제했어요');
}
if (googleBtn) googleBtn.addEventListener('click', () => {
  setSoundPopOpen(false); setClockPopOpen(false);
  setGooglePopOpen(!!(googlePop && googlePop.hidden));
});
[gSvcCalendar, gSvcTasks].forEach((el) => { if (el) el.addEventListener('change', () => { if (googleErr) googleErr.hidden = true; renderGooglePopup(); }); });
if (gpMainList) gpMainList.addEventListener('change', () => setGoogleMainList(gpMainList.value));
if (gpStudyList) gpStudyList.addEventListener('change', () => setGoogleStudyList(gpStudyList.value));
if (googleConnectBtn) googleConnectBtn.addEventListener('click', connectGoogle);
if (googleDisconnectBtn) googleDisconnectBtn.addEventListener('click', disconnectGoogle);
document.addEventListener('pointerdown', (e) => {
  if (!googlePop || googlePop.hidden) return;
  if (e.target && e.target.closest && e.target.closest('#googleCtl')) return;
  setGooglePopOpen(false);
}, true);

/* ── 구글 API 공통 호출 ── */
function handleGoogleTokenLost() {
  GOOGLE_AUTH.accessToken = null;
  GOOGLE_AUTH.tokenExpired = true;
  GOOGLE_AUTH.state = googleFallbackState();
  renderGoogleUI(); renderGooglePopup();
}
function googleAuthPrompt() {
  handleGoogleTokenLost();
  showToast('구글 연결이 만료됐어요 — G 버튼에서 재연결해 주세요');
}
function googleNotifyError(prefix, err) {
  if (err && err.googleAuth) googleAuthPrompt();
  else showToast(prefix);
}
async function googleApi(service, path, opts = {}) {
  const token = GOOGLE_AUTH.accessToken;
  if (!token || GOOGLE_AUTH.tokenExpired) { const e = new Error('no google token'); e.googleAuth = true; throw e; }
  const url = path.startsWith('http') ? path : `${GOOGLE_API[service]}${path}`;
  const init = { method: opts.method || 'GET', headers: { Authorization: `Bearer ${token}` } };
  if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
  const res = await fetch(url, init);
  if (res.status === 401) { const e = new Error('google 401'); e.googleAuth = true; throw e; }
  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch (err) { /* noop */ }
    const e = new Error(`google ${res.status} ${String(detail).slice(0, 200)}`);
    e.status = res.status;
    throw e;
  }
  if (res.status === 204) return null;
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}
function googleDeviceTz() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch (err) { return 'Asia/Seoul'; }
}
function formatHHMM(d) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function mapGoogleEvent(g) {
  const allDay = !!(g.start && g.start.date && !g.start.dateTime);
  let date = todayKey();
  if (allDay) date = String(g.start.date).slice(0, 10);
  else if (g.start && g.start.dateTime) { const sd = new Date(g.start.dateTime); if (!isNaN(sd)) date = dateToKey(sd); }
  let start = ''; let end = '';
  if (!allDay) {
    const sd = g.start && g.start.dateTime ? new Date(g.start.dateTime) : null;
    const ed = g.end && g.end.dateTime ? new Date(g.end.dateTime) : null;
    if (sd && !isNaN(sd)) start = formatHHMM(sd);
    if (ed && !isNaN(ed)) end = formatHHMM(ed);
  }
  return {
    id: `g:${g.id}`, googleId: g.id, source: 'google',
    title: String(g.summary || '(제목 없음)').replace(/\s+/g, ' ').trim().slice(0, 60),
    date, allDay, start, end,
    memo: String(g.description || '').replace(/\s+/g, ' ').trim().slice(0, 120),
    done: false,
  };
}
function googleEventBody(payload, dateKey) {
  const tz = googleDeviceTz();
  const body = { summary: payload.title };
  if (payload.memo) body.description = payload.memo;
  const noTime = payload.allDay || !payload.start;
  if (noTime) {
    body.start = { date: dateKey };
    body.end = { date: dateToKey(addDays(keyToDate(dateKey), 1)) };
  } else {
    const s = payload.start.slice(0, 5);
    let e = (payload.end || '').slice(0, 5);
    if (!e) {
      const [hh, mm] = s.split(':').map(Number);
      const tot = Math.min(23 * 60 + 59, hh * 60 + mm + 60);
      e = `${pad2(Math.floor(tot / 60))}:${pad2(tot % 60)}`;
    }
    body.start = { dateTime: `${dateKey}T${s}:00`, timeZone: tz };
    body.end = { dateTime: `${dateKey}T${e}:00`, timeZone: tz };
  }
  return body;
}
function mergeGoogleEvents(startKey, endKey, mapped) {
  const inRange = (k) => k >= startKey && k < endKey;
  const doneMap = {};
  state.googleEvents.forEach((e) => { if (e.done) doneMap[e.id] = true; });
  const keep = state.googleEvents.filter((e) => !inRange(e.date));
  mapped.forEach((e) => { if (doneMap[e.id]) e.done = true; });
  state.googleEvents = keep.concat(mapped);
  saveState();
}
async function googleFetchCalendarRange(startKey, endKey) {
  const qs = new URLSearchParams({
    timeMin: keyToDate(startKey).toISOString(),
    timeMax: keyToDate(endKey).toISOString(),
    singleEvents: 'true', orderBy: 'startTime', maxResults: '250', timeZone: googleDeviceTz(),
  });
  const data = await googleApi('calendar', `/calendars/primary/events?${qs.toString()}`);
  const items = (data && data.items) || [];
  return items.filter((g) => g && g.status !== 'cancelled').map(mapGoogleEvent);
}
/* 한 달(달력 그리드 범위 = 앞뒤 인접 달 날짜 포함, 오늘·이번 주 포함) 일정을 불러와 합친다. 성공 시 개수, 실패 시 -1 */
async function googleSyncCalendarMonth(year, month, opts = {}) {
  if (!googleIsLinked('calendar')) return -1;
  const grid = calMonthGrid(year, month);
  const startKey = dateToKey(grid.start);
  const endKey = dateToKey(addDays(grid.endCell, 1));
  try {
    const mapped = await googleFetchCalendarRange(startKey, endKey);
    mergeGoogleEvents(startKey, endKey, mapped);
    GOOGLE_AUTH.lastSync.calendar = { at: Date.now(), year, month, count: mapped.length };
    renderAllAfterGoogle();
    if (!opts.silent) showToast(`구글 캘린더에서 ${mapped.length}개 일정을 불러왔어요`);
    return mapped.length;
  } catch (err) {
    googleNotifyError('구글 캘린더 일정을 불러오지 못했어요', err);
    return -1;
  }
}
function googleTaskKeep(t) {
  if (t.status !== 'completed') return true;           // 미완료
  const today = todayKey();
  if (t.completed) { const d = new Date(t.completed); if (!isNaN(d) && dateToKey(d) === today) return true; }
  if (t.due) { const d = new Date(t.due); if (!isNaN(d) && dateToKey(d) === today) return true; }
  return false;
}
function mapGoogleTask(t, list) {
  let date = todayKey();
  if (t.due) { const d = new Date(t.due); if (!isNaN(d)) date = dateToKey(d); }
  const listId = (list && list.id) || '@default';
  return {
    id: `gt:${listId}:${t.id}`, googleTaskId: t.id,
    googleTaskListId: listId, googleTaskListTitle: (list && list.title) || '',
    source: 'google',
    text: String(t.title || '(제목 없음)').replace(/\s+/g, ' ').trim().slice(0, 60),
    done: t.status === 'completed', date,
  };
}
/* 사용자의 모든 구글 할 일 목록(TaskList) — /users/@me/lists (페이지 이어받기) */
async function googleFetchTaskLists() {
  let lists = [];
  let pageToken = '';
  do {
    const qs = new URLSearchParams({ maxResults: '100' });
    if (pageToken) qs.set('pageToken', pageToken);
    const data = await googleApi('tasks', `/users/@me/lists?${qs.toString()}`);
    lists = lists.concat((data && data.items) || []);
    pageToken = (data && data.nextPageToken) || '';
  } while (pageToken);
  return lists.filter((l) => l && l.id && l.deleted !== true).map((l) => ({ id: l.id, title: String(l.title || '').replace(/\s+/g, ' ').trim() }));
}
/* 한 목록의 할 일 — 미완료 + 오늘 완료/오늘 마감 (페이지 이어받기) */
async function googleFetchListTasks(listId) {
  let items = [];
  let pageToken = '';
  do {
    const qs = new URLSearchParams({ showCompleted: 'true', showHidden: 'true', maxResults: '100' });
    if (pageToken) qs.set('pageToken', pageToken);
    const data = await googleApi('tasks', `/lists/${encodeURIComponent(listId)}/tasks?${qs.toString()}`);
    items = items.concat((data && data.items) || []);
    pageToken = (data && data.nextPageToken) || '';
  } while (pageToken);
  return items;
}
/* 모든 TaskList 를 불러와 각 목록의 할 일을 state.googleTasks 에 합쳐 둔다.
   (공부 탭·오늘의 할 일 선택 줄은 이 합친 배열을 googleTaskListId 로 걸러 쓴다.) */
async function googleSyncTasks(opts = {}) {
  if (!googleIsLinked('tasks')) return -1;
  try {
    const lists = await googleFetchTaskLists();
    /* @default 목록의 실제 id — 메인 ‘전체 목록’에서 새 할 일을 추가할 때 POST 할 목록 */
    let defaultList = null;
    try { defaultList = await googleApi('tasks', '/lists/@default'); }
    catch (err) { if (err && err.googleAuth) throw err; }
    GOOGLE_AUTH.defaultListId = (defaultList && defaultList.id) || '';
    if (lists.length) {
      GOOGLE_AUTH.taskLists = lists;
    } else if (defaultList && defaultList.id) {
      GOOGLE_AUTH.taskLists = [{ id: defaultList.id, title: String(defaultList.title || '할 일') }];
    } else {
      GOOGLE_AUTH.taskLists = [{ id: '@default', title: '할 일' }];
    }
    saveGoogleSaved();
    const targetLists = googleTaskLists();
    const results = await Promise.all(targetLists.map(async (list) => {
      try { return { list, items: await googleFetchListTasks(list.id), ok: true }; }
      catch (err) { if (err && err.googleAuth) throw err; return { list, items: [], ok: false, err }; }
    }));
    if (results.length && results.every((r) => !r.ok)) throw results[0].err;
    const mapped = [];
    results.forEach((r) => {
      r.items.filter((t) => t && !t.deleted && googleTaskKeep(t)).forEach((t) => mapped.push(mapGoogleTask(t, r.list)));
    });
    state.googleTasks = mapped;
    saveState();
    GOOGLE_AUTH.lastSync.tasks = { at: Date.now(), count: mapped.length, lists: targetLists.length };
    renderAllAfterGoogle();
    if (!opts.silent) showToast(`구글 할 일 ${mapped.length}개를 불러왔어요 (목록 ${targetLists.length}개)`);
    return mapped.length;
  } catch (err) {
    googleNotifyError('구글 할 일을 불러오지 못했어요', err);
    return -1;
  }
}
async function googleSyncAll(opts = {}) {
  const jobs = [];
  const now = new Date();
  if (googleIsLinked('calendar')) jobs.push(googleSyncCalendarMonth(now.getFullYear(), now.getMonth(), { silent: true }));
  if (googleIsLinked('tasks')) jobs.push(googleSyncTasks({ silent: true }));
  if (!jobs.length) return;
  const res = await Promise.all(jobs);
  let ci = 0; let ti = 0;
  if (googleIsLinked('calendar')) ci = res.shift();
  if (googleIsLinked('tasks')) ti = res.shift();
  if (opts.announce) {
    const parts = [];
    if (ci >= 0 && googleIsLinked('calendar')) parts.push(`일정 ${ci}개`);
    if (ti >= 0 && googleIsLinked('tasks')) parts.push(`할 일 ${ti}개`);
    if (parts.length) showToast(`구글 연결 완료 — ${parts.join(' · ')}`);
  }
  renderAllAfterGoogle();
}
function renderAllAfterGoogle() {
  renderAccordions();
  renderBoard();
  renderCalendar();
  renderStudy();
  renderGooglePopup();
  applyOverlays();
}

/* ─────────────────────────── 월간 달력 팝업 모달 — 2026-12-28 ───────────────────────────
 * · 이번 주 일정 아코디언 헤더 오른쪽 달력 아이콘 버튼으로 연다.
 * · 상단 ◀ 2026년 12월 ▶ — 화살표로 달 이동, 연·월 글자를 누르면 연·월 선택기(미니 월 그리드)가 열린다.
 * · 7열 일~토 그리드(둥근 카드 · 크림·코코아 브라운 톤), 날짜 아래 색상 알약(로컬 일정=노랑 · 구글 캘린더=초록 · 할 일=라일락).
 * · 날짜 칸을 누르면 아래 상세 영역에 그날 일정·할 일과 ‘+ 이 날 일정 추가’가 보인다. */
const CAL_DOW = ['일', '월', '화', '수', '목', '금', '토'];
function calMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = addDays(first, -first.getDay());        // 일요일 시작
  const last = new Date(year, month + 1, 0);
  const endCell = addDays(last, 6 - last.getDay());     // 마지막 주 토요일까지
  const totalDays = Math.round((endCell - start) / 86400000) + 1;
  return { start, endCell, totalDays };
}
function calDayItems(dateKey) {
  const tKey = todayKey();
  const events = calendarEventsOn(dateKey).map((ev) => ({
    kind: 'event', item: ev,
    list: ev.source === 'google' ? 'google' : ((dateKey === tKey && state.events.includes(ev)) ? 'events' : 'weekEvents'),
  }));
  const todos = calendarTodosOn(dateKey).map((t) => ({ kind: 'todo', item: t }));
  return { events, todos };
}
function calPillHTML(it) {
  if (it.kind === 'todo') {
    return `<span class="cal-pill cal-pill-todo ${it.item.done ? 'is-done' : ''}"><span class="cal-pill-t">${esc(it.item.text)}</span></span>`;
  }
  const cls = it.item.source === 'google' ? 'cal-pill-gcal' : 'cal-pill-ev';
  return `<span class="cal-pill ${cls} ${it.item.done ? 'is-done' : ''}"><span class="cal-pill-t">${esc(it.item.title)}</span></span>`;
}
function renderCalendarGrid() {
  if (!calGrid) return;
  const { year, month } = ui.cal;
  const { start, totalDays } = calMonthGrid(year, month);
  const tKey = todayKey();
  const cells = [];
  for (let i = 0; i < totalDays; i++) {
    const d = addDays(start, i);
    const key = dateToKey(d);
    const out = d.getMonth() !== month;
    const wd = d.getDay();
    const { events, todos } = calDayItems(key);
    const items = [...events, ...todos];
    const shown = items.slice(0, 4);      // 한 칸에 최대 4알약(오늘처럼 일정이 많은 날도 구글 일정까지 보이도록)
    const more = items.length - shown.length;
    const cls = ['cal-cell'];
    if (out) cls.push('is-out');
    if (wd === 0) cls.push('is-sun');
    if (wd === 6) cls.push('is-sat');
    if (key === tKey) cls.push('is-today');
    if (key === ui.cal.selected) cls.push('is-selected');
    const countText = items.length ? `, 일정·할 일 ${items.length}개` : '';
    const sel = key === ui.cal.selected;
    cells.push(`<button type="button" class="${cls.join(' ')}" data-cal-day="${key}" aria-label="${d.getMonth() + 1}월 ${d.getDate()}일 ${CAL_DOW[wd]}요일${countText}" aria-pressed="${sel}">
      <span class="cal-num">${d.getDate()}</span>
      <span class="cal-pills">${shown.map(calPillHTML).join('')}${more > 0 ? `<span class="cal-pill-more">+${more}</span>` : ''}</span>
    </button>`);
  }
  calGrid.innerHTML = cells.join('');
  if (calYmLabel) calYmLabel.textContent = `${year}년 ${month + 1}월`;
  if (calYmBtn) calYmBtn.setAttribute('aria-label', `${year}년 ${month + 1}월 — 눌러서 연·월 선택`);
}
function renderCalendarDetail() {
  if (!calDetail) return;
  const sel = ui.cal.selected;
  if (!sel) {
    calDetail.innerHTML = '<p class="cal-hint">날짜를 누르면 그날 일정·할 일이 보여요.</p>';
    return;
  }
  const d = keyToDate(sel);
  const { events, todos } = calDayItems(sel);
  let rows = '';
  events.forEach((it) => {
    const ev = it.item;
    const cls = ev.source === 'google' ? 'is-gcal' : 'is-ev';
    const meta = ev.allDay ? '종일' : (ev.start ? (ev.end ? `${ev.start}~${ev.end}` : ev.start) : '시간 미정');
    rows += `<li class="cal-d-row ${cls} ${ev.done ? 'done' : ''}">
      <span class="cal-d-dot" aria-hidden="true"></span>
      <button type="button" class="cal-d-check ${ev.done ? 'on' : ''}" role="checkbox" aria-checked="${ev.done}" aria-label="${esc(ev.title)} 완료" data-action="toggle-event" data-list="${it.list}" data-id="${esc(ev.id)}">${ev.done ? '✓' : ''}</button>
      <span class="cal-d-text">${esc(ev.title)}</span>
      <span class="cal-d-meta">${esc(meta)}</span>
      <button type="button" class="cal-d-del" data-action="delete-event" data-list="${it.list}" data-id="${esc(ev.id)}" aria-label="${esc(ev.title)} 삭제">삭제</button>
    </li>`;
  });
  todos.forEach((it) => {
    const t = it.item;
    rows += `<li class="cal-d-row is-todo ${t.done ? 'done' : ''}">
      <span class="cal-d-dot" aria-hidden="true"></span>
      <button type="button" class="cal-d-check ${t.done ? 'on' : ''}" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.text)} 완료" data-action="toggle-todo" data-id="${esc(t.id)}">${t.done ? '✓' : ''}</button>
      <span class="cal-d-text">${esc(t.text)}</span>
      <button type="button" class="cal-d-del" data-action="delete-todo" data-id="${esc(t.id)}" aria-label="${esc(t.text)} 삭제">삭제</button>
    </li>`;
  });
  if (!rows) rows = '<li class="cal-empty">이 날은 일정·할 일이 없어요. 아래 버튼으로 추가해 보세요.</li>';
  calDetail.innerHTML = `<div class="cal-detail-head">
      <span class="cal-detail-title">${d.getMonth() + 1}월 ${d.getDate()}일 (${CAL_DOW[d.getDay()]})</span>
      <button type="button" class="cal-add-btn" id="calAddDayBtn" data-cal-add="${sel}">+ 이 날 일정 추가</button>
    </div>
    <ul class="cal-detail-list">${rows}</ul>`;
}
function renderCalendarPicker() {
  if (!calPicker) return;
  calPicker.hidden = !ui.cal.pickerOpen;
  if (calYmBtn) calYmBtn.setAttribute('aria-expanded', String(ui.cal.pickerOpen));
  if (!ui.cal.pickerOpen) return;
  if (calPickYear) calPickYear.textContent = `${ui.cal.pickYear}년`;
  if (calMonths) {
    const now = new Date();
    calMonths.innerHTML = Array.from({ length: 12 }, (_, i) => {
      const view = (ui.cal.pickYear === ui.cal.year && i === ui.cal.month) ? ' is-view' : '';
      const tod = (ui.cal.pickYear === now.getFullYear() && i === now.getMonth()) ? ' is-cur' : '';
      return `<button type="button" class="cal-month${view}${tod}" data-cal-month="${i}" aria-pressed="${!!view}">${i + 1}월</button>`;
    }).join('');
  }
}
function renderCalendar() {
  if (!ui.cal.open) return;
  renderCalendarGrid();
  renderCalendarDetail();
  renderCalendarPicker();
}
function openCalendar() {
  if (!calModal) return;
  const now = new Date();
  ui.cal.open = true;
  ui.cal.year = now.getFullYear();
  ui.cal.month = now.getMonth();
  ui.cal.selected = todayKey();
  ui.cal.pickerOpen = false;
  ui.cal.pickYear = ui.cal.year;
  calModal.hidden = false;
  document.body.classList.add('cal-open');
  setSoundPopOpen(false); setClockPopOpen(false); setGooglePopOpen(false);
  renderCalendar();
  setTimeout(() => { try { calClose.focus(); } catch (err) { /* noop */ } }, 30);
  // 연결돼 있으면 지금 보고 있는 달을 구글 캘린더에서 새로 불러온다
  if (googleIsLinked('calendar') && googleHasToken()) googleSyncCalendarMonth(ui.cal.year, ui.cal.month, { silent: true });
}
function closeCalendar() {
  if (!ui.cal.open) return;
  ui.cal.open = false;
  ui.cal.pickerOpen = false;
  if (calModal) calModal.hidden = true;
  document.body.classList.remove('cal-open');
}
function calendarGoMonth(year, month, opts = {}) {
  const d = new Date(year, month, 1);
  ui.cal.year = d.getFullYear();
  ui.cal.month = d.getMonth();
  if (opts.select) ui.cal.selected = opts.select;
  else {
    const sel = ui.cal.selected ? keyToDate(ui.cal.selected) : null;
    const now = new Date();
    if (sel && sel.getFullYear() === ui.cal.year && sel.getMonth() === ui.cal.month) ui.cal.selected = ui.cal.selected;
    else if (ui.cal.year === now.getFullYear() && ui.cal.month === now.getMonth()) ui.cal.selected = todayKey();
    else ui.cal.selected = null;
  }
  ui.cal.pickerOpen = false;
  renderCalendar();
  if (googleIsLinked('calendar') && googleHasToken()) googleSyncCalendarMonth(ui.cal.year, ui.cal.month, { silent: true });
}
if (calPrev) calPrev.addEventListener('click', () => calendarGoMonth(ui.cal.year, ui.cal.month - 1));
if (calNext) calNext.addEventListener('click', () => calendarGoMonth(ui.cal.year, ui.cal.month + 1));
if (calYmBtn) calYmBtn.addEventListener('click', () => {
  ui.cal.pickerOpen = !ui.cal.pickerOpen;
  ui.cal.pickYear = ui.cal.year;
  renderCalendarPicker();
});
if (calYearPrev) calYearPrev.addEventListener('click', () => { ui.cal.pickYear -= 1; renderCalendarPicker(); });
if (calYearNext) calYearNext.addEventListener('click', () => { ui.cal.pickYear += 1; renderCalendarPicker(); });
if (calClose) calClose.addEventListener('click', closeCalendar);
if (calBackdrop) calBackdrop.addEventListener('click', closeCalendar);
if (calModal) calModal.addEventListener('click', (e) => {
  const m = e.target.closest('[data-cal-month]');
  if (m) { calendarGoMonth(ui.cal.pickYear, Number(m.dataset.calMonth)); return; }
  const day = e.target.closest('[data-cal-day]');
  if (day) {
    ui.cal.selected = day.dataset.calDay;
    ui.cal.pickerOpen = false;
    renderCalendar();
    return;
  }
  const add = e.target.closest('[data-cal-add]');
  if (add) {
    openItemDialog({ mode: 'add', kind: 'week', date: add.dataset.calAdd, anyDate: true });
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !ui.cal.open) return;
  if (ui.cal.pickerOpen) { ui.cal.pickerOpen = false; renderCalendarPicker(); }
  else closeCalendar();
});

/* ── ★ how to — 화면 맨 하단 탭별 사용법 접기/펼치기 (2026-12-28 프리뷰 · 기본 접힘) ── */
function renderHowto() {
  if (!howtoEl) return;
  $$('[data-help-panel]', howtoEl).forEach((p) => { p.hidden = p.dataset.helpPanel !== ui.tab; });
  if (howtoBody) howtoBody.hidden = !ui.howtoOpen;
  if (howtoToggle) {
    howtoToggle.classList.toggle('is-open', ui.howtoOpen);
    howtoToggle.setAttribute('aria-expanded', String(ui.howtoOpen));
    howtoToggle.setAttribute('aria-label', ui.howtoOpen ? '사용법 접기' : '사용법 보기');
    howtoToggle.title = ui.howtoOpen ? '사용법 접기' : '사용법 보기';
  }
}
if (howtoToggle) {
  howtoToggle.addEventListener('click', () => { ui.howtoOpen = !ui.howtoOpen; renderHowto(); });
}

/* ── 로고 탭 → 오프닝 영상 처음부터 다시 재생 + 메인 탭으로 복귀 (2026-12-28 프리뷰) ── */
let replayOpeningPending = false;
function activateLogo(e) {
  if (e) e.preventDefault();
  if (openingActive) return;
  setSoundPopOpen(false);
  setClockPopOpen(false);
  if (board.open) closeBoard({ silent: true });
  if (ui.tab !== 'main') {
    replayOpeningPending = true;      // applyTab(아이리스가 닫힌 순간)에서 startOpening()
    setTab('main');
  } else {
    startOpening();
  }
}
if (logoPill) {
  logoPill.addEventListener('click', activateLogo);
  logoPill.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') activateLogo(e); });
}

/* 일반 버튼 클릭 효과음(btn_clean) — 체크박스(.chk)·핫스팟·말풍선·사운드 설정은 각자/조용히 */
document.addEventListener('click', (e) => {
  const t = e.target && e.target.closest ? e.target.closest('button') : null;
  if (!t || t.disabled) return;
  if (t.closest('#soundCtl')) return;
  if (t === bubbleEl || t.classList.contains('hotspot') || t.classList.contains('chk')) return;
  if (t.id === 'exStatus' || t.id === 'exYesBtn') return;   // 운동 완료 → ding/sinbaram (exerciseDone·toggleExerciseDone)
  playSfx('btn');
});

/* ─────────────────────────── 파생 값 ─────────────────────────── */

/* ── 구글 연동 항목 포함 합쳐 보기 (2026-12-28) ──
 * · state.events = 오늘의 일정(날짜 없음 → 항상 오늘), state.weekEvents = 날짜(date) 있는 로컬 일정,
 *   state.googleEvents = 구글 캘린더에서 받아 온 일정(날짜 있음), state.googleTasks = 구글 Tasks 항목.
 * · 구글 할 일은 날짜가 오늘이거나 아직 안 끝났으면 오늘의 할 일에 보인다. */
function allTodos() { return [...state.todos, ...googleMainTasks()]; }
function todayEventsAll() {
  const t = todayKey();
  return sortEvents([...state.events, ...state.googleEvents.filter((e) => e.date === t)]);
}
function weekEventsAll() {
  return sortEvents([
    ...state.weekEvents.filter((e) => inThisWeek(e.date)),
    ...state.googleEvents.filter((e) => e.date && inThisWeek(e.date)),
  ]);
}
function calendarEventsOn(dateKey) {
  const t = todayKey();
  const out = [];
  if (dateKey === t) state.events.forEach((e) => out.push(e));
  state.weekEvents.forEach((e) => { if (e.date === dateKey) out.push(e); });
  state.googleEvents.forEach((e) => { if (e.date === dateKey) out.push(e); });
  return sortEvents(out);
}
function calendarTodosOn(dateKey) {
  const t = todayKey();
  return allTodos().filter((x) => (x.source === 'google'
    ? (x.date === dateKey || (!x.done && dateKey === t))
    : (x.date || dateKey) === dateKey));
}
function allDatedEvents() {
  const t = todayKey();
  const out = [];
  state.events.forEach((e) => out.push({ ev: e, date: t, list: 'events' }));
  state.weekEvents.forEach((e) => { if (e.date) out.push({ ev: e, date: e.date, list: 'weekEvents' }); });
  state.googleEvents.forEach((e) => { if (e.date) out.push({ ev: e, date: e.date, list: 'google' }); });
  return out;
}
function findEventAnywhere(id) {
  let ev = state.events.find((x) => x.id === id); if (ev) return { item: ev, list: 'events' };
  ev = state.weekEvents.find((x) => x.id === id); if (ev) return { item: ev, list: 'weekEvents' };
  ev = state.googleEvents.find((x) => x.id === id); if (ev) return { item: ev, list: 'google' };
  return null;
}
function findTodoAnywhere(id) {
  let t = state.todos.find((x) => x.id === id); if (t) return { item: t, list: 'local' };
  t = state.googleTasks.find((x) => x.id === id); if (t) return { item: t, list: 'google' };
  return null;
}
function eventListByName(listName) {
  if (listName === 'weekEvents') return state.weekEvents;
  if (listName === 'google') return state.googleEvents;
  return state.events;
}
function remainingTodos() { return allTodos().filter((t) => !t.done).length; }
function todosOn(dateKey) { return calendarTodosOn(dateKey); }
function allStudyDone() { const items = studyTasks(); return items.length > 0 && items.every((s) => s.done); }
function exerciseRecord(key = todayKey()) { return state.exercise[key] || null; }
function exerciseRecords(key = todayKey()) {
  const rec = state.exercise[key];
  return rec && Array.isArray(rec.records) ? rec.records : [];
}
function ensureExerciseRec(key = todayKey()) {
  let rec = state.exercise[key];
  if (!rec || typeof rec !== 'object') { rec = { done: false, records: [] }; state.exercise[key] = rec; }
  if (!Array.isArray(rec.records)) rec.records = [];
  return rec;
}
/* 나뭇잎 탭 이름 — state.tabLabels 에 저장된 값, 없으면 기본값 */
function tabLabel(tab) {
  return (state.tabLabels && state.tabLabels[tab]) || TAB_DEFAULT_LABELS[tab] || tab;
}
function inThisWeek(dateKey) {
  if (!dateKey) return false;
  const d = keyToDate(dateKey);
  const s = startOfWeek(new Date());
  const e = addDays(s, 7);
  return d >= s && d < e;
}
function sortEvents(list) {
  return [...list].sort((a, b) => {
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    return (a.start || '99:99').localeCompare(b.start || '99:99');
  });
}
function eventTimeText(ev) {
  if (ev.allDay) return '종일';
  if (ev.start && ev.end) return `${ev.start} ~ ${ev.end}`;
  if (ev.start) return ev.start;
  return '시간 미정';
}
function eventDateLabel(dateKey) {
  const d = keyToDate(dateKey);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

/* ─────────────────────────── 디데이 · 시계 ─────────────────────────── */

function ddayInfo() {
  if (!state.dday || !state.dday.date) return { num: 'D-DAY', count: '날짜 없음', label: '' };
  const target = keyToDate(state.dday.date);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((target - today) / 86400000);
  let num; let count;
  if (diff > 0) { num = `D-${diff}`; count = `${diff}일 전`; }
  else if (diff === 0) { num = 'D-DAY'; count = '오늘!'; }
  else { num = `D+${-diff}`; count = `${-diff}일 지남`; }
  return { num, count, label: state.dday.title || '' };
}

function renderDday() {
  const info = ddayInfo();
  ddayNum.textContent = info.num;
  badgeCount.textContent = info.count;
}

/* ─────────────────────────── 시계 설정 (시간대 · 날씨) — 2026-12-28 프리뷰 ───────────────────────────
 * · 시계를 탭하면 설정 팝오버(#clockPop)가 열린다(스피커 소리 설정과 같은 동물의 숲 스타일).
 * · 기준 나라(시간대)를 고르면 Intl timeZone 으로 시계·날짜가 즉시 그 시차로 바뀌고,
 *   날씨는 그 도시 좌표로 Open-Meteo 무료 API(현재 weather_code)를 불러 시계 위 이모티콘으로 보여 준다.
 * · 날씨 표시 OFF → 이모티콘을 숨기고 날씨 조회도 하지 않는다. 실패 시 기본 아이콘(☀️).
 * · 설정은 localStorage('riku-clock/v1') = { zone, weather } 에 저장. */
const CLOCK_KEY = 'riku-clock/v1';
const CLOCK_ZONES = [
  { id: 'Asia/Seoul',          label: '대한민국 (서울)',  lat: 37.5665, lon: 126.9780 },
  { id: 'Asia/Tokyo',          label: '일본 (도쿄)',      lat: 35.6762, lon: 139.6503 },
  { id: 'America/New_York',    label: '미국 동부 (뉴욕)', lat: 40.7128, lon: -74.0060 },
  { id: 'America/Los_Angeles', label: '미국 서부 (LA)',   lat: 34.0522, lon: -118.2437 },
  { id: 'Europe/London',       label: '영국 (런던)',      lat: 51.5074, lon: -0.1278 },
  { id: 'Europe/Paris',        label: '프랑스 (파리)',    lat: 48.8566, lon: 2.3522 },
];
const CLOCK_DEFAULTS = { zone: 'Asia/Seoul', weather: true };
const WEATHER_FALLBACK = '☀️';
function loadClockSettings() {
  const s = Object.assign({}, CLOCK_DEFAULTS);
  try {
    const raw = localStorage.getItem(CLOCK_KEY);
    if (!raw) return s;
    const o = JSON.parse(raw) || {};
    if (CLOCK_ZONES.some((z) => z.id === o.zone)) s.zone = o.zone;
    s.weather = o.weather !== false;
  } catch (err) { /* 기본값 */ }
  return s;
}
const clockSet = loadClockSettings();
function saveClockSettings() {
  try { localStorage.setItem(CLOCK_KEY, JSON.stringify(clockSet)); }
  catch (err) { /* 저장이 막힌 경우 이번 세션에서만 유지 */ }
}
function clockZoneInfo(id) { return CLOCK_ZONES.find((z) => z.id === id) || CLOCK_ZONES[0]; }
const clockWeatherState = { code: null, icon: WEATHER_FALLBACK, text: '날씨 불러오는 중', fetchedZone: null, loading: false, error: false };
window.__rikuClock = { settings: clockSet, weather: clockWeatherState, zones: CLOCK_ZONES };   // 검증용

/* WMO weather code → 이모티콘 · 설명 (Open-Meteo) */
function weatherOfCode(code) {
  const c = Number(code);
  if (code === null || code === undefined || !Number.isFinite(c)) return { icon: WEATHER_FALLBACK, text: '날씨 정보 없음' };
  if (c === 0) return { icon: '☀️', text: '맑음' };
  if (c === 1 || c === 2) return { icon: '⛅', text: '구름 조금' };
  if (c === 3) return { icon: '☁️', text: '흐림' };
  if (c === 45 || c === 48) return { icon: '🌫️', text: '안개' };
  if (c >= 51 && c <= 57) return { icon: '🌦️', text: '이슬비' };
  if (c >= 61 && c <= 67) return { icon: '🌧️', text: '비' };
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { icon: '❄️', text: '눈' };
  if (c >= 80 && c <= 82) return { icon: '🌧️', text: '소나기' };
  if (c >= 95) return { icon: '⛈️', text: '뇌우' };
  return { icon: WEATHER_FALLBACK, text: '날씨 정보 없음' };
}

const weatherCache = {};      // zone id → { code, icon, text } (세션 메모리 캐시)
let weatherReqSeq = 0;
async function fetchWeatherForZone(zoneId, opts = {}) {
  if (clockSet.weather === false) return;            // 날씨 표시 OFF → 조회하지 않는다
  const zone = clockZoneInfo(zoneId || clockSet.zone);
  if (weatherCache[zone.id] && !opts.force) {
    if (clockSet.zone === zone.id) Object.assign(clockWeatherState, weatherCache[zone.id], { fetchedZone: zone.id, loading: false, error: false });
    renderClockUI();
    return;
  }
  const seq = ++weatherReqSeq;
  clockWeatherState.loading = true;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${zone.lat}&longitude=${zone.lon}&current=weather_code&timezone=${encodeURIComponent(zone.id)}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`weather ${res.status}`);
    const data = await res.json();
    const code = data && data.current ? data.current.weather_code : null;
    const w = weatherOfCode(code);
    weatherCache[zone.id] = { code, icon: w.icon, text: w.text };
    if (seq === weatherReqSeq && clockSet.zone === zone.id) Object.assign(clockWeatherState, weatherCache[zone.id], { fetchedZone: zone.id, loading: false, error: false });
  } catch (err) {
    if (seq === weatherReqSeq && clockSet.zone === zone.id) Object.assign(clockWeatherState, { code: null, icon: WEATHER_FALLBACK, text: '날씨 정보를 불러오지 못했어요', fetchedZone: zone.id, loading: false, error: true });
  }
  renderClockUI();
}

function renderClockUI() {
  const zone = clockZoneInfo(clockSet.zone);
  const on = clockSet.weather !== false;
  const icon = clockWeatherState.icon || WEATHER_FALLBACK;
  if (clockWeather) {
    clockWeather.hidden = !on;
    clockWeather.textContent = on ? icon : '';
    clockWeather.title = on ? (clockWeatherState.text || '') : '';
  }
  if (clockBtn) {
    clockBtn.setAttribute('aria-label', `시계 설정 열기 — ${zone.label}${on ? ', 날씨 ' + (clockWeatherState.text || '') : ''}`);
  }
  if (clockZone && clockZone.value !== zone.id) clockZone.value = zone.id;
  if (clockPopZone) clockPopZone.textContent = zone.label;
  if (clockWeatherBtn) {
    clockWeatherBtn.setAttribute('aria-pressed', String(on));
    clockWeatherBtn.classList.toggle('is-on', on);
    if (clockWeatherIco) clockWeatherIco.textContent = on ? icon : '☁️';
    if (clockWeatherLbl) clockWeatherLbl.textContent = on ? '날씨 표시 켜짐' : '날씨 표시 꺼짐';
  }
}

function setClockPopOpen(open) {
  if (!clockPop || !clockBtn) return;
  clockPop.hidden = !open;
  clockBtn.classList.toggle('is-open', open);
  clockBtn.setAttribute('aria-expanded', String(open));
  ui.clockPopOpen = open;
  if (open) renderClockUI();
}

function renderClock() {
  const d = new Date();
  const zone = clockSet.zone || CLOCK_DEFAULTS.zone;
  let h24 = d.getHours();
  let minute = d.getMinutes();
  let month = d.getMonth() + 1;
  let day = d.getDate();
  let wd = WEEKDAYS[d.getDay()];
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: '2-digit', minute: '2-digit', weekday: 'short',
    }).formatToParts(d);
    const get = (t) => { const it = parts.find((x) => x.type === t); return it ? it.value : ''; };
    const hh = Number(get('hour'));
    if (Number.isFinite(hh)) h24 = hh % 24;
    minute = Number(get('minute'));
    month = Number(get('month'));
    day = Number(get('day'));
    const wdMap = { Sun: '일', Mon: '월', Tue: '화', Wed: '수', Thu: '목', Fri: '금', Sat: '토' };
    wd = wdMap[get('weekday')] || wd;
  } catch (err) { /* Intl 미지원 → 기기 시간 */ }
  clockAm.textContent = h24 < 12 ? 'AM' : 'PM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  clockTime.textContent = `${h12}:${pad2(minute)}`;
  clockDate.textContent = `${month}월 ${day}일 ${wd}`;
}

/* ─────────────────────────── 말풍선 (PNG 배경 + 타자기) ─────────────────────────── */

const bub = {
  lines: [], idx: 0, typing: false, timer: null, autoTimer: null, full: '',
  loop: false, sticky: false, noNext: false, inlineBtn: false, size: 'wide', onEnd: null, onTap: null,
};

function bubbleSuppressed() {
  return !state.settings.overlays || board.open || ui.dressroom
    || (ui.tab === 'main' && ui.mainPhase === 'menu' && ui.menuVisible);
}

function refreshBubbleVisibility() {
  bubbleEl.hidden = bubbleSuppressed() || !bub.lines.length;
}

function clearBubbleTimers() { clearTimeout(bub.timer); clearTimeout(bub.autoTimer); }

function hideBubble() {
  stopBroadcastSync();               // 아침 방송 자동 넘김·영상 싱크 정리(탭 전환·건너뛰기·게시판/메뉴 열기 등)
  clearBubbleTimers();
  bub.lines = []; bub.typing = false; bub.full = '';
  bub.loop = false; bub.sticky = false; bub.noNext = false; bub.inlineBtn = false; bub.onEnd = null; bub.onTap = null;
  bubbleEl.classList.remove('has-next', 'has-inline-btn');
  bubbleInner.textContent = '';
  bubbleEl.hidden = true;
  if (typeof renderMailBadge === 'function') renderMailBadge();
}

/* 말풍선 왼쪽 위 노란 알약 이름표 — 대사 줄의 name(리쿠/쿠리)을 넣고 nametag PNG로 전환 */
function setName(name) {
  bubbleName.textContent = name || '';
  bubbleEl.dataset.variant = name ? 'nametag' : 'plain';
  bubbleEl.setAttribute('aria-label', name ? `말풍선(${name}) — 탭하면 다음 대사` : '말풍선 — 탭하면 다음 대사');
}

function baseBubbleFont() {
  const w = stage.clientWidth || 360;
  // 2026-12-28 프리뷰 2차: 대사 자막 과감히 작게 (27→24 · 최소 10.5→9.5px, styles.css .bubble-text 와 같은 값)
  return Math.max(9.5, (w / 960) * 24);
}

/* 긴 문장은 말풍선 PNG 안쪽을 넘치지 않게 글자 크기를 줄여 맞춤 */
function fitBubble() {
  const base = baseBubbleFont();
  let fs = base;
  const min = Math.max(8, base * 0.55);
  bubbleText.style.fontSize = `${fs.toFixed(2)}px`;
  bubbleInner.textContent = bub.full;
  let guard = 90;
  while (bubbleInner.scrollHeight > bubbleText.clientHeight + 0.5 && fs > min && guard-- > 0) {
    fs -= 0.5;
    bubbleText.style.fontSize = `${fs.toFixed(2)}px`;
  }
  bubbleInner.textContent = '';
}

function showBubble(lines, opts = {}) {
  const list = (lines || []).filter((l) => l && (typeof l.text === 'function' || l.text));
  stopBroadcastSync();               // 다른 말풍선이 뜨면 아침 방송 자동 싱크는 멈춘다(방송 체인은 아래에서 다시 시작)
  clearBubbleTimers();
  bub.onEnd = null; bub.onTap = null;
  if (!list.length) { hideBubble(); return; }
  bub.lines = list;
  bub.idx = 0;
  bub.loop = !!opts.loop;
  bub.sticky = !!opts.sticky;
  bub.noNext = !!opts.noNext;
  bub.inlineBtn = !!opts.inlineBtn;
  bub.size = opts.size || 'wide';
  bubbleEl.dataset.size = bub.size;
  bub.onEnd = opts.onEnd || null;
  bub.onTap = opts.onTap || null;
  bubbleEl.classList.toggle('has-inline-btn', bub.inlineBtn);
  refreshBubbleVisibility();
  if (opts.burstPop) {
    bubbleEl.classList.remove('is-burst');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('is-burst');
  }
  typeLine(list[0]);
  if (typeof renderMailBadge === 'function') renderMailBadge();
}

function typeLine(line) {
  clearBubbleTimers();
  setName(line.name || '');
  playTalkVoice();                    // 말풍선 대사 표시·넘김 → 말소리(talk_voice 문장 구간, 쿨다운 적용)
  if (typeof line.onEnter === 'function') line.onEnter();
  bub.full = typeof line.text === 'function' ? String(line.text()) : line.text;
  bub.typing = true;
  bubbleEl.classList.remove('has-next');
  fitBubble();
  bubbleInner.textContent = '';
  let i = 0;
  const step = () => {
    if (!bub.typing) return;
    i += 1;
    bubbleInner.textContent = bub.full.slice(0, i);
    if (i < bub.full.length) {
      bub.timer = setTimeout(step, 42);
    } else {
      finishTyping();
    }
  };
  bub.timer = setTimeout(step, 180);
}

function finishTyping() {
  clearTimeout(bub.timer);
  bub.typing = false;
  bubbleInner.textContent = bub.full;
  clearTimeout(bub.autoTimer);
  if (bub.noNext) { bubbleEl.classList.remove('has-next'); return; }
  bubbleEl.classList.add('has-next');
  if (bub.sticky) return;               // 탭할 때까지 그대로 (자동 넘김/사라짐 없음)
  const multi = bub.lines.length > 1;
  if (multi) {
    // 줄마다 autoMs(자동 넘김 시간)가 있으면 그 시간 뒤 다음 줄로 — 0이면 타이머 없음(외부에서 넘김: 아침 방송 영상 싱크)
    const waitMs = bubbleAutoMs(bub.lines[bub.idx]);
    if (waitMs > 0) bub.autoTimer = setTimeout(nextLine, waitMs);
  } else if (bub.loop) {
    bub.autoTimer = setTimeout(nextLine, 6500);
  } else {
    // 한 번 읽고 넘기는 대사: 다 읽으면 잠시 뒤 말풍선을 치워 영상/핫스팟을 가리지 않게
    bub.autoTimer = setTimeout(() => { if (!bub.typing) hideBubble(); }, 7000);
  }
}

function bubbleAutoMs(line) {
  if (!line || line.autoMs == null) return 5000;
  const v = typeof line.autoMs === 'function' ? Number(line.autoMs()) : Number(line.autoMs);
  return Number.isFinite(v) ? Math.max(0, v) : 5000;
}

function nextLine() {
  if (!bub.lines.length) return;
  if (bub.typing) { finishTyping(); return; }
  clearTimeout(bub.autoTimer);
  const last = bub.idx >= bub.lines.length - 1;
  if (last) {
    if (bub.onEnd) { const cb = bub.onEnd; bub.onEnd = null; hideBubble(); cb(); return; }
    if (!bub.loop) { hideBubble(); return; }
  }
  bub.idx = (bub.idx + 1) % bub.lines.length;
  typeLine(bub.lines[bub.idx]);
}

/* 말풍선 탭: onTap 이 있으면 그 동작(공부 탭 → 리쿠 답변), 아니면 다음 대사 */
function tapBubble() {
  if (bub.inlineBtn) return;            // 운동 말풍선: 안쪽 "예!" 버튼만 동작
  if (bub.onTap) {
    if (bub.typing) { finishTyping(); return; }
    const cb = bub.onTap; bub.onTap = null;
    cb();
    return;
  }
  nextLine();
}

/* 대사 (데모 문구) — 대사 줄마다 name을 넣어 말풍선 왼쪽 위 노란 알약 이름표에 리쿠/쿠리를 표시 */
const BROADCAST_GREETINGS = [
  '안녕하세요~! 여러분~ 좋은 아침입니다!',
  '皆さん、おはようございます！',
  '오늘 하루 어떠신가요? ᵒ▽ᵒ',
  '오늘은 날씨가 참 좋아요!',
  '안녕하세요 리쿠 입니다!  ( ˆ ̳◝ ·̫ ◜ ̳ˆ )',
  '햄햄 왓덩    "૮₍ ˶•⤙•˶ ₎ა',
  '今日一日はどうだった？ ᵒ▽ᵒ',
  '今日は天気がすごくいいね！',
  'こんにちは、リクです！ ( ˆ ̳◝ ·̫ ◜ ̳ˆ )',
  'ハムハム来たよん "૮₍ ˶•⤙•˶ ₎ა',
  '今日からあなたの苗字は前田です。',
  '明日の花火大会、16時に駅。遅れんなよ。',
  '今日も一日おつかれさまハム〜！',
];
const BROADCAST_CLOSINGS = [
  '믿겨가 안 된다...Σ(°△° ꪱꪱꪱ)',
  '헙! 그거 초코리야...? (/❛o❛\\)',
  '애기 귀여워해줭 히히',
  '리쿠애햄이지 ₍ᵔ.˛.ᵔ₎',
  '나 사랑 많아',
  '찌랑해요 강아띠',
  'ほめられるとはずかちぃよ〜',
  'ゆめの中で絶対会おうね！おやすみ〜',
];
/* 공부 탭 쿠리 질문 — 2026-12-21 도아 님 지시: 16개 중 랜덤 */
const STUDY_KURI_LINES = [
  '믿겨가 안 된다...Σ(°△° ꪱꪱꪱ)',
  '애기 귀여워해줭 히히',
  '리쿠애햄이지 ₍ᵔ.˛.ᵔ₎',
  '나 사랑 많아',
  '찌랑해요 강아띠',
  'ほめられるとはずかちぃよ〜',
  'ゆめの中で絶対会おうね！おやすみ〜',
  'みんな、あいしてるよ〜 ≽^• ˕ • ྀི≼',
  'ぼく、きみのだいだいだーいすきハム~ (´｡• ᵕ •｡`)',
  '헙!.ᐟ.. 그고 초코리야...?(/❛o❛\\)',
  '520 이거 사랑한다는 뜻이지?? 진짜 넘 로맨틱하다 헤헤',
  '지구에서 태어날 수 있어서 좋당',
  '지구는 신기하다',
  '세상에 시간이 있는 거 신기하다',
  '인간은 계속 성장할 수 있는 게 아름답네',
  '인간은 불편한데 재밌네',
];
/* 통합 아침 방송(01u) 구간 경계(초) — 2026-12-22 새 30초 영상(기본 복 바지) 실측 타임라인:
   · 0.00~18.50s 말하기(0~4s 꽃·음표 리액션, 4~18.5s 말하기)
   · 18.50~21.50s 박수
   · 21.50~25.50s 손 내리고 일어서 오른쪽으로 이동(약 24.25s 일어섬)
   · 25.50~30.00s 책상 오른쪽에 서서 메뉴 쪽을 가리킴 — 26.85s 부터는 고민 루프 03t 첫 프레임과 같은 자세
   브리핑 메뉴는 26.85s 에 03t(4초 고민 루프)로 넘기며 연다 — ④줄 마무리 멘트가 화면에 약 8.35초 머문다. */
const BROADCAST_UNIFIED_FILE = '01_broadcast-unified.mp4';
const BROADCAST_LINE_2_AT = 6.00;   // 말하기 ① 인사 → ② 일정 안내
const BROADCAST_LINE_3_AT = 12.20;  // 말하기 ② 일정 → ③ 할 일
const BROADCAST_CLAP_AT = 18.50;    // 말하기 끝 → 박수 시작(④ 마무리)
const BROADCAST_MENU_AT = 26.85;    // 01u → 고민 루프(03t)로 넘기고 브리핑 메뉴를 여는 영상 시각
const BROADCAST_END_AT = 30.00;     // 01u 전체 길이(초) — 영상 duration 을 우선 사용
/* 영상이 흐르지 않을 때(자동재생 차단 등) 각 줄이 넘어가는 시각 — 체인 시작 기준 누적(ms).
   ①→② 6.00s · ②→③ 12.20s · ③→④ 18.50s · ④→메뉴 26.85s */
const BROADCAST_LINE_END_MS = [6000, 12200, 18500, 26850];
const BROADCAST_SYNC_MARGIN_MS = 150;    // 영상 시각 기준 타이머가 경계 직후에 오도록 하는 여유
const BROADCAST_FALLBACK_MIN_MS = 250;   // 예비 타이머 최소 간격
function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function getBroadcastLines() {
  const greet = pickOne(BROADCAST_GREETINGS);
  const closing = pickOne(BROADCAST_CLOSINGS);
  // autoMs: 0 — 말풍선 자체 자동 넘김 타이머는 끄고, broadcastSync 가 01u 영상 시각에 맞춰 넘긴다.
  // onEnter 는 줄이 뜰 때마다(자동·탭 모두) broadcastSync 의 예비 타이머를 다시 잡는다.
  return [
    { name: 'リク', text: greet, autoMs: 0, onEnter: () => broadcastLineEntered(0) },
    { name: 'リク', text: () => { const n = todayEventsAll().length; return n > 0 ? `오늘의 일정은 ${n}개!` : '오늘은 나의 인생처럼 쵼쵸~니~'; }, autoMs: 0, onEnter: () => broadcastLineEntered(1) },
    { name: 'リク', text: () => { const remain = remainingTodos(); return remain > 0 ? `할 일은 ${remain}개 있어요!` : '할 일을 모두 끝냈어요!'; }, autoMs: 0, onEnter: () => broadcastLineEntered(2) },
    {
      name: 'リク',
      text: closing,
      autoMs: 0,
      onEnter: () => {
        // ④번 줄이 뜰 때 같은 <video> 안에서 박수 구간(18.50s)으로 이동한다 — src 교체 없음(깜빡임 없음)
        if (ui.tab === 'main' && ui.mainPhase === 'broadcast' && currentClip && currentClip.file === BROADCAST_UNIFIED_FILE
            && !video.ended && video.currentTime < BROADCAST_CLAP_AT) {
          // 서버가 Range 요청을 지원해 원하는 위치로 탐색(seekable)할 수 있을 때만 이동한다.
          // (로컬 정적 서버처럼 탐색 불가한 스트림에서 currentTime을 바꾸면 0초로 되감기므로 건너뛴다)
          const sk = video.seekable;
          if (sk && sk.length && sk.end(sk.length - 1) >= BROADCAST_CLAP_AT) {
            try { video.currentTime = BROADCAST_CLAP_AT; } catch (err) { /* noop */ }
          }
        }
        broadcastLineEntered(3);
      },
    },
  ];
}
function getRikuHomeLines() {
  const remain = remainingTodos();
  return [
    { name: 'リク', text: remain > 0 ? `오늘의 할 일이 ${remain}개 남았어!` : '오늘의 할 일을 모두 끝냈어! 최고야!' },
  ];
}
function getInteriorLines() {
  return [
    { name: 'リク', text: '이게 우리 집이야! 편하게 구경해~' },
    { name: 'リク', text: '옷장을 누르면 옷을 갈아입을 수 있어!' },
  ];
}
function getWardrobeLines() {
  return [
    { name: 'リク', text: '옷장이야. 어떤 옷으로 갈아입을까?' },
  ];
}
function getExerciseQuestionLines() {
  return [
    { name: 'リク', text: () => `오늘 ${tabLabel('exercise')} 끝나셨나요?` },
  ];
}
function getKuriLines() {
  return [
    { name: '쿠리', text: pickOne(STUDY_KURI_LINES) },
  ];
}
function getRikuStudyLines() {
  const studyStats = () => {
    const items = studyTasks();
    const total = items.length;
    const done = items.filter((s) => s.done).length;
    return { total, done };
  };
  return [
    { name: 'リク', text: () => {
      const { total, done } = studyStats();
      return total ? `오늘 ${tabLabel('study')} ${total}개 중 ${done}개 했어!` : `오늘 ${tabLabel('study')} 항목이 아직 없어!`;
    } },
    { name: 'リク', text: () => {
      const { total, done } = studyStats();
      return (total && done === total) ? '전부 끝냈어! 정말 대단해! 🎉' : '아래 체크리스트에서 남은 걸 확인해 보자!';
    } },
  ];
}

/* ─────────────────────────── 축하 파티클 ─────────────────────────── */

function burst(type) {
  if (!state.settings.overlays) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sets = {
    flower: ['🌸', '🌼', '✨', '💮', '🌷'],
    applause: ['👏', '✨', '🌟', '👏', '💫'],
    confetti: ['🎉', '🎊', '✨', '⭐', '💛'],
  };
  const emojis = sets[type] || sets.flower;
  const n = type === 'applause' ? 18 : 14;
  const w = stage.clientWidth || 360;
  for (let i = 0; i < n; i += 1) {
    const s = document.createElement('span');
    s.className = 'burst-bit';
    s.textContent = emojis[i % emojis.length];
    s.style.left = `${18 + Math.random() * 64}%`;
    s.style.bottom = `${14 + Math.random() * 30}%`;
    s.style.fontSize = `calc(var(--px) * ${(20 + Math.random() * 16).toFixed(1)})`;
    s.style.setProperty('--dx', `${((Math.random() * 2 - 1) * w * 0.14).toFixed(1)}px`);
    s.style.setProperty('--dy', `${(-(w * 0.06 + Math.random() * w * 0.16)).toFixed(1)}px`);
    s.style.setProperty('--rot', `${(Math.random() * 70 - 35).toFixed(0)}deg`);
    s.style.animationDelay = `${(Math.random() * 0.35).toFixed(2)}s`;
    burstLayer.appendChild(s);
    setTimeout(() => s.remove(), 2100);
  }
}

/* ─────────────────────────── 영상: 항상 <video> 1개만 사용 ─────────────────────────── */

let currentSrc = '';
let tapPromptShown = false;

const player = {
  seq: [],
  idx: 0,
  loop: true,
  onEnd: null,
  onClip: null,

  play(seq, opts = {}) {
    const list = (seq || []).filter((id) => CLIPS[id]);
    if (!list.length) return;
    this.seq = list;
    this.idx = 0;
    this.loop = opts.loop !== false;
    this.onEnd = opts.onEnd || null;
    this.onClip = opts.onClip || null;
    this.start(0, false);
    resetIdleTimer();
  },

  start(i, fromLoop) {
    this.idx = i;
    const id = this.seq[i];
    const clip = CLIPS[id];
    const isLast = i === this.seq.length - 1;
    const nativeLoop = isLast && this.loop && !clip.startAt;
    setVideo(clip, nativeLoop);
    if (!fromLoop && this.onClip) {
      try { this.onClip(i, id); } catch (err) { console.warn('[riku-forest] onClip 오류', err); }
    }
  },

  handleEnded() {
    if (this.idx < this.seq.length - 1) { this.start(this.idx + 1, false); return; }
    if (this.loop) { this.start(this.idx, true); return; }      // startAt 클립의 수동 반복
    const cb = this.onEnd;
    this.onEnd = null;
    if (cb) cb();
  },
};

function ensurePlaying() {
  if (!video.getAttribute('src')) return;
  let p;
  try { p = video.play(); } catch (err) { p = null; }
  if (p && typeof p.then === 'function') {
    p.then(() => { tapPlay.hidden = true; })
      .catch(() => {
        // iOS 저전력 모드 등으로 자동 재생이 막히면 "탭해서 재생" 버튼 표시
        if (!tapPromptShown) { tapPromptShown = true; tapPlay.hidden = false; }
      });
  }
  [charRiku, charKuri, charHamtaro].forEach(ensureCharPlay);
}

/* ─────────────────────────── v3 레이어 합성 (빈 배경 + 마젠타 크로마키 캐릭터) ─────────────────────────── */
let chromaGL = null, chromaCtxReady = false, chromaProg = null, chromaBuf = null, chromaTex = {}, chromaPrev = 0;
let currentClipKey = '';
const FULL_VERTS = [-1, 1, 0, 0, -1, -1, 0, 1, 1, 1, 1, 0, 1, -1, 1, 1];

function clipKeyOf(clip) { return clip.file.replace(/\.mp4$/, ''); }
function bgSrcOf(key) {
  const isR = key.indexOf('reaction_') === 0;
  return isR ? `media/v3/reactions/backgrounds/${key}_bg.mp4` : `media/v3/backgrounds/${key}_bg.mp4`;
}
function charPathOf(key, who) {
  const isR = key.indexOf('reaction_') === 0;
  return isR ? `media/v3/reactions/characters/${who}/${key}_char.mp4` : `media/v3/characters/${who}/${key}_char.mp4`;
}
function ensureCharPlay(cv) {
  if (!cv || !cv.dataset.src) return;
  try { const p = cv.play(); if (p && p.catch) p.catch(() => {}); } catch (err) { /* noop */ }
}
function setCharVideo(cv, path, restart, nativeLoop) {
  if (cv.dataset.src === path) {
    cv.loop = !!nativeLoop;
    if (restart) { try { cv.currentTime = 0; } catch (err) { /* noop */ } }
    ensureCharPlay(cv);
    return;
  }
  cv.dataset.src = path;
  try { cv.pause(); } catch (err) { /* noop */ }
  cv.loop = !!nativeLoop;
  cv.src = path;
  cv.load();
  ensureCharPlay(cv);
}
function syncCharVideos(restart, nativeLoop) {
  if (!currentClipKey) return;
  const rikuWho = state.outfit === 'mint' ? 'riku-mint' : 'riku-basic';
  setCharVideo(charRiku, charPathOf(currentClipKey, rikuWho), restart, nativeLoop);
  setCharVideo(charKuri, charPathOf(currentClipKey, 'kuri'), restart, nativeLoop);
  setCharVideo(charHamtaro, charPathOf(currentClipKey, 'hamtaro'), restart, nativeLoop);
}

function initChroma() {
  if (chromaCtxReady) return true;
  if (!chromaCanvas) return false;
  let g = null;
  try { g = chromaCanvas.getContext('webgl', { alpha: false, antialias: false }); } catch (err) { g = null; }
  if (!g) return false;
  const sh = (type, src) => {
    const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.warn('[chroma]', g.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = sh(g.VERTEX_SHADER, 'attribute vec2 a_pos; attribute vec2 a_uv; varying vec2 v_uv; void main(){ v_uv = a_uv; gl_Position = vec4(a_pos, 0.0, 1.0); }');
  const fs = sh(g.FRAGMENT_SHADER, `precision mediump float; varying vec2 v_uv; uniform sampler2D u_tex; uniform float u_key;
    void main(){
      vec4 c = texture2D(u_tex, v_uv);
      if (u_key < 0.5) { gl_FragColor = vec4(c.rgb, 1.0); }
      else {
        float dist = distance(c.rgb, vec3(1.0, 0.0, 1.0));
        float a = smoothstep(0.26, 0.36, dist);
        vec3 rgb = mix(c.rgb, vec3(dot(c.rgb, vec3(0.299, 0.587, 0.114))), (1.0 - a) * 0.45);
        gl_FragColor = vec4(rgb, a);
      }
    }`);
  if (!vs || !fs) return false;
  const prog = g.createProgram(); g.attachShader(prog, vs); g.attachShader(prog, fs); g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) { console.warn('[chroma]', g.getProgramInfoLog(prog)); return false; }
  chromaProg = {
    prog,
    aPos: g.getAttribLocation(prog, 'a_pos'),
    aUV: g.getAttribLocation(prog, 'a_uv'),
    uTex: g.getUniformLocation(prog, 'u_tex'),
    uKey: g.getUniformLocation(prog, 'u_key'),
  };
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
  g.viewport(0, 0, chromaCanvas.width, chromaCanvas.height);
  chromaBuf = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, chromaBuf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(16), g.DYNAMIC_DRAW);
  ['bg', 'riku', 'kuri', 'hamtaro'].forEach((k) => {
    const t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    chromaTex[k] = t;
  });
  chromaGL = g;
  chromaCtxReady = true;
  return true;
}
function chromaDraw(key, videoEl, keyed, verts) {
  const g = chromaGL;
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(g.TEXTURE_2D, chromaTex[key]);
  try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, videoEl); } catch (err) { return; }
  g.useProgram(chromaProg.prog);
  g.uniform1i(chromaProg.uTex, 0);
  g.uniform1f(chromaProg.uKey, keyed ? 1 : 0);
  g.bindBuffer(g.ARRAY_BUFFER, chromaBuf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(verts), g.DYNAMIC_DRAW);
  g.enableVertexAttribArray(chromaProg.aPos);
  g.vertexAttribPointer(chromaProg.aPos, 2, g.FLOAT, false, 16, 0);
  g.enableVertexAttribArray(chromaProg.aUV);
  g.vertexAttribPointer(chromaProg.aUV, 2, g.FLOAT, false, 16, 8);
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
}

/* 홈 집 안 터치 이동: 리쿠 좌표(화면 기준 비율) — 발밑 y, 높이 h */
const rikuWalk = { x: 0.46, y: 0.92, h: 0.50, tx: 0.46, ty: 0.92, th: 0.50, face: 1, walking: false };
function resetRikuHome() {
  rikuWalk.x = 0.46; rikuWalk.y = 0.92; rikuWalk.h = 0.50;
  rikuWalk.tx = 0.46; rikuWalk.ty = 0.92; rikuWalk.th = 0.50;
  rikuWalk.face = 1; rikuWalk.walking = false;
}
function stepRikuWalk(dt) {
  const dx = rikuWalk.tx - rikuWalk.x;
  const dist = Math.abs(dx);
  if (dist > 0.003) {
    const step = Math.min(dist, 0.34 * dt);
    rikuWalk.face = dx > 0 ? 1 : -1;
    rikuWalk.x += Math.sign(dx) * step;
    rikuWalk.walking = true;
    rikuWalk.y += (rikuWalk.ty - rikuWalk.y) * Math.min(1, dt * 8);
    rikuWalk.h += (rikuWalk.th - rikuWalk.h) * Math.min(1, dt * 8);
  } else {
    rikuWalk.x = rikuWalk.tx;
    rikuWalk.y += (rikuWalk.ty - rikuWalk.y) * Math.min(1, dt * 10);
    rikuWalk.h += (rikuWalk.th - rikuWalk.h) * Math.min(1, dt * 10);
    rikuWalk.walking = false;
  }
}
function rikuVerts() {
  const w = rikuWalk;
  const now = performance.now() / 1000;
  // 드레스룸(18·19·20): 사진처럼 미리보기 틀 안에 전신이 들어오게 조금 위·작게 그린다
  // (회전·포즈·바운스 없음 — 2026-12-21 도아 님 지시로 항상 정면 idle로만 보여 준다)
  if (ui.dressroom && (currentClipKey === '18_wardrobe_preview' || currentClipKey === '19_wardrobe_change' || currentClipKey === '20_wardrobe_done')) {
    const k = 0.54 / 0.56;
    stage.dataset.rikuAnim = 'idle';
    const left = 0.50 - 0.50 * k;
    const top = 0.825 - 0.92 * k;
    const x0 = left * 2 - 1, x1 = (left + k) * 2 - 1;
    const y0 = 1 - top * 2, y1 = 1 - (top + k) * 2;
    return [x0, y0, 0, 0, x0, y1, 0, 1, x1, y0, 1, 0, x1, y1, 1, 1];
  }
  if (currentClipKey !== '10_house-interior_idle') return FULL_VERTS;
  const k = w.h / 0.50;
  const bob = w.walking ? Math.abs(Math.sin(now * 10)) * 0.012 : 0;
  const ty = w.y - bob;
  const left = w.face >= 0 ? w.x - 0.46 * k : w.x - 0.54 * k;
  const top = ty - 0.92 * k;
  const x0 = left * 2 - 1, x1 = (left + k) * 2 - 1;
  const y0 = 1 - top * 2, y1 = 1 - (top + k) * 2;
  const uL = w.face < 0 ? 1 : 0, uR = w.face < 0 ? 0 : 1;
  return [x0, y0, uL, 0, x0, y1, uL, 1, x1, y0, uR, 0, x1, y1, uR, 1];
}
function chromaLoop(ts) {
  requestAnimationFrame(chromaLoop);
  if (!chromaCtxReady || document.hidden) return;
  const dt = Math.min(0.05, (ts - chromaPrev) / 1000 || 0);
  chromaPrev = ts;
  if (ui.tab === 'home' && ui.homePhase === 'interior') {
    stepRikuWalk(dt);
    stage.dataset.rikuX = rikuWalk.x.toFixed(3);    // 테스트·검증용 현재 위치
    stage.dataset.rikuFace = rikuWalk.face < 0 ? 'left' : 'right';
    stage.dataset.rikuAnim = rikuWalk.walking ? 'walk' : 'idle';
  }
  const g = chromaGL;
  g.viewport(0, 0, chromaCanvas.width, chromaCanvas.height);
  g.disable(g.BLEND);
  if (video.readyState >= 2 && video.videoWidth) chromaDraw('bg', video, false, FULL_VERTS);
  g.enable(g.BLEND);
  g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
  if (charRiku.readyState >= 2 && charRiku.videoWidth) chromaDraw('riku', charRiku, true, rikuVerts());
  if (charKuri.readyState >= 2 && charKuri.videoWidth) chromaDraw('kuri', charKuri, true, FULL_VERTS);
  if (charHamtaro.readyState >= 2 && charHamtaro.videoWidth) chromaDraw('hamtaro', charHamtaro, true, FULL_VERTS);
}

/* ───── 옷별 장면 영상 교체 훅 ─────
   도아 님 구상: 옷마다 배경까지 들어간 장면 영상 세트를 받아 같은 이름 규칙으로 갈아끼우면
   그 옷을 입은 장면이 된다.
   · 기본 복(default)은 지금처럼 media/NN_….mp4 를 그대로 쓴다.
   · 옷별 세트가 도착하면 media/scene-outfits.json 의 outfits[<옷이름>] 에 그 세트의 클립 파일명을 적는다.
       예: { "outfits": { "mint": ["18_wardrobe_preview.mp4", "20_wardrobe_done.mp4"] } }
     그러면 그 클립은 media/NN_…_<옷이름>.mp4 로 재생한다(옷 이름: basic · mint · gakuran, 나중에 red-raglan).
   · 적어 둔 파일이 실제로 없어 영상 오류가 나면 원래 클립(media/NN_….mp4)으로 조용히 폴백한다.
   · 포스터가 있는 클립(03t)은 포스터도 media/NN_…_<옷이름>-poster.jpg 로 바꿔 쓴다(없으면 원래 포스터).
   · 지금은 outfits.mint 에 아잉(민트) 날개옷 세트가 적혀 있다(18 만 아직 미제작이라 기본 클립으로 폴백).
     2026-12-28: 10_house-interior_idle_mint.mp4(민트 홈 실내) 추가, 20_wardrobe_done.mp4 는 기본형 클립으로 교체되면서
     기존 민트 옷장 클립을 20_wardrobe_done_mint.mp4 로 남겨 outfits.mint 에 등재(민트 옷장 미리보기 배경 유지).
     2026-12-28: 11_house_exit_mint.mp4(민트 홈 나오기, 1280×720·24fps·111프레임·4.625초) 추가 — outfits.mint 에 11_house_exit.mp4 등재.
   · 2026-12-28: 아침인사(아침 방송 01u = 01_broadcast-unified.mp4)는 착장별로 만들지 않고 **항상 기본형 1종으로 고정**한다.
     민트 아침인사(_mint)는 눈 합성의 구조적 한계로 여기서 종료되었고, 앞으로 새 옷(가쿠란·빨간 래글런 등)을 추가해도
     방송 영상은 옷 버전을 쓰지 않는다(OUTFIT_SCENE_BASE_ONLY). 홈 실내·외출·옷장 등 다른 장면은 그대로 착장별 영상 유지. */
const OUTFIT_SCENE_TAG = { default: 'basic', mint: 'mint', gakuran: 'gakuran', 'red-raglan': 'red-raglan' };
/* 착장별 영상을 만들지 않고 항상 기본형(media/<파일명>) 하나로 고정하는 클립 — 아침인사(아침 방송) */
const OUTFIT_SCENE_BASE_ONLY = new Set(['01_broadcast-unified.mp4']);
const OUTFIT_SCENE_MANIFEST = `media/scene-outfits.json?v=${ASSET_VER}`;
let outfitSceneOutfits = {};          // { mint: ['18_....mp4', ...], ... }
let outfitSceneManifestAsked = false;
const outfitSceneFailed = new Set();  // 옷 버전 재생이 실패해 폴백된 src — 다시 시도하지 않는다
let currentClip = null;
let currentClipNativeLoop = false;
function outfitSceneTag() { return OUTFIT_SCENE_TAG[state.outfit] || 'basic'; }
function hasOutfitScene(clip) {
  if (!clip || OUTFIT_SCENE_BASE_ONLY.has(clip.file)) return false;   // 아침인사(방송)는 어느 옷을 입어도 기본형 1종
  const list = outfitSceneOutfits[outfitSceneTag()];
  return Array.isArray(list) && list.indexOf(clip.file) >= 0;
}
function outfitSceneFile(clip) {
  if (!hasOutfitScene(clip)) return clip.file;
  const variant = clip.file.replace(/\.mp4$/, `_${outfitSceneTag()}.mp4`);
  return outfitSceneFailed.has(`media/${variant}`) ? clip.file : variant;
}
function outfitScenePoster(clip) {
  if (!clip.poster) return '';
  if (!hasOutfitScene(clip)) return clip.poster;
  const variant = clip.file.replace(/\.mp4$/, `_${outfitSceneTag()}.mp4`);
  if (outfitSceneFailed.has(`media/${variant}`)) return clip.poster;
  return clip.poster.replace(/(-poster\.jpg)(\?.*)?$/, `_${outfitSceneTag()}$1$2`);
}
function loadOutfitSceneManifest() {
  if (outfitSceneManifestAsked) return;
  outfitSceneManifestAsked = true;
  if (typeof fetch !== 'function') return;
  fetch(OUTFIT_SCENE_MANIFEST, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j || !j.outfits || typeof j.outfits !== 'object') return;
      outfitSceneOutfits = j.outfits;
      // 매니페스트가 늦게 왔고 지금 재생 중인 클립에 옷 버전이 있으면 바로 그 버전으로 바꿔 재생한다
      if (currentClip && hasOutfitScene(currentClip)) setVideo(currentClip, currentClipNativeLoop);
    })
    .catch(() => {});
}

/* ───── 장면 전환 깜빡임 방지: 직전 프레임을 캔버스에 잠깐 붙잡아 덮는다 ─────
   · setVideo 가 src 를 바꾸기 전에 지금 #bgVideo 에 그려진 프레임을 #freezeCanvas(스테이지 커버)로 복사해 보여 준다.
   · 새 클립이 실제로 재생을 시작(playing)하면 다음 프레임(requestAnimationFrame)에 캔버스를 숨긴다.
   · 1.5초 안전 타이머로 어떤 경우에도 캔버스가 화면에 남지 않는다. */
let freezeToken = 0;
let freezeHideTimer = 0;
function hideFreezeFrame() {
  freezeToken += 1;
  if (freezeHideTimer) { clearTimeout(freezeHideTimer); freezeHideTimer = 0; }
  if (freezeCanvas && !freezeCanvas.hidden) freezeCanvas.hidden = true;
}
function freezeCurrentFrame() {
  if (!freezeCanvas) return;
  try {
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (freezeCanvas.width !== w) freezeCanvas.width = w;
    if (freezeCanvas.height !== h) freezeCanvas.height = h;
    const ctx = freezeCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);
    freezeCanvas.hidden = false;
    freezeToken += 1;
    const token = freezeToken;
    if (freezeHideTimer) clearTimeout(freezeHideTimer);
    freezeHideTimer = setTimeout(() => { if (freezeToken === token) hideFreezeFrame(); }, 1500);
  } catch (err) {
    // 프레임을 복사할 수 없으면(준비 안 됨·보안 제약 등) 캔버스를 쓰지 않고 원래대로 전환한다
    try { freezeCanvas.hidden = true; } catch (e) { /* noop */ }
  }
}

function setVideo(clip, nativeLoop) {
  // 영상은 원래 클린 클립(media/*.mp4) 그대로 — v3로 새로 그린 장면은 쓰지 않는다
  currentClip = clip;
  currentClipNativeLoop = !!nativeLoop;
  const src = `media/${outfitSceneFile(clip)}${clip.v ? `?v=${clip.v}` : ''}`;     // 옷별 장면 세트가 있으면 media/NN_…_<옷이름>.mp4, 바뀐 영상은 ?v= 캐시 버스터
  currentClipKey = clip.file.replace(/\.mp4$/, '');
  try { video.classList.remove('is-idol-bounce'); } catch (err) { /* noop */ }
  // 고민 루프(03t)는 첫 프레임과 같은 포스터를 붙여, src 교체 중 잠깐의 빈 화면(로딩)도 같은 그림으로 덮는다
  // (옷별 세트가 있으면 포스터도 NN_…_<옷이름>-poster.jpg 로 맞춘다)
  const poster = outfitScenePoster(clip);
  if (poster) video.setAttribute('poster', poster); else video.removeAttribute('poster');
  if (currentSrc === src) {
    video.loop = !!nativeLoop;
    try { video.currentTime = clip.startAt || 0; } catch (err) { /* noop */ }
    ensurePlaying();
    return;
  }
  currentSrc = src;
  try { video.pause(); } catch (err) { /* noop */ }
  freezeCurrentFrame();       // src 를 바꾸기 전 직전 프레임을 캔버스에 덮어 빈 화면(깜빡임)을 막는다
  video.loop = !!nativeLoop;
  video.src = src;
  video.load();
  if (clip.startAt) {
    const onMeta = () => {
      video.removeEventListener('loadedmetadata', onMeta);
      if (currentSrc !== src) return;
      try { video.currentTime = clip.startAt; } catch (err) { /* noop */ }
      ensurePlaying();
    };
    video.addEventListener('loadedmetadata', onMeta);
  }
  ensurePlaying();
}

video.addEventListener('ended', () => player.handleEnded());
/* 새 클립이 실제 재생을 시작하면 그 다음 프레임에 깜빡임 방지 캔버스를 숨긴다 (안전 타이머 1.5초는 freezeCurrentFrame 쪽) */
video.addEventListener('playing', () => {
  if (!freezeCanvas || freezeCanvas.hidden) return;
  const token = freezeToken;
  requestAnimationFrame(() => { if (freezeToken === token) hideFreezeFrame(); });
});
/* 아침 방송(01u) 자동 넘김용 — 영상 시각(timeupdate)과 끝(ended)을 말풍선 줄·메뉴에 반영한다 */
video.addEventListener('timeupdate', () => { if (broadcastSync.active) broadcastSyncTick(); });
video.addEventListener('ended', () => { if (broadcastSync.active) broadcastFinishToMenu(); });
video.addEventListener('error', () => {
  const attr = video.getAttribute('src');
  if (!attr) return;
  const attrFile = attr.split('?')[0];       // ?v= 캐시 버스터를 뺀 파일 경로(01u·03t 처럼 v 가 있는 클립도 폴백 판정)
  // 옷별 장면(_<옷이름>.mp4)을 불러오지 못하면 토스트 없이 원래 클립으로 조용히 폴백한다
  if (currentClip && attrFile === `media/${outfitSceneFile(currentClip)}` && attrFile !== `media/${currentClip.file}`) {
    outfitSceneFailed.add(attrFile);
    setVideo(currentClip, currentClipNativeLoop);
    return;
  }
  showToast(`영상을 불러오지 못했어요: ${attr}`);
});
video.addEventListener('loadeddata', () => { tapPromptShown = false; tapPlay.hidden = true; });
tapPlay.addEventListener('click', ensurePlaying);

/* ─────────────────────────── 장면 · 오버레이 ─────────────────────────── */

function sceneKey() {
  if (ui.tab === 'main') return `main-${ui.mainPhase}`;
  if (ui.tab === 'home') return `home-${ui.homePhase}`;
  if (ui.tab === 'exercise') return `ex-${ui.exPhase}`;
  return `study-${ui.studyPhase}`;
}

/* 2026-12-28: 상단 '영상만' 버튼 제거로 renderOverlayToggle 없음 — 오버레이 토글은 항상 켜짐(state.settings.overlays = true) */

/* ───────── 나뭇잎 탭 이름 렌더링 + 연필 편집 (2026-12-28) ─────────
   · 탭 이름은 state.tabLabels 에 저장(localStorage)되고 새로고침 뒤에도 유지된다.
   · 탭 버튼 글자·aria-label 과 [data-tab-name] 이 붙은 카드 문구가 함께 바뀐다.
   · 말풍선·토스트 등 JS 문구는 tabLabel(tab) 을 불러 쓴다. */
function fitTabTitle(el) {
  el.style.fontSize = '';
  const tab = el.closest('.tab');
  if (!tab || !tab.clientWidth) return;
  const avail = tab.clientWidth - 8;
  let fs = parseFloat(getComputedStyle(el).fontSize) || 13.5;
  let guard = 0;
  while (el.getBoundingClientRect().width > avail && fs > 8 && guard++ < 24) {
    fs -= 0.5;
    el.style.fontSize = `${fs}px`;
  }
}
function renderTabLabels() {
  $$('.tab').forEach((b) => {
    const label = tabLabel(b.dataset.tab);
    const title = b.querySelector('.tab-title');
    if (title) { title.textContent = label; fitTabTitle(title); }
    b.setAttribute('aria-label', label);
  });
  $$('[data-tab-name]').forEach((el) => { el.textContent = tabLabel(el.dataset.tabName); });
  const homeSwitch = $('#homeSceneSwitch');
  if (homeSwitch) homeSwitch.setAttribute('aria-label', `${tabLabel('home')} 장면 바로가기`);
  const exHot = HOT_EL['riku-ex'];
  if (exHot) exHot.setAttribute('aria-label', `리쿠 — ${tabLabel('exercise')} 질문`);
  if (exChk) exChk.setAttribute('aria-label', `오늘 ${tabLabel('exercise')} 완료`);
}

function tabInputEls() { return tabEditFields ? $$('.tab-name-input', tabEditFields) : []; }
function setTabEditUI(on) {
  if (tabsNav) tabsNav.classList.toggle('is-editing', on);
  if (!tabEditBtn) return;
  tabEditBtn.classList.toggle('is-save', on);
  tabEditBtn.setAttribute('aria-label', on ? '수정 저장하기' : '탭 이름 수정');
  tabEditBtn.title = on ? '수정 저장하기' : '탭 이름 수정';
  const pencil = tabEditBtn.querySelector('.ico-pencil');
  const saveLbl = tabEditBtn.querySelector('.tab-edit-save');
  if (pencil) pencil.hidden = on;
  if (saveLbl) saveLbl.hidden = !on;
  if (tabEditFields) tabEditFields.hidden = !on;
}
function startTabEdit() {
  if (ui.tabEditing) return;
  ui.tabEditing = true;
  ui.tabLabelsBackup = { ...state.tabLabels };
  tabInputEls().forEach((inp) => { inp.value = tabLabel(inp.dataset.tabInput); });
  setTabEditUI(true);
  setTimeout(() => {
    try { const f = tabInputEls()[0]; if (f) { f.focus(); f.select(); } } catch (err) { /* noop */ }
  }, 60);
}
function endTabEditUI() {
  ui.tabEditing = false;
  ui.tabLabelsBackup = null;
  setTabEditUI(false);
}
function cancelTabEdit() {
  if (!ui.tabEditing) return;
  endTabEditUI();
  renderTabLabels();
}
/* 현재 말풍선이 탭 이름을 부르는 줄(함수 text)이면 저장 직후 바로 바꿔 보여 준다 */
function refreshBubbleText() {
  if (bubbleEl.hidden || !bub.lines.length) return;
  const line = bub.lines[bub.idx];
  if (!line || typeof line.text !== 'function') return;
  const txt = String(line.text());
  if (txt === bub.full) return;
  clearTimeout(bub.timer);
  bub.typing = false;
  bub.full = txt;
  fitBubble();
  bubbleInner.textContent = bub.full;
  bubbleEl.classList.add('has-next');
}
function commitTabEdit() {
  if (!ui.tabEditing) return;
  const backup = ui.tabLabelsBackup || { ...state.tabLabels };
  const next = {};
  tabInputEls().forEach((inp) => {
    const k = inp.dataset.tabInput;
    const v = String(inp.value || '').replace(/\s+/g, ' ').trim().slice(0, TAB_LABEL_MAX);
    next[k] = v || backup[k] || TAB_DEFAULT_LABELS[k];
  });
  TABS.forEach((k) => { if (!next[k]) next[k] = backup[k] || TAB_DEFAULT_LABELS[k]; });
  state.tabLabels = next;
  endTabEditUI();
  saveState();
  renderTabLabels();
  renderExercise();
  renderStudy();
  refreshBubbleText();
  showToast('탭 이름을 저장했어요');
}
if (tabEditBtn) {
  tabEditBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (ui.tabEditing) { commitTabEdit(); return; }
    openDialog(tabEditConfirm);
  });
}
if (tabEditNo) tabEditNo.addEventListener('click', () => closeDialog(tabEditConfirm));
if (tabEditYes) {
  tabEditYes.addEventListener('click', () => {
    closeDialog(tabEditConfirm);
    startTabEdit();
  });
}
if (tabEditConfirm) {
  tabEditConfirm.addEventListener('click', (e) => { if (e.target === tabEditConfirm) closeDialog(tabEditConfirm); });
}
if (tabEditFields) {
  tabEditFields.addEventListener('keydown', (e) => {
    if (!ui.tabEditing) return;
    if (e.key === 'Enter') { e.preventDefault(); commitTabEdit(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelTabEdit(); }
  });
}

/* ───────── 하단 영역 접기/펼치기 (2D 코코아 브라운 별 토글 버튼) ───────── */
function applyPanelsCollapsed(opts = {}) {
  const collapsed = !!ui.panelsCollapsed;
  if (panelsEl) panelsEl.hidden = collapsed;
  if (panelsToggle) {
    panelsToggle.classList.toggle('is-collapsed', collapsed);
    panelsToggle.setAttribute('aria-expanded', String(!collapsed));
    panelsToggle.setAttribute('aria-label', collapsed ? '하단 영역 펼치기' : '하단 영역 접기');
    panelsToggle.title = collapsed ? '하단 영역 펼치기' : '하단 영역 접기';
    if (opts.wiggle) {
      panelsToggle.classList.remove('is-wiggle');
      void panelsToggle.offsetWidth;
      panelsToggle.classList.add('is-wiggle');
      setTimeout(() => panelsToggle.classList.remove('is-wiggle'), 360);
    }
  }
  if (panelsEl && !collapsed && opts.wiggle) {
    panelsEl.classList.remove('is-unfold');
    void panelsEl.offsetWidth;
    panelsEl.classList.add('is-unfold');
    setTimeout(() => panelsEl.classList.remove('is-unfold'), 300);
  }
}
if (panelsToggle) {
  panelsToggle.addEventListener('click', () => {
    ui.panelsCollapsed = !ui.panelsCollapsed;
    state.settings.panelsCollapsed = ui.panelsCollapsed;
    saveState();
    applyPanelsCollapsed({ wiggle: true });
  });
}
function renderSceneButtons() {
  $$('[data-home-go]').forEach((btn) => {
    const go = btn.dataset.homeGo;
    /* 2026-12-28 프리뷰: 일반 모드에서는 옷장 버튼이 'Closet' 하나로 (바로 드레스룸). 편집자 모드에서는 기존 '옷장' */
    if (go === 'wardrobe' && btn.dataset.closet === '1') {
      const label = isEditorMode() ? '옷장' : 'Closet';
      if (btn.textContent !== label) btn.textContent = label;
      btn.setAttribute('aria-label', isEditorMode() ? '옷장 장면으로 이동' : 'Closet — 옷장 드레스룸 열기');
    }
    let active = false;
    if (ui.tab === 'home') {
      if (go === 'house') active = ['house', 'mailbox'].includes(ui.homePhase);
      else if (go === 'interior') active = ['interior', 'enter', 'exit'].includes(ui.homePhase);
      else if (go === 'wardrobe') active = ui.homePhase.indexOf('wardrobe') === 0;
    }
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applyOverlays() {
  const key = sceneKey();
  stage.dataset.scene = key;
  stage.dataset.tab = ui.tab;
  const on = !!state.settings.overlays;
  chrome.hidden = !on;

  const hot = new Set(on && !board.open && !ui.celebrating ? (SCENE_HOTSPOTS[key] || []) : []);
  Object.keys(HOT_EL).forEach((k) => { HOT_EL[k].hidden = !hot.has(k); });

  /* 운동 "예!" 버튼은 말풍선 질문이 떠 있을 때만(말풍선 안에) 보임 */
  exYesBtn.hidden = !(on && ui.tab === 'exercise' && bub.inlineBtn && !board.open && !ui.celebrating);

  /* 아침 방송 중에만 보이는 초록 건너뛰기 버튼 */
  skipBtn.hidden = !(on && ui.tab === 'main' && ui.mainPhase === 'broadcast' && !board.open && !ui.celebrating);

  /* 홈 집 안: 바닥 빈 곳 터치 이동용 투명 레이어 (소품 핫스팟보다 아래) */
  if (interiorTap) interiorTap.hidden = true;   // 원본 클립 우선: v3 배경이 원본과 달라 집 안 터치 이동은 쓰지 않음

  mainMenu.hidden = !(on && ui.tab === 'main' && ui.mainPhase === 'menu' && ui.menuVisible && !board.open && !ui.celebrating);
  if (mainMenu.hidden && ui.menuEditing) endMenuEdit(true);
  renderMenuLabels();
  mmToday.textContent = `${todayEventsAll().length}개`;
  mmTodos.textContent = remainingTodos() > 0 ? `${remainingTodos()}개 남음` : '모두 완료!';
  mmWeek.textContent = `${weekEventsAll().length}개`;

  refreshBubbleVisibility();
  renderMailBadge();
  renderWardrobe();
  renderSceneButtons();
}

/* 우체통 위 파란 메일 아이콘 + 남은 할 일 개수 배지 (개수가 바꿜 때마다 즉시 반영) */
function renderMailBadge() {
  const on = !!state.settings.overlays;
  const remain = remainingTodos();
  mailCount.textContent = String(remain);
  const show = on && ui.tab === 'home' && ui.homePhase === 'house' && !board.open && !ui.celebrating && remain > 0;
  mailBadge.hidden = !show;
  if (boardMailPillText) boardMailPillText.textContent = `남은 할 일 ${remain}개`;
}

/* ─────────────────────────── 탭 전환 (동물의 숲풍 아이리스 원 전환) ─────────────────────────── */

/* 검은 원(아이리스) 닫힘(300ms) → 완전히 덮인 채 짧은 홀드(80ms) + 가운데 동작(fn) → 열림(320ms). 총 700ms. 탭 전환·집 입장/퇴장 공통
   - 원본 녹화(work/iris-src/orig-iris.mp4)는 닫힘 ~0.55s·홀드 ~0.23s·열림 0.6s 이상으로 너무 느리고,
     이전 0.19s/0.21s(총 0.4s)는 급작스러워서 그 사이의 부드러운 속도로 조정. easing은 대칭 ease-in-out.
   - 애니메이션하는 속성은 width%(140%↔0%): 원소 박스가 가운데 투명 원, 바깥 검은 box-shadow가 마스크다.
     transform: scale()을 쓰면 box-shadow 두께까지 함께 줄어들어 원이 작을 때(scale<~0.08) 화면 모서리가 다시 열리고
     완전히 닫힌 상태(width 0%)에서는 화면이 전혀 덮이지 않으므로 width%를 쓴다. */
const IRIS_OPEN_WIDTH = '140%';
const IRIS_CLOSE_MS = 300;
const IRIS_HOLD_MS = 80;
const IRIS_OPEN_MS = 320;
const IRIS_EASE = 'cubic-bezier(0.45, 0, 0.55, 1)';
function runWithIris(fn) {
  if (ui.irisBusy) return;
  if (!irisEl || !irisEl.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { fn(); return; }
  ui.irisBusy = true;
  irisEl.style.transition = 'none';
  irisEl.style.width = IRIS_OPEN_WIDTH;
  irisEl.hidden = false;
  // 1) 닫힘: 가운데 투명 원이 줄어들며 바깥 box-shadow(검은색)가 가장자리부터 화면을 덮음
  const close = irisEl.animate([
    { width: IRIS_OPEN_WIDTH, offset: 0, easing: IRIS_EASE },
    { width: '0%', offset: 1 },
  ], { duration: IRIS_CLOSE_MS, fill: 'forwards' });
  close.id = 'iris-close';
  close.onfinish = () => {
    // 2) 완전히 검게 덮인 상태(fill: forwards = width 0%)에서 장면 전환
    fn();
    // 3) 짧은 홀드(새 장면이 그려질 시간) 뒤 열림
    setTimeout(() => {
      const open = irisEl.animate([
        { width: '0%', offset: 0, easing: IRIS_EASE },
        { width: IRIS_OPEN_WIDTH, offset: 1 },
      ], { duration: IRIS_OPEN_MS, fill: 'forwards' });
      open.id = 'iris-open';
      open.onfinish = () => {
        try { close.cancel(); open.cancel(); } catch (err) { /* noop */ }
        irisEl.style.width = IRIS_OPEN_WIDTH;
        irisEl.hidden = true;
        ui.irisBusy = false;
      };
    }, IRIS_HOLD_MS);
  };
}

function setTab(tab) {
  if (!TABS.includes(tab)) return;
  if (ui.irisBusy) return;
  if (ui.tabEditing) return;      // 탭 이름 편집 중에는 탭이 바뀌지 않는다 (수정 저장하기 / Esc 로 먼저 끝낸다)
  const applyTab = () => {
    if (board.open) closeBoard({ silent: true });
    ui.celebrating = false;
    ui.dressroom = false;
    ui.dressroomSel = null;
    ui.drOverride = null;
    ui.tab = tab;
    $$('.tab').forEach((b) => {
      const on = b.dataset.tab === tab;
      const was = b.classList.contains('is-active');
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
      b.classList.remove('is-pop');
      if (on && !was) {
        void b.offsetWidth;
        b.classList.add('is-pop');
        setTimeout(() => b.classList.remove('is-pop'), 240);
      }
    });
    $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== tab; });

    if (tab === 'main') enterMainTab();
    else if (tab === 'home') enterHomeTab();
    else if (tab === 'exercise') enterExerciseTab();
    else enterStudyTab();
    renderHowto();                      // ★ how to — 현재 탭의 사용법 문구로 바꿈
    if (replayOpeningPending) {         // 로고 탭 → 아이리스가 닫힌 순간 오프닝 다시 재생
      replayOpeningPending = false;
      startOpening();
    }
  };
  if (tab === ui.tab) { applyTab(); return; }
  runWithIris(applyTab);
}

/* ───────── 메인 탭 ───────── */

function startBroadcastChain() {
  // ① 좋은 아침 → ② 일정 안내 → ③ 남은 할 일 N개 → ④ 마무리(박수 구간) → 26.85s 에 고민 루프+브리핑 메뉴
  // 말풍선을 가만히 둬도 01u 영상 박자에 맞춰 자동으로 넘어간다(탭하면 이전처럼 즉시 넘어감).
  stopBroadcastSync();
  showBubble(getBroadcastLines(), { sticky: false, onEnd: openBriefingMenu });
  startBroadcastSync();
}

/* ── 아침 방송 자동 넘김 · 영상 싱크(01u) ──
   · 말하기·리액션(0~18.50s): ① 인사 0s~ → ② 일정 6.00s~ → ③ 할 일 12.20s~ → ④ 마무리 18.50s~(박수 시작)
   · ④줄은 박수 시작(18.50s)에 뜨고, 26.85s(일어나 메뉴 쪽을 가리키는 자세)에 저절로 openBriefingMenu()
     → 배경이 4초 고민 루프(03t, loop)로 이어지며 브리핑 메뉴가 열린다
     (26.85s 의 포인팅 자세가 루프 첫 프레임과 같아 자세가 튀지 않는다 — ④줄 표시 약 8.35초).
   · 평소에는 bgVideo.currentTime 을 기준으로 넘긴다(rAF + timeupdate 이벤트로 감시).
     영상이 흐르지 않을 때(자동재생 차단 등)는 체인 시작 시각 기준 예비 타이머가 넘긴다.
   · 말풍선을 탭하면 타이핑 완성·다음 줄·메뉴 열기로 즉시 동작하고, 초록 건너뛰기는 openBriefingMenu().
   · 탭 전환·건너뛰기·게시판/메뉴 열기 등 말풍선이 바뀌거나 사라지면 stopBroadcastSync() 로 정리한다. */
const broadcastSync = {
  active: false,
  startedAt: 0,   // 체인 시작 시각(performance.now) — 영상이 흐르지 않을 때 예비 기준
  timer: 0,       // 다음 줄 넘김(또는 메뉴) 예비 타이머
  raf: 0,         // 영상 시각을 매 프레임 감시
};

function broadcastTargetLine(t) {
  if (t >= BROADCAST_CLAP_AT) return 3;
  if (t >= BROADCAST_LINE_3_AT) return 2;
  if (t >= BROADCAST_LINE_2_AT) return 1;
  return 0;
}

/* idx 줄이 끝나고 다음 줄(마지막 줄이면 고민 루프 + 메뉴)로 넘어갈 영상 시각(초) */
function broadcastNextBoundary(idx) {
  if (idx <= 0) return BROADCAST_LINE_2_AT;
  if (idx === 1) return BROADCAST_LINE_3_AT;
  if (idx === 2) return BROADCAST_CLAP_AT;
  return Math.min(BROADCAST_MENU_AT, (video && isFinite(video.duration) && video.duration > 0) ? video.duration : BROADCAST_END_AT);
}

function broadcastVideoPlayingUnified() {
  return !!(currentClip && currentClip.file === BROADCAST_UNIFIED_FILE && video && !video.paused && !video.ended);
}

function startBroadcastSync() {
  stopBroadcastSync();
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast') return;
  broadcastSync.active = true;
  broadcastSync.startedAt = performance.now();
  armBroadcastTimer();
  broadcastSync.raf = requestAnimationFrame(broadcastSyncFrame);
  broadcastSyncTick();
}

function stopBroadcastSync() {
  broadcastSync.active = false;
  clearTimeout(broadcastSync.timer); broadcastSync.timer = 0;
  if (broadcastSync.raf) { cancelAnimationFrame(broadcastSync.raf); broadcastSync.raf = 0; }
}

/* 줄이 바뀔 때마다(typeLine → line.onEnter, 자동·탭 모두) 다음 경계에 맞춰 예비 타이머를 다시 잡는다 */
function broadcastLineEntered(idx) {
  if (!broadcastSync.active) return;
  armBroadcastTimer();
}

function armBroadcastTimer() {
  clearTimeout(broadcastSync.timer); broadcastSync.timer = 0;
  if (!broadcastSync.active) return;
  const i = bub.idx;
  let waitMs;
  if (broadcastVideoPlayingUnified()) {
    const rem = Math.max(0, broadcastNextBoundary(i) - video.currentTime) * 1000 / (video.playbackRate || 1);
    waitMs = rem + BROADCAST_SYNC_MARGIN_MS;
  } else {
    // 영상이 흐르지 않을 때: 체인 시작 시각 기준 누적 일정(5.80 → 11.70 → 17.65 → 25.29초)
    const elapsed = performance.now() - broadcastSync.startedAt;
    const deadline = BROADCAST_LINE_END_MS[i] != null ? BROADCAST_LINE_END_MS[i] : BROADCAST_LINE_END_MS[3];
    waitMs = Math.max(BROADCAST_FALLBACK_MIN_MS, deadline - elapsed);
  }
  broadcastSync.timer = setTimeout(broadcastTimerFired, waitMs);
}

function broadcastTimerFired() {
  broadcastSync.timer = 0;
  if (!broadcastSync.active) return;
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast' || bubbleEl.hidden || !bub.lines.length) { stopBroadcastSync(); return; }
  if (currentClip && currentClip.file === BROADCAST_UNIFIED_FILE && video.ended) { broadcastFinishToMenu(); return; }
  if (broadcastVideoPlayingUnified()) {
    // 타이머를 잡은 뒤 영상이 멈췄다 다시 흐른 경우 등 — 아직 경계 전이면 남은 영상 시간으로 다시 잡는다
    if (video.currentTime < broadcastNextBoundary(bub.idx) - 0.02) { armBroadcastTimer(); return; }
  }
  broadcastAdvance();
}

/* 현재 줄을 끝내고 다음 줄로 — 마지막 줄이면 브리핑 메뉴 */
function broadcastAdvance() {
  if (!broadcastSync.active) return;
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast') { stopBroadcastSync(); return; }
  if (bub.idx >= bub.lines.length - 1) { broadcastFinishToMenu(); return; }
  if (bub.typing) finishTyping();
  nextLine();
}

/* 방송이 메뉴로 넘어갈 시각(26.85s)이거나 01u 가 끝났을 때(ended) — 03t 고민 루프로 넘기며 브리핑 메뉴가 열린다 */
function broadcastFinishToMenu() {
  if (!broadcastSync.active) return;
  stopBroadcastSync();
  openBriefingMenu();
}

function broadcastSyncFrame() {
  broadcastSync.raf = 0;
  if (!broadcastSync.active) return;
  broadcastSyncTick();
  if (broadcastSync.active) broadcastSync.raf = requestAnimationFrame(broadcastSyncFrame);
}

function broadcastSyncTick() {
  if (!broadcastSync.active) return;
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast' || bubbleEl.hidden || !bub.lines.length) { stopBroadcastSync(); return; }
  if (!currentClip || currentClip.file !== BROADCAST_UNIFIED_FILE || !video) return;
  if (video.ended) { broadcastFinishToMenu(); return; }
  if (video.paused) return;                       // 멈춰 있으면 예비 타이머가 넘긴다
  const t = video.currentTime;
  const target = broadcastTargetLine(t);
  if (target > bub.idx) {
    // 영상 시각이 경계를 넘었으면 그 줄로 맞춘다(한 번에 여러 줄을 건너뛰는 경우도 처리)
    let guard = 0;
    while (bub.idx < target && bub.idx < bub.lines.length - 1 && guard++ < 5) {
      if (bub.typing) finishTyping();
      nextLine();
    }
  }
  if (t >= BROADCAST_MENU_AT) broadcastFinishToMenu();   // 26.85s — 고민 루프(03t)로 넘기며 브리핑 메뉴 열기
}

/* 메인 주민센터 아침 방송: 통합 클립(01u: 말하기→박수→일어나 포인팅)을 한 번 재생(loop 없음).
   26.85s 에 03t 고민 루프로 넘어가며 브리핑 메뉴가 열린다 — 방송 중 <video src> 교체 없음.
   말풍선 ④줄을 탭하거나 초록 건너뛰기 버튼을 누르면 곧바로 openBriefingMenu(). */
function playMainBroadcastOnce() {
  player.play(['01u'], { loop: false });
}

function enterMainTab() {
  if (!ui.mainStarted) {
    ui.mainStarted = true;
    ui.mainPhase = 'broadcast';
    ui.menuVisible = false;
    applyOverlays();
    playMainBroadcastOnce();
    startBroadcastChain();
    return;
  }
  goBroadcast();
}

function goBroadcast() {
  ui.mainPhase = 'broadcast';
  ui.menuVisible = false;
  applyOverlays();
  playMainBroadcastOnce();
  startBroadcastChain();
}

/* 방송 말풍선 마지막 줄 · 초록 건너뛰기 버튼 · 방송 끝 구간(26.85s) → 고민 루프(03t) + 브리핑 메뉴 (별도 드롭다운 없음)
   · 배경은 4초 고민 루프(03t)를 loop:true 로 반복 재생한다. 자동 전환일 때는 01u 의 26.85s 포인팅 자세가
     루프 첫 프레임과 이어지고, 건너뛰기·말풍선 탭으로 바로 열 때도 같은 루프가 바로 돈다.
   · 메뉴는 루프의 첫 프레임이 준비되면(loadeddata/playing) 보여 주고, 로드가 늦어도 1.5초 뒤에는 보여 준다. */
let menuRevealTimer = 0;
let menuRevealCleanup = null;
function revealMenuWhenLoopReady(revealMenu) {
  if (menuRevealTimer) { clearTimeout(menuRevealTimer); menuRevealTimer = 0; }
  if (menuRevealCleanup) { menuRevealCleanup(); menuRevealCleanup = null; }
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    if (menuRevealTimer) { clearTimeout(menuRevealTimer); menuRevealTimer = 0; }
    if (menuRevealCleanup) { menuRevealCleanup(); menuRevealCleanup = null; }
    revealMenu();
  };
  const evs = ['loadeddata', 'playing'];
  evs.forEach((e) => video.addEventListener(e, fire));
  menuRevealCleanup = () => evs.forEach((e) => video.removeEventListener(e, fire));
  menuRevealTimer = setTimeout(fire, 1500);
}

function openBriefingMenu() {
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast') return;
  hideBubble();
  ui.mainPhase = 'menu';
  ui.menuVisible = false;
  applyOverlays();
  const revealMenu = () => {
    if (ui.tab !== 'main' || ui.mainPhase !== 'menu') return;
    ui.menuVisible = true;
    applyOverlays();
  };
  revealMenuWhenLoopReady(revealMenu);
  player.play(['03t'], { loop: true });        // 4초 고민 루프를 끊김 없이 반복 재생
}

/* 메뉴 항목 탭 → 05 없이 바로 브리핑 게시판 (”잠깐만~” 말풍선 없음, 2026-12-23)
   배경은 고민 루프(03t, 기본 복·민트 모두 포함)를 끊지 않고 그대로 반복 재생한다. */
function openBriefing(tabKey) {
  ui.mainPhase = 'panel';
  ui.menuVisible = false;
  hideBubble();
  applyOverlays();
  openBoard('briefing', tabKey);
}

/* ───────── 브리핑 메뉴 글자 편집(연필 버튼) ─────────
   왼쪽 위 연필을 누르면 세 버튼 제목(b)이 그 자리에서 contenteditable 로 바뀌고 연필은 체크(완료)로 바뀜.
   완료(체크·Enter) → 정리된 글자를 state.menuLabels에 저장(localStorage) / Escape → 직전 값 복원.
   긴 글자는 말줄임 대신 글자 크기를 단계적으로 줄여 버튼 안에 전체가 보이게 한다. */
function fitMenuLabel(el) {
  el.style.fontSize = '';
  if (!mainMenu || mainMenu.hidden) return;
  const cs = getComputedStyle(el);
  const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  if (!(avail > 0)) return;
  // 제목 b에 scale(0.9)가 걸려 있어 Range 폭은 시각 폭(0.9배)으로 나온다 → 배율을 나눠 실제 글자 폭으로 비교
  const sx = (() => { const tf = cs.transform; if (!tf || tf === 'none') return 1; const m = tf.match(/matrix\(([^)]+)\)/); if (!m) return 1; const a = parseFloat(m[1].split(',')[0]); return a > 0 ? a : 1; })();
  const textWidth = () => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width / sx; };
  let fs = parseFloat(cs.fontSize) || 12.5;
  let guard = 0;
  while (textWidth() > avail && fs > 7.5 && guard < 30) { fs -= 0.5; el.style.fontSize = `${fs}px`; guard++; }
}
function menuLabelEls() { return $$('.main-menu .menu-btn b'); }
function renderMenuLabels() {
  menuLabelEls().forEach((el, i) => {
    if (!ui.menuEditing) el.textContent = (state.menuLabels && state.menuLabels[i]) || MENU_DEFAULT_LABELS[i];
    fitMenuLabel(el);
  });
}
function setMenuEditUI(on) {
  mainMenu.classList.toggle('is-editing', on);
  if (menuEditBtn) {
    menuEditBtn.setAttribute('aria-label', on ? '메뉴 글자 편집 완료' : '메뉴 글자 편집');
    menuEditBtn.setAttribute('aria-pressed', String(on));
  }
}
function startMenuEdit() {
  if (!isEditorMode()) return;        // 연필 편집은 편집자 모드에서만
  if (ui.menuEditing) return;
  ui.menuEditing = true;
  ui.menuLabelsBackup = (state.menuLabels || MENU_DEFAULT_LABELS).slice();
  setMenuEditUI(true);
  menuLabelEls().forEach((el, i) => {
    el.textContent = (state.menuLabels && state.menuLabels[i]) || MENU_DEFAULT_LABELS[i];
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('role', 'textbox');
    el.setAttribute('aria-label', `메뉴 ${i + 1} 글자`);
  });
}
function endMenuEdit(commit) {
  if (!ui.menuEditing) return;
  const els = menuLabelEls();
  const backup = ui.menuLabelsBackup || MENU_DEFAULT_LABELS.slice();
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  const next = els.map((el, i) => {
    const v = commit ? clean(el.textContent) : '';
    return v || backup[i] || MENU_DEFAULT_LABELS[i];
  });
  els.forEach((el, i) => {
    el.removeAttribute('contenteditable');
    el.removeAttribute('spellcheck');
    el.removeAttribute('role');
    el.removeAttribute('aria-label');
    try { el.blur(); } catch (err) { /* noop */ }
    el.textContent = next[i];
  });
  ui.menuEditing = false;
  ui.menuLabelsBackup = null;
  setMenuEditUI(false);
  if (commit) {
    const changed = next.some((v, i) => v !== ((state.menuLabels && state.menuLabels[i]) || MENU_DEFAULT_LABELS[i]));
    state.menuLabels = next;
    saveState();
    if (changed) showToast('메뉴 글자를 저장했어요');
  }
  renderMenuLabels();
}
if (menuEditBtn) {
  menuEditBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isEditorMode()) return;
    if (ui.menuEditing) endMenuEdit(true);
    else startMenuEdit();
  });
}
/* 편집자 모드 UI 동기화 — body.is-editor 클래스, 연필 편집 버튼·해제 버튼 표시 여부 */
function syncEditorUI() {
  document.body.classList.toggle('is-editor', editorOn);
  if (menuEditBtn) {
    menuEditBtn.hidden = !editorOn;
    if (!editorOn) setMenuEditUI(false);
  }
  if (editorOffBtn) editorOffBtn.hidden = !editorOn;
  // 상단 오른쪽 버튼 줄은 이제 '편집자 모드 해제' 하나뿐 — 편집자 모드가 아니면 줄 자체를 숨겨 빈칸을 남기지 않는다
  if (topActionsEl) topActionsEl.hidden = !editorOn;
  if (!editorOn) stripEditParam();    // ?edit=0 이나 해제 뒤에는 일반 링크로 정리
}
function setEditorMode(on) {
  editorOn = !!on;
  try {
    if (editorOn) localStorage.setItem(EDITOR_KEY, '1');
    else localStorage.removeItem(EDITOR_KEY);
  } catch (err) { /* noop */ }
  if (!editorOn) {
    stripEditParam();
    if (ui.menuEditing) endMenuEdit(false);
    // 2026-12-28 수정: 편집자 모드에서 가쿠란 등 준비 중인 옷을 입고 있었다면, 일반 모드로 돌아오는 순간 기본 복으로 되돌린다
    // (일반 모드에서는 완성된 옷 기본 복·민트 후드만 입는다)
    const wasLocked = !canWearOutfit(state.outfit);
    if (wasLocked) { state.outfit = 'default'; saveState(); }
    // 드레스룸이 편집자 모드에서 막 갈아입은 상태(wardrobe-done)였다면 배포 모드의 기본 대기 상태로 돌려 둔다
    if (ui.homePhase === 'wardrobe-done' || wasLocked) { ui.homePhase = 'wardrobe-preview'; ui.wardrobeSel = state.outfit; ui.dressroomSel = null; }
  }
  syncEditorUI();
  applyOverlays();
}
if (editorOffBtn) {
  editorOffBtn.addEventListener('click', () => {
    if (!isEditorMode()) return;
    setEditorMode(false);
    showToast('편집자 모드를 해제했어요 — 일반 배포 모드로 보여요');
  });
}
mainMenu.addEventListener('keydown', (e) => {
  if (!ui.menuEditing) return;
  const b = e.target && e.target.closest ? e.target.closest('.menu-btn b') : null;
  if (!b) return;
  if (e.key === 'Enter') { e.preventDefault(); endMenuEdit(true); }
  else if (e.key === 'Escape') { e.preventDefault(); endMenuEdit(false); }
});
mainMenu.addEventListener('beforeinput', (e) => {
  if (!ui.menuEditing) return;
  // 한 줄 제목이므로 줄바꿈 입력은 막는다 (Enter는 keydown에서 확정 처리)
  if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') e.preventDefault();
});

/* ───────── 홈 탭 ───────── */

function enterHomeTab() {
  ui.homePhase = 'house';
  hideBubble();                      // 홈 첫 진입에는 말풍선 없음 — 핫스팟만
  applyOverlays();
  player.play(['r-wave', '06'], { loop: true });
}

function openMailboxBoard() {
  ui.homePhase = 'mailbox';
  hideBubble();
  applyOverlays();
  player.play(['07'], { loop: true });
  openBoard('mailbox', 'today');
}

function talkRikuHome() {
  // 집 앞 리쿠 반응: r-flower 클립은 내용이 옷장(18/19/20) 씬이라 쓰지 않고 집 앞 손 흔들기(r-wave)만 쓴다
  const r = 'r-wave';
  player.play([r, '06'], { loop: true });
  showBubble(getRikuHomeLines());    // 탭할 때마다 그 순간의 남은 할 일 개수로 말함
}

function enterHouse() {
  // 문 열고 들어가기(09→10): 탭 전환과 같은 검은 원 아이리스 닫힘 → 입장 → 열림
  runWithIris(() => {
    ui.homePhase = 'enter';
    applyOverlays();
    hideBubble();
    player.play(['09', '10'], {
      loop: true,
      onClip: (i, id) => {
        if (id === '10') {
          ui.homePhase = 'interior';
          resetRikuHome();
          applyOverlays();
          showBubble(getInteriorLines());
        }
      },
    });
  });
}

function goInterior() {
  ui.homePhase = 'interior';
  ui.drOverride = null;
  resetRikuHome();
  applyOverlays();
  player.play(['10'], { loop: true });
  showBubble(getInteriorLines());
}

/* 옷장 미리보기 배경 클립: 민트 후드는 20(민트 옷장 장면 클립), 기본 복·가쿠란은 18.
   (가쿠란 홈 배경 클립은 clean 클립에 없고, 드레스룸 안에서는 미리보기 정지 이미지(front-still.png)가 가쿠란을 보여 준다)
   ※ 드레스룸 갈아입기 전환(19 빙글 → 20 포즈)은 쓰지 않는다. 여기 20은 옷장 배경 전용이다. */
function previewClip() { return state.outfit === 'mint' ? '20' : '18'; }

function enterWardrobe() {
  ui.homePhase = 'wardrobe-preview';
  ui.wardrobeSel = state.outfit;
  ui.dressroom = false;
  ui.dressroomSel = null;
  ui.drOverride = null;
  applyOverlays();
  player.play([previewClip()], { loop: true });
  // 옷장 진입 장면은 그대로: 안내 문구 말풍선을 터치하면 드레스룸(IMG_4213)으로 들어간다
  showBubble(getWardrobeLines(), { sticky: true, onTap: openDressroom });
}

function exitHouse() {
  // 집에서 나오기(11→06): 탭 전환과 같은 검은 원 아이리스 닫힘 → 퇴장 → 열림
  runWithIris(() => {
    ui.homePhase = 'exit';
    applyOverlays();
    hideBubble();
    player.play(['11', '06'], {
      loop: true,
      onClip: (i, id) => {
        if (id === '06') {
          ui.homePhase = 'house';
          applyOverlays();
        }
      },
    });
  });
}

/* 옷 갈아입기: 그리드 아이콘을 누르면 opts.fromCard=true로 바로 호출(같은 옷이어도 즉시 그 옷 차림),
   하단 [갈아입기] 버튼은 고른 옷이 지금 옷과 다를 때만 바꾼다.
   전환 연출(19 빙글 → 20 완료 포즈 → 미세 바운스) 없이 — 드레스룸 가운데 캐릭터는 그 옷의 정지 이미지(front-still.png)로 즉시 바뀐다. */
function changeOutfit(opts = {}) {
  const target = ui.wardrobeSel;
  if (!target) return;
  if (!canWearOutfit(target)) { showToast(DEPLOY_NOTICE); return; }   // 일반 모드: 가쿠란 등 준비 중인 옷만 안내하고 바꾸지 않음
  if (!opts.fromCard && target === state.outfit) {
    const same = { mint: '이미 민트 후드를 입고 있어요!', gakuran: '이미 가쿠란을 입고 있어요!' };
    showToast(same[target] || '이미 기본 복을 입고 있어요!');
    return;
  }
  state.outfit = target;
  saveState();
  playSfx('shabang');                 // 옷 갈아입기 완료 — 샤방 효과음
  ui.homePhase = 'wardrobe-done';       // 갈아입기 완료 상태: [갈아입기]를 누르면 드레스룸을 닫고 옷장 장면으로
  // 드레스룸 뒤 배경(옷장 장면)도 새 옷에 맞는 미리보기 클립으로 — 19/20 전환 클립은 재생하지 않는다
  player.play([previewClip()], { loop: true });
  applyOverlays();                      // renderWardrobe → syncDressroomChar: 그 옷의 정면 정지 이미지(front-still.png)로 즉시 교체
  if (target === 'gakuran') {
    burst('confetti');
    showBubble([{ name: 'リク', text: '완료! 가쿠란으로 갈아입었어!' }], { burstPop: true });
    showToast('가쿠란으로 갈아입었어요');
  } else if (target === 'mint') {
    burst('confetti');
    showBubble([{ name: 'リク', text: '완료! 민트 후드로 갈아입었어! 정말 잘 어울려~ 🎉' }], { burstPop: true });
    showToast('민트 후드로 갈아입었어요');
  } else {
    showToast('기본 복으로 갈아입었어요');
  }
}

/* ───────────── 드레스룸 (옷장 — 참조 사진 IMG_4213) ───────────── */

/* 드레스룸 옷 그리드 — 실제로 입을 수 있는 옷(기본 복·민트 후드·가쿠란) 카드.
   썸네일 media/dressroom/{basic,mint,gakuran}.png: 세 옷 모두 같은 구도(상반신 얼굴 중심, 투명 PNG 176×176).
   2026-12-21 가쿠란만 따로 놓여 있던 평면 옷 부품 이미지를 riku-gakuran/front-still.png 머리 꼭대기~가슴 아래 크롭으로 다시 만듦.
   data-dr-item 번호는 기존 핸들러·테스트 호환용(0=민트 후드, 1=기본 복, 2=가쿠란). */
const DR_OUTFIT_CARDS = [
  { idx: 1, id: 'default', name: '기본 복', img: 'media/dressroom/basic.png' },
  { idx: 0, id: 'mint', name: '민트 후드', img: 'media/dressroom/mint.png' },
  { idx: 2, id: 'gakuran', name: '가쿠란', img: 'media/dressroom/gakuran.png' },
];
const DR_GRID_SLOTS_EACH = 15;   // 좌우 그리드 각 15칸(3열×5행) 유지 — 옷이 늘면 같은 그리드에 카드가 쌓이고 세로 스크롤된다
let drBuilt = false;
function drOutfitCardHTML(c) {
  return `<button type="button" class="dr-item dr-outfit" data-dr-item="${c.idx}" data-outfit="${c.id}" aria-label="${c.name}" aria-pressed="false">`
    + `<img class="dr-thumb" src="${c.img}" alt="" width="176" height="176" draggable="false">`
    + `<span class="dr-name">${c.name}</span></button>`;
}
function buildDressroom() {
  if (drBuilt) return;
  drBuilt = true;
  const empty = '<button type="button" class="dr-item dr-empty" hidden aria-hidden="true" tabindex="-1"></button>';
  const fill = (cards) => cards.map(drOutfitCardHTML).join('') + Array(Math.max(0, DR_GRID_SLOTS_EACH - cards.length)).fill(empty).join('');
  drGridLeft.innerHTML = fill(DR_OUTFIT_CARDS.filter((c) => c.id !== 'gakuran'));
  drGridRight.innerHTML = fill(DR_OUTFIT_CARDS.filter((c) => c.id === 'gakuran'));
}
function openDressroom() {
  if (ui.tab !== 'home' || ui.homePhase.indexOf('wardrobe') !== 0) return;
  ui.dressroom = true;
  ui.dressroomSel = null;
  ui.drOverride = null;
  hideBubble();
  buildDressroom();
  preloadDressroomStills();
  applyOverlays();
  renderWardrobe();
}
function closeDressroom() {
  ui.dressroom = false;
  ui.dressroomSel = null;
  ui.drOverride = null;
  if (ui.tab === 'home') goInterior();
}

/* ───────── 운동 탭 ───────── */

function enterExerciseTab() {
  renderExercise();
  const rec = exerciseRecord();
  if (rec && rec.done) {
    ui.exPhase = 'loop';
    applyOverlays();
    // 2026-12-21 도아 님 지시: 오늘 운동 완료가 체크된 동안에는 박수 리액션을 계속 반복한다(운동 영상 12 대신)
    player.play(['r-exercise'], { loop: true });
    showBubble([{ name: 'リク', text: () => `오늘 ${tabLabel('exercise')} 완료! 정말 멋져!` }]);
    return;
  }
  askExercise();
}

/* 질문 말풍선 “오늘 운동 끝나셨나요?” 안 오른쪽에 “예!” 버튼 */
function askExercise() {
  ui.exPhase = 'ask';
  showBubble(getExerciseQuestionLines(), { sticky: true, noNext: true, inlineBtn: true });
  applyOverlays();
  player.play(['13', '12'], {
    loop: true,
    onClip: (i, id) => {
      if (id === '12' && ui.exPhase === 'ask') {
        ui.exPhase = 'loop';
        applyOverlays();
      }
    },
  });
}

/* 운동 완료 체크를 해제했을 때: 질문 말풍선과 “예!” 버튼은 그대로 보여 주고 운동 영상(12)으로 바로 반복 복귀 */
function resumeExerciseLoop() {
  ui.exPhase = 'loop';
  showBubble(getExerciseQuestionLines(), { sticky: true, noNext: true, inlineBtn: true });
  applyOverlays();
  player.play(['12'], { loop: true });
}

function exerciseDone(minutes) {
  const key = todayKey();
  const rec = ensureExerciseRec(key);
  rec.done = true;
  if (minutes) rec.minutes = minutes;
  state.exercise[key] = rec;
  saveState();
  renderExercise();
  ui.exPhase = 'loop';
  // 2026-12-21 도아 님 지시: 운동 완료를 체크하면 체크 해제 전까지 박수 리액션을 계속 반복한다
  player.play(['r-exercise'], { loop: true });
  burst('flower');
  playSfx('ding');                         // 운동 완료 띨롱 + 신바람
  playSfx('sinbaram', { delay: 0.2 });
  const exName = tabLabel('exercise');
  showBubble([{ name: 'リク', text: () => (minutes ? `오늘 ${tabLabel('exercise')} ${minutes}분 완료! 정말 멋져요!` : `와! 오늘 ${tabLabel('exercise')} 완료! 정말 멋져요!`) }], { burstPop: true });
  applyOverlays();   // 말풍선 속 “예!” 버튼 숨김
  showToast(minutes ? '오늘 기록을 저장했어요' : `오늘 ${exName} 완료로 기록했어요`);
}

/* 2026-12-28 도아 님 개편: 오른쪽 위 상태 문구는 '전체완료' 하나로 고정(체크 상태 토글과 연동),
   아래 '기록하기' 카드에 항목 + 시간(분) 기록을 쌓고 각 항목을 수정·삭제한다. */
function renderExercise() {
  const rec = exerciseRecord();
  const done = !!(rec && rec.done);
  if (exChk) {
    exChk.classList.toggle('on', done);
    exChk.setAttribute('aria-checked', String(done));
    exChk.setAttribute('aria-label', `오늘 ${tabLabel('exercise')} 완료`);
    exChk.textContent = done ? '✓' : '';
  }
  if (exStatus) {
    exStatus.textContent = '전체완료';
    exStatus.classList.toggle('is-done', done);
    exStatus.setAttribute('aria-pressed', String(done));
  }
  renderExerciseLog();
}

/* 기록하기 목록 — 오늘 저장된 항목을 그리고, 수정 중인 항목은 그 자리에서 입력칸으로 바꾼다 */
function renderExerciseLog() {
  if (!exLog) return;
  const items = exerciseRecords();
  if (!items.length) {
    exLog.innerHTML = '';
    exLog.hidden = true;
    return;
  }
  exLog.hidden = false;
  exLog.innerHTML = items.map((it) => {
    if (ui.exEditingId === it.id) {
      return `
      <li class="ex-log-item is-editing" data-ex-id="${esc(it.id)}">
        <div class="ex-log-edit-row">
          <input type="text" class="ex-edit-text" maxlength="40" value="${esc(it.text)}" placeholder="항목 작성" aria-label="수정할 항목" autocomplete="off">
          <input type="number" class="ex-edit-min" inputmode="numeric" pattern="[0-9]*" min="1" max="300" step="1" value="${esc(it.minutes)}" placeholder="시간(분)" aria-label="수정할 시간(분)">
        </div>
        <div class="ex-log-btns">
          <button type="button" class="ex-mini-btn is-save" data-ex-action="save-edit" data-id="${esc(it.id)}">저장</button>
          <button type="button" class="ex-mini-btn" data-ex-action="cancel-edit" data-id="${esc(it.id)}">취소</button>
        </div>
        <p class="form-err" data-ex-err hidden></p>
      </li>`;
    }
    return `
    <li class="ex-log-item" data-ex-id="${esc(it.id)}">
      <span class="ex-log-text">${esc(it.text)}</span>
      <span class="ex-log-min">${esc(it.minutes)}분</span>
      <span class="ex-log-btns">
        <button type="button" class="ex-mini-btn" data-ex-action="edit" data-id="${esc(it.id)}" aria-label="${esc(it.text)} 수정">수정</button>
        <button type="button" class="ex-mini-btn is-del" data-ex-action="delete" data-id="${esc(it.id)}" aria-label="${esc(it.text)} 삭제">삭제</button>
      </span>
    </li>`;
  }).join('');
}

function parseExerciseInput(textRaw, minutesRaw) {
  const text = String(textRaw == null ? '' : textRaw).replace(/\s+/g, ' ').trim().slice(0, 40);
  const raw = String(minutesRaw == null ? '' : minutesRaw).trim();
  const n = Number(raw);
  if (!text) return { error: '항목을 적어 주세요.' };
  if (!raw || !Number.isFinite(n) || n < 1 || n > 300) return { error: '1~300 사이 숫자로 시간(분)을 적어 주세요.' };
  return { text, minutes: Math.round(n) };
}

/* 전체완료 체크(나뭇잎 체크박스 · '전체완료' 글자) — 켜면 완료 기록과 박수 반복, 끄면 완료만 취소하고 기록은 남긴다 */
function toggleExerciseDone() {
  const key = todayKey();
  const rec = ensureExerciseRec(key);
  if (rec.done) {
    rec.done = false;
    saveState();
    renderExercise();
    playSfx('btn');
    if (ui.tab === 'exercise') {
      resumeExerciseLoop();
      showToast(`오늘 ${tabLabel('exercise')} 완료를 취소했어요`);
    }
    return;
  }
  exerciseDone(null);
}

/* ───────── 공부 탭 ───────── */

function enterStudyTab() { talkKuri(); }

function talkKuri() {
  ui.studyPhase = 'kuri';
  applyOverlays();
  player.play(['14'], { loop: true });
  // 쿠리 질문 말풍선 → 탭하면 리쿠 핫스팟을 따로 누르지 않아도 바로 15(리쿠 답변)로
  showBubble(getKuriLines(), { sticky: true, onTap: talkRiku });
}

function talkRiku() {
  ui.studyPhase = 'riku';
  applyOverlays();
  player.play(['15'], { loop: true });
  showBubble(getRikuStudyLines());
}

/* 공부 탭 상단 — 구글 할 일(Tasks) 연결 시 연동할 목록 선택 줄과 추가 폼을 보여 준다.
   2026-12-29: 공부 탭 체크리스트는 연결 시 ‘공부 탭 목록’(기본=이름에 공부/study 가 든 목록)의 구글 항목을 보여 준다. */
function renderStudySource() {
  const lists = googleTaskLists();
  const showRow = googleIsLinked('tasks') && lists.length > 0;
  if (studySrcRow) studySrcRow.hidden = !showRow;
  if (studyAddForm) studyAddForm.hidden = !googleStudyUsesTasks();
  if (!studySrcRow || !studyListSelect) return;
  if (!showRow) return;
  const cur = googleStudyListId();
  const opts = lists.map((l) => `<option value="${esc(l.id)}">${esc(l.title || '(제목 없음)')}</option>`).join('');
  if (studyListSelect.dataset.opts !== opts) { studyListSelect.innerHTML = opts; studyListSelect.dataset.opts = opts; }
  studyListSelect.value = cur;
}

function renderStudy() {
  renderStudySource();
  const items = studyTasks();
  if (!items.length) {
    studyList.innerHTML = `<li class="empty">${esc(tabLabel('study'))} 항목이 없어요.</li>`;
  } else {
    studyList.innerHTML = items.map((s) => `
    <li class="study-item ${s.done ? 'done' : ''}">
      <button type="button" class="chk ${s.done ? 'on' : ''}" role="checkbox" aria-checked="${s.done}" aria-label="${esc(s.text)} 완료" data-action="toggle-study" data-id="${esc(s.id)}">${s.done ? '✓' : ''}</button>
      <span>${esc(s.text)}</span>
    </li>`).join('');
  }
  const done = items.filter((s) => s.done).length;
  const all = items.length > 0 && items.every((s) => s.done);
  studyProgress.textContent = `${done} / ${items.length} 완료${all ? ' · 오늘도 해냈다! 🎉' : ''}`;
  studyProgress.style.color = all ? '#2F6B34' : '';
}

async function toggleStudy(id) {
  const item = studyTasks().find((x) => x.id === id);
  if (!item) return;
  const next = !item.done;
  /* 구글 할 일 항목 — 연결돼 있으면 선택한 목록의 그 항목에 status 를 바로 반영 */
  if (item.source === 'google' && googleIsLinked('tasks')) {
    if (!googleHasToken()) { googleAuthPrompt(); return; }
    try {
      await googleApi('tasks', googleTaskPath(item), { method: 'PATCH', body: { status: next ? 'completed' : 'needsAction' } });
    } catch (err) { googleNotifyError('구글 할 일을 바꾸지 못했어요', err); return; }
  }
  item.done = next;
  saveState();
  renderStudy();
  renderAccordions();
  renderBoard();
  renderCalendar();
  if (ui.tab !== 'study') return;
  const base = ui.studyPhase === 'riku' ? '15' : '14';
  playSfx(item.done ? 'ding' : 'btn');
  if (item.done) {
    player.play(['r-smile', base], { loop: true });
    if (allStudyDone()) {
      burst('applause');
      playSfx('sinbaram', { delay: 0.15 });   // 공부 전부 완료 — 신바람 축하
      showBubble([{ name: 'リク', text: () => `오늘 ${tabLabel('study')} 전부 끝냈어! 정말 대단해! 🎉` }], { burstPop: true });
    }
  } else {
    ui.studyPhase = 'kuri';
    applyOverlays();
    player.play(['14'], { loop: true });
    showBubble(getKuriLines(), { sticky: true, onTap: talkRiku });
  }
}

/* ─────────────────────────── 게시판 (우체통 · 브리핑) ─────────────────────────── */

function todoNotesHTML(items) {
  if (!items.length) return '<li class="empty">아직 할 일이 없어요. 아래 버튼으로 추가해 보세요.</li>';
  return items.map((t) => `
  <li class="note ${t.done ? 'done' : ''}">
    <span class="note-text">${esc(t.text)}</span>
    <button type="button" class="chk ${t.done ? 'on' : ''}" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.text)} 완료" data-action="toggle-todo" data-id="${t.id}">${t.done ? '✓' : ''}</button>
  </li>`).join('');
}

function eventNotesHTML(items, listName) {
  if (!items.length) return '<li class="empty">아직 일정이 없어요.</li>';
  return items.map((ev) => {
    const meta = [];
    if (listName === 'weekEvents' && ev.date) meta.push(eventDateLabel(ev.date));
    meta.push(eventTimeText(ev));
    if (ev.memo) meta.push(ev.memo);
    return `
  <li class="note ${ev.done ? 'done' : ''}">
    <span class="note-text">${esc(ev.title)}<small>${esc(meta.join(' · '))}</small></span>
    <button type="button" class="chk ${ev.done ? 'on' : ''}" role="checkbox" aria-checked="${ev.done}" aria-label="${esc(ev.title)} 완료" data-action="toggle-event" data-list="${listName}" data-id="${ev.id}">${ev.done ? '✓' : ''}</button>
  </li>`;
  }).join('');
}

function eventNotesMixedHTML(items, localList) {
  if (!items.length) return '<li class="empty">아직 일정이 없어요.</li>';
  return items.map((ev) => eventNotesHTML([ev], ev.source === 'google' ? 'google' : localList)).join('');
}
function briefingItems() {
  if (board.tab === 'todayEvents') {
    const items = todayEventsAll();
    return { list: items, html: eventNotesMixedHTML(items, 'events') };
  }
  if (board.tab === 'weekEvents') {
    const items = weekEventsAll();
    return { list: items, html: eventNotesMixedHTML(items, 'weekEvents') };
  }
  const items = todosOn(todayKey());
  return { list: items, html: todoNotesHTML(items) };
}

/* ── 집 게시판 (우체통) : 오늘 / 주간(월~일) / 월간(1일~말일) 탭 ── */

const MAIL_TABS = [
  { key: 'today', icon: '🏠', label: '오늘', sub: '할일·일정' },
  { key: 'weekly', icon: '🗓️', label: '주간', sub: '월~일' },
  { key: 'monthly', icon: '📆', label: '월간', sub: '1일~말일' },
];

function mailTodoRow(t) {
  return `
  <li class="note b-note ${t.done ? 'done' : ''}">
    <span class="note-dot" aria-hidden="true">●</span>
    <span class="note-text">${esc(t.text)}</span>
    <button type="button" class="chk ${t.done ? 'on' : ''}" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.text)} 완료" data-action="toggle-todo" data-id="${t.id}">${t.done ? '✓' : ''}</button>
  </li>`;
}

function mailEventRow(ev, listName) {
  const meta = [];
  if (listName === 'weekEvents' && ev.date) meta.push(eventDateLabel(ev.date));
  meta.push(eventTimeText(ev));
  if (ev.memo) meta.push(ev.memo);
  return `
  <li class="note b-note ${ev.done ? 'done' : ''}">
    <span class="note-dot" aria-hidden="true">●</span>
    <span class="note-text">${esc(ev.title)}<small>${esc(meta.join(' · '))}</small></span>
    <button type="button" class="chk ${ev.done ? 'on' : ''}" role="checkbox" aria-checked="${ev.done}" aria-label="${esc(ev.title)} 완료" data-action="toggle-event" data-list="${listName}" data-id="${ev.id}">${ev.done ? '✓' : ''}</button>
  </li>`;
}

function mailRows(tabKey) {
  const tKey = todayKey();
  const now = new Date();
  const ws = startOfWeek(now);
  const we = addDays(ws, 7);
  const y = now.getFullYear(); const m = now.getMonth();
  const inRange = (k) => {
    if (tabKey === 'today') return k === tKey;
    const d = keyToDate(k);
    if (tabKey === 'weekly') return d >= ws && d < we;
    return d.getFullYear() === y && d.getMonth() === m;
  };
  const rows = [];
  allTodos().forEach((t) => {
    const k = t.date || tKey;
    if (inRange(k)) rows.push({ date: k, kind: 'todo', item: t, html: mailTodoRow(t) });
  });
  allDatedEvents().forEach(({ ev, date, list }) => {
    if (inRange(date)) rows.push({ date, kind: 'event', list, item: ev, html: mailEventRow(ev, list) });
  });
  rows.sort((a, b) => a.date.localeCompare(b.date));
  return rows;
}

function mailboxHTML() {
  const tKey = todayKey();
  if (board.tab === 'today') {
    const todos = todosOn(tKey);
    const remain = todos.reduce((n, t) => n + (t.done ? 0 : 1), 0);
    let h = `<li class="board-sec"><span aria-hidden="true">📮</span><b>오늘의 할 일</b><small>${todos.length === 0 ? '0개' : (remain ? `${remain}개 남음` : '모두 완료!')}</small></li>`;
    h += todos.length ? todos.map(mailTodoRow).join('') : '<li class="empty">오늘의 할 일이 없어요.</li>';
    const todayEv = todayEventsAll();
    h += `<li class="board-sec"><span aria-hidden="true">📅</span><b>오늘의 일정</b><small>${todayEv.length}개</small></li>`;
    h += todayEv.length ? todayEv.map((ev) => mailEventRow(ev, ev.source === 'google' ? 'google' : 'events')).join('') : '<li class="empty">오늘의 일정이 없어요.</li>';
    return h;
  }
  const rows = mailRows(board.tab);
  if (!rows.length) return `<li class="empty">${board.tab === 'weekly' ? '이번 주' : '이번 달'}에 할 일이 없어요.</li>`;
  let h = '';
  let cur = '';
  rows.forEach((r) => {
    if (r.date !== cur) {
      cur = r.date;
      const d = keyToDate(r.date);
      const label = board.tab === 'weekly'
        ? `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAYS[d.getDay()]})`
        : `${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
      h += `<li class="board-sec day ${r.date === tKey ? 'is-today' : ''}"><b>${label}</b>${r.date === tKey ? '<small>오늘</small>' : ''}</li>`;
    }
    h += r.html;
  });
  return h;
}

/* 지금 게시판 탭에 보이는 체크 항목들 (전체 선택·해제용) */
function boardCheckRefs() {
  if (board.type === 'mailbox') {
    if (board.tab === 'today') {
      const tKey = todayKey();
      return [
        ...todosOn(tKey).map((t) => ({ kind: 'todo', item: t })),
        ...todayEventsAll().map((ev) => ({ kind: 'event', item: ev })),
      ];
    }
    return mailRows(board.tab).map((r) => ({ kind: r.kind, item: r.item }));
  }
  const b = briefingItems();
  if (board.tab === 'todos') return b.list.map((t) => ({ kind: 'todo', item: t }));
  return b.list.map((ev) => ({ kind: 'event', item: ev }));
}

function renderBoardAll() {
  if (board.type !== 'mailbox') return;
  const refs = boardCheckRefs();
  const allDone = refs.length > 0 && refs.every((r) => r.item.done);
  boardAll.classList.toggle('is-on', allDone);
  boardAll.setAttribute('aria-pressed', String(allDone));
  boardAllBox.textContent = allDone ? '✓' : '';
  boardAllLabel.textContent = allDone ? '전체 해제' : '전체';
  boardAll.disabled = refs.length === 0;
}

function toggleAllBoard() {
  const refs = boardCheckRefs();
  if (!refs.length) return;
  const allDone = refs.every((r) => r.item.done);
  const next = !allDone;
  const before = remainingTodos();
  refs.forEach((r) => { r.item.done = next; });
  saveState();
  // 구글 할 일(Tasks) 연결 항목은 전체 선택/해제도 status 로 반영(실패 시 토스트)
  if (googleIsLinked('tasks') && googleHasToken()) {
    refs.filter((r) => r.kind === 'todo' && r.item.source === 'google').forEach((r) => {
      googleApi('tasks', googleTaskPath(r.item), { method: 'PATCH', body: { status: next ? 'completed' : 'needsAction' } })
        .catch((err) => googleNotifyError('구글 할 일 일부를 바꾸지 못했어요', err));
    });
  }
  if (next) playSfx('ding');
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  const after = remainingTodos();
  if (next) {
    if (before > 0 && after === 0) {
      if (ui.tab === 'home') {
        playCelebrate();                       // 홈에서는 주민센터 04 없이 집 앞 축하 08만
      } else {
        if (board.open) peekBoard(true);
        player.play(['04'], { loop: false, onEnd: () => playCelebrate() });
      }
    } else {
      playTodoClap();
    }
  } else if (ui.celebrating) {
    ui.celebrating = false;
    resumeBase();
  }
  showToast(next ? '전체 선택했어요' : '전체 해제했어요');
}

function renderBoard() {
  if (!board.open) return;
  const isMailbox = board.type === 'mailbox';
  boardEl.classList.toggle('is-mail', isMailbox);
  boardTitle.textContent = isMailbox ? '집 게시판' : '오늘의 브리핑';

  boardTabs.hidden = false;
  if (isMailbox) {
    if (!MAIL_TABS.some((d) => d.key === board.tab)) board.tab = 'today';
    const now = new Date();
    const dateLabel = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
    const tabLabels = { today: dateLabel, weekly: 'weekly', monthly: 'monthly' };
    boardTabs.className = 'board-tabs mail-tabs';
    boardTabs.innerHTML = MAIL_TABS.map((d) => `<button type="button" class="${board.tab === d.key ? 'is-active' : ''}" data-board-tab="${d.key}" aria-pressed="${board.tab === d.key}"><span class="bt-ico" aria-hidden="true">${d.icon}</span>${tabLabels[d.key] || d.label}<span class="bt-sub">${d.sub}</span></button>`).join('');
    boardList.innerHTML = mailboxHTML();
    boardCount.hidden = true;         // 오늘 남은 개수는 “오늘의 할 일” 머리줄에 표시
    boardAdd.textContent = '＋ 추가';
    boardAdd.hidden = board.tab !== 'today';
    boardMailPill.hidden = false;
    boardMailPillText.textContent = `남은 할 일 ${remainingTodos()}개`;
    boardMailScrolls.hidden = false;
    setTimeout(updateMailScrollThumb, 0);
  } else {
    boardCount.hidden = false;
    boardMailPill.hidden = true;
    boardMailScrolls.hidden = true;
    boardTabs.className = 'board-tabs';
    if (board.tab === 'today') board.tab = 'todos';
    const defs = [
      { key: 'todayEvents', label: '오늘의 일정', n: todayEventsAll().length },
      { key: 'todos', label: '오늘의 할 일', n: remainingTodos() > 0 ? `${remainingTodos()} 남음` : '완료' },
      { key: 'weekEvents', label: '이번 주', n: weekEventsAll().length },
    ];
    boardTabs.innerHTML = defs.map((d) => `<button type="button" class="${board.tab === d.key ? 'is-active' : ''}" data-board-tab="${d.key}" aria-pressed="${board.tab === d.key}">${d.label} ${d.n}</button>`).join('');

    let html = '';
    let countText = '';
    if (board.tab === 'todos') {
      const items = todosOn(todayKey());
      html = todoNotesHTML(items);
      const r = remainingTodos();
      countText = items.length === 0 ? '0개' : (r ? `${r}개 남음` : '모두 완료!');
    } else {
      const b = briefingItems();
      html = b.html;
      countText = `${b.list.length}개`;
    }
    boardList.innerHTML = html;
    boardCount.textContent = countText;
    boardAdd.textContent = '＋ 할 일 추가';
    boardAdd.hidden = board.tab !== 'todos';
  }
  boardClose.hidden = isMailbox;        // 집 게시판은 오른쪽 아래 “뒤로” 버튼으로 나감
  boardAll.hidden = !isMailbox;
  boardFoot.hidden = !isMailbox;
  renderBoardAll();
}

function openBoard(type, tabKey) {
  board.open = true;
  board.type = type;
  board.tab = tabKey || (type === 'mailbox' ? 'today' : 'todos');
  renderBoard();
  boardEl.hidden = false;
  boardEl.classList.remove('is-peek');
  void boardEl.offsetWidth;
  requestAnimationFrame(() => { if (board.open) boardEl.classList.add('is-open'); });
  applyOverlays();
}

function closeBoard(opts = {}) {
  if (!board.open) return;
  const wasType = board.type;
  board.open = false;
  boardEl.classList.remove('is-open', 'is-peek');
  setTimeout(() => { if (!board.open) boardEl.hidden = true; }, 360);

  if (!opts.silent) {
    if (wasType === 'mailbox') {
      ui.homePhase = 'house';
      applyOverlays();
      player.play(['06'], { loop: true });
    } else if (wasType === 'briefing') {
      ui.mainPhase = 'broadcast';
      ui.menuVisible = false;
      applyOverlays();
      playMainBroadcastOnce();
      startBroadcastChain();
    }
  }
  applyOverlays();
}

function peekBoard(on) { boardEl.classList.toggle('is-peek', !!on); }

/* ─────────────────────────── 할 일 · 일정 조작 ─────────────────────────── */

function playTodoClap() {
  // 홈 탭에서는 주민센터(04)를 절대 틀지 않는다 — 집 앞 축하(08)로 반응한다.
  if (board.open) {
    peekBoard(true);
    if (ui.tab === 'home') {
      player.play(['08'], {
        loop: false,
        onEnd: () => {
          peekBoard(false);
          player.play(['07'], { loop: true });
        },
      });
      return;
    }
    player.play(['04'], {
      loop: false,
      onEnd: () => {
        peekBoard(false);
        playMainBroadcastOnce();
      },
    });
    return;
  }
  if (ui.tab === 'main') {
    if (ui.mainPhase === 'menu') player.play(['04', '03t'], { loop: true });   // 박수 04 뒤 다시 고민 루프(03t) 반복
    else player.play(['04', '01u'], { loop: false });
  } else if (ui.tab === 'home' && ui.homePhase === 'house') {
    player.play(['08', '06'], { loop: true });   // 홈: 주민센터 04 대신 집 앞 축하 08 → 집 앞 대기 06
  }
}

function playCelebrate() {
  const line = [{ name: 'リク', text: '오늘의 할 일을 모두 끝냈어! 정말 잘했어! 🎉' }];
  playSfx('flower', { delay: 0.25 });    // 오늘의 할 일 전부 완료 — 꽃 축하 효과음
  // 축하 클립(08 집 앞)은 홈에서만 재생한다. 광장 완료 영상(16·17)은 제거했다(2026-12-23).
  // 주민센터(메인) 등 다른 탭에서는 축하 장면을 틀지 않고 말풍선·박수만 보여 준다.
  if (ui.tab !== 'home') {
    if (board.open) closeBoard({ silent: true });
    ui.celebrating = false;
    applyOverlays();
    burst('confetti');
    if (ui.tab === 'main') {
      ui.mainPhase = 'broadcast';
      ui.menuVisible = false;
      applyOverlays();
      playMainBroadcastOnce();
    } else {
      resumeBase();
    }
    showBubble(line, { burstPop: true });
    return;
  }
  ui.celebrating = true;
  if (board.open) closeBoard({ silent: true });
  ui.homePhase = 'celebrate';
  applyOverlays();
  player.play(['08'], {
    loop: false,
    onClip: () => { burst('confetti'); showBubble(line, { burstPop: true }); },
    onEnd: () => {
      ui.celebrating = false;
      if (ui.tab === 'home') ui.homePhase = 'house';
      applyOverlays();
      resumeBase();
      showBubble(line);
    },
  });
}

function resumeBase() {
  if (ui.tab === 'main') {
    ui.mainPhase = 'broadcast';
    ui.menuVisible = false;
    applyOverlays();
    playMainBroadcastOnce();
  } else if (ui.tab === 'home') {
    if (ui.homePhase === 'interior') { applyOverlays(); player.play(['10'], { loop: true }); }
    else if (ui.homePhase === 'wardrobe-preview') { applyOverlays(); player.play([previewClip()], { loop: true }); }
    else if (ui.homePhase === 'wardrobe-done') { applyOverlays(); player.play([previewClip()], { loop: true }); }
    else { ui.homePhase = 'house'; applyOverlays(); player.play(['06'], { loop: true }); }
  } else if (ui.tab === 'exercise') {
    applyOverlays();
    player.play(['12'], { loop: true });
  } else if (ui.tab === 'study') {
    applyOverlays();
    player.play([ui.studyPhase === 'riku' ? '15' : '14'], { loop: true });
  }
}

function handleTodoChange(before, nowDone) {
  const after = remainingTodos();
  // 방금 마지막 할 일을 완료 → 홈에서는 04 박수 없이 바로 집 앞 축하(08), 다른 탭은 04 박수 뒤 playCelebrate
  if (nowDone && before > 0 && after === 0) {
    if (ui.tab === 'home') { playCelebrate(); return; }
    if (board.open) peekBoard(true);
    player.play(['04'], {
      loop: false,
      onEnd: () => { playCelebrate(); },
    });
    return;
  }
  // 완료했던 항목을 해제
  if (!nowDone && before === 0 && after > 0) {
    if (ui.celebrating) { ui.celebrating = false; resumeBase(); }
    return;
  }
  if (nowDone) playTodoClap();

  // 아래 아코디언 등 보드 밖에서 체크한 경우: 메인 방송 중 말풍선이 없을 때만 방송 대사 시작
  if (!board.open && ui.tab === 'main' && ui.mainPhase === 'broadcast' && bubbleEl.hidden) startBroadcastChain();
}

async function toggleTodo(id) {
  const found = findTodoAnywhere(id);
  if (!found) return;
  const todo = found.item;
  const next = !todo.done;
  // 구글 할 일(Tasks) — 연결돼 있으면 status: 'completed' / 'needsAction' 로 반영
  if (found.list === 'google' && googleIsLinked('tasks')) {
    if (!googleHasToken()) { googleAuthPrompt(); return; }
    try {
      await googleApi('tasks', googleTaskPath(todo), { method: 'PATCH', body: { status: next ? 'completed' : 'needsAction' } });
    } catch (err) { googleNotifyError('구글 할 일을 바꾸지 못했어요', err); return; }
  }
  const before = remainingTodos();
  todo.done = next;
  saveState();
  playSfx(todo.done ? 'ding' : 'btn');   // 체크 완료는 뚨롱, 해제는 버튼음
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  handleTodoChange(before, todo.done);
}

async function deleteTodo(id) {
  const found = findTodoAnywhere(id);
  if (!found) return;
  const todo = found.item;
  if (!window.confirm(`"${todo.text}" 할 일을 삭제할까요?`)) return;
  if (found.list === 'google' && googleIsLinked('tasks')) {
    if (!googleHasToken()) { googleAuthPrompt(); return; }
    try {
      await googleApi('tasks', googleTaskPath(todo), { method: 'DELETE' });
    } catch (err) { googleNotifyError('구글 할 일에서 삭제하지 못했어요', err); return; }
  }
  const before = remainingTodos();
  if (found.list === 'google') state.googleTasks = state.googleTasks.filter((x) => x.id !== id);
  else state.todos = state.todos.filter((x) => x.id !== id);
  saveState();
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  showToast('할 일을 삭제했어요');
  handleTodoChange(before, false);
}

function toggleEvent(listName, id) {
  const list = eventListByName(listName);
  const ev = list.find((x) => x.id === id) || (findEventAnywhere(id) || {}).item;
  if (!ev) return;
  ev.done = !ev.done;
  saveState();
  playSfx(ev.done ? 'ding' : 'btn');
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  if (ev.done) {
    if (board.open) {
      peekBoard(true);
      if (ui.tab === 'home') {
        // 홈 우체통 게시판: 주민센터 04 대신 집 앞 축하 08 → 우체통 앞(07) 대기
        player.play(['08'], { loop: false, onEnd: () => { peekBoard(false); player.play(['07'], { loop: true }); } });
      } else {
        player.play(['04'], { loop: false, onEnd: () => { peekBoard(false); player.play(['01u'], { loop: false }); } });
      }
    } else {
      playTodoClap();
    }
  }
}

async function deleteEvent(listName, id) {
  const found = findEventAnywhere(id);
  const list = found ? (found.list === 'google' ? state.googleEvents : found.list === 'weekEvents' ? state.weekEvents : state.events) : eventListByName(listName);
  const ev = found ? found.item : list.find((x) => x.id === id);
  if (!ev) return;
  if (!window.confirm(`"${ev.title}" 일정을 삭제할까요?`)) return;
  // 구글 캘린더 일정 — 연결돼 있으면 DELETE /calendars/primary/events/{id}
  if (ev.source === 'google') {
    if (!googleIsLinked('calendar')) return;
    if (!googleHasToken()) { googleAuthPrompt(); return; }
    try {
      await googleApi('calendar', `/calendars/primary/events/${encodeURIComponent(ev.googleId)}`, { method: 'DELETE' });
    } catch (err) {
      if (!(err && (err.status === 404 || err.status === 410))) { googleNotifyError('구글 캘린더에서 삭제하지 못했어요', err); return; }
    }
    state.googleEvents = state.googleEvents.filter((x) => x.id !== id);
  } else if (found && found.list === 'weekEvents') {
    state.weekEvents = state.weekEvents.filter((x) => x.id !== id);
  } else if (found && found.list === 'events') {
    state.events = state.events.filter((x) => x.id !== id);
  } else if (listName === 'weekEvents') {
    state.weekEvents = state.weekEvents.filter((x) => x.id !== id);
  } else {
    state.events = state.events.filter((x) => x.id !== id);
  }
  saveState();
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  showToast('일정을 삭제했어요');
}

/* ─────────────────────────── 아코디언 카드 (메인 탭) ─────────────────────────── */

const ACCORDION_DEFS = [
  {
    key: 'todayEvents',
    title: '오늘의 일정',
    kind: 'today',
    addLabel: '+ 일정 추가',
    getItems: () => todayEventsAll(),
    countText: (items) => `${items.length}개`,
  },
  {
    key: 'todos',
    title: '오늘의 할 일',
    kind: 'todo',
    addLabel: '+ 할 일 추가',
    getItems: () => allTodos(),
    countText: (items) => {
      const r = items.filter((i) => !i.done).length;
      if (!items.length) return '0개';
      return r ? `${r}개 남음` : '모두 완료!';
    },
  },
  {
    key: 'weekEvents',
    title: '이번 주 일정',
    kind: 'week',
    addLabel: '+ 일정 추가',
    getItems: () => weekEventsAll(),
    countText: (items) => `${items.length}개`,
  },
];

function eventItemHTML(ev, listKind) {
  const list = ev.source === 'google' ? 'google' : (listKind === 'week' ? 'weekEvents' : 'events');
  const chips = [];
  if (listKind === 'week' && ev.date) chips.push(`<span class="chip-time">${esc(eventDateLabel(ev.date))}</span>`);
  const timeLabel = eventTimeText(ev);
  chips.push(`<span class="chip-time">${ev.allDay ? `${esc(timeLabel)} ☀️` : `🕒 ${esc(timeLabel)}`}</span>`);
  return `
  <li class="item ${ev.done ? 'done' : ''}">
    <button type="button" class="chk ${ev.done ? 'on' : ''}" role="checkbox" aria-checked="${ev.done}" aria-label="${esc(ev.title)} 완료" data-action="toggle-event" data-list="${list}" data-id="${ev.id}">${ev.done ? '✓' : ''}</button>
    <div class="item-body">
      <div class="item-title">${esc(ev.title)}</div>
      <div class="item-meta">${chips.join(' ')}</div>
      ${ev.memo ? `<div class="item-memo">메모: ${esc(ev.memo)}</div>` : ''}
    </div>
    <div class="item-btns">
      <button type="button" data-action="edit-event" data-kind="${listKind}" data-id="${ev.id}" aria-label="${esc(ev.title)} 수정">수정</button>
      <button type="button" data-action="delete-event" data-list="${list}" data-id="${ev.id}" aria-label="${esc(ev.title)} 삭제">삭제</button>
    </div>
  </li>`;
}

function todoItemHTML(t) {
  return `
  <li class="item ${t.done ? 'done' : ''}">
    <button type="button" class="chk ${t.done ? 'on' : ''}" role="checkbox" aria-checked="${t.done}" aria-label="${esc(t.text)} 완료" data-action="toggle-todo" data-id="${t.id}">${t.done ? '✓' : ''}</button>
    <div class="item-body"><div class="item-title">${esc(t.text)}</div></div>
    <div class="item-btns">
      <button type="button" data-action="edit-todo" data-id="${t.id}" aria-label="${esc(t.text)} 수정">수정</button>
      <button type="button" data-action="delete-todo" data-id="${t.id}" aria-label="${esc(t.text)} 삭제">삭제</button>
    </div>
  </li>`;
}

function todoSourceRowHTML() {
  if (!googleIsLinked('tasks')) return '';
  const lists = googleTaskLists();
  if (!lists.length) return '';
  const cur = googleMainListId();
  const opts = [`<option value="all"${cur === 'all' ? ' selected' : ''}>전체 목록</option>`]
    .concat(lists.map((l) => `<option value="${esc(l.id)}"${cur === l.id ? ' selected' : ''}>${esc(l.title || '(제목 없음)')}</option>`)).join('');
  return `
    <div class="todo-src-row">
      <label class="todo-src-label" for="mainTodoListSelect">구글 할 일 목록</label>
      <span class="sp-select-wrap todo-src-wrap">
        <select class="sp-select todo-src-select" id="mainTodoListSelect" aria-label="오늘의 할 일에 연동할 구글 할 일 목록">${opts}</select>
        <svg class="sp-select-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6"/></svg>
      </span>
    </div>`;
}

function accordionHTML(def) {
  const items = def.getItems();
  const open = !!ui.open[def.key];
  let body = '';
  if (open) {
    /* 2026-12-29: 오늘의 할 일 — 구글 할 일 목록 선택 줄(전체 목록 / 특정 목록) */
    if (def.key === 'todos') {
      const srcRow = todoSourceRowHTML();
      if (srcRow) body += srcRow;
    }
    if (!items.length) body += '<p class="empty">아직 비어 있어요. 아래 버튼으로 추가해 보세요.</p>';
    else body += `<ul class="items">${items.map((it) => (def.kind === 'todo' ? todoItemHTML(it) : eventItemHTML(it, def.kind))).join('')}</ul>`;
    const addText = String(def.addLabel).replace(/^\+\s*/, '');
    body += `<button type="button" class="btn-add" data-action="add-item" data-kind="${def.key}"><span class="btn-add-plus" aria-hidden="true">+</span>${esc(addText)}</button>`;
  }
  /* 2026-12-28: ‘이번 주 일정’ 헤더 오른쪽(접기/펼치기 옆)에 월간 달력 팝업을 여는 작은 달력 아이콘 버튼.
     acc-head 버튼의 형제로 두어 누를 때 아코디언이 토글되지 않는다(이벤트 버블링 없음). */
  const calBtn = def.key === 'weekEvents'
    ? `<button type="button" class="acc-cal-btn" data-action="open-calendar" aria-label="월간 달력 열기" title="월간 달력"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8.5" cy="14.7" r="1.3" fill="currentColor"/><circle cx="12" cy="14.7" r="1.3" fill="currentColor"/><circle cx="15.5" cy="14.7" r="1.3" fill="currentColor"/></svg></button>`
    : '';
  return `
  <section class="acc ${open ? 'is-open' : ''}" data-key="${def.key}">
    <div class="acc-head-row">
      <button type="button" class="acc-head" aria-expanded="${open}" data-action="toggle-acc" data-key="${def.key}">
        <span class="acc-tri" aria-hidden="true">▶</span>
        <span class="acc-name">${def.title}</span>
        <span class="acc-count">(${esc(def.countText(items))})</span>
        ${open ? '' : '<span class="acc-hint">접힘 · 제목만</span>'}
      </button>
      ${calBtn}
    </div>
    ${open ? `<div class="acc-body">${body}</div>` : ''}
  </section>`;
}

function renderAccordions() {
  accHost.innerHTML = ACCORDION_DEFS.map(accordionHTML).join('');
}

/* ───────────── 드레스룸 미리보기 — 정지 이미지 ─────────────
   2026-12-21 도아 님 지시: 드레스룸 가운데 리쿠는 움직이지 않는 정면 정지 이미지로.
   · 원본: media/characters/riku-{basic,mint,gakuran}/front-still.png (400×768 투명 PNG, 팔다리 온전·정면)
   · 회전(19)·완료 포즈(20)·바운스·idle 영상(<outfit>-idle.mp4)은 드레스룸에서 더 이상 쓰지 않는다
     (영상 파일은 삭제하지 않고 남겨 둠). 연노랑 틀 안 배치·비율은 CSS(.dr-still)가 맡는다. */
const drStill = $('#drStill');
const DR_STILL_OUTFITS = ['basic', 'mint', 'gakuran'];
const drStillCache = {};        // 옷별 정지 이미지 미리 불러오기(카드 탭 즉시 교체용)
function drStillPath(base) { return `media/characters/riku-${base}/front-still.png`; }
function preloadDressroomStills() {
  DR_STILL_OUTFITS.forEach((base) => {
    if (drStillCache[base]) return;
    const im = new Image();
    im.decoding = 'async';
    im.src = drStillPath(base);
    drStillCache[base] = im;
  });
}
function drPreviewOutfit() {
  // 미리보기는 항상 지금 입은 옷(state.outfit) — 옷 카드를 누르면 state.outfit이 즉시 바뀐다
  return state.outfit;
}
function drPreviewPhase() {
  // 정지 이미지라 전환 단계가 없다 — 항상 'still'
  return 'still';
}
function drState() { return drPreviewPhase(); }
function syncDressroomChar() {
  if (!drStill || !dressroomEl) return;
  const pv = document.querySelector('#drPreview');
  if (pv) pv.dataset.anim = drState();
  if (dressroomEl.hidden) return;
  const base = OUTFIT_CHAR_BASE[drPreviewOutfit()] || 'basic';
  const file = `${base}-still`;
  const clipName = `${base}-18`;     // dataset.clip은 기존 테스트 호환용 이름(실제 파일은 front-still.png)
  const path = drStillPath(base);
  if (drStill.dataset.file !== file || drStill.dataset.clip !== clipName || drStill.getAttribute('src') !== path) {
    drStill.dataset.file = file;
    drStill.dataset.clip = clipName;
    drStill.dataset.outfitBase = base;
    drStill.src = path;              // 카드 탭 → 즉시 그 옷의 정면 정지 이미지로 교체(애니메이션 없음)
  }
}

/* ─────────────────────────── 옷장 카드 ─────────────────────────── */

function renderWardrobe() {
  const inWardrobe = ui.tab === 'home' && ui.homePhase.indexOf('wardrobe') === 0;
  wardrobeCard.hidden = true;      // 예전 옷 선택 카드는 보여 주지 않는다 → 안내 말풍선 탭 후 드레스룸(IMG_4213)
  const homeHint = $('#homeHint');
  if (homeHint) homeHint.hidden = inWardrobe;
  const showDr = inWardrobe && ui.dressroom && !board.open && !ui.celebrating && !!state.settings.overlays;
  dressroomEl.hidden = !showDr;
  syncDressroomChar();
  if (!showDr) return;
  buildDressroom();
  const curName = OUTFIT_NAME[state.outfit] || '기본 복';
  drPreviewLabel.textContent = `지금 입은 옷: ${curName}`;
  const busy = ui.homePhase === 'wardrobe-change';
  // native disabled/aria-disabled 대신 class로만 표시 — 갈아입는 중 클릭은 핸들러에서 무시한다
  drWear.disabled = false;
  drWear.removeAttribute('aria-disabled');
  drWear.classList.toggle('is-busy', busy);
  drWear.textContent = busy ? '갈아입는 중…' : '갈아입기';
  $$('.dr-tab', drTabs).forEach((b) => {
    const on = b.dataset.drTab === ui.dressroomTab;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('.dr-outfit', dressroomEl).forEach((b) => {
    const on = Number(b.dataset.drItem) === ui.dressroomSel;
    b.classList.toggle('is-selected', on);
    b.setAttribute('aria-pressed', String(on));
  });
  return;
}

/* ─────────────────────────── 다이얼로그 공통 ─────────────────────────── */

function openDialog(dlg) {
  if (typeof dlg.showModal === 'function') { try { dlg.showModal(); return; } catch (err) { /* noop */ } }
  dlg.setAttribute('open', '');
}
function closeDialog(dlg) {
  if (typeof dlg.close === 'function') { try { dlg.close(); return; } catch (err) { /* noop */ } }
  dlg.removeAttribute('open');
}

[ddayDialog, itemDialog].forEach((dlg) => {
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDialog(dlg); });
});

/* ─────────────────────────── 디데이 관리 다이얼로그 ─────────────────────────── */

$('#ddayManageBtn').addEventListener('click', () => {
  dTitle.value = state.dday.title || '';
  dDate.value = state.dday.date || todayKey();
  dErr.hidden = true;
  openDialog(ddayDialog);
});
dCancel.addEventListener('click', () => closeDialog(ddayDialog));

ddayForm.addEventListener('submit', (e) => {
  e.preventDefault();
  dErr.hidden = true;
  const date = dDate.value;
  if (!date) {
    dErr.textContent = '목표 날짜를 골라 주세요.';
    dErr.hidden = false;
    return;
  }
  state.dday = { title: dTitle.value.trim().slice(0, 20), date };
  saveState();
  renderDday();
  closeDialog(ddayDialog);
  showToast('디데이를 저장했어요');
  if (ui.tab === 'main' && ui.mainPhase === 'broadcast' && bubbleEl.hidden) startBroadcastChain();
});

/* ─────────────────────────── 일정/할 일 추가·수정 다이얼로그 ─────────────────────────── */

let editing = null;   // { mode: 'add' | 'edit', kind: 'today' | 'todo' | 'week', id? }

function syncItemDialogFields() {
  const kind = fKind.value;
  const isTodo = kind === 'todo';
  $$('.event-only', itemForm).forEach((el) => { el.hidden = isTodo; });
  fDateWrap.hidden = isTodo || kind === 'today';
  const noTime = isTodo || fAllDay.checked;
  fStart.disabled = noTime;
  fEnd.disabled = noTime;
  if (isTodo || fAllDay.checked) { fStart.value = ''; fEnd.value = ''; }
  if (!isTodo && kind === 'week' && !fDate.value) fDate.value = todayKey();
}

function openItemDialog(opts) {
  editing = Object.assign({}, opts);
  fErr.hidden = true;
  const kind = opts.kind || 'today';
  fKind.value = kind;
  fKindWrap.hidden = opts.mode === 'edit';
  itemDlgTitle.textContent = opts.mode === 'edit' ? '수정하기' : '추가하기';
  fTitle.value = '';
  fDate.value = opts.date || todayKey();
  fAllDay.checked = false;
  fStart.value = '';
  fEnd.value = '';
  fMemo.value = '';

  let item = null;
  if (opts.mode === 'edit') {
    if (kind === 'todo') {
      const f = findTodoAnywhere(opts.id);
      if (!f) return;
      item = f.item;
      editing.list = f.list;
    } else {
      const f = findEventAnywhere(opts.id);
      if (!f) return;
      item = f.item;
      editing.list = f.list;
    }
    if (kind === 'todo') {
      fTitle.value = item.text;
    } else {
      fTitle.value = item.title;
      fDate.value = item.date || todayKey();
      fAllDay.checked = !!item.allDay;
      fStart.value = item.start || '';
      fEnd.value = item.end || '';
      fMemo.value = item.memo || '';
    }
  }
  syncItemDialogFields();
  openDialog(itemDialog);
  setTimeout(() => { try { fTitle.focus(); } catch (err) { /* noop */ } }, 60);
}

fKind.addEventListener('change', syncItemDialogFields);
fAllDay.addEventListener('change', syncItemDialogFields);
itemCancel.addEventListener('click', () => closeDialog(itemDialog));

itemForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!editing) return;
  fErr.hidden = true;
  const kind = fKind.value;
  const title = fTitle.value.trim();
  if (!title) {
    fErr.textContent = '제목을 적어 주세요.';
    fErr.hidden = false;
    fTitle.focus();
    return;
  }

  let warnMsg = null;       // 구글 반영은 실패했지만 기기에는 저장한 경우의 안내(마지막 토스트를 덮지 않도록)
  if (kind === 'todo') {
    if (editing.mode === 'edit') {
      const f = findTodoAnywhere(editing.id);
      if (!f) return;
      const nextText = title.slice(0, 60);
      if (f.list === 'google' && googleIsLinked('tasks')) {
        if (!googleHasToken()) { googleAuthPrompt(); return; }
        try {
          await googleApi('tasks', googleTaskPath(f.item), { method: 'PATCH', body: { title: nextText } });
        } catch (err) { googleNotifyError('구글 할 일을 수정하지 못했어요', err); return; }
      }
      f.item.text = nextText;
    } else {
      const newTodo = { id: uid(), text: title.slice(0, 60), done: false, date: todayKey() };
      if (googleIsLinked('tasks')) {
        if (!googleHasToken()) { googleAuthPrompt(); return; }
        try {
          // 구글 할 일(Tasks)에 새 할 일 추가 — 메인에서 고른 목록(‘전체 목록’이면 기본 목록)으로
          const targetListId = googleMainAddListId();
          const created = await googleApi('tasks', `/lists/${encodeURIComponent(targetListId)}/tasks`, { method: 'POST', body: { title: newTodo.text } });
          if (created && created.id) {
            state.googleTasks.push({ id: `gt:${targetListId}:${created.id}`, googleTaskId: created.id, googleTaskListId: targetListId, googleTaskListTitle: googleListTitleOf(targetListId), source: 'google', text: newTodo.text, done: false, date: todayKey() });
          } else {
            state.todos.push(newTodo);
          }
        } catch (err) {
          if (err && err.googleAuth) googleAuthPrompt();
          else warnMsg = '구글 할 일에 추가하지 못했어요 — 기기에만 저장했어요';
          state.todos.push(newTodo);
        }
      } else {
        state.todos.push(newTodo);
      }
    }
  } else {
    const allDay = fAllDay.checked;
    const payload = {
      title: title.slice(0, 60),
      allDay,
      start: allDay ? '' : (fStart.value || ''),
      end: allDay ? '' : (fEnd.value || ''),
      memo: fMemo.value.trim().slice(0, 120),
    };
    if (kind === 'week') {
      const date = fDate.value || todayKey();
      if (!inThisWeek(date) && !editing.anyDate) {
        fErr.textContent = '이번 주(월~일) 안의 날짜를 골라 주세요.';
        fErr.hidden = false;
        return;
      }
      payload.date = date;
    }
    if (payload.start && payload.end && payload.end < payload.start) {
      fErr.textContent = '끝 시간이 시작 시간보다 빨라요.';
      fErr.hidden = false;
      return;
    }
    const dateKey = payload.date || todayKey();
    if (editing.mode === 'edit') {
      const f = findEventAnywhere(editing.id);
      if (!f) return;
      if (f.list === 'google') {
        if (googleIsLinked('calendar')) {
          if (!googleHasToken()) { googleAuthPrompt(); return; }
          try {
            await googleApi('calendar', `/calendars/primary/events/${encodeURIComponent(f.item.googleId)}`, { method: 'PATCH', body: googleEventBody(payload, dateKey) });
          } catch (err) { googleNotifyError('구글 캘린더에서 수정하지 못했어요', err); return; }
        }
        Object.assign(f.item, payload, { date: dateKey });
      } else {
        Object.assign(f.item, payload);
      }
    } else if (googleIsLinked('calendar')) {
      // 구글 캘린더에 새 일정 추가(POST /calendars/primary/events) — 성공하면 googleEvents 에 넣어 이후 삭제·수정도 구글과 오간다
      if (!googleHasToken()) { googleAuthPrompt(); return; }
      try {
        const created = await googleApi('calendar', '/calendars/primary/events', { method: 'POST', body: googleEventBody(payload, dateKey) });
        if (created && created.id) {
          state.googleEvents.push(Object.assign({ id: `g:${created.id}`, googleId: created.id, source: 'google', done: false }, payload, { date: dateKey }));
        } else if (kind === 'week') {
          state.weekEvents.push(Object.assign({ id: uid(), done: false }, payload));
        } else {
          state.events.push(Object.assign({ id: uid(), done: false }, payload));
        }
      } catch (err) {
        if (err && err.googleAuth) googleAuthPrompt();
        else warnMsg = '구글 캘린더에 추가하지 못했어요 — 기기에만 저장했어요';
        if (kind === 'week') state.weekEvents.push(Object.assign({ id: uid(), done: false }, payload));
        else state.events.push(Object.assign({ id: uid(), done: false }, payload));
      }
    } else if (kind === 'week') {
      state.weekEvents.push(Object.assign({ id: uid(), done: false }, payload));
    } else {
      state.events.push(Object.assign({ id: uid(), done: false }, payload));
    }
  }

  const wasAdd = editing.mode === 'add';
  const wasAnyDate = !!editing.anyDate;
  saveState();
  if (wasAdd) {
    const keyMap = { today: 'todayEvents', todo: 'todos', week: 'weekEvents' };
    ui.open[keyMap[kind]] = true;
  }
  renderAccordions();
  renderBoard();
  renderCalendar();
  applyOverlays();
  closeDialog(itemDialog);
  showToast(warnMsg || (wasAdd ? '추가했어요' : '수정했어요'));
  if (wasAnyDate && ui.cal.open) renderCalendar();
  if (ui.tab === 'main' && ui.mainPhase === 'broadcast' && bubbleEl.hidden) startBroadcastChain();
});

/* ─────────────────────────── 클릭 위임 ─────────────────────────── */

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-action], [data-home-go], [data-board-tab], [data-menu-tab], [data-outfit]');
  if (!t) return;

  if (t.dataset.homeGo) {
    const go = t.dataset.homeGo;
    if (ui.tab !== 'home') return;
    if (board.open) closeBoard({ silent: true });
    if (go === 'house') { ui.homePhase = 'house'; hideBubble(); applyOverlays(); player.play(['06'], { loop: true }); }
    else if (go === 'interior') goInterior();
    else if (go === 'wardrobe') {
      enterWardrobe();
      /* 2026-12-28 프리뷰: 일반 모드의 'Closet' 버튼은 누르면 바로 옷장 드레스룸으로 이동 */
      if (!isEditorMode()) openDressroom();
    }
    return;
  }
  if (t.dataset.boardTab) { board.tab = t.dataset.boardTab; renderBoard(); return; }
  if (t.dataset.menuTab) {
    // 편집 중에는 버튼 탭으로 화면이 넘어가지 않고 해당 글자만 편집한다
    if (ui.menuEditing) { const b = t.querySelector('b'); if (b) { try { b.focus(); } catch (err) { /* noop */ } } e.preventDefault(); return; }
    openBriefing(t.dataset.menuTab); return;
  }
  if (t.dataset.outfit) {
    if (t.disabled) return;
    if (ui.homePhase !== 'wardrobe-preview') return;
    if (!canWearOutfit(t.dataset.outfit)) return;    // 일반 모드: 준비 중인 옷(가쿠란 등)은 선택조차 하지 않는다(드레스룸 핸들러가 토스트 안내)
    ui.wardrobeSel = t.dataset.outfit;
    renderWardrobe();
    return;
  }

  switch (t.dataset.action) {
    case 'toggle-acc': {
      ui.open[t.dataset.key] = !ui.open[t.dataset.key];
      renderAccordions();
      break;
    }
    case 'open-calendar': openCalendar(); break;
    case 'toggle-todo': toggleTodo(t.dataset.id); break;
    case 'toggle-event': toggleEvent(t.dataset.list, t.dataset.id); break;
    case 'delete-todo': deleteTodo(t.dataset.id); break;
    case 'delete-event': deleteEvent(t.dataset.list, t.dataset.id); break;
    case 'edit-todo': openItemDialog({ mode: 'edit', kind: 'todo', id: t.dataset.id }); break;
    case 'edit-event': openItemDialog({ mode: 'edit', kind: t.dataset.kind === 'week' ? 'week' : 'today', id: t.dataset.id }); break;
    case 'add-item': {
      const map = { todayEvents: 'today', todos: 'todo', weekEvents: 'week' };
      openItemDialog({ mode: 'add', kind: map[t.dataset.kind] || 'today' });
      break;
    }
    case 'toggle-study': toggleStudy(t.dataset.id); break;
    default: break;
  }
});

/* 탭 버튼 */
$$('.tab').forEach((btn) => btn.addEventListener('click', () => setTab(btn.dataset.tab)));

/* 핫스팟 (투명 탭 영역) — 장면 상태에 맞는 동작만 */
stage.addEventListener('click', (e) => {
  const hot = e.target.closest('[data-hot]');
  if (!hot || hot.hidden) return;
  onHotspot(hot.dataset.hot);
});

function onHotspot(name) {
  if (board.open || ui.celebrating) return;
  if (ui.tab === 'home') {
    if (ui.homePhase === 'house') {
      if (name === 'mailbox') openMailboxBoard();
      else if (name === 'door') enterHouse();
      else if (name === 'riku-home') talkRikuHome();
    } else if (ui.homePhase === 'interior') {
      if (name === 'wardrobe') enterWardrobe();
      else if (name === 'exit') exitHouse();
    } else if (ui.homePhase === 'wardrobe-preview' || ui.homePhase === 'wardrobe-done') {
      if (name === 'exit') exitHouse();
    }
  } else if (ui.tab === 'study') {
    if (name === 'kuri') talkKuri();
    else if (name === 'riku-study') talkRiku();
  } else if (ui.tab === 'exercise') {
    if (name === 'riku-ex') askExercise();
  }
}

/* 말풍선 탭 → 다음 대사 / 공부 탭에서는 리쿠 답변으로 이어짐 (화살표도 말풍선 안에 있어 같은 동작) */
bubbleEl.addEventListener('click', tapBubble);

/* 메인: 초록 둥근 건너뛰기 버튼 → 바로 03 + 브리핑 메뉴 */
skipBtn.addEventListener('click', () => {
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast') return;
  openBriefingMenu();
});

/* 게시판 닫기 / 뛰로 / 전체 선택·해제 / 추가 */
boardClose.addEventListener('click', () => closeBoard());
boardBack.addEventListener('click', () => closeBoard());
boardAll.addEventListener('click', toggleAllBoard);
boardAdd.addEventListener('click', () => openItemDialog({ mode: 'add', kind: 'todo' }));

/* 운동: 말풍선 안 "예!" 버튼 + 전체완료 토글(나뭇잎 체크 · '전체완료' 글자) + 기록하기(항목 + 시간(분) 저장·수정·삭제) */
exYesBtn.addEventListener('click', () => exerciseDone(null));
exChk.addEventListener('click', toggleExerciseDone);
if (exStatus) exStatus.addEventListener('click', toggleExerciseDone);
exForm.addEventListener('submit', (e) => {
  e.preventDefault();
  exErr.hidden = true;
  const v = parseExerciseInput(exText.value, exMinutes.value);
  if (v.error) {
    exErr.textContent = v.error;
    exErr.hidden = false;
    (String(exText.value).trim() ? exMinutes : exText).focus();
    return;
  }
  const rec = ensureExerciseRec();
  rec.records.push({ id: uid(), text: v.text, minutes: v.minutes });
  saveState();
  exText.value = '';
  exMinutes.value = '';
  ui.exEditingId = null;
  exText.blur();
  exMinutes.blur();
  renderExercise();
  showToast('기록을 저장했어요');
});

/* 기록하기 목록: 수정 → 그 자리에서 입력칸(저장/취소), 삭제 → 확인 뒤 삭제 */
exLog.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-ex-action]');
  if (!btn) return;
  const act = btn.dataset.exAction;
  const id = btn.dataset.id;
  const rec = ensureExerciseRec();
  const idx = rec.records.findIndex((r) => r.id === id);
  if (idx < 0) return;
  if (act === 'edit') {
    ui.exEditingId = id;
    renderExerciseLog();
    const inp = exLog.querySelector('.ex-log-item.is-editing .ex-edit-text');
    if (inp) { try { inp.focus(); inp.select(); } catch (err) { /* noop */ } }
    return;
  }
  if (act === 'cancel-edit') { ui.exEditingId = null; renderExerciseLog(); return; }
  if (act === 'delete') {
    const it = rec.records[idx];
    if (!window.confirm(`"${it.text}" 기록을 삭제할까요?`)) return;
    rec.records.splice(idx, 1);
    if (ui.exEditingId === id) ui.exEditingId = null;
    saveState();
    renderExercise();
    showToast('기록을 삭제했어요');
    return;
  }
  if (act === 'save-edit') {
    const li = btn.closest('.ex-log-item');
    const tIn = li.querySelector('.ex-edit-text');
    const mIn = li.querySelector('.ex-edit-min');
    const errEl = li.querySelector('[data-ex-err]');
    const v = parseExerciseInput(tIn.value, mIn.value);
    if (v.error) {
      if (errEl) { errEl.textContent = v.error; errEl.hidden = false; }
      (String(tIn.value).trim() ? mIn : tIn).focus();
      return;
    }
    rec.records[idx].text = v.text;
    rec.records[idx].minutes = v.minutes;
    ui.exEditingId = null;
    saveState();
    renderExercise();
    showToast('기록을 수정했어요');
  }
});

/* 공부: 초기화 — 구글 할 일 연결 시 선택한 목록의 완료 항목을 needsAction 으로 되돌린다 */
studyResetBtn.addEventListener('click', async () => {
  const items = studyTasks();
  const googleItems = items.filter((s) => s.source === 'google');
  if (googleItems.length && googleIsLinked('tasks')) {
    if (!googleHasToken()) { googleAuthPrompt(); return; }
    for (const it of googleItems.filter((s) => s.done)) {
      try {
        await googleApi('tasks', googleTaskPath(it), { method: 'PATCH', body: { status: 'needsAction' } });
        it.done = false;
      } catch (err) { googleNotifyError('구글 할 일을 초기화하지 못했어요', err); return; }
    }
    saveState();
    renderStudy();
    renderAccordions();
    renderBoard();
    renderCalendar();
    if (ui.tab === 'study') talkKuri();
    showToast(`오늘 ${tabLabel('study')} 체크를 초기화했어요`);
    return;
  }
  state.study.forEach((s) => { s.done = false; });
  saveState();
  renderStudy();
  if (ui.tab === 'study') talkKuri();
  showToast(`오늘 ${tabLabel('study')} 체크를 초기화했어요`);
});

/* 공부 탭 — 2026-12-29: 연동할 구글 할 일 목록 선택 · 새로고침 · 새 할 일 추가 */
if (studyListSelect) studyListSelect.addEventListener('change', () => setGoogleStudyList(studyListSelect.value));
if (studySyncBtn) studySyncBtn.addEventListener('click', async () => {
  if (!googleIsLinked('tasks')) return;
  if (!googleHasToken()) { googleAuthPrompt(); return; }
  studySyncBtn.classList.add('is-busy');
  try { await googleSyncTasks({ silent: false }); } finally { studySyncBtn.classList.remove('is-busy'); }
});
if (studyAddForm) studyAddForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!googleStudyUsesTasks()) return;
  const text = String(studyAddText.value || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!text) { showToast('할 일 내용을 적어 주세요'); try { studyAddText.focus(); } catch (err) { /* noop */ } return; }
  if (!googleHasToken()) { googleAuthPrompt(); return; }
  const listId = googleStudyListId();
  try {
    const created = await googleApi('tasks', `/lists/${encodeURIComponent(listId)}/tasks`, { method: 'POST', body: { title: text } });
    if (!created || !created.id) throw new Error('no created id');
    state.googleTasks.push({
      id: `gt:${listId}:${created.id}`, googleTaskId: created.id,
      googleTaskListId: listId, googleTaskListTitle: googleStudyListTitle(),
      source: 'google', text, done: false, date: todayKey(),
    });
    studyAddText.value = '';
    saveState();
    renderAllAfterGoogle();
    showToast(`‘${googleStudyListTitle() || tabLabel('study')}’ 목록에 추가했어요`);
  } catch (err) {
    googleNotifyError('구글 할 일에 추가하지 못했어요', err);
  }
});

/* 메인 오늘의 할 일 — 아코디언 안 목록 선택 줄(#mainTodoListSelect, 아코디언을 다시 그릴 때마다 생김) */
if (accHost) accHost.addEventListener('change', (e) => {
  const sel = e.target && e.target.closest ? e.target.closest('#mainTodoListSelect') : null;
  if (!sel) return;
  setGoogleMainList(sel.value);
});

/* 메인: 버튼들 */
$('#mainAddBtn').addEventListener('click', () => openItemDialog({ mode: 'add', kind: 'today' }));

/* 옷장 카드 버튼 (예전 카드 — 숨김 상태, 드레스룸 버튼은 아래 별도 핸들러) */
wdOptions.addEventListener('click', () => { /* 위임 핸들러가 처리 */ });
wdPrimary.addEventListener('click', () => {
  if (ui.homePhase === 'wardrobe-done') {
    ui.homePhase = 'wardrobe-preview';
    ui.wardrobeSel = state.outfit;
    applyOverlays();
    player.play([previewClip()], { loop: true });
    showBubble(getWardrobeLines(), { sticky: true, onTap: openDressroom });
    return;
  }
  if (ui.homePhase === 'wardrobe-preview') changeOutfit();
});
wdSecondary.addEventListener('click', () => {
  if (ui.tab !== 'home') return;
  goInterior();
});

/* 드레스룸: 상의/하의/모자/신발 탭 · 아이템 그리드 · 돌아가기/갈아입기 */
drTabs.addEventListener('click', (e) => {
  const t = e.target.closest('[data-dr-tab]');
  if (!t) return;
  ui.dressroomTab = t.dataset.drTab;
  $$('.dr-tab', drTabs).forEach((b) => {
    const on = b === t;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
});
dressroomEl.addEventListener('click', (e) => {
  const it = e.target.closest('[data-dr-item]');
  if (!it || it.hidden || !it.dataset.outfit) return;
  if (!canWearOutfit(it.dataset.outfit)) { showToast(DEPLOY_NOTICE); return; }   // 일반 모드: 민트 후드·기본 복만 바로 갈아입기, 가쿠란 등은 "아직 준비 중입니다"만
  if (ui.homePhase === 'wardrobe-change') return;      // 갈아입는 중에는 다른 아이콘 무시
  const idx = Number(it.dataset.drItem);
  ui.dressroomSel = idx;
  ui.wardrobeSel = it.dataset.outfit;     // 기본 복·민트 후드·가쿠란 카드에서 고른 옷
  renderWardrobe();
  changeOutfit({ fromCard: true });       // 아이콘을 누르면 그 옷의 정면 정지 이미지로 바로 바뀐다
});
drBack.addEventListener('click', closeDressroom);
drWear.addEventListener('click', () => {
  if (ui.homePhase === 'wardrobe-change') return;
  if (ui.homePhase === 'wardrobe-done') {
    ui.homePhase = 'wardrobe-preview';
    ui.wardrobeSel = state.outfit;
    ui.dressroom = false;
    ui.dressroomSel = null;
    applyOverlays();
    player.play([previewClip()], { loop: true });
    showBubble(getWardrobeLines(), { sticky: true, onTap: openDressroom });
    return;
  }
  if (ui.homePhase === 'wardrobe-preview') changeOutfit();
});

/* 우체통 할 일 패널: 왼쪽 위/아래 화살표 스크롤 + 금색 스크롤 핸들 */
function updateMailScrollThumb() {
  if (!mailScrollThumb) return;
  const max = boardList.scrollHeight - boardList.clientHeight;
  const ratio = max > 0 ? Math.max(0, Math.min(1, boardList.scrollTop / max)) : 0;
  mailScrollThumb.style.top = `${(ratio * 72).toFixed(1)}%`;
  mailScrollThumb.style.opacity = max > 0 ? '1' : '0.35';
}
mailScrollUp.addEventListener('click', () => boardList.scrollBy({ top: -Math.max(40, boardList.clientHeight * 0.6), behavior: 'smooth' }));
mailScrollDown.addEventListener('click', () => boardList.scrollBy({ top: Math.max(40, boardList.clientHeight * 0.6), behavior: 'smooth' }));
boardList.addEventListener('scroll', updateMailScrollThumb);

/* 홈 집 안: 바닥 빈 곳을 터치하면 리쿠가 그 자리로 걸어간다 (좌우 반전 + 살짝 걷는 움직임) */
if (interiorTap) {
  interiorTap.addEventListener('click', (e) => {
    if (ui.tab !== 'home' || ui.homePhase !== 'interior') return;
    const sr = stage.getBoundingClientRect();
    const sw = stage.clientWidth || sr.width;
    const sh = stage.clientHeight || sr.height;
    const nx = (e.clientX - (sr.left + stage.clientLeft)) / sw;
    const ny = (e.clientY - (sr.top + stage.clientTop)) / sh;
    const tx = Math.max(0.16, Math.min(0.86, nx));
    const ty = Math.max(0.72, Math.min(0.94, ny));
    const th = 0.46 + ((ty - 0.72) / 0.22) * 0.10;   // 뒤쪽(작은 y)일수록 작게
    rikuWalk.tx = tx; rikuWalk.ty = ty; rikuWalk.th = th;
  });
}

/* v3 레이어 합성 비활성화 — 원본 클린 클립을 그대로 재생한다 (집 안 이동·v3 장면은 원본과 달라 사용 안 함) */

/* 상단 '영상만' 버튼은 2026-12-28 제거 — 오버레이 숨김 토글 없음 */

/* ─────────────────────────── 데모 초기화 ─────────────────────────── */

$('#resetDemo').addEventListener('click', () => {
  if (!window.confirm('데모 데이터를 처음 상태로 되돌릴까요? (이 기기에 저장한 내용이 지워져요)')) return;
  state = buildSeedState();
  saveState();
  ui.mainStarted = false;
  ui.mainPhase = 'broadcast';
  ui.menuVisible = false;
  ui.homePhase = 'house';
  ui.exPhase = 'loop';
  ui.studyPhase = 'kuri';
  ui.wardrobeSel = null;
  ui.dressroom = false;
  ui.dressroomSel = null;
  ui.drOverride = null;
  ui.celebrating = false;
  ui.open = { todayEvents: false, todos: false, weekEvents: false };
  ui.exEditingId = null;
  ui.panelsCollapsed = false;
  if (ui.tabEditing) cancelTabEdit();
  if (board.open) closeBoard({ silent: true });
  if (ui.cal.open) closeCalendar();
  exText.value = '';
  exMinutes.value = '';
  exErr.hidden = true;
  lastDayKey = todayKey();
  renderDday();
  renderClock();
  renderAccordions();
  renderStudy();
  renderExercise();
  renderTabLabels();
  applyPanelsCollapsed();
  applyOverlays();
  setTab('main');
  showToast('데모 데이터를 처음으로 되돌렸어요');
  if (googleHasToken() && (googleIsLinked('calendar') || googleIsLinked('tasks'))) googleSyncAll({ announce: false });
});

/* ─────────────────────────── 토스트 ─────────────────────────── */

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2400);
}

/* ─────────────────────────── 스테이지 배율 (--px = 너비/960) ─────────────────────────── */

function updateStageScale() {
  const w = stage.clientWidth || 360;
  stage.style.setProperty('--px', `${(w / 960).toFixed(4)}px`);
  if (bub.full && !bub.typing) fitBubble();
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updateStageScale).observe(stage);
window.addEventListener('resize', () => { updateStageScale(); renderMenuLabels(); renderTabLabels(); });
window.addEventListener('orientationchange', () => setTimeout(() => { updateStageScale(); renderMenuLabels(); renderTabLabels(); }, 250));

/* ─────────────────────────── 대기 중 리액션 (홈=wave, 메인=music-note) ─────────────────────────── */

let idleTimer = null;
function resetIdleTimer() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    try { maybeIdleReaction(); } catch (err) { /* noop */ }
    resetIdleTimer();
  }, 9000 + Math.random() * 5000);
}
function maybeIdleReaction() {
  if (document.hidden || board.open || !state.settings.overlays || ui.celebrating) return;
  if (ui.tab === 'main' && ui.mainPhase === 'broadcast' && video.paused === false && bubbleEl.hidden && currentClip && currentClip.file !== BROADCAST_UNIFIED_FILE) {
    player.play(['r-music', '01'], { loop: true });
  } else if (ui.tab === 'home' && ui.homePhase === 'house') {
    player.play(['r-wave', '06'], { loop: true });
  }
}
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));

/* ─────────────────────────── 오프닝 영상 (첫 진입 / ?opening=1) ─────────────────────────── */

let openingActive = false;
let openingVideoEl = null;
let openingRaf = 0;
let openingAppStarted = false;
let openingBlocked = false;
let openingHintTimer = 0;
let openingMintFailed = false;     // 민트 오프닝(opening_mint.mp4) 로드 실패 → 기본 오프닝으로 한 번 폴백

/* 지금 입은 옷(state.outfit)에 맞는 오프닝 영상·포스터 — 민트 후드는 아잉 날개옷 오프닝 */
function openingSrcForOutfit() {
  return (state.outfit === 'mint' && !openingMintFailed) ? OPENING_SRC_MINT : OPENING_SRC;
}
function openingPosterForOutfit() {
  return state.outfit === 'mint' ? OPENING_POSTER_MINT : OPENING_POSTER;
}

function openingForced() {
  try { return new URLSearchParams(location.search).get('opening') === '1'; } catch (err) { return false; }
}
function openingSeen() {
  try { return sessionStorage.getItem(OPENING_KEY) === '1'; } catch (err) { return false; }
}
function markOpeningSeen() {
  try { sessionStorage.setItem(OPENING_KEY, '1'); } catch (err) { /* Safari 사생활 보호 모드 등 저장이 막힌 경우 */ }
}
function shouldPlayOpening() {
  if (openingForced()) return true;
  return !openingSeen();
}

function showOpeningHint(text, dimAfter) {
  if (!openingHint) return;
  clearTimeout(openingHintTimer);
  openingHint.textContent = text;
  openingHint.hidden = false;
  openingHint.classList.remove('is-dim');
  if (dimAfter) {
    openingHintTimer = setTimeout(() => { if (!openingBlocked) openingHint.classList.add('is-dim'); }, dimAfter);
  }
}

/* 오프닝 오버레이·영상 DOM 정리 */
function teardownOpening() {
  clearTimeout(openingHintTimer);
  if (openingRaf) { cancelAnimationFrame(openingRaf); openingRaf = 0; }
  if (openingHint) { openingHint.hidden = true; openingHint.classList.remove('is-dim'); }
  const v = openingVideoEl;
  openingVideoEl = null;
  if (v) {
    try { v.pause(); } catch (err) { /* noop */ }
    try { v.removeAttribute('src'); v.load(); } catch (err) { /* noop */ }
    v.remove();
  }
}

/* 스테이지 아래 영역(.tabs·.panels)을 부드럽게 드러낸다 — 오프닝 재생 중에는 body.is-opening 으로 숨김 */
function revealBelowStage() {
  if (!document.body.classList.contains('is-opening')) return;
  document.body.classList.remove('is-opening');
  document.body.classList.add('opening-reveal');
  setTimeout(() => document.body.classList.remove('opening-reveal'), OPENING_FADE_MS + 120);
}

/* 아래 첫 장면(메인 탭 아침 방송 01u) 시작. 오프닝이 이미 01을 시작한 경우 한 번만 실행 */
function startFirstSceneUnderOpening() {
  if (openingAppStarted) return;
  openingAppStarted = true;
  enterMainTab();
}

function revealFirstScene(mode) {
  if (!openingActive) return;
  openingActive = false;
  markOpeningSeen();
  startFirstSceneUnderOpening();
  revealBelowStage();
  resumeAudioContext();              // 오프닝이 끝나면(또는 건너뛰면) BGM 시작 — 컨텍스트가 아직 suspend 면 resume 뒤 시작
  const wait = mode === 'skip' ? OPENING_SKIP_FADE_MS : OPENING_FADE_MS;
  openingEl.classList.remove('is-leaving', 'is-skip');
  if (mode === 'skip') openingEl.classList.add('is-skip');
  void openingEl.offsetWidth;                  // transition 재시작
  openingEl.classList.add('is-leaving');
  setTimeout(() => {
    openingEl.hidden = true;
    openingEl.classList.remove('is-leaving', 'is-skip');
    teardownOpening();
  }, wait + 40);
}

/* 영상 로드 실패·재생 불가 폴백: 오프닝을 즉시 닫고 첫 장면으로 */
function finishOpeningNow() {
  if (!openingActive) return;
  openingActive = false;
  markOpeningSeen();
  startFirstSceneUnderOpening();
  revealBelowStage();
  resumeAudioContext();
  openingEl.hidden = true;
  openingEl.classList.remove('is-leaving', 'is-skip');
  teardownOpening();
}

function openingMonitor() {
  openingRaf = 0;
  if (!openingActive) return;
  const v = openingVideoEl;
  if (!v) return;
  const d = v.duration;
  if (v.ended || (isFinite(d) && d > 0 && d - v.currentTime <= OPENING_CROSS_SEC)) {
    revealFirstScene('natural');
    return;
  }
  openingRaf = requestAnimationFrame(openingMonitor);
}

function tryPlayOpening() {
  const v = openingVideoEl;
  if (!v) return;
  let p;
  try { p = v.play(); } catch (err) { p = null; }
  if (p && typeof p.then === 'function') {
    p.then(() => {
      if (!openingActive) return;
      openingBlocked = false;
      showOpeningHint('탭하면 건너뛰기', 2200);
      if (!openingRaf) openingRaf = requestAnimationFrame(openingMonitor);
    }).catch(() => {
      if (!openingActive) return;
      // iOS 저전력 모드 등으로 자동 재생이 막히면 첫 탭이 '재생 시작'이 되게 안내한다
      openingBlocked = true;
      showOpeningHint('탭해서 재생', 0);
    });
  } else if (openingActive && !openingRaf) {
    openingRaf = requestAnimationFrame(openingMonitor);
  }
}

function startOpening() {
  openingActive = true;
  openingBlocked = false;
  openingAppStarted = false;
  openingMintFailed = false;
  document.body.classList.remove('opening-reveal');
  document.body.classList.add('is-opening');   // 스테이지 아래 영역(.tabs·.panels) 숨김
  openingEl.hidden = false;
  openingEl.classList.remove('is-leaving', 'is-skip');
  showOpeningHint('탭하면 건너뛰기', 2600);
  const v = document.createElement('video');
  openingVideoEl = v;
  v.id = 'openingVideo';
  v.className = 'opening-video';
  v.muted = true;
  v.defaultMuted = true;
  v.playsInline = true;
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  v.setAttribute('webkit-playsinline', '');
  v.autoplay = true;
  v.preload = 'auto';
  v.setAttribute('disablepictureinpicture', '');
  v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
  v.setAttribute('aria-label', '모여봐요 리쿠의 숲 오프닝');
  v.poster = openingPosterForOutfit();
  v.src = openingSrcForOutfit();
  openingEl.insertBefore(v, openingHint);
  v.addEventListener('ended', () => { if (openingActive) revealFirstScene('natural'); });
  v.addEventListener('error', () => {
    if (!openingActive) return;
    // 민트 오프닝을 못 불러오면 기본 오프닝으로 한 번 폴백하고, 그것도 실패하면 오프닝을 닫고 첫 장면으로
    if (state.outfit === 'mint' && !openingMintFailed) {
      openingMintFailed = true;
      v.poster = OPENING_POSTER;
      v.src = OPENING_SRC;
      tryPlayOpening();
      return;
    }
    finishOpeningNow();
  });
  tryPlayOpening();
}

function onOpeningTap() {
  if (!openingActive) return;
  const v = openingVideoEl;
  // 자동재생이 막혀 멈춰 있으면 이 탭은 건너뛰기가 아니라 재생 시작
  if (openingBlocked && v && v.paused) {
    openingBlocked = false;
    tryPlayOpening();
    return;
  }
  revealFirstScene('skip');
}

if (openingEl) {
  openingEl.addEventListener('click', onOpeningTap);
  openingEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpeningTap(); }
  });
}

/* ─────────────────────────── 시작 ─────────────────────────── */

let lastDayKey = todayKey();

function init() {
  syncEditorUI();                 // ?edit=1/localStorage 편집자 모드 표시 반영(배포 모드면 연필 버튼 숨김)
  ensureAudio();                  // Web Audio · 효과음 버퍼 미리 준비 (재생은 첫 터치 unlock 뒤)
  renderSoundUI();
  renderGoogleUI();               // 구글 연동 버튼 상태 표시(연결 전/연결됨/재연결)
  updateStageScale();
  renderDday();
  renderClock();
  renderHowto();                  // ★ how to — 기본 접힘 · 현재 탭(main) 문구
  renderClockUI();
  if (clockSet.weather !== false) fetchWeatherForZone(clockSet.zone);   // 날씨 표시 ON 일 때만 Open-Meteo 로 조회
  renderAccordions();
  renderStudy();
  renderExercise();
  renderTabLabels();
  applyPanelsCollapsed();
  applyOverlays();
  loadOutfitSceneManifest();      // 옷별 장면 영상 세트 목록(media/scene-outfits.json) 읽기 — mint 12종 세트 반영

  /* 탭 UI 초기 상태 */
  $$('.tab').forEach((b) => {
    const on = b.dataset.tab === 'main';
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== 'main'; });

  /* 첫 진입: 오프닝 영상이 있으면 먼저 재생(끝나면/건너뛰면 그 안에서 메인 탭 아침 방송 01 시작), 아니면 바로 메인 탭 아침 방송 */
  if (openingEl && shouldPlayOpening()) startOpening();
  else enterMainTab();

  /* 시계·디데이 1초마다 갱신 (자정이 지나면 날짜·D-day 갱신 + 못 끝낸 할 일 다음날로 이월) */
  setInterval(() => {
    renderClock();
    renderDday();
    const k = todayKey();
    if (k !== lastDayKey) {
      lastDayKey = k;
      rollOverTodos();
      renderAccordions();
      renderBoard();
      applyOverlays();
    }
  }, 1000);

  /* 자동 재생이 막혔을 때(iOS 저전력 모드 등) 화면을 한 번 터치하면 다시 재생 시도
     (끝까지 재생된 영상(ended)은 터치해도 처음부터 다시 틀지 않는다 — 마지막 프레임 정지 유지) */
  stage.addEventListener('pointerdown', () => { if (video.paused && !video.ended) ensurePlaying(); }, { passive: true });

  /* 다른 앱/탭에 갔다가 돌아오면 재생 유지 (+ 오디오 컨텍스트가 잠겼으면 다시 깨운다) */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (audio.unlocked) resumeAudioContext();
    if (video.paused && !video.ended && video.getAttribute('src')) ensurePlaying();
  });

  resetIdleTimer();
}

init();
