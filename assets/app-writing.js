/* ============================================================
   写作：总—分—总模板、15 篇真题范文、30 分钟计时练习
   ============================================================ */
'use strict';

/* 自检用题目关键词组（任一同义词出现即算命中该组） */
const PRACTICE_KEYWORDS = {
  'w2024-12-1': [['express delivery', 'delivery industry', 'parcels', 'delivery service'], ['develop', 'rapid', 'booming', 'growth'], ['life', 'lives', 'convenien', 'impact']],
  'w2024-12-2': [['traditional chinese culture', 'chinese culture', 'traditional culture'], ['enrich', 'deepen', 'knowledge', 'understanding', 'learn']],
  'w2024-12-3': [['green campus', 'environment', 'environmental', 'low-carbon'], ['contribute', 'students', 'action', 'responsibility']],
  'w2025-06-1': [['college chinese', 'chinese course'], ['compulsory', 'required', 'necessary', 'necessity']],
  'w2025-06-2': [['ai', 'artificial intelligence'], ['learning', 'study', 'studies'], ['assist', 'appropriate', 'properly', 'tool']],
  'w2025-06-3': [['cross-cultural', 'intercultural', 'cultural exchange', 'different cultures'], ['communication', 'ability', 'skill']],
  'w2025-12-1': [['student union'], ['campus life', 'student life', 'activities', 'students']],
  'w2025-12-2': [['academic writing'], ['required', 'compulsory', 'necessary', 'learn', 'course']],
  'w2025-12-3': [['campus resources', 'university resources', 'resources', 'library'], ['academic', 'study', 'studies', 'learning']],
  'w2026-06-1': [['research project', 'research'], ['participate', 'take part', 'required', 'compulsory', 'involve']],
  'w2026-06-2': [['robot'], ['campus', 'library', 'future', 'students']],
  'w2026-06-3': [['campus life', 'campus', 'students'], ['easier', 'convenien', 'proposal', 'suggest', 'convenience']],
  'w2026-12-1': [['teacher', 'learn from'], ['humble', 'others', 'three people', 'strengths']],
  'w2026-12-2': [['trade', 'profession', 'occupation', 'job', 'career'], ['master', 'excellen', 'success', 'respect']],
  'w2026-12-3': [['teamwork', 'collective', 'group', 'cooperation', 'team'], ['wisdom', 'combined', 'together', 'ideas']]
};

/* ============================================================
   计时器（30:00，仅作节奏提醒）
   ============================================================ */
const TIMER = { remain: 1800, running: false, handle: null, topicId: null };
function fmtClock(sec) {
  const s = Math.max(0, sec);
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
}
function clearTimerTick() {
  if (TIMER.handle) clearInterval(TIMER.handle);
  TIMER.handle = null;
  TIMER.running = false;
}
function resetPracticeTimer() {
  clearTimerTick();
  TIMER.remain = 1800;
  TIMER.topicId = UI.practiceTopic;
}
function updateTimerUI() {
  const disp = $('#timer-display');
  if (disp) {
    disp.textContent = fmtClock(TIMER.remain);
    disp.classList.toggle('warn', TIMER.remain <= 300);
  }
  const btn = $('#timer-toggle');
  if (btn) {
    btn.textContent = TIMER.running ? '暂停' : (TIMER.remain === 1800 ? '开始计时' : (TIMER.remain <= 0 ? '再计时' : '继续'));
  }
}
function timerTick() {
  if (!TIMER.running) return;
  TIMER.remain -= 1;
  if (TIMER.remain <= 0) {
    TIMER.remain = 0;
    clearTimerTick();
    updateTimerUI();
    toast('30 分钟到：停笔，按时态 → 主谓一致 → 单复数 → 拼写 → 冠词检查');
  } else {
    updateTimerUI();
  }
}
function timerToggle() {
  if (TIMER.running) {
    clearTimerTick();
    updateTimerUI();
    return;
  }
  if (TIMER.remain <= 0) TIMER.remain = 1800;
  TIMER.running = true;
  TIMER.topicId = UI.practiceTopic;
  TIMER.handle = setInterval(timerTick, 1000);
  updateTimerUI();
}
function timerReset() {
  resetPracticeTimer();
  updateTimerUI();
  toast('计时已重置为 30:00');
}
function prepareWritingContext() {
  if (route.name !== 'writing' || route.tab !== 'practice') {
    UI.practiceQuerySeen = '';
    return;
  }
  const qid = route.query.topic;
  const valid = qid && findTopic(qid) ? qid : '';
  if (valid) {
    if (UI.practiceQuerySeen !== valid) {
      UI.practiceTopic = valid;
      UI.practiceQuerySeen = valid;
      resetPracticeTimer();
    }
  } else {
    UI.practiceQuerySeen = '';
    if (!UI.practiceTopic || !findTopic(UI.practiceTopic)) {
      const firstUndone = TOPICS.find(t => !store.practiceSubmitted[t.id]);
      UI.practiceTopic = (firstUndone || TOPICS[0]).id;
    }
  }
  if (TIMER.topicId !== UI.practiceTopic) resetPracticeTimer();
}
function selectPracticeTopic(id) {
  const t = findTopic(id);
  if (!t) return;
  UI.practiceTopic = id;
  UI.practiceQuerySeen = id;
  resetPracticeTimer();
  try { history.replaceState(null, '', '#/writing?tab=practice&topic=' + encodeURIComponent(id)); } catch (e) { /* file:// 某些环境不允许 */ }
  route = parseRoute();
  render({ keepScroll: true });
}

