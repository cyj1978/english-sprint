/* ============================================================
   英语读写速刷 · 核心：数据、状态、工具、顶部栏、首页、翻译
   依赖：assets/data.js（window.EN_DATA）
   ============================================================ */
'use strict';

const D = window.EN_DATA;
const T = D.translations;
const TOPICS = D.writing.topics;
const TEMPLATE = D.writing.template;
const R = D.reading;
const FORMULAS = R.formulas;
const SKILLS = R.skills;
const TRAPS = R.traps;
const DRILLS = R.drills;
const UNITS = R.units;
const BOOK = D.book;

const APP_KEY = 'english-sprint-v1';
const TAB_ROUTES = ['home', 'trans', 'writing', 'reading', 'me'];
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const pad2 = n => String(n).padStart(2, '0');

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC_MAP[c]);
}

/* ---------------- 图标 ---------------- */
const IC = {
  home: '<path d="M3 10.8 12 3l9 7.8"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/>',
  trans: '<path d="M4 5h9M8.5 3v2M6 5c.6 3.2 2.6 5.7 5.5 7"/><path d="M11 5c-.7 3.5-2.9 6.4-6.5 8"/><path d="m13 20 4-10 4 10"/><path d="M14.5 16.5h5"/>',
  writing: '<path d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/>',
  reading: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/><path d="M8.5 7.5h7M8.5 11h5"/>',
  me: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  flame: '<path d="M12.4 2.5c.4 3.6 4.3 5.1 4.3 10.1a4.7 4.7 0 0 1-9.4.1c0-1.9.8-3.1 1.7-4.3.3 1.4.9 2 1.6 2.5-.1-3.2.9-5.9 1.8-8.4Z"/>'
};
function svgIcon(name, cls = '') {
  const fill = name === 'flame';
  return `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 24 24" ${fill ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${IC[name] || ''}</svg>`;
}

/* ---------------- 本地状态 ---------------- */
function DEFAULT_STORE() {
  return {
    version: 1,
    settings: { theme: 'auto', font: 'normal' },
    trans: {},
    cloze: {},
    topicsDone: {},
    drafts: {},
    practiceSubmitted: {},
    formulasDone: {},
    formulaQuiz: {},
    drills: {},
    unitsDone: {},
    streak: { last: '', count: 0 },
    activity: {},
    last: null
  };
}

function normalizeStore(raw) {
  const base = DEFAULT_STORE();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const s = Object.assign(base, raw);
  s.settings = Object.assign(base.settings, (raw.settings && typeof raw.settings === 'object') ? raw.settings : {});
  if (!['auto', 'light', 'dark'].includes(s.settings.theme)) s.settings.theme = 'auto';
  if (!['normal', 'large'].includes(s.settings.font)) s.settings.font = 'normal';
  s.streak = Object.assign(base.streak, (raw.streak && typeof raw.streak === 'object') ? raw.streak : {});
  if (typeof s.streak.count !== 'number' || !isFinite(s.streak.count) || s.streak.count < 0) s.streak.count = 0;
  if (typeof s.streak.last !== 'string') s.streak.last = '';
  ['trans', 'cloze', 'topicsDone', 'drafts', 'practiceSubmitted', 'formulasDone', 'formulaQuiz', 'drills', 'unitsDone', 'activity'].forEach(k => {
    if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = base[k];
  });
  if (!s.last || typeof s.last !== 'object' || typeof s.last.hash !== 'string' || !s.last.hash.startsWith('#/')) s.last = null;
  s.version = 1;
  return s;
}

let storageWarned = false;
function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(APP_KEY) || 'null');
    return normalizeStore(raw);
  } catch (e) {
    return DEFAULT_STORE();
  }
}
function save() {
  try {
    localStorage.setItem(APP_KEY, JSON.stringify(store));
  } catch (e) {
    if (!storageWarned) {
      storageWarned = true;
      toast('本机存储不可用：进度可能无法保存，请勿使用无痕模式');
    }
  }
}

let store = loadStore();
let route = { name: 'home', id: '', tab: '', query: {} };
let lastRenderKey = '';
const UI = {
  transYear: 'all',
  transHideDone: false,
  writingYear: 'all',
  formulaGroup: 'all',
  formulaQuiz: false,
  formulaUnknownOnly: false,
  practiceTopic: null,
  practiceQuerySeen: '',
  activeDrill: null,
  activeBlank: 0
};

