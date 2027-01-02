/* ============================================================
   阅读：27 条口诀、技巧、原创仿真 + AI 补充题、教材导览
   ============================================================ */
'use strict';

function readingView() {
  const tab = ['formulas', 'skills', 'drills', 'units'].includes(route.tab) ? route.tab : 'formulas';
  const drillQTotal = DRILLS.reduce((n, d) => n + drillTotal(d), 0);
  const drillOrigGroups = DRILLS.filter(d => !d.aiGenerated).length;
  const drillAiGroups = DRILLS.length - drillOrigGroups;
  const drillIntro = `${DRILLS.length} 组共 ${drillQTotal} 题仿真训练：原创 ${drillOrigGroups} 组为 15选10 两篇、信息匹配一篇、仔细阅读两篇`
    + (drillAiGroups ? `；另有 ${drillAiGroups} 组 AI 双验证补充选择题` : '')
    + '。原创题按题型编写、AI 题经双模型验证准入，均配逐题解析，不是目标教材原书题目。';
  const intro = {
    formulas: '27 条口诀来自你提供的《英语口诀》附件：保留原关键词、答案串与谐音口诀，只规范了明显拼写。先背再默写。',
    skills: '口诀是“答案记忆”，技巧是“考场做法”。三类题型各有一套步骤，配上 6 种错误选项陷阱，做题时逐项排除。',
    drills: drillIntro,
    units: '东北大学出版社《新编大学英语阅读教程1》（邓超群、陈丽萍，2020）8 单元目录与主文章导览。公开渠道未获得原书全文与答案，这里只做诚实导览。'
  }[tab];
  const body = tab === 'skills' ? readingSkillsHtml()
    : tab === 'drills' ? readingDrillsHtml()
    : tab === 'units' ? readingUnitsHtml()
    : readingFormulasHtml();
  return `${pageIntro(`READING · 27 FORMULAS + ${drillQTotal} DRILLS`, '阅读：背口诀，再用仿真题验证', intro)}
    ${segTabs([{ id: 'formulas', label: '口诀 27' }, { id: 'skills', label: '技巧' }, { id: 'drills', label: '仿真训练' }, { id: 'units', label: '教材导览' }], tab, '阅读栏目')}
    ${body}`;
}

/* ============================================================
   口诀
   ============================================================ */