/* ============================================================
   写作自检（本地规则，不是 AI 评分）
   ============================================================ */
function countWords(text) {
  const t = String(text || '').trim();
  if (!t) return 0;
  return t.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
}
function evaluatePractice(text, topic) {
  const str = String(text || '');
  const words = countWords(str);
  const paras = str.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const linkMatches = str.match(/\b(?:to begin with|first(?:ly)?|first and foremost|second(?:ly)?|what is more|moreover|in addition|besides|furthermore|finally|last but not least|in conclusion|in short|to sum up|all in all|therefore|thus|however|admittedly)\b/gi) || [];
  const links = new Set(linkMatches.map(s => s.toLowerCase())).size;
  const groups = PRACTICE_KEYWORDS[topic.id] || [];
  const lower = str.toLowerCase();
  const hits = groups.filter(g => g.some(k => lower.includes(k))).length;
  const kwNeed = Math.min(2, Math.max(1, groups.length));
  const checks = [
    {
      key: 'words', ok: words >= 120 && words <= 180, label: '字数 120–180',
      detail: words === 0 ? '还没有内容，先写第一段' : (words < 120 ? `当前 ${words} 词，还差 ${120 - words} 词` : (words > 180 ? `当前 ${words} 词，超出 ${words - 180} 词，优先删冗余` : `当前 ${words} 词，达标`))
    },
    {
      key: 'paras', ok: paras.length >= 3, label: '分 3 段（总—分—总）',
      detail: paras.length === 0 ? '还没有分段' : (paras.length >= 3 ? `${paras.length} 段，结构完整` : `${paras.length} 段，用换行分成开头 / 主体 / 结尾`)
    },
    {
      key: 'links', ok: links >= 3, label: '结构信号词 ≥ 3 个',
      detail: links ? `已识别 ${links} 个` : '用 To begin with / Moreover / In conclusion 等'
    },
    {
      key: 'kw', ok: hits >= kwNeed, label: '扣住题目关键词',
      detail: groups.length ? `命中 ${hits} / ${groups.length} 组${hits >= kwNeed ? '，已达标' : ''}` : '对照题目关键词'
    },
    {
      key: 'manual', ok: null, label: '语法人工终检', detail: '主谓一致 · 时态 · 单复数 · 冠词 · 拼写'
    }
  ];
  return { words, paras: paras.length, links, hits, kwTotal: groups.length, kwNeed, checks };
}
function renderChecks(ev) {
  return ev.checks.map(c => `<li class="check-item ${c.ok === true ? 'ok' : (c.ok === false ? 'warn' : 'info')}">
    <span class="check-mark" aria-hidden="true">${c.ok === true ? '✓' : (c.ok === false ? '!' : 'i')}</span>
    <div><b>${esc(c.label)}</b><span>${esc(c.detail)}</span></div>
  </li>`).join('');
}
function refreshPracticeUI(text) {
  const topic = findTopic(UI.practiceTopic) || TOPICS[0];
  const ev = evaluatePractice(text, topic);
  const wc = $('#word-count');
  if (wc) {
    wc.textContent = `${ev.words} 词`;
    wc.className = (ev.words >= 120 && ev.words <= 180) ? 'good' : (ev.words > 180 ? 'over' : '');
  }
  const checks = $('#practice-checks');
  if (checks) checks.innerHTML = renderChecks(ev);
  const note = $('#draft-note');
  if (note) note.textContent = `已自动保存 ${fmtTime(Date.now())}`;
}
function onPracticeInput(el) {
  const topic = findTopic(UI.practiceTopic);
  if (!topic) return;
  store.drafts[topic.id] = { text: el.value, updatedAt: Date.now() };
  save();
  refreshPracticeUI(el.value);
}
function submitPractice() {
  const topic = findTopic(UI.practiceTopic);
  if (!topic) return;
  const rec = store.drafts[topic.id];
  const text = rec ? rec.text : '';
  const ev = evaluatePractice(text, topic);
  if (ev.words < 120) { toast(`当前 ${ev.words} 词，不足 120 词；先补全再交卷`); return; }
  if (ev.paras < 3) { toast('至少分成 3 段（总—分—总）再交卷'); return; }
  store.practiceSubmitted[topic.id] = {
    at: Date.now(), words: ev.words, paras: ev.paras, links: ev.links,
    checks: ev.checks.map(c => ({ label: c.label, ok: c.ok }))
  };
  markActive(`写作练习：${topic.title}`, `#/writing?tab=practice&topic=${encodeURIComponent(topic.id)}`);
  render({ keepScroll: true });
  const manualPending = ev.checks.some(c => c.ok === false);
  toast(manualPending ? `已交卷记录：${ev.words} 词；还有自检项未达标，对照右侧修改` : `已交卷：${ev.words} 词 · ${ev.paras} 段 · 信号词 ${ev.links} 个`);
}