/* ---------------- 日期与打卡 ---------------- */
function ymd(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function fmtTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function fmtDateTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${fmtTime(ts)}`;
}
function markActive(label, hash) {
  const today = ymd();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const st = store.streak;
  if (st.last !== today) {
    st.count = st.last === ymd(y) ? (st.count || 0) + 1 : 1;
    st.last = today;
  }
  store.activity[today] = (store.activity[today] || 0) + 1;
  if (label && hash) store.last = { label, hash };
  save();
  renderTop();
}

/* ---------------- 主题 / 字号 ---------------- */
function applyTheme() {
  const pref = store.settings.theme || 'auto';
  const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.font = store.settings.font === 'large' ? 'large' : 'normal';
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#11161d' : '#1f4d46');
}
function toggleTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  store.settings.theme = dark ? 'light' : 'dark';
  save();
  applyTheme();
  renderTop();
  if (route.name === 'me') render({ keepScroll: true });
}

/* ---------------- Toast ---------------- */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}
function hideToast() {
  clearTimeout(toastTimer);
  const el = $('#toast');
  if (el) el.classList.remove('show');
}

/* ---------------- 富文本与标记解析 ---------------- */
function parseTokens(text) {
  const out = [];
  const re = /\{\{([^{}]+)\}\}/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    const alts = m[1].split('|').map(s => s.trim()).filter(Boolean);
    if (alts.length) out.push({ t: 'mark', answer: alts[0], alts });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}
function richText(text) {
  return parseTokens(text).map(tok => tok.t === 'text' ? esc(tok.v) : `<mark class="hl">${esc(tok.answer)}</mark>`).join('');
}

/* ---------------- 路由 / 渲染骨架（render 在 app-me.js） ---------------- */
function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const qi = raw.indexOf('?');
  const path = qi >= 0 ? raw.slice(0, qi) : raw;
  const qs = qi >= 0 ? raw.slice(qi + 1) : '';
  let segs;
  try { segs = path.split('/').filter(Boolean).map(decodeURIComponent); }
  catch (e) { segs = path.split('/').filter(Boolean); }
  const query = {};
  new URLSearchParams(qs).forEach((v, k) => { query[k] = v; });
  let out = { name: 'home', id: '', tab: '', query };
  if (segs[0] === 'trans') {
    if (segs[1]) { out.name = 'transDetail'; out.id = segs[1]; out.tab = query.tab || ''; }
    else out.name = 'trans';
  } else if (segs[0] === 'writing') {
    if (segs[1] === 'topic' && segs[2]) { out.name = 'topicDetail'; out.id = segs[2]; }
    else { out.name = 'writing'; out.tab = query.tab || 'template'; }
  } else if (segs[0] === 'reading') {
    if (segs[1] === 'drill' && segs[2]) { out.name = 'drillDetail'; out.id = segs[2]; }
    else { out.name = 'reading'; out.tab = query.tab || 'formulas'; }
  } else if (segs[0] === 'me') {
    out.name = 'me';
  }
  if (out.name === 'writing' && !['template', 'topics', 'practice'].includes(out.tab)) out.tab = 'template';
  if (out.name === 'reading' && !['formulas', 'skills', 'drills', 'units'].includes(out.tab)) out.tab = 'formulas';
  return out;
}
function tabOf(name) {
  if (name === 'transDetail') return 'trans';
  if (name === 'topicDetail') return 'writing';
  if (name === 'drillDetail') return 'reading';
  return name;
}
function go(hash) {
  if (location.hash === hash) { render({ keepScroll: true }); return; }
  location.hash = hash;
}

/* ---------------- 统计 ---------------- */
function findTrans(id) { return T.find(t => t.id === id); }
function findTopic(id) { return TOPICS.find(t => t.id === id); }
function findFormula(id) { return FORMULAS.find(f => f.id === id); }
function findDrill(id) { return DRILLS.find(d => d.id === id); }
function findUnit(no) { return UNITS.find(u => String(u.no) === String(no)); }
function drillTotal(d) {
  if (d.type === 'cloze') return 10;
  if (d.type === 'match') return d.statements.length;
  return d.questions.length;
}
function isTransMastered(id) { return !!(store.trans[id] && store.trans[id].mastered); }
function isTopicDone(id) { return !!(store.topicsDone[id] && store.topicsDone[id].doneAt); }
function isFormulaDone(id) { return !!(store.formulasDone[id] && store.formulasDone[id].at); }

function getStats() {
  const transDone = T.filter(t => isTransMastered(t.id)).length;
  const topicsDone = TOPICS.filter(t => isTopicDone(t.id)).length;
  const practiceDone = TOPICS.filter(t => store.practiceSubmitted[t.id]).length;
  const formulasDone = FORMULAS.filter(f => isFormulaDone(f.id)).length;
  const drillsDone = DRILLS.filter(d => {
    const st = store.drills[d.id];
    return !!(st && (st.submitted || typeof st.best === 'number'));
  }).length;
  const drillBest = DRILLS.reduce((sum, d) => sum + ((store.drills[d.id] && store.drills[d.id].best) || 0), 0);
  const drillMax = DRILLS.reduce((sum, d) => sum + drillTotal(d), 0);
  const doneAll = transDone + topicsDone + formulasDone + drillsDone;
  const totalAll = T.length + TOPICS.length + FORMULAS.length + DRILLS.length;
  return {
    transDone, topicsDone, practiceDone, formulasDone, drillsDone, drillBest, drillMax,
    doneAll, totalAll,
    pctTrans: T.length ? Math.round(transDone / T.length * 100) : 0,
    pctTopics: TOPICS.length ? Math.round(topicsDone / TOPICS.length * 100) : 0,
    pctFormulas: FORMULAS.length ? Math.round(formulasDone / FORMULAS.length * 100) : 0,
    pctDrills: DRILLS.length ? Math.round(drillsDone / DRILLS.length * 100) : 0,
    pctAll: totalAll ? Math.round(doneAll / totalAll * 100) : 0
  };
}

/* ---------------- 顶部栏 / 底部导航 ---------------- */
function renderTop() {
  const top = $('#topbar');
  if (!top) return;
  const dark = document.documentElement.dataset.theme === 'dark';
  const count = (store.streak && store.streak.count) || 0;
  top.innerHTML = `<div class="topbar-inner">
    <a class="brand" href="#/home" aria-label="英语读写速刷 首页">
      <span class="brand-mark" aria-hidden="true">Aa</span>
      <span class="brand-text"><b>英语读写速刷</b><small>期末 100 分冲刺</small></span>
    </a>
    <div class="topbar-actions">
      <a class="streak-pill" href="#/me" title="连续打卡天数" aria-label="连续打卡 ${count} 天">${svgIcon('flame')}连续 ${count} 天</a>
      <button class="icon-btn" type="button" data-action="toggle-theme" aria-label="${dark ? '切换到浅色模式' : '切换到深色模式'}">${svgIcon(dark ? 'sun' : 'moon')}</button>
    </div>
  </div>`;
}

const NAV_ITEMS = [
  { id: 'home', label: '首页', href: '#/home', icon: 'home' },
  { id: 'trans', label: '翻译', href: '#/trans', icon: 'trans' },
  { id: 'writing', label: '写作', href: '#/writing', icon: 'writing' },
  { id: 'reading', label: '阅读', href: '#/reading', icon: 'reading' },
  { id: 'me', label: '我的', href: '#/me', icon: 'me' }
];
function renderNav() {
  const nav = $('#bottomnav');
  if (!nav) return;
  const cur = tabOf(route.name);
  nav.innerHTML = `<div class="bottom-inner">${NAV_ITEMS.map(it =>
    `<a class="nav-item${cur === it.id ? ' active' : ''}" href="${it.href}"${cur === it.id ? ' aria-current="page"' : ''}>${svgIcon(it.icon)}<span>${it.label}</span></a>`
  ).join('')}</div>`;
}

/* ---------------- 通用片段 ---------------- */
function segTabs(items, active, label) {
  return `<div class="seg-tabs" role="tablist" aria-label="${esc(label || '子栏目切换')}">${items.map(it =>
    `<button class="seg-btn${it.id === active ? ' active' : ''}" type="button" role="tab" aria-selected="${it.id === active}" data-action="switch-tab" data-tab="${esc(it.id)}">${esc(it.label)}</button>`
  ).join('')}</div>`;
}
function pageIntro(kicker, title, desc) {
  return `<div class="page-intro"><div class="kicker">${esc(kicker)}</div><h1>${title}</h1><p>${desc}</p></div>`;
}
function notFoundView(message, href, label) {
  return `<div class="card empty-state"><p style="margin-bottom:12px">${esc(message)}</p><a class="btn btn-primary btn-sm" href="${esc(href || '#/home')}">${esc(label || '返回首页')}</a></div>`;
}

/* ============================================================
   首页
   ============================================================ */
function homeView() {
  const s = getStats();
  const last = store.last;
  const primaryHref = last ? last.hash : '#/trans';
  const primaryLabel = last ? '继续学习' : '开始刷翻译';
  return `
  <section class="hero">
    <div class="hero-copy">
      <div class="hero-watermark" aria-hidden="true">Aa</div>
      <div class="eyebrow">COLLEGE ENGLISH · FINAL SPRINT</div>
      <h1>读写期末，<br><em>稳稳拿分</em></h1>
      <p class="hero-lead">6 篇翻译逐句修订 · 15 篇写作范文 · 27 条阅读口诀 · ${s.drillMax} 道仿真训练（含 AI 双验证补充题）。手机随时刷，离线也能用。</p>
      <div class="hero-actions">
        <a class="btn btn-light" href="${esc(primaryHref)}">${primaryLabel} ${svgIcon('arrow')}</a>
        <a class="btn btn-ghost-light" href="#/reading?tab=drills">刷一组仿真题</a>
      </div>
      ${last ? `<p class="hero-last">上次学到：${esc(last.label)}</p>` : ''}
    </div>
    <div class="hero-side">
      <div class="ring" style="--p:${s.pctAll}" role="img" aria-label="总进度 ${s.pctAll}%"><div class="ring-in"><b>${s.pctAll}%</b><span>总进度</span></div></div>
      <p class="hero-note"><b>${s.doneAll}</b> / ${s.totalAll} 项已完成</p>
    </div>
  </section>

  <div class="stat-strip card" aria-label="内容数量">
    <div><b>${T.length}</b><span>翻译篇目</span></div>
    <div><b>${TOPICS.length}</b><span>写作真题</span></div>
    <div><b>${FORMULAS.length}</b><span>阅读口诀</span></div>
    <div><b>${s.drillMax}</b><span>仿真题量</span></div>
  </div>

  <section class="section">
    <div class="section-head"><h2>三大提分模块</h2><span>按分值分配时间</span></div>
    <div class="map-grid">
      <a class="map-card map-trans" href="#/trans">
        <div class="map-no">01 · TRANSLATION</div>
        <h3>翻译 6 篇</h3>
        <p>原译修订 + 逐句拆解 + 记忆链 + 挖空自测，先背对，再背快。</p>
        <div class="map-progress"><i style="width:${s.pctTrans}%"></i></div>
        <div class="map-foot"><span>已掌握 ${s.transDone} / ${T.length}</span><span class="map-go">去刷 →</span></div>
      </a>
      <a class="map-card map-write" href="#/writing">
        <div class="map-no">02 · WRITING</div>
        <h3>写作 15 题</h3>
        <p>总—分—总模板、近两年真题范文、30 分钟计时练习与自检。</p>
        <div class="map-progress"><i style="width:${s.pctTopics}%"></i></div>
        <div class="map-foot"><span>已背 ${s.topicsDone} / ${TOPICS.length} · 练 ${s.practiceDone} 篇</span><span class="map-go">去刷 →</span></div>
      </a>
      <a class="map-card map-read" href="#/reading">
        <div class="map-no">03 · READING</div>
        <h3>阅读 27 口诀</h3>
        <p>15选10、信息匹配、仔细阅读口诀，配 4 种技巧与 ${s.drillMax} 题仿真（含 AI 补充选择题）。</p>
        <div class="map-progress"><i style="width:${s.pctFormulas}%"></i></div>
        <div class="map-foot"><span>已掌握 ${s.formulasDone} / ${FORMULAS.length} · 仿真 ${s.drillsDone} / ${DRILLS.length}</span><span class="map-go">去刷 →</span></div>
      </a>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2>考前冲刺路线</h2><span>时间紧就按这个顺序</span></div>
    <div class="roadmap">
      <div class="road-step">
        <div class="road-day"><small>DAY</small><b>1</b></div>
        <div class="road-body">
          <h3>翻译：先背对，再背快</h3>
          <p>每篇按“满分译文 → 逐句拆解 → 记忆卡 → 挖空自测”过一遍；重点记时态、主谓一致和固定搭配，最后必须能在挖空里写到全对。</p>
          <a href="#/trans">进入翻译模块 →</a>
        </div>
      </div>
      <div class="road-step">
        <div class="road-day"><small>DAY</small><b>2</b></div>
        <div class="road-body">
          <h3>写作：把“总—分—总”练成肌肉记忆</h3>
          <p>先背 1 套总—分—总框架和 3 个安全亮点句，再按年份过 15 篇真题：只列提纲 + 背分论点词块；至少计时写 1 篇，交卷后按自检表逐项改。</p>
          <a href="#/writing">进入写作模块 →</a>
        </div>
      </div>
      <div class="road-step">
        <div class="road-day"><small>DAY</small><b>3</b></div>
        <div class="road-body">
          <h3>阅读：口诀定位 + 仿真验证</h3>
          <p>27 条口诀先默写答案串，再记谐音；然后做 ${DRILLS.length} 组仿真题（${s.drillMax} 题，含 AI 补充组），每道错题回读原文定位句，弄清是“偷换对象”还是“过度推理”。</p>
          <a href="#/reading">进入阅读模块 →</a>
        </div>
      </div>
      <div class="road-step">
        <div class="road-day"><small>DAY</small><b>4</b></div>
        <div class="road-body">
          <h3>全真自测：30 分钟作文 + 限时阅读</h3>
          <p>从 15 题里抽一道没写过的，30 分钟交卷；再重做仿真训练里得分最低的一组。考前最后一天只看“我的”里的错题薄弱项和记忆卡。</p>
          <a href="#/writing?tab=practice">开始计时练习 →</a>
        </div>
      </div>
    </div>
  </section>

  <details class="notice-card">
    <summary>资料范围与诚实说明</summary>
    <ul>${D.meta.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
  </details>
  <p class="home-foot">版本 ${esc(D.meta.version)} · 更新 ${esc(D.meta.updated)} · 进度仅保存在本机</p>`;
}

/* ============================================================
   翻译 · 列表
   ============================================================ */
function transView() {
  const s = getStats();
  const years = [...new Set(T.map(t => t.year))];
  const shown = T.filter(t => (UI.transYear === 'all' || t.year === UI.transYear) && (!UI.transHideDone || !isTransMastered(t.id)));
  return `${pageIntro('TRANSLATION · 6 PASSAGES', '翻译：先背对，再背快',
    '6 篇近年四级翻译真题。原译已逐句修订，配拆句、记忆链、谐音口诀和挖空自测；每篇约 85–110 词，10–12 个采分点。')}
  <div class="card" style="padding:14px 16px">
    <div class="trans-progress-line" style="margin:0 0 8px"><span>已掌握 <b>${s.transDone}</b> / ${T.length} 篇</span><span>${s.pctTrans}%</span></div>
    <div class="progress-bar"><i style="width:${s.pctTrans}%"></i></div>
    <p class="small-note" style="margin-top:9px">每篇四步：<b>读满分译文 → 看逐句拆解 → 背记忆卡 → 挖空全对</b>。挖空全对会自动标记为已掌握。</p>
  </div>
  <div class="filter-row" style="margin-top:14px">
    <div class="chip-row trans-filter" style="flex:1 1 100%">
      <button class="chip${UI.transYear === 'all' ? ' active' : ''}" type="button" data-action="trans-year" data-value="all">全部 ${T.length}</button>
      ${years.map(y => `<button class="chip${UI.transYear === y ? ' active' : ''}" type="button" data-action="trans-year" data-value="${esc(y)}">${esc(y)} · ${T.filter(t => t.year === y).length} 篇</button>`).join('')}
      <button class="chip${UI.transHideDone ? ' active' : ''}" type="button" data-action="trans-hide-done">只看未掌握</button>
    </div>
  </div>
  ${shown.length ? shown.map(t => {
    const done = isTransMastered(t.id);
    return `<a class="card trans-card" href="#/trans/${t.id}">
      <div class="trans-no" aria-hidden="true">${pad2(t.no)}</div>
      <div class="trans-main">
        <div class="meta-row"><span class="tag tag-plain">${esc(t.year)}</span><span class="tag tag-accent">${esc(t.tag)}</span></div>
        <h3>${esc(t.title)}</h3>
        <p>${esc(t.sub)}</p>
        <div class="mini-steps"><span>${esc(t.paper.replace('四级翻译真题', ''))}真题</span><span>${t.wordCount} 词</span><span>${t.blanks} 个挖空</span><span>${t.upgrades.length} 处修订</span></div>
      </div>
      <div class="trans-side">
        <span class="status-dot${done ? ' done' : ''}" title="${done ? '已掌握' : '未掌握'}">${done ? '✓' : ''}</span>
        <span class="trans-arrow" aria-hidden="true">›</span>
      </div>
    </a>`;
  }).join('') : `<div class="card empty-state">这个筛选下暂时没有篇目。${UI.transHideDone ? '点“只看未掌握”可取消筛选。' : ''}</div>`}
  <p class="small-note" style="margin-top:12px">说明：翻译原文与原始英译来自你提供的附件；修订以“语法正确、扣住中文、便于记忆”为准，不追求生僻难词。</p>`;
}

/* ============================================================
   翻译 · 详情
   ============================================================ */
const TRANS_TABS = [
  { id: 'full', label: '满分译文' },
  { id: 'sentences', label: '逐句拆解' },
  { id: 'memory', label: '记忆卡' },
  { id: 'cloze', label: '挖空自测' }
];
function masterTransBtn(t) {
  const done = isTransMastered(t.id);
  return `<button class="master-btn${done ? ' done' : ''}" type="button" data-action="trans-master" data-id="${t.id}">${done ? '✓ 已掌握这篇（点击取消）' : '标记为已掌握'}</button>`;
}

function sourcesBlock(sources, title = '权威参考与来源核对') {
  if (!Array.isArray(sources) || !sources.length) return '';
  return `<details class="card sources-card">
    <summary><span class="card-kicker" style="margin:0">${esc(title)}</span><span class="small-note">${sources.length} 个来源 · 点击展开</span></summary>
    <ul class="source-list">
      ${sources.map(s => `<li>
        <div class="source-head"><span class="tag ${String(s.kind || '').indexOf('官方') === 0 ? 'tag-accent' : 'tag-blue'}">${esc(s.kind)}</span>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)} ↗</a>` : `<b>${esc(s.label)}</b>`}</div>
        ${s.note ? `<p class="small-note">${esc(s.note)}</p>` : ''}
      </li>`).join('')}
    </ul>
  </details>`;
}

function transDetailView() {
  const t = findTrans(route.id);
  if (!t) return notFoundView('没有找到这篇翻译。', '#/trans', '返回翻译列表');
  const tab = TRANS_TABS.some(x => x.id === route.tab) ? route.tab : 'full';
  const done = isTransMastered(t.id);
  const idx = T.findIndex(x => x.id === t.id);
  const prev = T[idx - 1], next = T[idx + 1];
  let body = '';
  if (tab === 'full') {
    body = `
      <div class="card source-card">
        <div class="card-kicker">中文原文</div>
        <p class="zh-text">${esc(t.zh)}</p>
      </div>
      <div class="card en-card">
        <div class="card-head" style="margin-bottom:8px">
          <div><div class="card-kicker" style="margin-bottom:0">修订译文 · 满分参考</div></div>
          <span class="tag tag-green">时态 · 主谓一致已校核</span>
        </div>
        <p class="en-text">${richText(t.en)}</p>
        <div class="trans-foot"><span>${t.wordCount} 词</span><span>${t.sentences.length} 句</span><span>高亮为采分点</span><span>${t.blanks} 个挖空</span></div>
        ${masterTransBtn(t)}
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-kicker">原译修订点</div><h3 style="margin:0;font-size:1rem">改了哪里，为什么改</h3></div><span class="tag tag-accent">${t.upgrades.length} 处</span></div>
        ${t.upgrades.map((u, i) => `<div class="upgrade-item">
          <div class="upgrade-head"><span class="tag ${u.type === '纠错' ? 'tag-accent' : (u.type === '升级' ? 'tag-green' : 'tag-blue')}">${esc(u.type)}</span><span class="small-note">修订 ${i + 1}</span></div>
          <span class="upgrade-from">${esc(u.from)}</span>
          <div class="upgrade-arrow" aria-hidden="true">↓</div>
          <span class="upgrade-to">${esc(u.to)}</span>
          <p class="upgrade-why">${esc(u.why)}</p>
        </div>`).join('')}
      </div>
      <p class="small-note" style="margin-top:10px">提示：考场上不必逐字照背；先保证每句“主干对、时态对、主谓一致”，再替换成自己熟悉的词。点上方“逐句拆解”看每句成分。</p>`;
  } else if (tab === 'sentences') {
    body = `<div class="card source-card" style="margin-bottom:12px"><div class="card-kicker">中文原文</div><p class="zh-text">${esc(t.zh)}</p></div>
      ${t.sentences.map((s, i) => `<article class="card sent-card">
        <div class="sent-head"><span class="sent-no">SENTENCE ${pad2(i + 1)}</span><span class="small-note" style="margin-left:auto">${i + 1} / ${t.sentences.length}</span></div>
        <p class="sent-zh">${esc(s.zh)}</p>
        <p class="sent-en">${richText(s.en)}</p>
        <div class="chunks">${s.chunks.map(c => `<div class="chunk"><b>${esc(c[0])}</b><span>${esc(c[1])}</span></div>`).join('')}</div>
        <div class="tip-box"><span>语法</span><p>${esc(s.tip)}</p></div>
      </article>`).join('')}
      <div style="margin-top:12px">${masterTransBtn(t)}</div>`;
  } else if (tab === 'memory') {
    const m = t.memory;
    body = `
      <div class="card chant-card">
        <div class="card-kicker">谐音记忆口诀</div>
        <div class="chant-lines">${m.chant.map(line => `<p>${esc(line)}</p>`).join('')}</div>
        <p class="small-note" style="margin-top:8px">先顺口念两遍，再对照“满分译文”回忆每句对应的英文。</p>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-kicker">背诵链条</div><h3 style="margin:0;font-size:1rem">顺着逻辑记，不硬背单词</h3></div></div>
        <ol class="chain-list">${m.chain.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-kicker">全篇公式</div><h3 style="margin:0;font-size:1rem">一句话串起全文结构</h3></div></div>
        <div class="formula-box">${esc(m.formula)}</div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-kicker">必背词块</div><h3 style="margin:0;font-size:1rem">写作也能直接复用</h3></div><span class="tag tag-plain">${t.phrases.length} 个</span></div>
        <div class="phrase-grid">${t.phrases.map(p => `<div class="phrase-item"><b>${esc(p.en)}</b><span>${esc(p.zh)}</span></div>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-kicker">避坑清单</div><h3 style="margin:0;font-size:1rem">考场上最容易写错的地方</h3></div></div>
        ${t.pitfalls.map(p => `<div class="pitfall-item"><div class="pit-row"><span class="pit-bad">${esc(p.bad)}</span><span aria-hidden="true">→</span><span class="pit-good">${esc(p.good)}</span></div><p class="pit-why">${esc(p.why)}</p></div>`).join('')}
      </div>
      <div style="margin-top:12px">${masterTransBtn(t)}</div>`;
  } else {
    body = `
      <div class="card">
        <div class="cloze-toolbar">
          <div><div class="card-kicker">挖空自测</div><p class="cloze-hint">共 <b>${t.blanks}</b> 空。填入单词或短语，不区分大小写；每空若有多个写法，写任一备选均算对。</p></div>
          <div class="cloze-actions">
            <button class="btn btn-primary btn-sm" type="button" data-action="cloze-check" data-id="${t.id}">检查答案</button>
            <button class="btn btn-soft btn-sm" type="button" data-action="cloze-reveal" data-id="${t.id}">显示答案</button>
            <button class="btn btn-soft btn-sm" type="button" data-action="cloze-clear" data-id="${t.id}">清空重做</button>
          </div>
        </div>
        <div class="cloze-passage" id="cloze-passage">${clozePassageHtml(t)}</div>
        <div class="cloze-feedback" id="cloze-feedback" aria-live="polite"></div>
      </div>
      <div style="margin-top:12px">${masterTransBtn(t)}</div>
      <p class="small-note" style="margin-top:10px">建议：先看中文想英文，再填空；实在想不起来先空着，全部填完再检查。显示答案不计入掌握。</p>`;
  }
  return `
  <div class="detail-top">
    <a class="back-link" href="#/trans">‹ 返回翻译列表</a>
    <div class="meta-row" style="margin-top:4px"><span class="tag tag-plain">${esc(t.year)}</span><span class="tag tag-accent">${esc(t.tag)}</span>${done ? '<span class="tag tag-green">✓ 已掌握</span>' : ''}</div>
    <h1>${esc(t.title)}</h1>
    <p>${esc(t.sub)} · ${esc(t.paper)}</p>
  </div>
  ${segTabs(TRANS_TABS, tab, '翻译学习步骤')}
  ${body}
  ${sourcesBlock(t.sources, '权威参考与来源核对')}
  <div class="prev-next">
    ${prev ? `<a href="#/trans/${prev.id}"><span>上一篇</span>${pad2(prev.no)} · ${esc(prev.title)}</a>` : ''}
    ${next ? `<a class="next" href="#/trans/${next.id}"><span>下一篇</span>${pad2(next.no)} · ${esc(next.title)}</a>` : ''}
  </div>`;
}

function clozeParts(text) {
  const out = [];
  const re = /\{\{([^{}]+)\}\}/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    const alts = m[1].split('|').map(s => s.trim()).filter(Boolean);
    out.push({ t: 'mark', idx: i++, answer: alts[0] || '', alts });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

function clozePassageHtml(t) {
  const saved = Array.isArray(store.cloze[t.id]) ? store.cloze[t.id] : [];
  return clozeParts(t.en).map(p => {
    if (p.t === 'text') return esc(p.v);
    const longest = Math.max(...p.alts.map(a => a.length), 5);
    const w = Math.min(32, Math.max(6, longest + 2));
    const val = saved[p.idx] || '';
    return `<input class="cloze-input" type="text" data-cloze-id="${t.id}" data-cloze-idx="${p.idx}" value="${esc(val)}" style="width:${w}ch" maxlength="${longest + 10}" placeholder="${p.idx + 1}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="第 ${p.idx + 1} 空">`;
  }).join('');
}

function normAnswer(s) {
  return String(s == null ? '' : s)
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/^[.,;:!?]+|[.,;:!?]+$/g, '');
}
function readClozeInputs(t) {
  return $$('.cloze-input').map(inp => inp.value);
}
function saveClozeInputs(t) {
  store.cloze[t.id] = readClozeInputs(t);
  save();
}