function formulasShown() {
  return FORMULAS.filter(f => (UI.formulaGroup === 'all' || f.group === UI.formulaGroup) && (!UI.formulaUnknownOnly || !isFormulaDone(f.id)));
}
function updateFormulaProgressUI() {
  const doneEl = $('#formula-progress-done');
  if (!doneEl) return;
  const done = FORMULAS.filter(f => isFormulaDone(f.id)).length;
  const pct = Math.round(done / FORMULAS.length * 100);
  doneEl.textContent = String(done);
  const pctEl = $('#formula-progress-pct'); if (pctEl) pctEl.textContent = pct + '%';
  const fill = $('#formula-progress-fill'); if (fill) fill.style.width = pct + '%';
}
function formulaMetaHtml(f) {
  if (f.rawKey) return `<p class="formula-note">附件原词：<code>${esc(f.rawKey)}</code>${f.note ? ' · ' + esc(f.note) : ''}</p>`;
  if (f.page) return `<p class="formula-note">原书页码：${esc(f.page)}</p>`;
  if (f.note) return `<p class="formula-note">${esc(f.note)}</p>`;
  return '';
}
function renderFormulaCard(f) {
  const known = isFormulaDone(f.id);
  const head = `<div class="formula-head"><span class="formula-no">${pad2(f.idx)}</span><span class="formula-key">${esc(f.key)}</span><span class="tag tag-plain">${esc(f.groupLabel)}</span></div>`;
  const meta = formulaMetaHtml(f);
  if (!UI.formulaQuiz) {
    return `<article class="card formula-card${known ? ' known' : ''}" data-fid="${f.id}">
      ${head}
      <div class="formula-answer" aria-label="答案串 ${f.answer}">${f.answer.split('').map(c => `<span class="ans-let${known ? ' ok' : ''}">${c}</span>`).join('')}</div>
      <div class="formula-mnemonic"><small>谐音口诀</small><span>${esc(f.mnemonic)}</span></div>
      ${meta}
      <div class="formula-actions"><button class="known-btn${known ? ' on' : ''}" type="button" data-action="formula-known" data-id="${f.id}">${known ? '✓ 已掌握' : '○ 标记已掌握'}</button></div>
    </article>`;
  }
  const res = store.formulaQuiz[f.id];
  const fbCls = res ? (res.ok ? ' ok' : ' bad') : '';
  const fbText = res ? (res.ok ? '上次自测：正确 ✓' : '上次自测：错误，再对照关键词想一想。') : '';
  const maxLetter = f.group === 'read' ? 'D' : (f.group === 'cloze' ? 'O' : 'Q');
  return `<article class="card formula-card${known ? ' known' : ''}" data-fid="${f.id}">
    ${head}
    <p class="small-note" style="margin:0 0 2px">默写这组关键词对应的答案串（${f.answer.length} 位，字母 A–${maxLetter}，不区分大小写）。</p>
    ${meta}
    <div class="self-row">
      <input class="letter-input" type="text" inputmode="latin" maxlength="${f.answer.length}" data-quiz-input="${f.id}" placeholder="${f.answer.length} 位答案串" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="默写 ${esc(f.key)} 的答案串">
      <button class="btn btn-primary btn-sm" type="button" data-action="formula-check" data-id="${f.id}">核对</button>
      <button class="text-btn" type="button" data-action="formula-reveal" data-id="${f.id}">显示答案</button>
    </div>
    <div class="formula-feedback${fbCls}" data-feedback="${f.id}">${fbText}</div>
    <div class="formula-actions" style="margin-top:8px"><button class="known-btn${known ? ' on' : ''}" type="button" data-action="formula-known" data-id="${f.id}">${known ? '✓ 已掌握' : '○ 标记已掌握'}</button></div>
  </article>`;
}
function readingFormulasHtml() {
  const done = FORMULAS.filter(f => isFormulaDone(f.id)).length;
  const pct = Math.round(done / FORMULAS.length * 100);
  const groups = [
    { id: 'all', label: `全部 ${FORMULAS.length}` },
    { id: 'cloze', label: '15选10 · 9' },
    { id: 'match', label: '信息匹配 · 9' },
    { id: 'read', label: '仔细阅读 · 9' }
  ];
  const shown = formulasShown();
  return `
  <div class="card" style="padding:14px 16px">
    <div class="progress-line" style="margin:0"><span>已掌握 <b id="formula-progress-done">${done}</b> / ${FORMULAS.length}</span><span id="formula-progress-pct">${pct}%</span></div>
    <div class="progress-bar gold" style="margin-top:8px"><i id="formula-progress-fill" style="width:${pct}%"></i></div>
    <p class="small-note" style="margin-top:8px">每组口诀 = 原题关键词 + 答案串 + 谐音口诀。先按“关键词 → 答案串”记，再用谐音加固；打开自测模式默写答案串，写对会自动标记已掌握。</p>
  </div>
  <div class="filter-row" style="margin-top:12px">
    <div class="chip-row" style="flex:1 1 100%">
      ${groups.map(g => `<button class="chip${UI.formulaGroup === g.id ? ' active' : ''}" type="button" data-action="formula-group" data-value="${g.id}">${g.label}</button>`).join('')}
    </div>
    <button class="chip${UI.formulaQuiz ? ' active' : ''}" type="button" data-action="formula-quiz-toggle">${UI.formulaQuiz ? '自测模式：开' : '自测模式：关'}</button>
    <button class="chip${UI.formulaUnknownOnly ? ' active' : ''}" type="button" data-action="formula-unknown-toggle">只看未掌握</button>
  </div>
  ${UI.formulaQuiz ? '<p class="small-note" style="margin:-4px 0 10px">自测提示：关键词帮助你定位原题；如果只记得大概，先写下来再核对，最后点“显示答案”对照口诀。</p>' : ''}
  ${shown.length ? shown.map(renderFormulaCard).join('') : '<div class="card empty-state">这个范围内没有未掌握的口诀了。可切换“全部”或关闭“只看未掌握”。</div>'}
  <p class="small-note" style="margin-top:12px">说明：口诀与答案串来自附件整理，原书题目未公开核对；若你手头有原书，请以原书为准。附件中 <code>China^s Drangon</code> 已规范为 <code>China's Dragon</code>，关键词 <code>Meet3</code> 按原样保留。</p>`;
}
function setFormulaGroup(group) {
  if (!['all', 'cloze', 'match', 'read'].includes(group)) return;
  UI.formulaGroup = group;
  render({ keepScroll: true });
}
function toggleFormulaQuiz() {
  UI.formulaQuiz = !UI.formulaQuiz;
  render({ keepScroll: true });
}
function toggleFormulaUnknown() {
  UI.formulaUnknownOnly = !UI.formulaUnknownOnly;
  render({ keepScroll: true });
}
function toggleFormulaKnown(id) {
  const f = findFormula(id);
  if (!f) return;
  const was = isFormulaDone(id);
  if (was) delete store.formulasDone[id];
  else {
    store.formulasDone[id] = { at: Date.now() };
    markActive(`阅读口诀：${f.key}`, '#/reading?tab=formulas');
  }
  save();
  if (UI.formulaQuiz && !UI.formulaUnknownOnly) {
    const card = document.querySelector(`.formula-card[data-fid="${id}"]`);
    if (card) {
      card.classList.toggle('known', !was);
      const btn = card.querySelector('[data-action="formula-known"]');
      if (btn) { btn.classList.toggle('on', !was); btn.textContent = !was ? '✓ 已掌握' : '○ 标记已掌握'; }
    }
    updateFormulaProgressUI();
  } else {
    render({ keepScroll: true });
  }
  toast(was ? '已取消掌握标记' : '已标记为掌握');
}
function checkFormula(id) {
  const f = findFormula(id);
  if (!f) return;
  const input = document.querySelector(`[data-quiz-input="${id}"]`);
  const fb = document.querySelector(`[data-feedback="${id}"]`);
  if (!input || !fb) return;
  const val = input.value.toUpperCase().replace(/[^A-Z]/g, '');
  if (!val) { toast('先默写答案串，再点核对'); input.focus(); return; }
  if (val === f.answer) {
    input.classList.remove('wrong'); input.classList.add('correct');
    fb.className = 'formula-feedback ok';
    fb.textContent = '✓ 正确！已自动标记为掌握。';
    const newly = !isFormulaDone(id);
    store.formulaQuiz[id] = { ok: true, at: Date.now() };
    if (newly) {
      store.formulasDone[id] = { at: Date.now() };
      markActive(`阅读口诀：${f.key}`, '#/reading?tab=formulas');
    }
    save();
    const card = input.closest('.formula-card');
    if (card) {
      card.classList.add('known');
      const btn = card.querySelector('[data-action="formula-known"]');
      if (btn) { btn.classList.add('on'); btn.textContent = '✓ 已掌握'; }
    }
    updateFormulaProgressUI();
    if (newly) toast('口诀默写正确，已掌握 +1');
  } else {
    input.classList.remove('correct'); input.classList.add('wrong');
    fb.className = 'formula-feedback bad';
    fb.textContent = '✗ 答案串不对。先按关键词回忆原题，再点“显示答案”对照，别直接猜。';
    store.formulaQuiz[id] = { ok: false, at: Date.now() };
    save();
  }
}
function revealFormula(id) {
  const f = findFormula(id);
  if (!f) return;
  const fb = document.querySelector(`[data-feedback="${id}"]`);
  if (!fb) return;
  fb.className = 'formula-feedback';
  fb.innerHTML = `答案串：<b style="font-family:var(--mono);letter-spacing:.1em">${esc(f.answer)}</b> · 口诀：${esc(f.mnemonic)}`;
}