/* ============================================================
   写作 · 主视图
   ============================================================ */
function writingView() {
  const tab = ['template', 'topics', 'practice'].includes(route.tab) ? route.tab : 'template';
  const intro = {
    template: '阅卷老师先看结构，再看是否切题，最后扫语法。把“总—分—总”练成肌肉记忆，比临场自由发挥稳得多。',
    topics: '2024.12—2026.12 共 15 篇：先看审题立意与提纲，再背范文的分论点和高亮句；2026.12 三套为考后回忆版。',
    practice: '选一道题，30 分钟计时写作。草稿自动保存在本机；交卷只做字数、分段、结构词和扣题关键词的本地自检。'
  }[tab];
  const body = tab === 'topics' ? writingTopicsHtml() : (tab === 'practice' ? writingPracticeHtml() : writingTemplateHtml());
  return `${pageIntro('WRITING · 30 MIN · 120–180 WORDS', '写作：总—分—总，三段稳拿分', intro)}
    ${segTabs([{ id: 'template', label: '总—分—总模板' }, { id: 'topics', label: '真题范文' }, { id: 'practice', label: '计时练习' }], tab, '写作栏目')}
    ${body}`;
}

function writingTemplateHtml() {
  const tpl = TEMPLATE;
  const structure = tpl.structure.map((sec, i) => {
    const cls = sec.label === '总' ? 'zong' : 'fen';
    return `<section class="card arch-card">
      <div class="arch-row ${cls}">
        <div class="arch-label"><span>${esc(sec.label)}</span><small>${esc(sec.time)}</small></div>
        <div class="arch-body">
          <p class="arch-goal"><b>${esc(sec.name)}</b> · ${esc(sec.goal)}</p>
          <div class="arch-frames">${sec.frames.map(f => `<div class="arch-frame"><small>${esc(f[0])}</small><code>${esc(f[1])}</code><span>${esc(f[2])}</span></div>`).join('')}</div>
        </div>
      </div>
    </section>${i < tpl.structure.length - 1 ? '<div class="arch-connector" aria-hidden="true">↓</div>' : ''}`;
  }).join('');
  const typeTags = ['tag-accent', 'tag-green', 'tag-blue'];
  return `
  <div class="card" style="padding:14px 16px;margin-bottom:12px">
    <p class="small-note"><b>用法：</b>先背熟下面 3 段骨架和每段的功能，再用“真题范文”里的 15 个提纲练套用。考场上先保句子正确，再想高级表达。</p>
  </div>
  ${structure}
  <section class="section">
    <div class="section-head"><h2>3 种题型骨架</h2><span>先判断题目问什么</span></div>
    <div class="type-grid">${tpl.types.map((t, i) => `<article class="card type-card">
      <span class="tag ${typeTags[i % 3]}">${esc(t.name)}</span>
      <h3>${esc(t.name)}</h3>
      <p class="when"><b>何时用：</b>${esc(t.when)}</p>
      <p class="shape"><b>骨架：</b>${esc(t.shape)}</p>
      <p class="type-tip">${esc(t.tip)}</p>
    </article>`).join('')}</div>
  </section>
  <section class="section">
    <div class="section-head"><h2>6 个安全亮点句</h2><span>每篇用对 1–2 个就够</span></div>
    <div class="card">
      <div class="pattern-list">${tpl.patterns.map(p => `<div class="pattern-item"><span class="p-role">${esc(p[0])}</span><code>${esc(p[1])}</code><span>${esc(p[2])}</span></div>`).join('')}</div>
    </div>
  </section>
  <div class="two-col">
    <section class="card">
      <div class="card-kicker">30 分钟分配</div>
      <h3 style="margin:0 0 10px;font-size:1rem">考场时间表</h3>
      <ul class="time-list">${tpl.timePlan.map(t => `<li><b>${esc(t[0])}</b><div><strong>${esc(t[1])}</strong><span>${esc(t[2])}</span></div></li>`).join('')}</ul>
    </section>
    <section class="card">
      <div class="card-kicker">交卷前 30 秒</div>
      <h3 style="margin:0 0 10px;font-size:1rem">必查清单</h3>
      <ul class="checklist">${tpl.checklist.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
    </section>
  </div>
  <p class="small-note" style="margin-top:12px">语法底线：主谓一致（三单 -s / 复数不加 -s）、时态统一（现状一般现在时、近年变化现在完成时、未来 will / are likely to）、可数名词单复数与冠词、一个句子只能有一个谓语（多余动词用 -ing / -ed / to do / 从句）。</p>`;
}

