/* ============================================================
   我的、弹窗、备份导入导出、路由渲染、全局事件、初始化
   ============================================================ */
'use strict';

/* ============================================================
   渲染与路由
   ============================================================ */
function currentViewHtml() {
  switch (route.name) {
    case 'trans': return transView();
    case 'transDetail': return transDetailView();
    case 'writing': return writingView();
    case 'topicDetail': return topicDetailView();
    case 'reading': return readingView();
    case 'drillDetail': return drillDetailView();
    case 'me': return meView();
    default: return homeView();
  }
}
function pageTitle() {
  if (route.name === 'transDetail') { const t = findTrans(route.id); return t ? t.title : '翻译'; }
  if (route.name === 'topicDetail') { const t = findTopic(route.id); return t ? t.title : '写作'; }
  if (route.name === 'drillDetail') { const d = findDrill(route.id); return d ? d.subtitle : '仿真训练'; }
  return { home: '首页', trans: '翻译', writing: '写作', reading: '阅读', me: '我的' }[route.name] || '首页';
}
function render(opts = {}) {
  route = parseRoute();
  prepareWritingContext();
  prepareDrillContext();
  const key = `${route.name}|${route.id}|${route.tab}|${route.query.topic || ''}`;
  const app = $('#app');
  if (app) app.innerHTML = `<div class="page">${currentViewHtml()}</div>`;
  const isTab = TAB_ROUTES.includes(route.name);
  document.body.classList.toggle('no-nav', !isTab);
  renderTop();
  renderNav();
  document.title = route.name === 'home' ? '英语读写速刷 · 大学英语读写期末' : `${pageTitle()} · 英语读写速刷`;
  if (!opts.keepScroll && key !== lastRenderKey) window.scrollTo(0, 0);
  lastRenderKey = key;
  if (route.name === 'writing' && route.tab === 'practice') updateTimerUI();
  else clearTimerTick();
}
function switchTab(tab) {
  const base = location.hash.split('?')[0] || '#/home';
  const next = base + '?tab=' + encodeURIComponent(tab);
  try {
    history.replaceState(null, '', next);
  } catch (e) {
    location.hash = next;
    return;
  }
  render({ keepScroll: true });
  const nav = $('.seg-tabs');
  if (nav) {
    const y = nav.getBoundingClientRect().top + window.scrollY - 66;
    window.scrollTo(0, Math.max(0, y));
  }
}

/* ============================================================
   弹窗
   ============================================================ */