/* ============================================================
   技巧
   ============================================================ */
function readingSkillsHtml() {
  return `
  <div class="card" style="padding:14px 16px;margin-bottom:12px">
    <p class="small-note"><b>做题顺序建议：</b>先看题干划定位词 → 回原文找定位句 → 用原文句核对选项。看不懂的生词先跳过，绝对化、无中生有、偷换对象的选项优先排除。</p>
  </div>
  ${SKILLS.map(sk => `<article class="card skill-card">
    <div class="skill-head"><span class="tag tag-gold">${esc(sk.tag)}</span><h3>${esc(sk.title)}</h3></div>
    <p class="skill-sub">${esc(sk.sub)}</p>
    <ol class="skill-steps">${sk.steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol>
    <div class="tip-box"><span>要点</span><p>${esc(sk.tip)}</p></div>
  </article>`).join('')}
  <div class="card" style="margin-top:12px">
    <div class="card-kicker">选项陷阱</div>
    <h3 style="margin:2px 0 0;font-size:1rem">6 种常见错法</h3>
    <div class="trap-list">${TRAPS.map(t => `<div class="trap-row"><b>${esc(t[0])}</b><code>${esc(t[1])}</code><span>${esc(t[2])}</span></div>`).join('')}</div>
  </div>`;
}

/* ============================================================
   仿真训练 · 列表
   ============================================================ */
function readingDrillsHtml() {
  const s = getStats();
  const origN = DRILLS.filter(d => !d.aiGenerated).length;
  const aiN = DRILLS.length - origN;
  const listNote = `以下共 ${DRILLS.length} 组：前 ${origN} 组为按题型原创编写的仿真题（非教材原题）`
    + (aiN ? `；后 ${aiN} 组为 AI 生成、经本地+云端双验证准入的补充题` : '')
    + '。每组交卷后都有逐题解析，可无限次重做，保留最佳成绩。';
  return `
  <div class="card" style="padding:14px 16px">
    <div class="progress-line" style="margin:0 0 6px"><span>已交卷 <b>${s.drillsDone}</b> / ${DRILLS.length} 组</span><span>累计最佳 <b>${s.drillBest}</b> / ${s.drillMax} 题</span></div>
    <div class="progress-bar gold"><i style="width:${s.pctDrills}%"></i></div>
    <p class="small-note" style="margin-top:8px">${listNote}</p>
  </div>
  <div style="margin-top:12px">
    ${DRILLS.map(d => {
      const st = store.drills[d.id];
      const total = drillTotal(d);
      let badge;
      if (st && typeof st.best === 'number') badge = `<span class="score-badge">最佳 ${st.best}/${total}</span>`;
      else if (st && !st.submitted && st.answers && Object.keys(st.answers).length) badge = '<span class="score-badge todo">进行中</span>';
      else badge = '<span class="score-badge todo">未做</span>';
      const icon = d.type === 'cloze' ? '10空' : (d.type === 'match' ? `${d.statements.length}题` : `${d.questions.length}题`);
      const desc = d.type === 'cloze' ? '11 词选 10 空' : (d.type === 'match' ? `A–G 段匹配 ${d.statements.length} 题` : `${d.questions.length} 题单选`);
      const originTag = d.aiGenerated ? 'AI 双验证补充' : '原创仿真';
      return `<a class="card drill-card" href="#/reading/drill/${d.id}">
        <div class="drill-ico" aria-hidden="true">${icon}</div>
        <div class="drill-main">
          <div class="meta-row"><span class="tag tag-gold">${esc(d.tag)}</span><span class="tag tag-plain">${originTag}</span></div>
          <h3>${esc(d.title)}</h3>
          <p>${esc(d.subtitle)} · ${desc}</p>
        </div>
        <div class="drill-side">${badge}<span class="trans-arrow" aria-hidden="true">›</span></div>
      </a>`;
    }).join('')}
  </div>`;
}

/* ============================================================
   仿真训练 · 答题
   ============================================================ */
function getDrillState(d) {
  let st = store.drills[d.id];
  if (!st || typeof st !== 'object') return { answers: {}, submitted: false, score: null, total: drillTotal(d), best: null, attempts: 0, at: null };
  if (!st.answers || typeof st.answers !== 'object') st.answers = {};
  return st;
}
function ensureDrillState(d) {
  let st = store.drills[d.id];
  if (!st || typeof st !== 'object') {
    st = { answers: {}, submitted: false, score: null, total: drillTotal(d), best: null, attempts: 0, at: null };
    store.drills[d.id] = st;
  }
  if (!st.answers || typeof st.answers !== 'object') st.answers = {};
  return st;
}
function prepareDrillContext() {
  if (route.name !== 'drillDetail') { UI.activeDrill = null; return; }
  if (UI.activeDrill !== route.id) {
    UI.activeDrill = route.id;
    const d = findDrill(route.id);
    if (d && d.type === 'cloze') {
      const st = getDrillState(d);
      let first = 1;
      for (let i = 1; i <= 10; i++) {
        if (!st.answers[String(i)]) { first = i; break; }
      }
      UI.activeBlank = first;
    } else {
      UI.activeBlank = 0;
    }
  }
}
function drillScoreStrip(d, st) {
  const total = drillTotal(d);
  const attempts = st.attempts || 0;
  const best = (typeof st.best === 'number') ? st.best : null;
  return `<div class="drill-score-strip">
    <span>共 <b>${total}</b> 题</span>
    <span>已练 <b>${attempts}</b> 次</span>
    ${st.submitted ? `<span>本次 <b>${st.score}/${total}</b></span>` : ''}
    ${best != null ? `<span class="score-badge">最佳 ${best}/${total}</span>` : (st.submitted ? '' : '<span class="score-badge todo">未交卷</span>')}
  </div>`;
}
function drillSubmitBar(d, st, unitWord) {
  const total = drillTotal(d);
  if (st.submitted) {
    return `<div class="submit-bar">
      <button class="btn btn-primary" type="button" data-action="drill-redo">重做本题</button>
      <span class="small-note">重做只清空本次作答，最佳成绩保留。${st.attempts ? `已练 ${st.attempts} 次。` : ''}</span>
    </div>`;
  }
  const answered = Object.keys(st.answers).filter(k => st.answers[k]).length;
  const left = total - answered;
  return `<div class="submit-bar">
    <button class="btn btn-primary" type="button" data-action="drill-submit">交卷批改</button>
    <span class="small-note">${left > 0 ? `还有 ${left} ${unitWord}未作答` : `已全部作答，检查后交卷`}</span>
  </div>`;
}
function resultList(d, st, unitWord) {
  if (!st.submitted) return '';
  let items = [];
  if (d.type === 'cloze') {
    for (let n = 1; n <= 10; n++) {
      const chosen = st.answers[String(n)];
      const correct = d.answers[String(n)];
      const ok = chosen === correct;
      const chosenWord = chosen ? (d.bank.find(b => b.letter === chosen) || {}).word || '' : '未作答';
      const rightWord = (d.bank.find(b => b.letter === correct) || {}).word || '';
      items.push(`<li class="result-item ${ok ? 'ok' : 'bad'}">
        <b>第 ${n} 空 · ${ok ? `${correct} ${esc(rightWord)} ✓` : `你选了 ${esc(chosen || '—')} ${esc(chosenWord)}，应选 ${correct} ${esc(rightWord)}`}</b>
        ${esc(d.explain[String(n)])}
      </li>`);
    }
  }
  return `<ul class="result-list">${items.join('')}</ul>`;
}
function clozeDrillPassage(d, st) {
  const src = d.passage;
  const re = /\[\[(\d+)\]\]/g;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    if (m.index > last) out += esc(src.slice(last, m.index));
    const n = m[1];
    const bank = d.bank.find(b => b.letter === st.answers[n]);
    const label = bank ? bank.word : '';
    let cls = 'cloze-blank';
    if (st.submitted) {
      cls += st.answers[n] === d.answers[n] ? ' correct' : ' wrong';
    } else {
      if (!label) cls += ' empty';
      if (String(UI.activeBlank) === n) cls += ' active';
    }
    out += `<button type="button" class="${cls}" data-action="cloze-blank" data-n="${n}"${st.submitted ? ' disabled' : ''} aria-label="第 ${n} 空${label ? '，当前 ' + esc(label) : '，未填'}">${label ? esc(label) : n}</button>`;
    last = re.lastIndex;
  }
  if (last < src.length) out += esc(src.slice(last));
  return out;
}
function drillClozeHtml(d, st) {
  const selected = {};
  Object.keys(st.answers).forEach(n => { if (st.answers[n]) selected[st.answers[n]] = n; });
  let active = parseInt(UI.activeBlank, 10) || 1;
  if (active < 1 || active > 10) active = 1;
  UI.activeBlank = active;
  const bank = d.bank.map(b => {
    const usedAt = selected[b.letter];
    let cls = 'bank-word';
    if (usedAt) cls += (String(usedAt) === String(active) ? ' used-in-active' : ' used');
    return `<button class="${cls}" type="button" data-action="cloze-word" data-letter="${b.letter}"${st.submitted ? ' disabled' : ''}><b>${b.letter}</b><span>${esc(b.word)}</span></button>`;
  }).join('');
  const usedCount = Object.keys(selected).length;
  return `
  <div class="card bank-card">
    <div class="bank-title"><span>词库 A–K · 每词最多用一次</span><small>${st.submitted ? '已交卷 · 不可修改' : `当前第 ${active} 空 · 已用 ${usedCount}/10`}</small></div>
    <div class="bank-grid">${bank}</div>
    <p class="cloze-active-hint">${st.submitted ? '下面文中已显示你的作答，标红为空可对照解析订正。' : '先点文中空格，再点词库；选已用的词会把它移到当前空，再点一次同一个词可取消。'}</p>
    ${st.submitted ? '' : `<div class="blank-clear-row"><button class="text-btn" type="button" data-action="cloze-drill-clear">清空当前第 ${active} 空</button></div>`}
  </div>
  <section class="card passage-card">
    <h2 class="passage-title">${esc(d.title)}</h2>
    <p class="passage-sub">${esc(d.subtitle)} · 15选10 · 原创仿真</p>
    <div class="cloze-passage">${clozeDrillPassage(d, st)}</div>
  </section>
  ${drillSubmitBar(d, st, '空')}
  ${resultList(d, st)}
  `;
}
function drillMatchHtml(d, st) {
  const paras = d.paragraphs.map(p => `<article class="match-para">
    <div class="match-para-head"><span class="para-letter">${esc(p.label)}</span></div>
    <p>${esc(p.text)}</p>
  </article>`).join('');
  const statements = d.statements.map(s => {
    const chosen = st.answers[String(s.n)];
    const right = chosen === s.answer;
    const choices = 'ABCDEFG'.split('').map(L => {
      let cls = 'letter-choice';
      if (!st.submitted) {
        if (chosen === L) cls += ' sel';
      } else {
        if (L === s.answer) cls += ' correct';
        if (chosen === L && !right) cls += ' wrong';
      }
      return `<button class="${cls}" type="button" data-action="match-select" data-n="${s.n}" data-letter="${L}"${st.submitted ? ' disabled' : ''} aria-label="第 ${s.n} 题选段落 ${L}" aria-pressed="${chosen === L}">${L}</button>`;
    }).join('');
    return `<article class="card statement-card">
      <div class="statement-text"><span class="q-no">${s.n}</span><p>${esc(s.text)}</p></div>
      <div class="letter-choices" role="group" aria-label="第 ${s.n} 题选择段落">${choices}</div>
      ${st.submitted ? `<div class="q-explain${right ? '' : ' bad'}"><b>${right ? '✓ 正确 · 段落 ' + s.answer : '✗ 正确答案：段落 ' + s.answer + (chosen ? '（你选了 ' + chosen + '）' : '')}</b>${esc(s.explain)}</div>` : ''}
    </article>`;
  }).join('');
  return `
  <div class="section-head" style="margin-top:2px"><h2>段落 A–G</h2><span>先划题干定位词，再回段落找同义替换</span></div>
  <div class="match-layout">
    <div class="match-paras">${paras}</div>
  </div>
  <div class="section-head" style="margin-top:18px"><h2>信息匹配 1–7</h2><span>每段可重复选用</span></div>
  ${statements}
  ${drillSubmitBar(d, st, '题')}
  `;
}
function drillChoiceHtml(d, st) {
  const passageParas = Array.isArray(d.passage)
    ? d.passage.map(p => `<p>${esc(p)}</p>`).join('')
    : (typeof d.passage === 'string' && d.passage.trim() ? `<p>${esc(d.passage)}</p>` : '');
  const passageHtml = passageParas
    ? `<section class="card passage-card">
    <h2 class="passage-title">${esc(d.title)}</h2>
    <p class="passage-sub">${esc(d.subtitle)} · 仔细阅读 · ${d.aiGenerated ? 'AI 双验证补充' : '原创仿真'}</p>
    <div class="reading-passage">${passageParas}</div>
  </section>`
    : '';
  const questions = d.questions.map(q => {
    const chosen = st.answers[String(q.n)];
    const right = chosen === q.answer;
    const opts = ['A', 'B', 'C', 'D'].map(L => {
      let cls = 'option-btn';
      if (!st.submitted) {
        if (chosen === L) cls += ' sel';
      } else {
        if (L === q.answer) cls += ' correct';
        if (chosen === L && !right) cls += ' wrong';
      }
      return `<button class="${cls}" type="button" data-action="choice-select" data-q="${q.n}" data-letter="${L}"${st.submitted ? ' disabled' : ''} aria-pressed="${chosen === L}"><b>${L}</b><span>${esc(q.options[L])}</span></button>`;
    }).join('');
    return `<article class="card question-card">
      <div class="q-head"><span class="q-no">${q.n}</span><p class="q-text">${esc(q.text).replace(/\n/g, '<br>')}</p></div>
      <div class="options" role="group" aria-label="第 ${q.n} 题选项">${opts}</div>
      ${st.submitted ? `<div class="q-explain${right ? '' : ' bad'}"><b>${right ? '✓ 正确 · 答案 ' + q.answer : '✗ 正确答案 ' + q.answer + '（你选了 ' + esc(chosen || '未作答') + '）'}</b>${esc(q.explain).replace(/\n/g, '<br>')}</div>` : ''}
    </article>`;
  }).join('');
  return `
  ${passageHtml}
  <div style="margin-top:12px">${questions}</div>
  ${drillSubmitBar(d, st, '题')}
  `;
}
function drillDetailView() {
  const d = findDrill(route.id);
  if (!d) return notFoundView('没有找到这组训练题。', '#/reading?tab=drills', '返回仿真训练');
  const st = getDrillState(d);
  let body = '';
  if (d.type === 'cloze') body = drillClozeHtml(d, st);
  else if (d.type === 'match') body = drillMatchHtml(d, st);
  else body = drillChoiceHtml(d, st);
  return `
  <div class="detail-top">
    <a class="back-link" href="#/reading?tab=drills">‹ 返回仿真训练</a>
    <div class="meta-row" style="margin-top:4px"><span class="tag tag-gold">${esc(d.tag)}</span><span class="tag tag-plain">${d.aiGenerated ? 'AI 补充 · 本地+云端双验证' : '原创仿真 · 非教材原题'}</span></div>
    <h1>${esc(d.title)}</h1>
    <p>${esc(d.subtitle)}</p>
  </div>
  <p class="small-note" style="margin:-2px 0 10px">${esc(d.intro)}</p>
  ${drillScoreStrip(d, st)}
  ${body}
  <div class="prev-next" style="margin-top:14px">
    <a href="#/reading?tab=skills"><span>做题前</span>回看阅读技巧与陷阱 →</a>
    <a class="next" href="#/reading?tab=drills"><span>练完这组</span>返回仿真训练列表 →</a>
  </div>`;
}

