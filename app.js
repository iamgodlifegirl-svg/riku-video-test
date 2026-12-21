'use strict';

/* ============================================================================
 *  모여봐요 리쿠의 숲 — 독립 웹(정적) 영상 재생 테스트 앱  ·  app.js
 *  ---------------------------------------------------------------------------
 *  · 목적: iPhone / iPad Safari 에서 배경 모션 영상 9개가 끊김 없이 재생·전환되는지
 *          확인하는 1차 테스트 앱 (정적 호스팅: GitHub Pages / Netlify 등)
 *  · 순수 vanilla JS · 빌드 도구 없음 · 외부 라이브러리 없음
 *  · <video> 태그 1개만 사용. 장면을 바꾸면 이전 src 를 메모리에서 해제한 뒤
 *    새 영상을 불러와 재생합니다(9개 디코딩 스트림을 메모리에 동시에 올리지 않음).
 *  · 상태 저장: localStorage (STORAGE_KEY). 데모 데이터만 들어 있으며 실제 개인
 *    일정/정보는 포함하지 않습니다.
 *
 *  ── 영상 화질 2단계 ─────────────────────────────────────────────────────────
 *  · media/     : 라이트 640×360 · 24fps · H.264 Main · 무음 · faststart (기본)
 *  · media-hd/  : 고화질 960×540 · 원본 fps · H.264 Main · 무음 · faststart
 *  상단 "화질" 버튼으로 전환하며, 선택은 settings.quality 에 저장됩니다.
 *
 *  ── [다음 단계] Google OAuth + Google Calendar / Tasks 연동 훅 ─────────────
 *  이 파일 맨 아래  GoogleSync  블록(검색: "GOOGLE SYNC HOOK")만 채우면 됩니다.
 *    1) GoogleSync.init()          Google Identity Services 로그인 (OAuth Client ID,
 *                                  승인된 JavaScript 원본에 배포 도메인 등록 필요)
 *    2) GoogleSync.pull()          Calendar API events.list(primary, 오늘~이번 주)
 *                                  + Tasks API tasks.list(목록: '할 일', '공부')
 *                                  → state.events / state.weekEvents / state.todos
 *                                    / state.study 로 매핑
 *    3) GoogleSync.pushTodoDone()  체크할 때마다 Tasks API tasks.patch (completed)
 *    4) GoogleSync.pushEvent()     일정 추가/수정/삭제 시 Calendar API events.insert /
 *                                  events.patch / events.delete
 *  지금은 모든 변경이 saveState() → localStorage 에만 저장됩니다.
 * ========================================================================== */

/* ─────────────────────────── 상수 · 설정 ─────────────────────────── */

const STORAGE_KEY = 'riku-forest-web-test/v1';
const QUALITY_DIR = { lite: 'media/', hd: 'media-hd/' };
const TABS = ['main', 'home', 'exercise', 'study'];
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/* 장면(영상) 정의
 *  bubble  : 말풍선 위치 변형 (캐릭터를 가리지 않는 값으로 실측해서 지정)
 *            wide(주민센터) · house(집 오른쪽 아래) · exercise · dialogue · center(완료) · none
 *  chrome  : false 면 디데이·시계·말풍선 오버레이를 숨김 (옷장은 화면 전체가 UI) */
const SCENES = {
  'resident-center':          { tab: 'main',     bubble: 'wide',     label: '아침 방송' },
  'resident-center-briefing': { tab: 'main',     bubble: 'wide',     label: '브리핑' },
  'house':                    { tab: 'home',     bubble: 'house',    label: '집 앞' },
  'house-board':              { tab: 'home',     bubble: 'none',     label: '집 게시판' },
  'house-enter-exit':         { tab: 'home',     bubble: 'house',    label: '집 내부' },
  'wardrobe':                 { tab: 'home',     bubble: 'none',     label: '옷장', chrome: false },
  'complete':                 { tab: 'home',     bubble: 'center',   label: '완료 축하' },
  'exercise':                 { tab: 'exercise', bubble: 'exercise', label: '운동' },
  'dialogue':                 { tab: 'study',    bubble: 'dialogue', label: '대화' },
};