function checkCloze(t) {
  const inputs = $$('.cloze-input');
  const parts = clozeParts(t.en).filter(p => p.t === 'mark');
  const vals = inputs.map(i => i.value);
  if (vals.every(v => !v.trim())) { toast('先自己填几个空，再检查答案'); return; }
  let correct = 0;
  const wrong = [];
  inputs.forEach((inp, i) => {
    const part = parts[i];
    const val = vals[i];
    const ok = normAnswer(val) !== '' && part.alts.some(a => normAnswer(a) === normAnswer(val));
    inp.classList.toggle('correct', ok);
    inp.classList.toggle('wrong', !ok);
    inp.classList.remove('reveal');
    if (ok) correct++;
    else wrong.push({ n: i + 1, val: val.trim(), answer: part.answer });
  });
  saveClozeInputs(t);
  const fb = $('#cloze-feedback');
  if (correct === parts.length) {
    if (fb) {
      fb.className = 'cloze-feedback ok';
      fb.innerHTML = `<b>全对！${correct} / ${parts.length}</b><span>这篇已自动标记为“已掌握”。</span>`;
    }
    if (!isTransMastered(t.id)) {
      store.trans[t.id] = { mastered: true, updatedAt: Date.now() };
      markActive(`翻译：${t.title}`, `#/trans/${t.id}`);
    }
    $$('.master-btn').forEach(b => { b.classList.add('done'); b.textContent = '✓ 已掌握这篇（点击取消）'; });
    const doneTag = $('.detail-top .meta-row');
    if (doneTag && !doneTag.querySelector('.tag-green')) doneTag.insertAdjacentHTML('beforeend', '<span class="tag tag-green">✓ 已掌握</span>');
    toast(`挖空全对，已掌握《${t.title}》`);
  } else {
    if (fb) {
      fb.className = 'cloze-feedback';
      fb.innerHTML = `<b>答对 ${correct} / ${parts.length}，把标红的空再检查一遍：</b><ul>${wrong.map(w =>
        `<li><span>第 ${w.n} 空</span>你的：<em>${esc(w.val || '未填')}</em> → 正确：<strong>${esc(w.answer)}</strong></li>`
      ).join('')}</ul>`;
    }
    toast(`答对 ${correct} / ${parts.length}，订正后再检查一次`);
  }
}
function revealCloze(t) {
  const inputs = $$('.cloze-input');
  const parts = clozeParts(t.en).filter(p => p.t === 'mark');
  inputs.forEach((inp, i) => {
    inp.value = parts[i].answer;
    inp.classList.remove('correct', 'wrong');
    inp.classList.add('reveal');
  });
  saveClozeInputs(t);
  const fb = $('#cloze-feedback');
  if (fb) {
    fb.className = 'cloze-feedback';
    fb.innerHTML = '<b>已显示参考答案，不计入掌握。</b> 点“清空重做”，遮住答案自己再默写一遍。';
  }
}
function clearCloze(t) {
  $$('.cloze-input').forEach(inp => {
    inp.value = '';
    inp.classList.remove('correct', 'wrong', 'reveal');
  });
  store.cloze[t.id] = [];
  save();
  const fb = $('#cloze-feedback');
  if (fb) { fb.className = 'cloze-feedback'; fb.innerHTML = ''; }
  const first = $('.cloze-input');
  if (first) first.focus();
}
function toggleTransMaster(id, silent) {
  const t = findTrans(id);
  if (!t) return;
  const was = isTransMastered(id);
  if (was) delete store.trans[id];
  else store.trans[id] = { mastered: true, updatedAt: Date.now() };
  save();
  if (!was) markActive(`翻译：${t.title}`, `#/trans/${t.id}`);
  if (!silent) {
    render({ keepScroll: true });
    toast(was ? '已取消“已掌握”标记' : `已标记《${t.title}》为已掌握`);
  }
}