function writingTopicsHtml() {
  const s = getStats();
  const years = [...new Set(TOPICS.map(t => t.year))];
  const shown = TOPICS.filter(t => UI.writingYear === 'all' || t.year === UI.writingYear);
  return `
  <div class="card" style="padding:14px 16px">
    <div class="progress-line" style="margin-bottom:6px"><span>范文已背 <b>${s.topicsDone}</b> / ${TOPICS.length}</span><span>计时练习已提交 <b>${s.practiceDone}</b> 篇</span></div>
    <div class="progress-bar accent"><i style="width:${s.pctTopics}%"></i></div>
    <p class="small-note" style="margin-top:8px">标注“考后回忆”的 3 套（2026.12）英文题干为整理转写，不是官方逐字版；范文均为原创参考，不是官方唯一答案。</p>
  </div>
  <div class="chip-row" style="margin-top:12px">
    <button class="chip${UI.writingYear === 'all' ? ' active' : ''}" type="button" data-action="writing-year" data-value="all">全部 ${TOPICS.length}</button>
    ${years.map(y => `<button class="chip${UI.writingYear === y ? ' active' : ''}" type="button" data-action="writing-year" data-value="${esc(y)}">${esc(y)} · ${TOPICS.filter(t => t.year === y).length} 套</button>`).join('')}
  </div>
  <div style="margin-top:10px">
    ${shown.map(t => {
      const done = isTopicDone(t.id);
      const practiced = store.practiceSubmitted[t.id];
      return `<a class="card topic-card" href="#/writing/topic/${t.id}">
        <div class="topic-top">
          <span class="year-badge">${esc(t.year)}</span><span class="set-no">第 ${t.set} 套</span>
          <span class="tag tag-plain">${esc(t.type)}</span>
          <span class="tag tag-gold">${esc(t.task)}</span>
          ${done ? '<span class="tag tag-green">✓ 已背</span>' : ''}
          ${practiced ? '<span class="tag tag-blue">已练</span>' : ''}
        </div>
        <h3>${esc(t.title)}</h3>
        <p class="topic-prompt">${esc(t.promptZh)}</p>
        <div class="topic-foot"><span>${t.words} 词范文</span><span>${t.paragraphCount} 段</span><span>${t.paragraphs.length === 3 ? '总—分—总' : ''}</span><span>${esc(t.type)}</span><span class="arrow">看范文 →</span></div>
      </a>`;
    }).join('')}
  </div>`;
}