const DEFAULT_SETTINGS = { quality: 'lite', logo: 'riku', overlays: true };
const LOGO_SEQ = ['riku', 'doa', 'none'];
const LOGO_SRC = { riku: 'media/logo-riku-forest.webp', doa: 'media/logo-doa-forest.webp' };
const LOGO_NAME = { riku: '리쿠의 숲', doa: '도아의 숲', none: '숨김' };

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
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ─────────────────────────── 데모 상태 (localStorage) ─────────────────────────── */

function buildSeedState() {
  const now = new Date();
  const mon = startOfWeek(now);
  const wk = (offset) => dateToKey(addDays(mon, offset));
  return {
    version: 1,
    /* 디데이: 기본값은 누구나 아는 연휴(새해) 데모 값. "디데이 관리"에서 바꿀 수 있음 */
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
    /* 오늘의 할 일 */
    todos: [
      { id: uid(), text: '보고서 초안 작성하기', done: false },
      { id: uid(), text: '이메일 답장 정리', done: false },
      { id: uid(), text: '저녁 장보기 (계란, 우유)', done: false },
      { id: uid(), text: '스트레칭 10분', done: false },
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
    if (!QUALITY_DIR[st.settings.quality]) st.settings.quality = 'lite';
    if (!LOGO_SEQ.includes(st.settings.logo)) st.settings.logo = 'riku';
    st.settings.overlays = st.settings.overlays !== false;
    return st;
  } catch (err) {
    console.warn('[riku-forest] 저장된 상태를 읽지 못해 데모 상태로 시작합니다.', err);
    return seed;
  }
}

let state = loadState();

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (err) { /* Safari 사생활 보호 모드 등 저장이 막힌 경우: 이번 세션에서만 유지 */ }
}

/* 화면 전용 상태 (저장하지 않음) */
const ui = {
  tab: 'main',
  scene: 'resident-center',
  mainScene: 'resident-center',
  homeScene: 'house',
  open: {
    main: { todayEvents: true, todos: false, weekEvents: false },
    home: { todayEvents: true, todos: false, weekEvents: false },
  },
};

/* ─────────────────────────── DOM 참조 ─────────────────────────── */

const stage = $('#stage');
const video = $('#bgVideo');
const chrome = $('#chrome');
const bubbleEl = $('#bubble');
const bubbleText = $('#bubbleText');
const nameTag = $('#nameTag');
const ddayNum = $('#ddayNum');
const ddayLabel = $('#ddayLabel');
const countBadge = $('#countBadge');
const clockAm = $('#clockAm');
const clockTime = $('#clockTime');
const clockDate = $('#clockDate');
const hsMailbox = $('#hsMailbox');
const hsResident = $('#hsResident');
const stageMainSeg = $('#stageMainSeg');
const homeBackBtn = $('#homeBackBtn');
const stageChips = $('#stageChips');
const burstLayer = $('#burstLayer');
const tapPlay = $('#tapPlay');
const logoPill = $('#logoPill');
const logoFrame = $('#logoFrame');
const logoImg = $('#logoImg');
const qualityToggle = $('#qualityToggle');
const logoToggle = $('#logoToggle');
const overlayToggle = $('#overlayToggle');
const accHosts = { main: $('[data-acc-host="main"]'), home: $('[data-acc-host="home"]') };
const exYes = $('#exYes');
const exStatus = $('#exStatus');
const exForm = $('#exForm');
const exMinutes = $('#exMinutes');
const exErr = $('#exErr');
const studyList = $('#studyList');
const studyProgress = $('#studyProgress');
const studyResetBtn = $('#studyResetBtn');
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

/* ─────────────────────────── 파생 값 ─────────────────────────── */

function remainingTodos() { return state.todos.filter((t) => !t.done).length; }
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
  ddayLabel.textContent = info.label;
  ddayLabel.hidden = !info.label;
  countBadge.textContent = info.count;
}