/* ---------- 答题交互 ---------- */
function selectClozeBlank(n) {
  const d = findDrill(route.id);
  if (!d || d.type !== 'cloze') return;
  const st = getDrillState(d);
  if (st.submitted) return;
  UI.activeBlank = Math.min(10, Math.max(1, parseInt(n, 10) || 1));
  render({ keepScroll: true });
}
function selectClozeWord(letter) {
  const d = findDrill(route.id);
  if (!d || d.type !== 'cloze') return;
  const st = ensureDrillState(d);
  if (st.submitted) return;
  const active = Math.min(10, Math.max(1, parseInt(UI.activeBlank, 10) || 1));
  const n = String(active);
  Object.keys(st.answers).forEach(k => {
    if (k !== n && st.answers[k] === letter) delete st.answers[k];
  });
  if (st.answers[n] === letter) delete st.answers[n];
  else st.answers[n] = letter;
  let next = active;
  for (let step = 1; step <= 10; step++) {
    const cand = ((active - 1 + step) % 10) + 1;
    if (!st.answers[String(cand)]) { next = cand; break; }
  }
  UI.activeBlank = next;
  save();
  render({ keepScroll: true });
}
function clearActiveCloze() {
  const d = findDrill(route.id);
  if (!d || d.type !== 'cloze') return;
  const st = ensureDrillState(d);
  if (st.submitted) return;
  const n = String(Math.min(10, Math.max(1, parseInt(UI.activeBlank, 10) || 1)));
  delete st.answers[n];
  save();
  render({ keepScroll: true });
}
function selectChoice(qn, letter) {
  const d = findDrill(route.id);
  if (!d || d.type !== 'choice') return;
  const st = ensureDrillState(d);
  if (st.submitted) return;
  const key = String(qn);
  if (st.answers[key] === letter) delete st.answers[key];
  else st.answers[key] = letter;
  save();
  render({ keepScroll: true });
}
function selectMatch(n, letter) {
  const d = findDrill(route.id);
  if (!d || d.type !== 'match') return;
  const st = ensureDrillState(d);
  if (st.submitted) return;
  const key = String(n);
  if (st.answers[key] === letter) delete st.answers[key];
  else st.answers[key] = letter;
  save();
  render({ keepScroll: true });
}
function submitDrill() {
  const d = findDrill(route.id);
  if (!d) return;
  const st = ensureDrillState(d);
  if (st.submitted) return;
  const total = drillTotal(d);
  const missing = [];
  let score = 0;
  if (d.type === 'cloze') {
    for (let n = 1; n <= 10; n++) {
      if (!st.answers[String(n)]) missing.push(n);
      else if (st.answers[String(n)] === d.answers[String(n)]) score++;
    }
  } else if (d.type === 'match') {
    d.statements.forEach(s => {
      const a = st.answers[String(s.n)];
      if (!a) missing.push(s.n);
      else if (a === s.answer) score++;
    });
  } else {
    d.questions.forEach(q => {
      const a = st.answers[String(q.n)];
      if (!a) missing.push(q.n);
      else if (a === q.answer) score++;
    });
  }
  if (missing.length) {
    toast(`还有 ${missing.length} ${d.type === 'cloze' ? '空' : '题'}未作答，先完成再交卷`);
    return;
  }
  const prevBest = typeof st.best === 'number' ? st.best : 0;
  st.submitted = true;
  st.score = score;
  st.total = total;
  st.at = Date.now();
  st.attempts = (st.attempts || 0) + 1;
  st.best = Math.max(prevBest, score);
  save();
  markActive(`仿真训练：${d.subtitle} ${score}/${total}`, `#/reading/drill/${d.id}`);
  render({ keepScroll: true });
  toast(score === total ? `满分 ${score}/${total}！这组稳了` : `已交卷：${score}/${total} 分，对照解析订正错题`);
}
function redoDrill() {
  const d = findDrill(route.id);
  if (!d) return;
  const st = ensureDrillState(d);
  const keepBest = typeof st.best === 'number' ? st.best : null;
  const keepAttempts = st.attempts || 0;
  store.drills[d.id] = {
    answers: {}, submitted: false, score: null, total: drillTotal(d),
    best: keepBest, attempts: keepAttempts, at: null
  };
  if (d.type === 'cloze') UI.activeBlank = 1;
  save();
  render({ keepScroll: true });
  toast('已清空本次作答，最佳成绩保留，再练一次');
}