function writingPracticeHtml() {
  const topic = findTopic(UI.practiceTopic) || TOPICS[0];
  const draftRec = store.drafts[topic.id];
  const text = draftRec ? draftRec.text : '';
  const ev = evaluatePractice(text, topic);
  const submitted = store.practiceSubmitted[topic.id];
  const wcCls = (ev.words >= 120 && ev.words <= 180) ? 'good' : (ev.words > 180 ? 'over' : '');
  return `
  <div class="practice-tools">
    <select class="select select-sm" data-change="practice-topic" aria-label="选择练习题目" style="flex:1 1 200px">
      ${TOPICS.map(t => `<option value="${esc(t.id)}"${t.id === topic.id ? ' selected' : ''}>${esc(t.year)} · 套${t.set} · ${esc(t.title)}</option>`).join('')}
    </select>
    <div class="timer-box">
      <span class="timer-display${TIMER.remain <= 300 ? ' warn' : ''}" id="timer-display" aria-label="剩余时间">${fmtClock(TIMER.remain)}</span>
      <button class="btn btn-primary btn-sm" type="button" id="timer-toggle" data-action="timer-toggle">${TIMER.running ? '暂停' : (TIMER.remain === 1800 ? '开始计时' : '继续')}</button>
      <button class="btn btn-soft btn-sm" type="button" data-action="timer-reset">重置</button>
    </div>
  </div>
  <div class="practice-grid">
    <section class="card">
      <div class="prompt-box">
        <b>${esc(topic.title)}</b>
        <p>${esc(topic.year)} 第 ${topic.set} 套 · ${esc(topic.type)} · 120–180 词 · 建议 30 分钟</p>
        <details>
          <summary>展开英文题目、中文题意与提纲</summary>
          <p class="en-prompt">${esc(topic.promptEn)}</p>
          <p class="small-note" style="margin-top:6px">${esc(topic.promptZh)}</p>
          <p class="small-note" style="margin-top:6px"><b>立意：</b>${esc(topic.stance)}</p>
          <ol class="outline-list" style="margin-top:8px">${topic.outline.map(o => `<li>${esc(o)}</li>`).join('')}</ol>
        </details>
      </div>
      <textarea class="practice-textarea" id="practice-text" data-role="practice-text" spellcheck="false" autocomplete="off" placeholder="Start your essay here...&#10;&#10;Paragraph 1 (总) ...&#10;&#10;Paragraph 2 (分) ...&#10;&#10;Paragraph 3 (总) ..." aria-label="作文草稿">${esc(text)}</textarea>
      <div class="practice-status">
        <span id="word-count" class="${wcCls}">${ev.words} 词</span>
        <span>目标 120–180 词</span>
        <span>${submitted ? `已提交 ${fmtDateTime(submitted.at)}（${submitted.words} 词）` : '尚未交卷'}</span>
      </div>
      <div class="practice-actions">
        <button class="btn btn-primary" type="button" data-action="practice-submit">${submitted ? '重新交卷' : '交卷自检'}</button>
        <a class="btn btn-soft" href="#/writing/topic/${topic.id}">对照范文</a>
        <span class="draft-note" id="draft-note">${draftRec ? '已自动保存 ' + fmtTime(draftRec.updatedAt) : '草稿自动保存'}</span>
      </div>
    </section>
    <aside class="card practice-check">
      <div class="card-kicker">交卷自检</div>
      <h3 style="margin:0 0 4px;font-size:1rem">本地规则检查</h3>
      <p class="small-note" style="margin-bottom:10px">只检查字数、分段、结构词和题目关键词，不是 AI 评分，也不替你查语法。</p>
      <ul class="check-list" id="practice-checks">${renderChecks(ev)}</ul>
      <a class="link" href="#/writing/topic/${topic.id}">看本篇范文与拆解 →</a>
    </aside>
  </div>`;
}

/* ============================================================
   写作 · 范文详情
   ============================================================ */
