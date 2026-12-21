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
const TABS = ['main', 'home', 'exercise', 'study'];
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
/* 브리핑 메뉴 버튼 제목 기본값 — 연필 버튼으로 편집한 값은 state.menuLabels에 저장된다 */
const MENU_DEFAULT_LABELS = ['오늘의 일정', '오늘의 할 일', '이번 주 일정'];

/* 클립 정의 — work/riku-clips-clean/riku-forest-clips-clean 의 깨끗한 클립 그대로.
 *  startAt: 클립 첫 프레임(장면 전환 잔상)을 건너뛰기 위한 시작 오프셋(초) */
const CLIPS = {
  '01': { file: '01_resident-center_broadcast-start.mp4' },
  '02': { file: '02_resident-center_broadcast-talk.mp4' },
  '03': { file: '03_briefing_menu-appear.mp4' },
  '04': { file: '04_briefing_check-clap.mp4' },
  '05': { file: '05_briefing_panel-open.mp4' },
  '06': { file: '06_house_idle-greet.mp4' },
  '07': { file: '07_house_mailbox-idle.mp4' },
  '08': { file: '08_house_celebrate.mp4' },
  '09': { file: '09_house_enter.mp4' },
  '10': { file: '10_house-interior_idle.mp4', startAt: 0.12 },
  '11': { file: '11_house_exit.mp4' },
  '12': { file: '12_exercise_loop.mp4' },
  '13': { file: '13_exercise_ask.mp4' },
  '14': { file: '14_dialogue_kuri-talk.mp4' },
  '15': { file: '15_dialogue_riku-talk.mp4' },
  '16': { file: '16_complete_jump.mp4' },
  '17': { file: '17_complete_celebrate.mp4' },
  '18': { file: '18_wardrobe_preview.mp4' },
  '19': { file: '19_wardrobe_change.mp4' },
  '20': { file: '20_wardrobe_done.mp4' },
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
/* 드레스룸 미리보기 캐릭터 클립 접두어 (media/v2char/<base>-18/19/20.mp4) */
const OUTFIT_CHAR_BASE = { default: 'basic', mint: 'mint', gakuran: 'gakuran' };
/* 메인 홈 옷 반영은 v3 합성 구조 복원이 필요해 보류 — 현재 state.outfit은 드레스룸 미리보기(v2char 클립)에만 반영된다.
   (메인 화면은 배경·캐릭터가 합성된 960×540 clean 클립을 그대로 재생하므로 옷별 홈 클립이 없다) */

const DEFAULT_SETTINGS = { overlays: true };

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
    ['events', 'weekEvents', 'todos', 'study'].forEach((k) => { if (!Array.isArray(st[k])) st[k] = seed[k]; });
    if (!st.exercise || typeof st.exercise !== 'object') st.exercise = {};
    if (!OUTFIT_NAME[st.outfit]) st.outfit = 'default';
    // 메뉴 글자: 3개 문자열이 아니면 기본값으로 채움 (빈 문자열은 해당 기본값으로)
    const ml = Array.isArray(st.menuLabels) ? st.menuLabels : [];
    st.menuLabels = MENU_DEFAULT_LABELS.map((d, i) => {
      const v = typeof ml[i] === 'string' ? ml[i].replace(/\s+/g, ' ').trim().slice(0, 24) : '';
      return v || d;
    });
    st.settings.overlays = st.settings.overlays !== false;
    // 이전 저장분 호환: 할 일에 날짜가 없으면 오늘로
    st.todos.forEach((t) => { if (!t.date) t.date = todayKey(); });
    return st;
  } catch (err) {
    console.warn('[riku-forest] 저장된 상태를 읽지 못해 데모 상태로 시작합니다.', err);
    return seed;
  }
}

let state = loadState();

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
  drOverride: null,            // 드레스룸 미리보기 전용 전환 오버라이드 { phase: 'spin'|'pose'|'bounce', outfit } — 배경 클립(18)과 미리보기 클립(19→20)이 다를 때(기본 복으로 갈아입기)
  irisBusy: false,
  menuEditing: false,          // 브리핑 메뉴 글자 편집 중(연필 버튼으로 시작/완료)
  menuLabelsBackup: null,
  celebrating: false,
  open: { todayEvents: true, todos: false, weekEvents: false },
};

const board = { open: false, type: null, tab: 'todos' };

/* ─────────────────────────── DOM 참조 ─────────────────────────── */

const stage = $('#stage');
const video = $('#bgVideo');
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
const overlayToggle = $('#overlayToggle');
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
const exStatus = $('#exStatus');
const exChk = $('#exChk');
const exForm = $('#exForm');
const exMinutes = $('#exMinutes');
const exErr = $('#exErr');
const toastEl = $('#toast');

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

/* ─────────────────────────── 파생 값 ─────────────────────────── */

function remainingTodos() { return state.todos.filter((t) => !t.done).length; }
function todosOn(dateKey) { return state.todos.filter((t) => (t.date || dateKey) === dateKey); }
function allStudyDone() { return state.study.length > 0 && state.study.every((s) => s.done); }
function exerciseRecord(key = todayKey()) { return state.exercise[key] || null; }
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