/* ============================================================
   教材导览
   ============================================================ */
function readingUnitsHtml() {
  const doneCount = UNITS.filter(u => store.unitsDone[String(u.no)]).length;
  return `
  <div class="card book-card">
    <div class="card-kicker">教材目录导览 · 非原书题库</div>
    <h3>${esc(BOOK.title)}</h3>
    <p class="book-meta">${esc(BOOK.authors)} · ${esc(BOOK.press)} · ${esc(BOOK.date)} · ISBN ${esc(BOOK.isbn)} · ${esc(BOOK.pages)} · 共 ${BOOK.units} 单元</p>
    <p class="book-note">${esc(BOOK.note)} 目录来源：${esc(BOOK.source)}。</p>
  </div>
  <div class="progress-line" style="margin:12px 2px"><span>已读导览 <b>${doneCount}</b> / ${UNITS.length} 单元</span><span>点开对照读法</span></div>
  ${UNITS.map(u => {
    const done = !!store.unitsDone[String(u.no)];
    const drills = (u.drills || []).map(did => {
      const d = findDrill(did);
      return d ? `<a class="known-btn" href="#/reading/drill/${d.id}">练同题型 · ${esc(d.subtitle)}</a>` : '';
    }).join('');
    return `<article class="card unit-card">
      <div class="unit-head">
        <div class="unit-no"><small>UNIT</small><b>${u.no}</b></div>
        <div class="unit-title"><h3>${esc(u.theme)} <span class="tag tag-plain">${esc(u.themeZh)}</span></h3><p>聚焦：${esc(u.focus)}</p></div>
        ${done ? '<span class="tag tag-green">✓ 已读</span>' : ''}
      </div>
      <div class="unit-article"><b>${esc(u.article)}</b><span>${esc(u.articleZh)}</span></div>
      <ul class="unit-tips">${u.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="unit-actions">
        ${drills}
        <button class="known-btn${done ? ' on' : ''}" type="button" data-action="unit-toggle" data-no="${u.no}">${done ? '✓ 导览已读' : '标记导览已读'}</button>
      </div>
    </article>`;
  }).join('')}
  <p class="small-note" style="margin-top:12px">说明：同名外研社《新编大学英语阅读教程》（陈仲利等）是另一本书（10 单元），其样章仅作题型参考，本页没有把它当作目标教材。公开渠道未获取东北大学出版社版原书全文、课后题与答案，所以这里只提供目录导览与读法提示，仿真题在“仿真训练”中。</p>`;
}
function toggleUnitDone(no) {
  const u = findUnit(no);
  if (!u) return;
  const key = String(u.no);
  const was = !!store.unitsDone[key];
  if (was) delete store.unitsDone[key];
  else {
    store.unitsDone[key] = { at: Date.now() };
    markActive(`教材导览：Unit ${u.no} ${u.theme}`, '#/reading?tab=units');
  }
  save();
  render({ keepScroll: true });
  toast(was ? '已取消“已读”标记' : `Unit ${u.no} 导览已读`);
}