let modalCallback = null;
function openModal(title, body, okLabel, onOk, danger = true) {
  modalCallback = onOk;
  const root = $('#modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-mask">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <h3 id="modal-title">${esc(title)}</h3>
      <p>${esc(body)}</p>
      <div class="modal-actions">
        <button class="btn btn-soft" type="button" data-action="modal-cancel">取消</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-action="modal-ok">${esc(okLabel)}</button>
      </div>
    </div>
  </div>`;
  const ok = $('[data-action="modal-ok"]', root);
  if (ok) ok.focus();
}
function closeModal() {
  const root = $('#modal-root');
  if (root) root.innerHTML = '';
  modalCallback = null;
}

/* ============================================================
   我的
   ============================================================ */
function getRecentActivity() {
  const rows = [];
  T.forEach(t => {
    const x = store.trans[t.id];
    if (x && x.updatedAt) rows.push({ ts: x.updatedAt, label: `掌握翻译 · ${t.title}`, tag: '翻译' });
  });
  TOPICS.forEach(t => {
    const x = store.topicsDone[t.id];
    if (x && x.doneAt) rows.push({ ts: x.doneAt, label: `背完范文 · ${t.title}`, tag: '写作' });
  });
  TOPICS.forEach(t => {
    const x = store.practiceSubmitted[t.id];
    if (x && x.at) rows.push({ ts: x.at, label: `计时练习 · ${t.title}（${x.words} 词）`, tag: '写作' });
  });
  FORMULAS.forEach(f => {
    const x = store.formulasDone[f.id];
    if (x && x.at) rows.push({ ts: x.at, label: `口诀 · ${f.key}`, tag: '阅读' });
  });
  DRILLS.forEach(d => {
    const x = store.drills[d.id];
    if (x && x.submitted && x.at) rows.push({ ts: x.at, label: `仿真 · ${d.subtitle}（${x.score}/${drillTotal(d)}）`, tag: '阅读' });
  });
  UNITS.forEach(u => {
    const x = store.unitsDone[String(u.no)];
    if (x && x.at) rows.push({ ts: x.at, label: `教材导览 · Unit ${u.no} ${u.theme}`, tag: '教材' });
  });
  rows.sort((a, b) => b.ts - a.ts);
  return rows.slice(0, 6);
}
function meView() {
  const s = getStats();
  const todayKey = ymd();
  const count = store.streak.count || 0;
  const todayCount = store.activity[todayKey] || 0;
  const rank = s.pctAll >= 100 ? '全部通关' : (s.pctAll >= 85 ? '冲刺高手' : (s.pctAll >= 60 ? '渐入佳境' : (s.pctAll >= 25 ? '稳步积累' : '刚刚起步')));
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = ymd(d);
    const cnt = store.activity[key] || 0;
    days.push({ key, day: d.getDate(), cnt, today: key === todayKey, wd: '日一二三四五六'[d.getDay()] });
  }
  const recent = getRecentActivity();
  return `
  <div class="page-intro"><div class="kicker">MY PROGRESS</div><h1>我的学习进度</h1><p>所有进度、草稿和打卡都只保存在这台设备的浏览器里；换设备前记得导出备份。</p></div>

  <section class="card me-hero">
    <div class="me-hero-top">
      <div class="ring card-ring" style="--p:${s.pctAll}" role="img" aria-label="总进度 ${s.pctAll}%"><div class="ring-in"><b>${s.pctAll}%</b><span>总进度</span></div></div>
      <div class="me-hero-copy">
        <h2>${esc(rank)}</h2>
        <p>已完成 <b>${s.doneAll}</b> / ${s.totalAll} 项 · 连续打卡 <b>${count}</b> 天<br>今日${todayCount ? `已学习 ${todayCount} 次` : '还没有学习记录，完成任意一项即可打卡'}。</p>
      </div>
    </div>
  </section>

  <div class="stats-grid">
    <div class="stat-card">
      <small>翻译掌握</small>
      <b>${s.transDone}<span> / ${T.length}</span></b>
      <em>${s.pctTrans}% · 挖空全对或手动标记</em>
      <div class="mini-bar"><i style="width:${s.pctTrans}%"></i></div>
    </div>
    <div class="stat-card accent">
      <small>范文背完</small>
      <b>${s.topicsDone}<span> / ${TOPICS.length}</span></b>
      <em>${s.pctTopics}% · 计时练习已交 ${s.practiceDone} 篇</em>
      <div class="mini-bar"><i style="width:${s.pctTopics}%"></i></div>
    </div>
    <div class="stat-card gold">
      <small>阅读口诀</small>
      <b>${s.formulasDone}<span> / ${FORMULAS.length}</span></b>
      <em>${s.pctFormulas}% · 自测正确或手动标记</em>
      <div class="mini-bar"><i style="width:${s.pctFormulas}%"></i></div>
    </div>
    <div class="stat-card gold">
      <small>仿真训练</small>
      <b>${s.drillBest}<span> / ${s.drillMax}</span></b>
      <em>最佳累计 ${s.drillsDone}/${DRILLS.length} 组已交卷</em>
      <div class="mini-bar"><i style="width:${s.drillMax ? Math.round(s.drillBest / s.drillMax * 100) : 0}%"></i></div>
    </div>
  </div>

  <section class="card" style="margin-top:12px">
    <div class="card-head" style="margin-bottom:2px"><div><div class="card-kicker">连续打卡</div><h3 style="margin:0;font-size:1.02rem">最近 14 天学习轨迹</h3></div><span class="tag tag-gold">连续 ${count} 天</span></div>
    <div class="day-strip" aria-label="最近 14 天学习记录">
      ${days.map(d => `<div class="day-cell${d.cnt ? ' on' : ''}${d.today ? ' today' : ''}" title="${d.key} · 学习 ${d.cnt} 次"><i></i><span>${d.today ? '今' : d.day}</span></div>`).join('')}
    </div>
    <p class="small-note" style="margin-top:9px">深色 = 当天完成过学习动作（标记掌握、默写口诀、交卷、交作文、标记导览）；只看不练不计入。连续打卡按自然日计算，中断后从 1 重新开始。</p>
  </section>

  <div class="two-col" style="grid-template-columns:1fr">
    <section class="card">
      <div class="card-kicker">最近学习</div>
      <h3 style="margin:0 0 8px;font-size:1rem">最近 6 条完成记录</h3>
      ${recent.length ? `<ul class="history-list">${recent.map(r => `<li><span><b>${esc(r.tag)}</b> · ${esc(r.label)}</span><span class="muted" style="white-space:nowrap">${esc(fmtDateTime(r.ts))}</span></li>`).join('')}</ul>` : '<p class="empty-state" style="padding:14px 4px">还没有完成记录。从掌握一篇翻译或背完一篇范文开始吧。</p>'}
    </section>
  </div>

  <section class="card" style="margin-top:12px">
    <div class="card-kicker">设置</div>
    <div class="setting-row">
      <div class="setting-label"><b>外观主题</b><span>默认跟随系统；顶栏按钮可快速切换深浅色</span></div>
      <div class="seg-mini" role="group" aria-label="外观主题">
        ${[['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(x => `<button class="${store.settings.theme === x[0] ? 'on' : ''}" type="button" data-action="set-theme" data-value="${x[0]}" aria-pressed="${store.settings.theme === x[0]}">${x[1]}</button>`).join('')}
      </div>
    </div>
    <div class="setting-row">
      <div class="setting-label"><b>字号</b><span>手机上读英文更省力</span></div>
      <div class="seg-mini" role="group" aria-label="字号">
        ${[['normal', '标准'], ['large', '大']].map(x => `<button class="${store.settings.font === x[0] ? 'on' : ''}" type="button" data-action="set-font" data-value="${x[0]}" aria-pressed="${store.settings.font === x[0]}">${x[1]}</button>`).join('')}
      </div>
    </div>
  </section>

  <section class="card" style="margin-top:12px">
    <div class="card-kicker">学习数据</div>
    <h3 style="margin:0 0 4px;font-size:1rem">导出 / 导入 / 重置</h3>
    <p class="small-note">没有账号、不上传服务器。换设备或清浏览器缓存前，先导出 JSON 备份；在新设备打开本站并导入即可恢复全部进度与草稿。</p>
    <div class="action-row">
      <button class="btn btn-primary btn-sm" type="button" data-action="export-data">导出备份 JSON</button>
      <label class="btn btn-soft btn-sm" style="cursor:pointer">导入备份<input class="hidden-file" type="file" id="import-file" accept="application/json,.json"></label>
      <button class="btn btn-soft btn-sm" style="color:var(--red)" type="button" data-action="reset-data">重置全部进度</button>
    </div>
  </section>

  <section class="card" style="margin-top:12px">
    <div class="card-kicker">资料说明</div>
    <ul class="about-list">${D.meta.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    <p class="about-foot">英语读写速刷 v${esc(D.meta.version)} · 更新 ${esc(D.meta.updated)} · 纯静态离线可用 · 目标教材导览：《${esc(BOOK.title)}》${esc(BOOK.authors)}，${esc(BOOK.press)}，ISBN ${esc(BOOK.isbn)}。</p>
  </section>`;
}

/* ============================================================
   导入 / 导出 / 重置
   ============================================================ */
function exportData() {
  const payload = { app: 'english-sprint', version: 1, exportedAt: new Date().toISOString(), store };
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `英语读写速刷_学习数据_${ymd().replace(/-/g, '')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    toast('已导出学习数据 JSON');
  } catch (e) {
    toast('导出失败：当前浏览器不支持文件下载');
  }
}
function handleImportFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const raw = JSON.parse(String(reader.result || ''));
      if (!raw || raw.app !== 'english-sprint' || !raw.store || typeof raw.store !== 'object') throw new Error('bad');
      const incoming = normalizeStore(raw.store);
      const when = raw.exportedAt ? fmtDateTime(new Date(raw.exportedAt).getTime()) : '未知时间';
      openModal('用备份覆盖本机进度？', `备份导出时间：${when}。导入后，本机当前的翻译、写作草稿、口诀、仿真成绩、打卡和设置都会被替换；建议先导出本机备份。`, '覆盖导入', () => {
        store = incoming;
        clearTimerTick();
        UI.practiceTopic = null;
        UI.practiceQuerySeen = '';
        UI.activeDrill = null;
        UI.activeBlank = 0;
        UI.transYear = 'all';
        UI.writingYear = 'all';
        UI.formulaGroup = 'all';
        UI.formulaQuiz = false;
        UI.formulaUnknownOnly = false;
        save();
        applyTheme();
        render();
        toast('已导入备份并恢复进度');
      });
    } catch (e) {
      toast('导入失败：不是有效的英语读写速刷备份 JSON');
    }
  };
  reader.onerror = () => toast('读取备份文件失败');
  reader.readAsText(file, 'utf-8');
}
function openResetModal() {
  openModal('重置全部进度？', '会清空翻译掌握、挖空答案、写作草稿与已背标记、计时练习记录、阅读口诀、仿真成绩、教材导览、打卡记录和主题字号设置，且无法撤销。建议先导出备份。', '确认重置', () => {
    store = DEFAULT_STORE();
    clearTimerTick();
    UI.practiceTopic = null;
    UI.practiceQuerySeen = '';
    UI.activeDrill = null;
    UI.activeBlank = 0;
    UI.transYear = 'all';
    UI.writingYear = 'all';
    UI.formulaGroup = 'all';
    UI.formulaQuiz = false;
    UI.formulaUnknownOnly = false;
    save();
    applyTheme();
    render();
    toast('已重置全部进度');
  }, true);
}

/* ============================================================
   全局事件
   ============================================================ */
function onClick(e) {
  if (e.target && e.target.classList && e.target.classList.contains('modal-mask')) { closeModal(); return; }
  const el = e.target.closest ? e.target.closest('[data-action]') : null;
  if (!el) return;
  const action = el.dataset.action;
  const id = el.dataset.id;
  switch (action) {
    case 'toggle-theme': toggleTheme(); break;
    case 'switch-tab': switchTab(el.dataset.tab); break;
    case 'trans-year': UI.transYear = el.dataset.value || 'all'; render({ keepScroll: true }); break;
    case 'trans-hide-done': UI.transHideDone = !UI.transHideDone; render({ keepScroll: true }); break;
    case 'trans-master': toggleTransMaster(id); break;
    case 'cloze-check': { const t = findTrans(id); if (t) checkCloze(t); break; }
    case 'cloze-reveal': { const t = findTrans(id); if (t) revealCloze(t); break; }
    case 'cloze-clear': { const t = findTrans(id); if (t) clearCloze(t); break; }
    case 'writing-year': UI.writingYear = el.dataset.value || 'all'; render({ keepScroll: true }); break;
    case 'topic-master': toggleTopicDone(id); break;
    case 'practice-submit': submitPractice(); break;
    case 'timer-toggle': timerToggle(); break;
    case 'timer-reset': timerReset(); break;
    case 'formula-group': setFormulaGroup(el.dataset.value); break;
    case 'formula-quiz-toggle': toggleFormulaQuiz(); break;
    case 'formula-unknown-toggle': toggleFormulaUnknown(); break;
    case 'formula-known': toggleFormulaKnown(id); break;
    case 'formula-check': checkFormula(id); break;
    case 'formula-reveal': revealFormula(id); break;
    case 'drill-submit': submitDrill(); break;
    case 'drill-redo': redoDrill(); break;
    case 'cloze-blank': selectClozeBlank(el.dataset.n); break;
    case 'cloze-word': selectClozeWord(el.dataset.letter); break;
    case 'cloze-drill-clear': clearActiveCloze(); break;
    case 'choice-select': selectChoice(el.dataset.q, el.dataset.letter); break;
    case 'match-select': selectMatch(el.dataset.n, el.dataset.letter); break;
    case 'unit-toggle': toggleUnitDone(el.dataset.no); break;
    case 'set-theme': {
      const v = el.dataset.value;
      if (['auto', 'light', 'dark'].includes(v)) {
        store.settings.theme = v; save(); applyTheme(); renderTop(); render({ keepScroll: true });
      }
      break;
    }
    case 'set-font': {
      const v = el.dataset.value;
      if (['normal', 'large'].includes(v)) {
        store.settings.font = v; save(); applyTheme(); render({ keepScroll: true });
      }
      break;
    }
    case 'export-data': exportData(); break;
    case 'reset-data': openResetModal(); break;
    case 'modal-cancel': closeModal(); break;
    case 'modal-ok': {
      const cb = modalCallback;
      modalCallback = null;
      closeModal();
      if (cb) cb();
      break;
    }
    default: break;
  }
}

function onInput(e) {
  const target = e.target;
  if (!target || !target.closest) return;
  const cloze = target.closest('.cloze-input');
  if (cloze) {
    const t = findTrans(cloze.dataset.clozeId);
    if (!t) return;
    cloze.classList.remove('correct', 'wrong', 'reveal');
    store.cloze[t.id] = readClozeInputs(t);
    save();
    const fb = $('#cloze-feedback');
    if (fb) { fb.className = 'cloze-feedback'; fb.innerHTML = ''; }
    return;
  }
  const qi = target.closest('[data-quiz-input]');
  if (qi) {
    const max = parseInt(qi.getAttribute('maxlength'), 10) || 10;
    qi.value = qi.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, max);
    qi.classList.remove('correct', 'wrong');
    const fb = document.querySelector(`[data-feedback="${qi.dataset.quizInput}"]`);
    if (fb) { fb.className = 'formula-feedback'; fb.textContent = ''; }
    return;
  }
  const ta = target.closest('[data-role="practice-text"]');
  if (ta) onPracticeInput(ta);
}

function onChange(e) {
  const target = e.target;
  if (!target) return;
  if (target.matches && target.matches('[data-change="practice-topic"]')) {
    selectPracticeTopic(target.value);
    return;
  }
  if (target.id === 'import-file') {
    const f = target.files && target.files[0];
    target.value = '';
    if (f) handleImportFile(f);
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') {
    const root = $('#modal-root');
    if (root && root.innerHTML.trim()) { e.preventDefault(); closeModal(); }
    return;
  }
  const t = e.target;
  if (!t || !t.matches) return;
  if (e.key === 'Enter' && t.matches('[data-quiz-input]')) {
    e.preventDefault();
    checkFormula(t.dataset.quizInput);
    return;
  }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && t.matches('[data-role="practice-text"]')) {
    e.preventDefault();
    submitPractice();
  }
}

/* ============================================================
   初始化
   ============================================================ */
function init() {
  applyTheme();
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('hashchange', () => { if (typeof hideToast === 'function') hideToast(); render(); });
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) {
      mq.addEventListener('change', () => {
        if (store.settings.theme === 'auto') {
          applyTheme();
          renderTop();
          if (route.name === 'me') render({ keepScroll: true });
        }
      });
    }
  }
  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
  }
  render();
  if (!window.__OFFLINE_SINGLE__ && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