function topicDetailView() {
  const t = findTopic(route.id);
  if (!t) return notFoundView('没有找到这道写作题。', '#/writing?tab=topics', '返回真题列表');
  const idx = TOPICS.findIndex(x => x.id === t.id);
  const prev = TOPICS[idx - 1], next = TOPICS[idx + 1];
  const done = isTopicDone(t.id);
  const practiced = store.practiceSubmitted[t.id];
  return `
  <div class="detail-top">
    <a class="back-link" href="#/writing?tab=topics">‹ 返回写作真题</a>
    <div class="meta-row" style="margin-top:4px">
      <span class="tag tag-plain">${esc(t.year)} · 第 ${t.set} 套</span>
      <span class="tag tag-accent">${esc(t.type)}</span>
      <span class="tag tag-gold">${esc(t.task)}</span>
      ${done ? '<span class="tag tag-green">✓ 已背完</span>' : ''}
      ${practiced ? '<span class="tag tag-blue">已练</span>' : ''}
    </div>
    <h1>${esc(t.title)}</h1>
    <p>${esc(t.type)} · 120–180 词 · 建议 30 分钟</p>
  </div>

  <div class="card prompt-card">
    <div class="card-kicker">题目 · 英文原题</div>
    <p class="en-prompt" style="margin-top:0">${esc(t.promptEn)}</p>
    <details open><summary>中文题意</summary><p class="small-note" style="margin-top:6px">${esc(t.promptZh)}</p></details>
  </div>

  <div class="card">
    <div class="card-kicker">审题立意</div>
    <p class="stance" style="margin-top:8px">${esc(t.stance)}</p>
    <div class="card-kicker" style="margin-top:12px">总—分—总提纲</div>
    <ol class="outline-list" style="margin-top:8px">${t.outline.map(o => `<li>${esc(o)}</li>`).join('')}</ol>
  </div>

  <div class="card essay-card">
    <div class="card-head" style="margin-bottom:4px">
      <div><div class="card-kicker" style="margin-bottom:2px">参考范文 · 原创</div><h3 style="margin:0;font-size:1.15rem">总—分—总范文</h3></div>
      <span class="tag tag-green">${t.words} 词</span>
    </div>
    <p class="essay-meta">${t.paragraphCount} 段 · ${t.words} 词 · 划线处可替换成自己的例子</p>
    ${t.paragraphs.map((p, i) => `<div class="essay-para ${p.label === '总' ? 'p-zong' : 'p-fen'}">
      <div class="para-label"><span>${esc(p.label)}</span><small>${i === 0 ? '开头' : (i === t.paragraphs.length - 1 ? '结尾' : '主体')}</small></div>
      <p>${esc(p.text)}</p>
    </div>`).join('')}
  </div>

  <div class="card">
    <div class="card-kicker">亮点句拆解</div>
    <h3 style="margin:2px 0 8px;font-size:1rem">背结构，不硬背整篇</h3>
    ${t.highlights.map(h => `<div class="highlight-item"><p class="h-en">${esc(h[0])}</p><p class="h-why">${esc(h[1])}</p></div>`).join('')}
  </div>

  <div class="card">
    <div class="card-kicker">话题词块</div>
    <h3 style="margin:2px 0 9px;font-size:1rem">考场直接调用</h3>
    <div class="vocab-list">${t.vocab.map(v => `<span class="vocab-chip"><b>${esc(v[0])}</b><span>${esc(v[1])}</span></span>`).join('')}</div>
  </div>

  <div class="detail-actions" style="display:flex;gap:8px;flex-wrap:wrap">
    <a class="btn btn-soft" style="flex:1 1 130px" href="#/writing?tab=practice&topic=${esc(t.id)}">计时练这篇</a>
    <button class="btn btn-primary" style="flex:2 1 190px" type="button" data-action="topic-master" data-id="${t.id}">${done ? '✓ 已背完（点击取消）' : '这篇背完了'}</button>
  </div>
  <p class="small-note" style="margin-top:10px">说明：范文为原创参考，不是官方唯一答案。考场上可替换例子与词块，但请保留“总—分—总”结构、清晰立场和正确语法。${
    t.year === '2026.12' ? ' 本题为 2026 年 12 月四级写作考后回忆版，英文题干为整理转写。' : ''
  }</p>
  ${sourcesBlock(t.sources, '权威参考与来源核对')}
  <div class="prev-next">
    ${prev ? `<a href="#/writing/topic/${prev.id}"><span>上一篇</span>${esc(prev.year)} · ${esc(prev.title)}</a>` : ''}
    ${next ? `<a class="next" href="#/writing/topic/${next.id}"><span>下一篇</span>${esc(next.year)} · ${esc(next.title)}</a>` : ''}
  </div>`;
}

function toggleTopicDone(id) {
  const t = findTopic(id);
  if (!t) return;
  const was = isTopicDone(id);
  if (was) delete store.topicsDone[id];
  else {
    store.topicsDone[id] = { doneAt: Date.now() };
    markActive(`写作范文：${t.title}`, `#/writing/topic/${id}`);
  }
  save();
  render({ keepScroll: true });
  toast(was ? '已取消“已背完”标记' : `已标记《${t.title}》为背完`);
}