function renderClock() {
  const d = new Date();
  const h24 = d.getHours();
  clockAm.textContent = h24 < 12 ? 'AM' : 'PM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  clockTime.textContent = `${h12}:${pad2(d.getMinutes())}`;
  clockDate.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}`;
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
  return Math.max(12, (w / 960) * 30);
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
    bub.autoTimer = setTimeout(nextLine, 5000);
  } else if (bub.loop) {
    bub.autoTimer = setTimeout(nextLine, 6500);
  } else {
    // 한 번 읽고 넘기는 대사: 다 읽으면 잠시 뒤 말풍선을 치워 영상/핫스팟을 가리지 않게
    bub.autoTimer = setTimeout(() => { if (!bub.typing) hideBubble(); }, 7000);
  }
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
function getBroadcastLines() {
  return [
    { name: '리쿠', text: '여러분~! 좋은 아침이에요!' },
    { name: '리쿠', text: '오늘의 일정을 알려드릴게요!' },
    { name: '리쿠', text: () => { const remain = remainingTodos(); return remain > 0 ? `오늘의 할 일은 ${remain}개 남았어요!` : '오늘의 할 일은 모두 끝냈어요!'; } },
    { name: '리쿠', text: '브리핑 메뉴를 열어볼게!' },
  ];
}
function getRikuHomeLines() {
  const remain = remainingTodos();
  return [
    { name: '리쿠', text: remain > 0 ? `오늘의 할 일이 ${remain}개 남았어!` : '오늘의 할 일을 모두 끝냈어! 최고야!' },
  ];
}
function getInteriorLines() {
  return [
    { name: '리쿠', text: '이게 우리 집이야! 편하게 구경해~' },
    { name: '리쿠', text: '옷장을 누르면 옷을 갈아입을 수 있어!' },
  ];
}
function getWardrobeLines() {
  return [
    { name: '리쿠', text: '옷장이야. 어떤 옷으로 갈아입을까?' },
  ];
}
function getExerciseQuestionLines() {
  return [
    { name: '리쿠', text: '오늘 운동 끝나셨나요?' },
  ];
}
function getKuriLines() {
  return [
    { name: '쿠리', text: '얼마나 똑똑해졌어?' },
  ];
}
function getRikuStudyLines() {
  const total = state.study.length;
  const done = state.study.filter((s) => s.done).length;
  return [
    { name: '리쿠', text: total ? `오늘 공부 ${total}개 중 ${done}개 했어!` : '오늘 공부 항목이 아직 없어!' },
    { name: '리쿠', text: (total && done === total) ? '전부 끝냈어! 정말 대단해! 🎉' : '아래 체크리스트에서 남은 걸 확인해 보자!' },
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
  if (ui.dressroom && (currentClipKey === '18_wardrobe_preview' || currentClipKey === '19_wardrobe_change' || currentClipKey === '20_wardrobe_done')) {
    let k = 0.54 / 0.56;
    let flip = false;
    let anim = 'idle';
    if (currentClipKey === '19_wardrobe_change') {
      // 갈아입기: 19 클립 길이 동안 한 바퀴(360도) 빙글 — cos로 가로 폭을 접었다 펴고 뒤집힘은 텍스처 좌우 반전
      const dur = (video.duration && Number.isFinite(video.duration)) ? video.duration : 3;
      const p = Math.max(0, Math.min(1, video.currentTime / dur));
      const c = Math.cos(p * Math.PI * 2);
      flip = c < 0;
      k *= Math.max(0.06, Math.abs(c));
      anim = 'spin';
    } else if (currentClipKey === '20_wardrobe_done') {
      const ended = video.ended || (video.duration && video.currentTime >= video.duration - 0.08);
      if (ended) {
        // 포즈가 끝난 뒤 가만히 서 있을 때도 미세한 아이돌 바운스(1.0 → 1.02 → 1.0, 발밑 고정)
        const b = 0.5 - 0.5 * Math.cos(now * (Math.PI * 2) / 1.5);
        k *= 1 + 0.02 * b;
        anim = 'bounce';
      } else {
        anim = 'pose';
      }
    }
    stage.dataset.rikuAnim = anim;
    const left = 0.50 - 0.50 * k;
    const top = 0.825 - 0.92 * k;
    const x0 = left * 2 - 1, x1 = (left + k) * 2 - 1;
    const y0 = 1 - top * 2, y1 = 1 - (top + k) * 2;
    const uL = flip ? 1 : 0, uR = flip ? 0 : 1;
    return [x0, y0, uL, 0, x0, y1, uL, 1, x1, y0, uR, 0, x1, y1, uR, 1];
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

function setVideo(clip, nativeLoop) {
  // 영상은 원래 클린 클립(media/*.mp4) 그대로 — v3로 새로 그린 장면은 쓰지 않는다
  const src = `media/${clip.file}`;
  currentClipKey = clip.file.replace(/\.mp4$/, '');
  try { video.classList.remove('is-idol-bounce'); } catch (err) { /* noop */ }
  if (currentSrc === src) {
    video.loop = !!nativeLoop;
    try { video.currentTime = clip.startAt || 0; } catch (err) { /* noop */ }
    ensurePlaying();
    return;
  }
  currentSrc = src;
  try { video.pause(); } catch (err) { /* noop */ }
  try { video.removeAttribute('src'); video.load(); } catch (err) { /* noop */ }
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
video.addEventListener('error', () => {
  if (!video.getAttribute('src')) return;
  showToast(`영상을 불러오지 못했어요: ${video.getAttribute('src')}`);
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

function renderOverlayToggle() {
  const raw = !state.settings.overlays;
  overlayToggle.classList.toggle('is-on', raw);
  overlayToggle.setAttribute('aria-pressed', String(raw));
  overlayToggle.textContent = state.settings.overlays ? '영상만' : '오버레이';
}

function renderSceneButtons() {
  $$('[data-home-go]').forEach((btn) => {
    const go = btn.dataset.homeGo;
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
  mmToday.textContent = `${state.events.length}개`;
  mmTodos.textContent = remainingTodos() > 0 ? `${remainingTodos()}개 남음` : '모두 완료!';
  mmWeek.textContent = `${state.weekEvents.filter((e) => inThisWeek(e.date)).length}개`;

  refreshBubbleVisibility();
  renderMailBadge();
  renderWardrobe();
  renderSceneButtons();
  renderOverlayToggle();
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
  };
  if (tab === ui.tab) { applyTab(); return; }
  runWithIris(applyTab);
}

/* ───────── 메인 탭 ───────── */

function startBroadcastChain() {
  // ① 좋은 아침 → ② 일정 안내 → ③ 남은 할 일 N개 → ④ 브리핑 메뉴를 열어볼게! → 탭하면 바로 메뉴
  showBubble(getBroadcastLines(), { sticky: true, onEnd: openBriefingMenu });
}

/* 메인 주민센터 방송: 01을 처음부터 끝까지 1회 재생 → 끝나면 자동으로 브리핑 메뉴(openBriefingMenu). 반복 없음.
   초록 건너뛰기 버튼은 그대로 바로 openBriefingMenu() */
function playMainBroadcastOnce() {
  player.play(['01'], {
    loop: false,
    onEnd: () => { if (ui.tab === 'main' && ui.mainPhase === 'broadcast') openBriefingMenu(); },
  });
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

/* 방송 말풍선 마지막 줄 또는 초록 건너뛰기 버튼 → 03 메뉴 등장 + 브리핑 메뉴 (별도 드롭다운 없음) */
function openBriefingMenu() {
  if (ui.tab !== 'main' || ui.mainPhase !== 'broadcast') return;
  hideBubble();
  ui.mainPhase = 'menu';
  ui.menuVisible = false;
  applyOverlays();
  player.play(['03'], {
    loop: false,                        // 마지막 프레임(메뉴를 가리키는 자세)에서 멈춰 메뉴를 보여줌
    onEnd: () => {
      if (ui.tab !== 'main' || ui.mainPhase !== 'menu') return;
      ui.menuVisible = true;
      applyOverlays();
    },
  });
}

/* 메뉴 항목 탭 → 05 클립 직행 → 바로 브리핑 게시판 (”잠깐만~” 말풍선 없음) */
function openBriefing(tabKey) {
  ui.mainPhase = 'panel';
  ui.menuVisible = false;
  hideBubble();
  applyOverlays();
  player.play(['05'], {
    loop: false,
    onEnd: () => {
      if (ui.tab !== 'main' || ui.mainPhase !== 'panel') return;
      openBoard('briefing', tabKey);
    },
  });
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
    if (ui.menuEditing) endMenuEdit(true);
    else startMenuEdit();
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

/* 옷장 미리보기 배경 클립: 민트 후드는 20(민트 완료 클립), 기본 복·가쿠란은 18.
   (가쿠란 홈 배경 클립은 clean 클립에 없고, 드레스룸 안에서는 미리보기 캐릭터(v2char)가 가쿠란을 보여 준다) */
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

/* 옷 갈아입기: 그리드 아이콘을 누르면 opts.fromCard=true로 바로 호출(같은 옷이어도 빙글 19→20 재생),
   하단 [갈아입기] 버튼은 고른 옷이 지금 옷과 다를 때만 바꾼다 */
function changeOutfit(opts = {}) {
  const target = ui.wardrobeSel;
  if (!target) return;
  if (ui.homePhase === 'wardrobe-change') return;      // 갈아입는 중에는 무시
  if (!opts.fromCard && target === state.outfit) {
    const same = { mint: '이미 민트 후드를 입고 있어요!', gakuran: '이미 가쿠란을 입고 있어요!' };
    showToast(same[target] || '이미 기본 복을 입고 있어요!');
    return;
  }
  ui.drOverride = null;
  if (target === 'mint' || target === 'gakuran') {
    // 민트 후드·가쿠란으로 갈아입기: 19(한 바퀴 빙글 도는 전환, 3초) → 20(완료 포즈 한 번) → 그 자세로 정지(미세 바운스)
    // 배경 클립은 19→20을 쓰고, 드레스룸 미리보기 캐릭터는 선택한 옷의 v2char 19·20 클립을 따라간다.
    const outfit = target;
    ui.homePhase = 'wardrobe-change';
    applyOverlays();
    player.play(['19', '20'], {
      loop: false,
      onClip: (i, id) => {
        if (ui.tab !== 'home') return;
        if (id === '19') {
          ui.homePhase = 'wardrobe-change';
          applyOverlays();
        } else if (id === '20') {
          state.outfit = outfit;
          saveState();
          ui.homePhase = 'wardrobe-done';
          applyOverlays();
          burst('confetti');
          if (outfit === 'gakuran') {
            showBubble([{ name: '리쿠', text: '완료! 가쿠란으로 갈아입었어!' }], { burstPop: true });
            showToast('가쿠란으로 갈아입었어요');
          } else {
            showBubble([{ name: '리쿠', text: '완료! 민트 후드로 갈아입었어! 정말 잘 어울려~ 🎉' }], { burstPop: true });
            showToast('민트 후드로 갈아입었어요');
          }
        }
      },
      onEnd: () => {
        // 20 포즈가 끝나면 반복하지 않고 마지막 정면 자세로 멈춘다 + 미세 아이돌 바운스(영상 CSS, 발밑 고정)
        if (ui.tab === 'home') { applyOverlays(); renderWardrobe(); }
      },
    });
    return;
  }
  // 민트 후드·가쿠란 → 기본 복: 배경 클립은 18 미리보기 그대로 두고, 드레스룸 미리보기 캐릭터만 basic-19(빙글) → basic-20(완료)로 갈아입힌다
  state.outfit = 'default';
  saveState();
  ui.homePhase = 'wardrobe-change';
  ui.drOverride = { phase: 'spin', outfit: 'default' };
  applyOverlays();
  player.play(['18'], { loop: true });
  syncDressroomChar();
  showToast('기본 복으로 갈아입었어요');
}

/* ───────────── 드레스룸 (옷장 — 참조 사진 IMG_4213) ───────────── */

/* 드레스룸 옷 그리드 — 실제로 입을 수 있는 옷(기본 복·민트 후드·가쿠란) 카드.
   썸네일 media/dressroom/{basic,mint,gakuran}.png: 가쿠란은 riku-gakuran-layers/front 파츠 합성, 기본 복·민트는 18 대기 클립 상반신 크롭(투명 PNG 176×176).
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
  applyOverlays();
  renderWardrobe();
  syncDrCanvasSize();
}
function closeDressroom() {
  ui.dressroom = false;
  ui.dressroomSel = null;
  ui.drOverride = null;
  if (ui.tab === 'home') goInterior();
}

/* ───────── 운동 탭 ───────── */

function enterExerciseTab() {
  const rec = exerciseRecord();
  if (rec && rec.done) {
    ui.exPhase = 'loop';
    applyOverlays();
    player.play(['12'], { loop: true });
    showBubble([{ name: '리쿠', text: '오늘 운동 완료! 정말 멋져!' }]);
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

function exerciseDone(minutes) {
  const key = todayKey();
  const rec = state.exercise[key] || { minutes: null, done: false };
  rec.done = true;
  if (minutes) rec.minutes = minutes;
  state.exercise[key] = rec;
  saveState();
  renderExercise();
  ui.exPhase = 'loop';
  player.play(['r-exercise', '12'], { loop: true });
  burst('flower');
  showBubble([{ name: '리쿠', text: minutes ? `오늘 운동 ${minutes}분 완료! 정말 멋져요!` : '와! 오늘 운동 완료! 정말 멋져요!' }], { burstPop: true });
  applyOverlays();   // 말풍선 속 “예!” 버튼 숨김
  showToast(minutes ? '오늘 운동 기록을 저장했어요' : '오늘 운동 완료로 기록했어요');
}

function renderExercise() {
  const rec = exerciseRecord();
  const done = !!(rec && rec.done);
  if (exChk) {
    exChk.classList.toggle('on', done);
    exChk.setAttribute('aria-checked', String(done));
    exChk.textContent = done ? '✓' : '';
  }
  if (done) {
    exStatus.textContent = rec.minutes
      ? `오늘 기록: ${rec.minutes}분 운동 완료! ✅`
      : '오늘 기록: 운동 완료! ✅ (운동 시간도 적어 두면 좋아요)';
    exStatus.classList.add('is-done');
    if (rec.minutes && !exMinutes.value) exMinutes.value = rec.minutes;
  } else {
    exStatus.textContent = '아직 오늘 운동 기록이 없어요.';
    exStatus.classList.remove('is-done');
  }
}

/* 체크박스로 오늘 운동 완료를 켜고 끄기 — 켜면 완료 기록, 끄면 기록 취소 후 질문 말풍선으로 복귀 */
function toggleExerciseDone() {
  const key = todayKey();
  const rec = state.exercise[key];
  if (rec && rec.done) {
    delete state.exercise[key];
    saveState();
    renderExercise();
    if (ui.tab === 'exercise') {
      askExercise();
      showToast('오늘 운동 완료를 취소했어요');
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

function renderStudy() {
  if (!state.study.length) {
    studyList.innerHTML = '<li class="empty">공부 항목이 없어요.</li>';
  } else {
    studyList.innerHTML = state.study.map((s) => `
    <li class="study-item ${s.done ? 'done' : ''}">
      <button type="button" class="chk ${s.done ? 'on' : ''}" role="checkbox" aria-checked="${s.done}" aria-label="${esc(s.text)} 완료" data-action="toggle-study" data-id="${s.id}">${s.done ? '✓' : ''}</button>
      <span>${esc(s.text)}</span>
    </li>`).join('');
  }
  const done = state.study.filter((s) => s.done).length;
  const all = allStudyDone();
  studyProgress.textContent = `${done} / ${state.study.length} 완료${all ? ' · 오늘도 해냈다! 🎉' : ''}`;
  studyProgress.style.color = all ? '#2F6B34' : '';
}

function toggleStudy(id) {
  const item = state.study.find((x) => x.id === id);
  if (!item) return;
  item.done = !item.done;
  saveState();
  renderStudy();
  if (ui.tab !== 'study') return;
  const base = ui.studyPhase === 'riku' ? '15' : '14';
  if (item.done) {
    player.play(['r-smile', base], { loop: true });
    if (allStudyDone()) {
      burst('applause');
      showBubble([{ name: '리쿠', text: '오늘 공부 전부 끝냈어! 정말 대단해! 🎉' }], { burstPop: true });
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

function briefingItems() {
  if (board.tab === 'todayEvents') return { list: sortEvents(state.events), html: eventNotesHTML(sortEvents(state.events), 'events') };
  if (board.tab === 'weekEvents') {
    const items = sortEvents(state.weekEvents.filter((e) => inThisWeek(e.date)));
    return { list: items, html: eventNotesHTML(items, 'weekEvents') };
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
  state.todos.forEach((t) => {
    const k = t.date || tKey;
    if (inRange(k)) rows.push({ date: k, kind: 'todo', item: t, html: mailTodoRow(t) });
  });
  sortEvents(state.events).forEach((ev) => {
    if (inRange(tKey)) rows.push({ date: tKey, kind: 'event', list: 'events', item: ev, html: mailEventRow(ev, 'events') });
  });
  state.weekEvents.forEach((ev) => {
    if (!ev.date) return;
    if (inRange(ev.date)) rows.push({ date: ev.date, kind: 'event', list: 'weekEvents', item: ev, html: mailEventRow(ev, 'weekEvents') });
  });
  rows.sort((a, b) => a.date.localeCompare(b.date));
  return rows;
}

function mailboxHTML() {
  const tKey = todayKey();
  if (board.tab === 'today') {
    const todos = state.todos.filter((t) => (t.date || tKey) === tKey);
    const remain = todos.reduce((n, t) => n + (t.done ? 0 : 1), 0);
    let h = `<li class="board-sec"><span aria-hidden="true">📮</span><b>오늘의 할 일</b><small>${todos.length === 0 ? '0개' : (remain ? `${remain}개 남음` : '모두 완료!')}</small></li>`;
    h += todos.length ? todos.map(mailTodoRow).join('') : '<li class="empty">오늘의 할 일이 없어요.</li>';
    h += `<li class="board-sec"><span aria-hidden="true">📅</span><b>오늘의 일정</b><small>${state.events.length}개</small></li>`;
    h += state.events.length ? sortEvents(state.events).map((ev) => mailEventRow(ev, 'events')).join('') : '<li class="empty">오늘의 일정이 없어요.</li>';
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
        ...state.todos.filter((t) => (t.date || tKey) === tKey).map((t) => ({ kind: 'todo', item: t })),
        ...state.events.map((ev) => ({ kind: 'event', item: ev })),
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
  renderAccordions();
  renderBoard();
  applyOverlays();
  const after = remainingTodos();
  if (next) {
    if (before > 0 && after === 0) {
      if (board.open) peekBoard(true);
      player.play(['04'], { loop: false, onEnd: () => playCelebrate() });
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
      { key: 'todayEvents', label: '오늘의 일정', n: state.events.length },
      { key: 'todos', label: '오늘의 할 일', n: remainingTodos() > 0 ? `${remainingTodos()} 남음` : '완료' },
      { key: 'weekEvents', label: '이번 주', n: state.weekEvents.filter((e) => inThisWeek(e.date)).length },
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
  if (board.open) {
    peekBoard(true);
    player.play(['04'], {
      loop: false,
      onEnd: () => {
        peekBoard(false);
        if (ui.tab === 'home') player.play(['07'], { loop: true });
        else playMainBroadcastOnce();
      },
    });
    return;
  }
  if (ui.tab === 'main') {
    if (ui.mainPhase === 'menu') player.play(['04', '03'], { loop: false });
    else player.play(['04', '01'], { loop: false, onEnd: () => { if (ui.tab === 'main' && ui.mainPhase === 'broadcast') openBriefingMenu(); } });
  } else if (ui.tab === 'home' && ui.homePhase === 'house') {
    player.play(['04', '06'], { loop: true });
  }
}

function playCelebrate() {
  const line = [{ name: '리쿠', text: '오늘의 할 일을 모두 끝냈어! 정말 잘했어! 🎉' }];
  // 축하 클립(08 집 앞 → 16 → 17 광장)은 홈(집 앞)에서만 재생한다.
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
  player.play(['08', '16', '17'], {
    loop: false,
    onClip: (i, id) => {
      if (i === 0 || i === 1) burst('confetti');
      if (id === '17') { burst('confetti'); showBubble(line, { burstPop: true }); }
    },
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
    else if (ui.homePhase === 'wardrobe-done') { applyOverlays(); player.play(['20'], { loop: true }); }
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
  // 방금 마지막 할 일을 완료 → 04 박수 뒤 08 → 16 → 17 축하
  if (nowDone && before > 0 && after === 0) {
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

function toggleTodo(id) {
  const todo = state.todos.find((x) => x.id === id);
  if (!todo) return;
  const before = remainingTodos();
  todo.done = !todo.done;
  saveState();
  renderAccordions();
  renderBoard();
  applyOverlays();
  handleTodoChange(before, todo.done);
}

function deleteTodo(id) {
  const todo = state.todos.find((x) => x.id === id);
  if (!todo) return;
  if (!window.confirm(`"${todo.text}" 할 일을 삭제할까요?`)) return;
  const before = remainingTodos();
  state.todos = state.todos.filter((x) => x.id !== id);
  saveState();
  renderAccordions();
  renderBoard();
  applyOverlays();
  showToast('할 일을 삭제했어요');
  handleTodoChange(before, false);
}

function toggleEvent(listName, id) {
  const list = listName === 'weekEvents' ? state.weekEvents : state.events;
  const ev = list.find((x) => x.id === id);
  if (!ev) return;
  ev.done = !ev.done;
  saveState();
  renderAccordions();
  renderBoard();
  applyOverlays();
  if (ev.done) {
    if (board.open) { peekBoard(true); player.play(['04'], { loop: false, onEnd: () => { peekBoard(false); player.play(ui.tab === 'home' ? ['07'] : ['01'], ui.tab === 'home' ? { loop: true } : { loop: false, onEnd: () => { if (ui.tab === 'main' && ui.mainPhase === 'broadcast') openBriefingMenu(); } }); } }); }
    else playTodoClap();
  }
}

function deleteEvent(listName, id) {
  const list = listName === 'weekEvents' ? state.weekEvents : state.events;
  const ev = list.find((x) => x.id === id);
  if (!ev) return;
  if (!window.confirm(`"${ev.title}" 일정을 삭제할까요?`)) return;
  if (listName === 'weekEvents') state.weekEvents = state.weekEvents.filter((x) => x.id !== id);
  else state.events = state.events.filter((x) => x.id !== id);
  saveState();
  renderAccordions();
  renderBoard();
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
    getItems: () => sortEvents(state.events),
    countText: (items) => `${items.length}개`,
  },
  {
    key: 'todos',
    title: '오늘의 할 일',
    kind: 'todo',
    addLabel: '+ 할 일 추가',
    getItems: () => state.todos,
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
    getItems: () => sortEvents(state.weekEvents.filter((e) => inThisWeek(e.date))),
    countText: (items) => `${items.length}개`,
  },
];

function eventItemHTML(ev, listKind) {
  const list = listKind === 'week' ? 'weekEvents' : 'events';
  const chips = [];
  if (listKind === 'week' && ev.date) chips.push(`<span class="chip-time">${esc(eventDateLabel(ev.date))}</span>`);
  chips.push(`<span class="chip-time">${esc(eventTimeText(ev))}</span>`);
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

function accordionHTML(def) {
  const items = def.getItems();
  const open = !!ui.open[def.key];
  let body = '';
  if (open) {
    if (!items.length) body += '<p class="empty">아직 비어 있어요. 아래 버튼으로 추가해 보세요.</p>';
    else body += `<ul class="items">${items.map((it) => (def.kind === 'todo' ? todoItemHTML(it) : eventItemHTML(it, def.kind))).join('')}</ul>`;
    body += `<button type="button" class="btn-add" data-action="add-item" data-kind="${def.key}">${def.addLabel}</button>`;
  }
  return `
  <section class="acc ${open ? 'is-open' : ''}" data-key="${def.key}">
    <button type="button" class="acc-head" aria-expanded="${open}" data-action="toggle-acc" data-key="${def.key}">
      <span class="acc-tri" aria-hidden="true">▶</span>
      <span class="acc-name">${def.title}</span>
      <span class="acc-count">(${esc(def.countText(items))})</span>
      ${open ? '' : '<span class="acc-hint">접힘 · 제목만</span>'}
    </button>
    ${open ? `<div class="acc-body">${body}</div>` : ''}
  </section>`;
}

function renderAccordions() {
  accHost.innerHTML = ACCORDION_DEFS.map(accordionHTML).join('');
}

/* ───────────── 드레스룸 미리보기 크로마키 합성 ─────────────
   레이어 v2(원본 그림에서 분리한 캐릭터, 마젠타 배경)만 연노랑 미리보기 틀 가운데에 그린다.
   방·거울·소품 배경 없이 캐릭터만, 자주색 번짐(despill) 제거. */
const drCanvas = $('#drCanvas');
const drChar = $('#drChar');
let drGL = null, drReady = false, drProg = null, drBuf = null, drTex = null;
/* 캔버스 백킹 스토어를 실제 표시 크기(미리보기 틀 크기 × DPR)에 맞춘다.
   고정 360×420 백킹 스토어를 CSS로 늘리면 틀 비율에 따라 가로/세로 배율이 달라져 리쿠가 찌그러진다.
   표시 크기가 바뀌는 시점(드레스룸 열기·resize·orientationchange)에만 호출하고, 렌더 루프에서는 부르지 않는다. */
function syncDrCanvasSize() {
  if (!drCanvas) return;
  const r = drCanvas.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (drCanvas.width !== w || drCanvas.height !== h) {
    drCanvas.width = w;
    drCanvas.height = h;
    // 크기가 바뀌면 WebGL 뷰포트도 다음 드로우 전에 새 크기로 (drLoop에서도 매 프레임 설정)
    if (drGL) drGL.viewport(0, 0, w, h);
  }
}
function initDrChroma() {
  if (drReady) return true;
  if (!drCanvas) return false;
  let g = null;
  try { g = drCanvas.getContext('webgl', { alpha: false, antialias: false }); } catch (e) { g = null; }
  if (!g) return false;
  const sh = (type, src) => {
    const shd = g.createShader(type); g.shaderSource(shd, src); g.compileShader(shd);
    if (!g.getShaderParameter(shd, g.COMPILE_STATUS)) { console.warn('[drchroma]', g.getShaderInfoLog(shd)); return null; }
    return shd;
  };
  const vs = sh(g.VERTEX_SHADER, 'attribute vec2 a_pos; attribute vec2 a_uv; varying vec2 v_uv; void main(){ v_uv = a_uv; gl_Position = vec4(a_pos, 0.0, 1.0); }');
  const fs = sh(g.FRAGMENT_SHADER, `precision mediump float; varying vec2 v_uv; uniform sampler2D u_tex;
    void main(){
      vec4 c = texture2D(u_tex, v_uv);
      float m = min(c.r, c.b) - c.g;            // 자주색(마젠타) 정도 — 배경 1, 피부·옷은 0 이하
      float a = 1.0 - smoothstep(0.16, 0.42, m);
      float spill = max(0.0, m + 0.06) * a;     // 자주색 번짐을 초록 쪽으로 당겨 제거
      vec3 rgb = c.rgb;
      rgb.r -= spill * 0.55;
      rgb.b -= spill * 0.55;
      gl_FragColor = vec4(rgb, a);
    }`);
  if (!vs || !fs) return false;
  const prog = g.createProgram(); g.attachShader(prog, vs); g.attachShader(prog, fs); g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) { console.warn('[drchroma]', g.getProgramInfoLog(prog)); return false; }
  drProg = { prog, aPos: g.getAttribLocation(prog, 'a_pos'), aUV: g.getAttribLocation(prog, 'a_uv'), uTex: g.getUniformLocation(prog, 'u_tex') };
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
  g.viewport(0, 0, drCanvas.width, drCanvas.height);
  drBuf = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, drBuf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(16), g.DYNAMIC_DRAW);
  drTex = g.createTexture();
  g.bindTexture(g.TEXTURE_2D, drTex);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  drGL = g; drReady = true;
  return true;
}
function drPreviewOutfit() {
  if (ui.drOverride) return ui.drOverride.outfit;
  // 갈아입는 중·완료 화면에서는 선택한 옷(ui.wardrobeSel)의 클립을, 대기 화면에서는 지금 입은 옷(state.outfit)을 보여 준다
  if (ui.homePhase === 'wardrobe-change' || ui.homePhase === 'wardrobe-done') return ui.wardrobeSel || state.outfit;
  return state.outfit;
}
function drPreviewPhase() {
  if (ui.drOverride) return ui.drOverride.phase;      // 'spin' | 'pose' | 'bounce'
  const key = currentClipKey;
  if (key === '19_wardrobe_change') return 'spin';
  if (key === '20_wardrobe_done') {
    const ended = video.ended || (video.duration && video.currentTime >= video.duration - 0.08);
    return ended ? 'bounce' : 'pose';
  }
  return 'idle';
}
function drState() { return drPreviewPhase(); }
function syncDressroomChar() {
  if (!drChar || !dressroomEl) return;
  if (dressroomEl.hidden) { try { drChar.pause(); } catch (e) { /* noop */ } return; }
  const phase = drPreviewPhase();
  const base = OUTFIT_CHAR_BASE[drPreviewOutfit()] || 'basic';
  let file, clipName;
  if (phase === 'spin') { file = `${base}-19`; clipName = file; }
  else if (phase === 'pose' || phase === 'bounce') { file = `${base}-20`; clipName = file; }
  else {
    // 대기: 실제 리쿠가 살아 움직이는 idle 클립(10_house-interior_idle 레이어를 v2 프레이밍으로 맞춘 것)을 루프 재생
    file = `${base}-idle`;
    clipName = `${base}-18`;     // dataset.clip은 기존 테스트 호환용 이름(실제 파일은 <outfit>-idle.mp4)
  }
  const changed = drChar.dataset.clip !== clipName || drChar.dataset.file !== file;
  if (changed) {
    drChar.dataset.clip = clipName;
    drChar.dataset.file = file;
    drChar.loop = phase === 'idle';
    drChar.src = `media/v2char/${file}.mp4`;
    drChar.load();
  } else {
    drChar.loop = phase === 'idle';
  }
  if (phase === 'bounce' && !changed) {
    // 완료 포즈가 끝난 뒤에는 마지막 자세로 멈춘 채 drVerts의 미세 바운스만 적용한다(다시 재생하지 않음)
    try { drChar.pause(); } catch (e) { /* noop */ }
    return;
  }
  try { const p = drChar.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* noop */ }
}
function drSpinClock() {
  if (ui.drOverride) {
    return { dur: (drChar.duration && Number.isFinite(drChar.duration)) ? drChar.duration : 3, t: drChar.currentTime || 0 };
  }
  return { dur: (video.duration && Number.isFinite(video.duration)) ? video.duration : 3, t: video.currentTime || 0 };
}
function drVerts() {
  const W = drCanvas.width, H = drCanvas.height;
  const CX = 0.50, FEET = 0.83, CH = 0.50;      // 레이어 v2 캐릭터: 중심 x 50%, 발밑 83%, 높이 50%
  const CHAR_SCALE = 0.90;                      // 가로세로 비율은 그대로, 전체 크기만 90%로 줄임 (발이 하단 버튼 바에 가리지 않게)
  const FEET_Y = 0.78;                          // 발밑을 캔버스 높이의 78%에 (기존 0.88 → 위로 10% 올림)
  let desiredH = 0.78 * H * CHAR_SCALE;
  let flip = false;
  const anim = drState();
  if (anim === 'spin') {
    const { dur, t } = drSpinClock();
    const p = Math.max(0, Math.min(1, t / dur));
    const c = Math.cos(p * Math.PI * 2);
    flip = c < 0;
    desiredH *= Math.max(0.08, Math.abs(c));
  } else if (anim === 'bounce') {
    const b = 0.5 - 0.5 * Math.cos(performance.now() / 1000 * Math.PI * 2 / 1.5);
    desiredH *= 1 + 0.02 * b;
  }
  // idle: 인위적 스케일 변형 없음 — 실제 idle 클립(<outfit>-idle.mp4)의 움직임을 그대로 그린다
  const k = desiredH / (CH * 540);
  const fw = 960 * k, fh = 540 * k;
  const left = 0.5 * W - CX * fw;
  const top = FEET_Y * H - FEET * fh;
  const x0 = (left / W) * 2 - 1, x1 = ((left + fw) / W) * 2 - 1;
  const y0 = 1 - (top / H) * 2, y1 = 1 - ((top + fh) / H) * 2;
  const uL = flip ? 1 : 0, uR = flip ? 0 : 1;
  return [x0, y0, uL, 0, x0, y1, uL, 1, x1, y0, uR, 0, x1, y1, uR, 1];
}
/* 기본 복으로 갈아입기(미리보기 전용 19→20): 미리보기 캐릭터가 19(빙글)를 마치면 20(포즈)으로, 20이 끝나면 정지 바운스 */
if (drChar) {
  drChar.addEventListener('ended', () => {
    const ov = ui.drOverride;
    if (!ov) return;
    if (ov.phase === 'spin') {
      ov.phase = 'pose';
      syncDressroomChar();
    } else if (ov.phase === 'pose') {
      ov.phase = 'bounce';
      if (ui.tab === 'home') {
        ui.homePhase = 'wardrobe-preview';
        ui.wardrobeSel = state.outfit;
        renderWardrobe();
      }
    }
  });
}
function drLoop() {
  requestAnimationFrame(drLoop);
  if (!drReady) return;
  if (!dressroomEl || dressroomEl.hidden) return;
  const anim = drState();
  const prev = document.querySelector('#drPreview');
  if (prev) prev.dataset.anim = anim;
  const g = drGL;
  g.viewport(0, 0, drCanvas.width, drCanvas.height);
  g.clearColor(249 / 255, 239 / 255, 174 / 255, 1);
  g.clear(g.COLOR_BUFFER_BIT);
  if (drChar.readyState >= 2 && drChar.videoWidth) {
    g.enable(g.BLEND);
    g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, drTex);
    try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, drChar); } catch (e) { return; }
    g.useProgram(drProg.prog);
    g.uniform1i(drProg.uTex, 0);
    g.bindBuffer(g.ARRAY_BUFFER, drBuf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array(drVerts()), g.DYNAMIC_DRAW);
    g.enableVertexAttribArray(drProg.aPos);
    g.vertexAttribPointer(drProg.aPos, 2, g.FLOAT, false, 16, 0);
    g.enableVertexAttribArray(drProg.aUV);
    g.vertexAttribPointer(drProg.aUV, 2, g.FLOAT, false, 16, 8);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
}
if (initDrChroma()) requestAnimationFrame(drLoop);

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
  syncDrCanvasSize();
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
  editing = opts;
  fErr.hidden = true;
  const kind = opts.kind || 'today';
  fKind.value = kind;
  fKindWrap.hidden = opts.mode === 'edit';
  itemDlgTitle.textContent = opts.mode === 'edit' ? '수정하기' : '추가하기';
  fTitle.value = '';
  fDate.value = todayKey();
  fAllDay.checked = false;
  fStart.value = '';
  fEnd.value = '';
  fMemo.value = '';

  let item = null;
  if (opts.mode === 'edit') {
    if (kind === 'todo') item = state.todos.find((x) => x.id === opts.id);
    else if (kind === 'week') item = state.weekEvents.find((x) => x.id === opts.id);
    else item = state.events.find((x) => x.id === opts.id);
    if (!item) return;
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

itemForm.addEventListener('submit', (e) => {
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

  if (kind === 'todo') {
    if (editing.mode === 'edit') {
      const t = state.todos.find((x) => x.id === editing.id);
      if (!t) return;
      t.text = title.slice(0, 60);
    } else {
      state.todos.push({ id: uid(), text: title.slice(0, 60), done: false, date: todayKey() });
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
      if (!inThisWeek(date)) {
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
    const list = kind === 'week' ? state.weekEvents : state.events;
    if (editing.mode === 'edit') {
      const it = list.find((x) => x.id === editing.id);
      if (!it) return;
      Object.assign(it, payload);
    } else {
      list.push(Object.assign({ id: uid(), done: false }, payload));
    }
  }

  const wasAdd = editing.mode === 'add';
  saveState();
  if (wasAdd) {
    const keyMap = { today: 'todayEvents', todo: 'todos', week: 'weekEvents' };
    ui.open[keyMap[kind]] = true;
  }
  renderAccordions();
  renderBoard();
  applyOverlays();
  closeDialog(itemDialog);
  showToast(wasAdd ? '추가했어요' : '수정했어요');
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
    else if (go === 'wardrobe') enterWardrobe();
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

/* 운동: 말풍선 안 "예!" 버튼 + 시간 폼 + 기록 카드 오른쪽 완료 체크박스 */
exYesBtn.addEventListener('click', () => exerciseDone(null));
exChk.addEventListener('click', toggleExerciseDone);
exForm.addEventListener('submit', (e) => {
  e.preventDefault();
  exErr.hidden = true;
  const raw = exMinutes.value.trim();
  const n = Number(raw);
  if (!raw || !Number.isFinite(n) || n < 1 || n > 300) {
    exErr.textContent = '1~300 사이 숫자로 오늘 운동 시간을 적어 주세요.';
    exErr.hidden = false;
    exMinutes.focus();
    return;
  }
  exMinutes.blur();
  exerciseDone(Math.round(n));
});

/* 공부: 초기화 */
studyResetBtn.addEventListener('click', () => {
  state.study.forEach((s) => { s.done = false; });
  saveState();
  renderStudy();
  if (ui.tab === 'study') talkKuri();
  showToast('오늘 공부 체크를 초기화했어요');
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
  if (ui.homePhase === 'wardrobe-change') return;      // 빙글 도는 중에는 다른 아이콘 무시
  const idx = Number(it.dataset.drItem);
  ui.dressroomSel = idx;
  ui.wardrobeSel = it.dataset.outfit;     // 기본 복·민트 후드·가쿠란 카드에서 고른 옷
  renderWardrobe();
  changeOutfit({ fromCard: true });       // 아이콘을 누르면 바로 그 옷으로 갈아입으며 19(빙글) → 20(완료) 재생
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

/* 상단: 오버레이 토글 */
overlayToggle.addEventListener('click', () => {
  state.settings.overlays = !state.settings.overlays;
  saveState();
  applyOverlays();
  showToast(state.settings.overlays ? '오버레이를 표시해요' : '영상만 보기 (오버레이 숨김)');
});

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
  ui.open = { todayEvents: true, todos: false, weekEvents: false };
  if (board.open) closeBoard({ silent: true });
  exMinutes.value = '';
  lastDayKey = todayKey();
  renderDday();
  renderClock();
  renderAccordions();
  renderStudy();
  renderExercise();
  applyOverlays();
  setTab('main');
  showToast('데모 데이터를 처음으로 되돌렸어요');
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
window.addEventListener('resize', () => { updateStageScale(); syncDrCanvasSize(); renderMenuLabels(); });
window.addEventListener('orientationchange', () => setTimeout(() => { updateStageScale(); syncDrCanvasSize(); renderMenuLabels(); }, 250));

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
  if (ui.tab === 'main' && ui.mainPhase === 'broadcast' && video.paused === false) {
    player.play(['r-music', '01'], { loop: true });
  } else if (ui.tab === 'home' && ui.homePhase === 'house') {
    player.play(['r-wave', '06'], { loop: true });
  }
}
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));

/* ─────────────────────────── 시작 ─────────────────────────── */

let lastDayKey = todayKey();

function init() {
  updateStageScale();
  renderDday();
  renderClock();
  renderAccordions();
  renderStudy();
  renderExercise();
  applyOverlays();

  /* 탭 UI 초기 상태 */
  $$('.tab').forEach((b) => {
    const on = b.dataset.tab === 'main';
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== 'main'; });

  /* 첫 진입: 메인 탭 아침 방송 01 → 02 루프 */
  enterMainTab();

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

  /* 자동 재생이 막혔을 때(iOS 저전력 모드 등) 화면을 한 번 터치하면 다시 재생 시도 */
  stage.addEventListener('pointerdown', () => { if (video.paused) ensurePlaying(); }, { passive: true });

  /* 다른 앱/탭에 갔다가 돌아오면 재생 유지 */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && video.paused && video.getAttribute('src')) ensurePlaying();
  });

  resetIdleTimer();
}

init();