function renderClock() {
  const d = new Date();
  const h24 = d.getHours();
  clockAm.textContent = h24 < 12 ? 'AM' : 'PM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  clockTime.textContent = `${h12}:${pad2(d.getMinutes())}`;
  clockDate.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`;
}

/* ─────────────────────────── 말풍선 + 타자기 효과 ─────────────────────────── */

const bub = { lines: [], idx: 0, typing: false, typeTimer: null, nextTimer: null, full: '' };

function setName(name) {
  nameTag.textContent = name;
  nameTag.dataset.speaker = name === '쿠리' ? 'kuri' : 'riku';
}

function clearBubble() {
  clearTimeout(bub.typeTimer);
  clearTimeout(bub.nextTimer);
  bub.lines = [];
  bub.typing = false;
  bubbleText.textContent = '';
  bubbleEl.classList.remove('has-next', 'is-burst');
}

function showBubble(lines, opts = {}) {
  clearTimeout(bub.typeTimer);
  clearTimeout(bub.nextTimer);
  const list = (lines || []).filter((l) => l && l.text);
  if (!list.length) { clearBubble(); return; }
  bub.lines = list;
  bub.idx = 0;
  bub.typing = false;
  const cfg = SCENES[ui.scene];
  bubbleEl.dataset.variant = cfg.bubble;
  bubbleEl.hidden = !state.settings.overlays || cfg.chrome === false || cfg.bubble === 'none';
  bubbleEl.classList.remove('is-burst');
  if (opts.burstPop) { void bubbleEl.offsetWidth; bubbleEl.classList.add('is-burst'); }
  typeLine(bub.lines[0]);
}

function typeLine(line) {
  clearTimeout(bub.typeTimer);
  clearTimeout(bub.nextTimer);
  setName(line.name || '리쿠');
  bubbleEl.classList.toggle('has-next', bub.lines.length > 1);
  bub.full = line.text;
  bub.typing = true;
  bubbleText.textContent = '';
  let i = 0;
  const step = () => {
    if (!bub.typing) return;
    i += 1;
    bubbleText.textContent = bub.full.slice(0, i);
    if (i < bub.full.length) {
      bub.typeTimer = setTimeout(step, 45);
    } else {
      bub.typing = false;
      if (bub.lines.length > 1) bub.nextTimer = setTimeout(nextLine, 2800);
    }
  };
  bub.typeTimer = setTimeout(step, 220);
}

function finishTyping() {
  clearTimeout(bub.typeTimer);
  bub.typing = false;
  bubbleText.textContent = bub.full;
  if (bub.lines.length > 1) {
    clearTimeout(bub.nextTimer);
    bub.nextTimer = setTimeout(nextLine, 3400);
  }
}

function nextLine() {
  if (!bub.lines.length) return;
  if (bub.typing) { finishTyping(); return; }
  bub.idx = (bub.idx + 1) % bub.lines.length;
  typeLine(bub.lines[bub.idx]);
}

/* 장면별 대사 (데모 문구) */
function getSceneLines(scene) {
  const remain = remainingTodos();
  switch (scene) {
    case 'resident-center':
      return [
        { name: '리쿠', text: '여러분~! 좋은 아침이에요!' },
        { name: '리쿠', text: '오늘 일정을 알려드릴게요!' },
        { name: '리쿠', text: remain > 0 ? `오늘 할 일은 ${remain}개 남았어요!` : '오늘 할 일을 모두 끝냈어요! 최고예요!' },
        { name: '리쿠', text: '그럼 오늘도 좋은 하루 보내세요~!' },
      ];
    case 'resident-center-briefing':
      return [
        { name: '리쿠', text: '오늘의 일정을 요약해서 브리핑할게요!' },
        { name: '리쿠', text: `오늘 일정 ${state.events.length}개, 남은 할 일 ${remain}개예요.` },
        { name: '리쿠', text: '자세한 내용은 아래 카드에서 확인하고 체크해 주세요!' },
      ];
    case 'house':
      return [{ name: '리쿠', text: remain > 0 ? `오늘의 할 일이 ${remain}개 남았어!` : '오늘의 할 일을 끝냈어!' }];
    case 'house-board':
      return [];
    case 'house-enter-exit':
      return [
        { name: '리쿠', text: '이게 우리 집이야! 편하게 구경해~' },
        { name: '리쿠', text: remain > 0 ? `게시판에 할 일이 ${remain}개 남아 있어!` : '오늘 할 일은 다 끝냈어!' },
      ];
    case 'wardrobe':
      return [];
    case 'complete':
      return [{ name: '리쿠', text: '오늘의 할 일을 모두 끝냈어! 정말 잘했어! 🎉' }];
    case 'exercise': {
      const rec = exerciseRecord();
      return [{ name: '리쿠', text: rec && rec.done ? '오늘 운동 완료! 정말 멋져!' : '오늘 운동 끝나셨나요?' }];
    }
    case 'dialogue':
      return [{ name: '쿠리', text: '오늘은 얼마나 똑똑해졌엉?' }];
    default:
      return [];
  }
}

/* ─────────────────────────── 축하 리액션 파티클 ─────────────────────────── */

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
    s.style.setProperty('--dx', ((Math.random() * 2 - 1) * w * 0.14).toFixed(1) + 'px');
    s.style.setProperty('--dy', (-(w * 0.06 + Math.random() * w * 0.16)).toFixed(1) + 'px');
    s.style.setProperty('--rot', (Math.random() * 70 - 35).toFixed(0) + 'deg');
    s.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
    burstLayer.appendChild(s);
    setTimeout(() => s.remove(), 2100);
  }
}

/* ─────────────────────────── 영상: 항상 <video> 1개만 사용 ─────────────────────────── */

let currentVideoKey = '';
let tapPromptShown = false;

function videoSrcFor(scene) {
  return (QUALITY_DIR[state.settings.quality] || 'media/') + scene + '.mp4';
}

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
}

function loadVideo(scene, opts = {}) {
  const src = videoSrcFor(scene);
  if (!opts.force && currentVideoKey === src) { ensurePlaying(); return; }
  currentVideoKey = src;
  try { video.pause(); } catch (err) { /* noop */ }
  video.removeAttribute('src');
  video.load();                 // 이전 영상 디코더·버퍼 해제
  video.src = src;
  video.muted = true;
  video.load();
  ensurePlaying();
}

video.addEventListener('error', () => {
  if (!video.getAttribute('src')) return;   // src 비우는 과정에서 나는 이벤트는 무시
  showToast(`영상을 불러오지 못했어요: ${video.getAttribute('src')}`);
});
video.addEventListener('loadeddata', () => { tapPromptShown = false; tapPlay.hidden = true; });
tapPlay.addEventListener('click', ensurePlaying);

/* ─────────────────────────── 장면 전환 ─────────────────────────── */

let hintTimer = null;
function pulseHotspots() {
  [hsMailbox, hsResident].forEach((h) => h.classList.add('hint'));
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    [hsMailbox, hsResident].forEach((h) => h.classList.remove('hint'));
  }, 3600);
}

function renderOverlayToggle() {
  const raw = !state.settings.overlays;   // "영상만 보기"가 켜진 상태
  overlayToggle.classList.toggle('is-on', raw);
  overlayToggle.setAttribute('aria-pressed', String(raw));
  overlayToggle.textContent = state.settings.overlays ? '영상만' : '오버레이';
}

function renderChips() {
  const on = state.settings.overlays;
  stageMainSeg.hidden = !(on && ui.tab === 'main');
  homeBackBtn.hidden = !(on && ui.tab === 'home' && ui.scene !== 'house');
}

function renderSceneButtons() {
  $$('[data-main-scene]').forEach((btn) => {
    const active = ui.tab === 'main' && ui.scene === btn.dataset.mainScene;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  $$('[data-scene-btn]').forEach((btn) => {
    const active = ui.tab === 'home' && ui.scene === btn.dataset.sceneBtn;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applyOverlaySetting() {
  const cfg = SCENES[ui.scene];
  const on = state.settings.overlays;
  chrome.hidden = !on || cfg.chrome === false;
  bubbleEl.dataset.variant = cfg.bubble;
  bubbleEl.hidden = !on || cfg.chrome === false || cfg.bubble === 'none';
  stageChips.hidden = !on;
  const showHot = on && ui.tab === 'home' && ui.scene === 'house';
  hsMailbox.hidden = !showHot;
  hsResident.hidden = !showHot;
  renderOverlayToggle();
}

function setScene(scene, opts = {}) {
  if (!SCENES[scene]) scene = 'resident-center';
  ui.scene = scene;
  const cfg = SCENES[scene];
  if (cfg.tab === 'main') ui.mainScene = scene;
  if (cfg.tab === 'home') ui.homeScene = scene;
  stage.dataset.scene = scene;

  loadVideo(scene, opts.forceVideo ? { force: true } : {});
  applyOverlaySetting();
  if (opts.forceVideo) renderSceneButtons(), renderChips();

  if (state.settings.overlays && ui.tab === 'home' && scene === 'house') pulseHotspots();
  renderChips();
  renderSceneButtons();

  if (!opts.keepBubble) {
    const lines = getSceneLines(scene);
    if (lines.length) showBubble(lines);
    else clearBubble();
  }
}

/* ─────────────────────────── 탭 전환 ─────────────────────────── */

function setTab(tab) {
  if (!TABS.includes(tab)) return;
  ui.tab = tab;
  $$('.tab').forEach((b) => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
  stage.dataset.tab = tab;

  let scene;
  if (tab === 'main') scene = ui.mainScene || 'resident-center';
  else if (tab === 'home') scene = ui.homeScene || 'house';
  else if (tab === 'exercise') scene = 'exercise';
  else scene = 'dialogue';

  setScene(scene);

  if (tab === 'study' && allStudyDone()) {
    burst('applause');
    showBubble([{ name: '리쿠', text: '오늘도 해냈다!' }], { burstPop: true });
  }
  if (tab === 'exercise') renderExercise();
}

/* ─────────────────────────── 아코디언 카드 (오늘의 일정 · 할 일 · 이번 주 일정) ─────────────────────────── */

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

function accordionHTML(def, host) {
  const items = def.getItems();
  const open = !!ui.open[host][def.key];
  let body = '';
  if (open) {
    if (!items.length) body += '<p class="empty">아직 비어 있어요. 아래 버튼으로 추가해 보세요.</p>';
    else body += `<ul class="items">${items.map((it) => (def.kind === 'todo' ? todoItemHTML(it) : eventItemHTML(it, def.kind))).join('')}</ul>`;
    body += `<button type="button" class="btn-add" data-action="add-item" data-kind="${def.key}" data-host="${host}">${def.addLabel}</button>`;
  }
  return `
  <section class="acc ${open ? 'is-open' : ''}" data-key="${def.key}">
    <button type="button" class="acc-head" aria-expanded="${open}" data-action="toggle-acc" data-key="${def.key}" data-host="${host}">
      <span class="acc-tri" aria-hidden="true">▶</span>
      <span class="acc-name">${def.title}</span>
      <span class="acc-count">(${esc(def.countText(items))})</span>
      ${open ? '' : '<span class="acc-hint">접힘 · 제목만</span>'}
    </button>
    ${open ? `<div class="acc-body">${body}</div>` : ''}
  </section>`;
}

function renderAccordions() {
  Object.keys(accHosts).forEach((host) => {
    accHosts[host].innerHTML = ACCORDION_DEFS.map((def) => accordionHTML(def, host)).join('');
  });
}

/* ─────────────────────────── 공부 탭 ─────────────────────────── */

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
  const beforeAll = allStudyDone();
  item.done = !item.done;
  saveState();
  renderStudy();
  const nowAll = allStudyDone();
  if (ui.tab === 'study') {
    if (!beforeAll && nowAll) {
      burst('applause');
      showBubble([{ name: '리쿠', text: '오늘도 해냈다!' }], { burstPop: true });
    } else if (beforeAll && !nowAll) {
      showBubble(getSceneLines('dialogue'));
    }
  }
}

studyResetBtn.addEventListener('click', () => {
  state.study.forEach((s) => { s.done = false; });
  saveState();
  renderStudy();
  if (ui.tab === 'study') showBubble(getSceneLines('dialogue'));
  showToast('오늘 공부 체크를 초기화했어요');
});

/* ─────────────────────────── 운동 탭 ─────────────────────────── */

function renderExercise() {
  const rec = exerciseRecord();
  if (rec && rec.done) {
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

exYes.addEventListener('click', () => {
  const key = todayKey();
  const rec = state.exercise[key] || { minutes: null, done: false };
  rec.done = true;
  state.exercise[key] = rec;
  saveState();
  renderExercise();
  burst('flower');
  showBubble([{ name: '리쿠', text: '와! 오늘 운동 완료! 정말 멋져요!' }], { burstPop: true });
  showToast('오늘 운동 완료로 기록했어요');
});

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
  const key = todayKey();
  const mins = Math.round(n);
  state.exercise[key] = { minutes: mins, done: true };
  saveState();
  renderExercise();
  exMinutes.blur();
  burst('flower');
  showBubble([{ name: '리쿠', text: `오늘 운동 ${mins}분 기록 완료! 정말 멋져요!` }], { burstPop: true });
  showToast('오늘 운동 기록을 저장했어요');
});

/* ─────────────────────────── 할 일 · 일정 조작 ─────────────────────────── */

function afterTodosChanged(before) {
  const after = remainingTodos();
  if (ui.tab === 'home') {
    if (before > 0 && after === 0) {
      setScene('complete');
      burst('confetti');
      showBubble([{ name: '리쿠', text: '오늘의 할 일을 모두 끝냈어! 정말 잘했어! 🎉' }], { burstPop: true });
      return;
    }
    if (ui.scene === 'complete' && after > 0) { setScene('house'); return; }
    if (ui.scene === 'house') { showBubble(getSceneLines('house')); return; }
  } else if (ui.tab === 'main') {
    showBubble(getSceneLines(ui.scene));
  }
}

function toggleTodo(id) {
  const todo = state.todos.find((x) => x.id === id);
  if (!todo) return;
  const before = remainingTodos();
  todo.done = !todo.done;
  saveState();
  renderAccordions();
  afterTodosChanged(before);
}

function deleteTodo(id) {
  const todo = state.todos.find((x) => x.id === id);
  if (!todo) return;
  if (!window.confirm(`"${todo.text}" 할 일을 삭제할까요?`)) return;
  const before = remainingTodos();
  state.todos = state.todos.filter((x) => x.id !== id);
  saveState();
  renderAccordions();
  showToast('할 일을 삭제했어요');
  afterTodosChanged(before);
}

function toggleEvent(listName, id) {
  const list = listName === 'weekEvents' ? state.weekEvents : state.events;
  const ev = list.find((x) => x.id === id);
  if (!ev) return;
  ev.done = !ev.done;
  saveState();
  renderAccordions();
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
  showToast('일정을 삭제했어요');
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

/* 다이얼로그 바깥(백드롭) 탭으로 닫기 */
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
  if (ui.tab === 'main') showBubble(getSceneLines(ui.scene));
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
      state.todos.push({ id: uid(), text: title.slice(0, 60), done: false });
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
    const host = ui.tab === 'home' ? 'home' : 'main';
    ui.open[host][keyMap[kind]] = true;
  }
  renderAccordions();
  closeDialog(itemDialog);
  showToast(wasAdd ? '추가했어요' : '수정했어요');
  if (ui.tab === 'main') showBubble(getSceneLines(ui.scene));
  if (ui.tab === 'home' && ui.scene === 'house') showBubble(getSceneLines('house'));
});

/* ─────────────────────────── 클릭 위임 ─────────────────────────── */

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-action], [data-main-scene], [data-scene-btn]');
  if (!t) return;

  if (t.dataset.mainScene) { setScene(t.dataset.mainScene); return; }
  if (t.dataset.sceneBtn) {
    const sc = t.dataset.sceneBtn;
    setScene(sc);
    if (sc === 'complete') burst('confetti');
    return;
  }

  switch (t.dataset.action) {
    case 'toggle-acc': {
      const host = t.dataset.host;
      const key = t.dataset.key;
      if (ui.open[host]) ui.open[host][key] = !ui.open[host][key];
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

/* 화면 위 버튼들 */
homeBackBtn.addEventListener('click', () => setScene('house'));
hsMailbox.addEventListener('click', () => setScene('house-board'));
hsResident.addEventListener('click', () => setScene('house-enter-exit'));
$('#mainAddBtn').addEventListener('click', () => openItemDialog({ mode: 'add', kind: 'today' }));
bubbleEl.addEventListener('click', nextLine);

/* ─────────────────────────── 상단 버튼: 화질 · 로고 · 오버레이 ─────────────────────────── */

function renderQuality() {
  const hd = state.settings.quality === 'hd';
  qualityToggle.textContent = hd ? '화질: 고화질 960' : '화질: 라이트 640';
  qualityToggle.classList.toggle('is-on', hd);
  qualityToggle.setAttribute('aria-pressed', String(hd));
}
qualityToggle.addEventListener('click', () => {
  state.settings.quality = state.settings.quality === 'hd' ? 'lite' : 'hd';
  saveState();
  renderQuality();
  loadVideo(ui.scene, { force: true });
  showToast(state.settings.quality === 'hd' ? '고화질 960×540으로 바꿨어요' : '라이트 640×360으로 바꿨어요');
});

function renderLogo() {
  const mode = state.settings.logo;
  logoPill.classList.toggle('is-hidden', mode === 'none');
  logoToggle.textContent = `로고: ${LOGO_NAME[mode] || '리쿠의 숲'}`;
  if (mode === 'none') return;
  logoFrame.dataset.logo = mode;
  logoImg.src = LOGO_SRC[mode];
  logoImg.alt = mode === 'riku' ? '모여봐요 리쿠의 숲 로고' : '모여봐요 도아의 숲 로고';
}
logoToggle.addEventListener('click', () => {
  const i = LOGO_SEQ.indexOf(state.settings.logo);
  state.settings.logo = LOGO_SEQ[(i + 1) % LOGO_SEQ.length];
  saveState();
  renderLogo();
  showToast(`로고: ${LOGO_NAME[state.settings.logo]}`);
});

overlayToggle.addEventListener('click', () => {
  state.settings.overlays = !state.settings.overlays;
  saveState();
  applyOverlaySetting();
  renderChips();
  if (state.settings.overlays && ui.tab === 'home' && ui.scene === 'house') pulseHotspots();
  showToast(state.settings.overlays ? '오버레이를 표시해요' : '영상만 보기 (오버레이 숨김)');
});

/* ─────────────────────────── 데모 초기화 ─────────────────────────── */

$('#resetDemo').addEventListener('click', () => {
  if (!window.confirm('데모 데이터를 처음 상태로 되돌릴까요? (이 기기에 저장한 내용이 지워져요)')) return;
  state = buildSeedState();
  saveState();
  ui.mainScene = 'resident-center';
  ui.homeScene = 'house';
  ui.open.main = { todayEvents: true, todos: false, weekEvents: false };
  ui.open.home = { todayEvents: true, todos: false, weekEvents: false };
  exMinutes.value = '';
  renderQuality();
  renderLogo();
  renderDday();
  renderClock();
  renderAccordions();
  renderStudy();
  renderExercise();
  const scene = ui.tab === 'main' ? 'resident-center'
    : ui.tab === 'home' ? 'house'
      : ui.tab === 'exercise' ? 'exercise' : 'dialogue';
  setScene(scene, { forceVideo: true });
  showToast('데모 데이터를 처음으로 되돌렸어요');
});

/* ─────────────────────────── 토스트 ─────────────────────────── */

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2300);
}

/* ─────────────────────────── 스테이지 배율 (--px = 너비/960) ─────────────────────────── */

function updateStageScale() {
  const w = stage.clientWidth || 360;
  stage.style.setProperty('--px', (w / 960).toFixed(4) + 'px');
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updateStageScale).observe(stage);
window.addEventListener('resize', updateStageScale);
window.addEventListener('orientationchange', () => setTimeout(updateStageScale, 250));

/* ─────────────────────────── GOOGLE SYNC HOOK (다음 단계에서 채울 자리) ───────────────────────────
 *  지금은 enabled=false 라서 아무 것도 하지 않고, 모든 상태는 localStorage 에만 저장됩니다.
 *  독립 웹에서 Google Calendar / Tasks 를 붙이려면:
 *   1) Google Cloud Console → OAuth 2.0 클라이언트 ID(웹 애플리케이션) 발급
 *      · 승인된 JavaScript 원본에 배포 도메인 등록 (예: https://내사이트.netlify.app)
 *      · API 사용 설정: Google Calendar API, Google Tasks API
 *   2) 아래 config.GOOGLE_CLIENT_ID 에 클라이언트 ID 입력
 *   3) pull()  : Calendar API events.list(primary, 오늘 00:00 ~ 이번 주 일요일 끝)
 *                → state.events(오늘) / state.weekEvents(이번 주) 로 매핑
 *                Tasks API tasks.list(목록: '할 일' → state.todos, '공부' → state.study) 로 매핑
 *   4) pushTodoDone() / pushStudyDone() : 체크·해제 시 Tasks API tasks.patch
 *                (body: { status: done ? 'completed' : 'needsAction' })
 *   5) pushEvent() : 일정 추가/수정/삭제 시 Calendar API events.insert / events.patch / events.delete
 *  원격 데이터를 받아온 뒤에는 saveState() 후 renderDday(); renderAccordions(); renderStudy();
 *  showBubble(getSceneLines(ui.scene)); 를 호출해 화면만 다시 그리면 됩니다.
 *  ------------------------------------------------------------------------------------------ */
const GoogleSync = {
  enabled: false,
  config: {
    GOOGLE_CLIENT_ID: '',            // 예: 'xxxxxxxx.apps.googleusercontent.com'
    CALENDAR_ID: 'primary',
    TASK_LISTS: ['할 일', '공부'],     // Google Tasks 목록 이름
  },
  async init() {
    if (!this.enabled) return;       // 지금은 localStorage 전용 테스트 모드
    // TODO: Google Identity Services(https://accounts.google.com/gsi/client) 로드 후
    //   tokenClient = google.accounts.oauth2.initTokenClient({
    //     client_id: this.config.GOOGLE_CLIENT_ID,
    //     scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/tasks',
    //     callback: async (resp) => { this.token = resp.access_token; await this.pull(); ... },
    //   });
  },
  async pull() {
    // TODO:
    //   GET https://www.googleapis.com/calendar/v3/calendars/{CALENDAR_ID}/events?timeMin=...&timeMax=...&singleEvents=true&orderBy=startTime
    //   GET https://tasks.googleapis.com/tasks/v1/users/@me/lists → 목록 ID('할 일', '공부')
    //   GET https://tasks.googleapis.com/tasks/v1/lists/{listId}/tasks?showCompleted=true
    //   → state.events / state.weekEvents / state.todos / state.study 로 매핑 후 saveState()
  },
  async pushTodoDone(todo) { /* TODO: Tasks API tasks.patch (status: todo.done ? 'completed' : 'needsAction') */ },
  async pushStudyDone(item) { /* TODO: '공부' 목록 Tasks API tasks.patch */ },
  async pushEvent(ev, action) { /* TODO: Calendar API events.insert / events.patch / events.delete */ },
};

/* ─────────────────────────── 시작 ─────────────────────────── */

function init() {
  updateStageScale();

  renderQuality();
  renderLogo();
  renderDday();
  renderClock();
  renderAccordions();
  renderStudy();
  renderExercise();

  ui.tab = 'main';
  ui.mainScene = 'resident-center';
  ui.homeScene = 'house';
  $$('.tab').forEach((b) => {
    const on = b.dataset.tab === 'main';
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== 'main'; });

  setScene('resident-center');

  /* 시계·디데이 1초마다 갱신 (자정이 지나면 날짜·D-day도 자동 갱신) */
  setInterval(() => { renderClock(); renderDday(); }, 1000);

  /* 자동 재생이 막혔을 때(iOS 저전력 모드 등) 화면을 한 번 터치하면 다시 재생 시도 */
  stage.addEventListener('pointerdown', () => { if (video.paused) ensurePlaying(); }, { passive: true });

  /* 다른 앱/탭에 갔다가 돌아오면 재생 유지 */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && video.paused && video.getAttribute('src')) ensurePlaying();
  });

  /* Google 연동 훅 — 지금은 enabled=false 라서 아무 것도 하지 않음 */
  GoogleSync.init();
}

init();
