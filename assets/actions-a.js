/* ============ 交互 A：导航、身份、筛选、新建申请 ============ */

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, id = el.dataset.id, val = el.dataset.val;
  switch (a) {
    case 'noop': return;
    case 'demoTip': toast('演示环境仅开放「信息化服务申请」模块'); return;
    case 'centerRefresh': toast('已刷新应用列表'); return;

    /* 导航 */
    case 'centerBack': S.screen = 'center'; S.detail = null; S.kbOpen = null; render(); return;
    case 'enter':
    case 'tab':
      S.tab = el.dataset.tab;
      S.screen = 'module';
      S.detail = null; S.kbOpen = null;
      if (S.tab === 'new' && S.editing === null) { /* 保留已填写内容 */ }
      render(); return;
    case 'detailBack': S.screen = 'module'; S.detail = null; S.expanded = false; render(); return;
    case 'resultBack': S.screen = 'module'; S.tab = 'new'; render(); return;
    case 'open':
      S.detail = id; S.screen = 'detail'; S.expanded = false; S.loading = true;
      S.scroll['detail:' + id] = 0;
      render();
      setTimeout(() => {
        if (S.screen === 'detail' && S.detail === id) { S.loading = false; render(); }
      }, 220);
      return;
    case 'kbOpen': S.kbOpen = id; S.screen = 'kb'; S.scroll['kb:' + id] = 0; render(); return;
    case 'kbBack': S.kbOpen = null; S.screen = 'module'; S.tab = 'kb'; render(); return;
    case 'toggleDesc': S.expanded = !S.expanded; render(); return;

    /* 身份切换 */
    case 'identity': openIdentitySheet(); return;
    case 'setIdentity':
      S.identity = id; closeLayer(); render();
      toast(`已切换为 ${P[id].name} · ${P[id].roles.join('/')}`); return;

    /* 新建申请 */
    case 'priority':
      S.new.priority = val; render(); return;
    case 'pickSystem': openPickSheet('选择所属系统', 'system', SYSTEMS); return;
    case 'pickType': openPickSheet('选择申请类型', 'rtype', ['问题', '需求']); return;
    case 'pickTerminal': openTerminalPick(); return;
    case 'setPick': {
      const field = el.dataset.field;
      S.new[field] = val;
      if (S.new.err) delete S.new.err[field];
      closeLayer(); render(); return;
    }
    case 'toggleTerminal': toggleTerminal(val); return;
    case 'confirmTerminal': confirmTerminal(); return;
    case 'procHandlerPick': {
      const id = el.dataset.id || S.curReqId;
      openPersonPick('选择处理人', DEV_STAFF, S.procHandler, 'rectify', id, {
        mode: S.rectifyMode || '内部开发',
        desc: ($('#mDesc') || {}).value || '',
        cause: ($('#mCause') || {}).value || '',
        result: ($('#mResult') || {}).value || '',
      });
      return;
    }
    case 'setPersonPick': {
      const r = requests.find(x => x.id === S.pickId);
      if (!r) { closeLayer(); return; }
      closeLayer();
      if (S.pickBack === 'rectify') {
        S.procHandler = val;
        paintProcHandlers(S.rectifyMode);
      } else if (S.pickBack === 'bizassign') {
        S.bizOwner = val;
        paintBizOwner();
      } else if (S.pickBack === 'bizreview') {
        S.bizDev = val;
        paintBizDev();
      } else {
        S.rdDev = val;
        const b = $('#mDevPick');
        if (b) {
          b.className = 'pick';
          b.innerHTML = `<span>${P[val].name} · ${P[val].dept}</span>${ic('chev', 'dchev')}`;
        }
      }
      return;
    }
    case 'bizOwnerPick':
      openPersonPick('选择业务负责人', BIZ_OWNERS, S.bizOwner, 'bizassign', el.dataset.id || S.curReqId, {});
      return;
    case 'bizWay': {
      S.bizWay = val;
      $$('#bizWaySeg button').forEach(b => b.classList.toggle('on', b.dataset.val === val));
      paintBizNext();
      return;
    }
    case 'bizDevPick':
      openPersonPick('选择开发人员', DEV_STAFF, S.bizDev, 'bizreview', el.dataset.id || S.curReqId, {});
      return;
    case 'rdDevPick': {
      const id = el.dataset.id || S.curReqId;
      openPersonPick('选择开发人员', DEV_STAFF, S.rdDev, 'rd', id, {
        res: S.seg.rdreview || 'pass',
        way: S.seg.devassign || '内部开发',
        note: ($('#mNote') || {}).value || '',
      });
      return;
    }
    case 'hint': {
      const v = S.new.desc ? S.new.desc + '\n' : '';
      S.new.desc = v + val + '：';
      delete S.new.err.desc;
      render();
      const ta = $('textarea[data-field="desc"]');
      if (ta) { ta.focus(); ta.selectionStart = ta.selectionEnd = ta.value.length; }
      return;
    }
    case 'attach': { const f = $('#filePick'); if (f) f.click(); return; }
    case 'attach2': { const f = $('#pick2'); if (f) f.click(); return; }
    case 'rmFile': {
      S.new.files.splice(Number(el.dataset.i), 1); render(); return;
    }
    case 'rmSheetFile': {
      S.sheetFiles.splice(Number(el.dataset.i), 1); paintSheetFiles(); return;
    }
    case 'saveDraft': saveDraft(); return;
    case 'submitNew': submitNew(); return;

    /* 待我处理 */
    case 'quick': {
      const v = val === 'todo' ? null : val;
      S.todo.quick = S.todo.quick === v ? null : v;
      render(); return;
    }
    case 'filter': openFilterSheet(); return;
    case 'clearFilter': resetTodoFilter(); render(); return;
    case 'ftype': S.todo.type = S.todo.type === val ? '' : val; paintFilter(); return;
    case 'fpri': S.todo.pri = S.todo.pri === val ? '' : val; paintFilter(); return;
    case 'frange': S.todo.range = S.todo.range === val ? '' : val; paintFilter(); return;
    case 'fover': S.todo.over = !S.todo.over; paintFilter(); return;
    case 'applyFilter': closeLayer(); render(); return;
    case 'resetFilter': { resetTodoFilter(); paintFilter(); return; }

    /* 我的申请 */
    case 'mstat': S.mine.stat = S.mine.stat === val ? '' : val; render(); return;

    /* 知识库 */
    case 'kbFb': {
      S.kbFb[id] = S.kbFb[id] === val ? '' : val;
      render();
      toast(val === 'up' ? '感谢反馈，已记为有帮助' : '已记录，我们会持续完善该知识');
      return;
    }
    case 'kbFav':
      S.kbFav[id] = !S.kbFav[id];
      render();
      toast(S.kbFav[id] ? '已收藏该知识' : '已取消收藏');
      return;
    case 'kbSuggest': openSuggestSheet(id); return;
    case 'kbFilter': openKbFilterSheet(); return;
    case 'clearKbFilter': S.kb.cat = ''; S.kb.status = ''; render(); return;
    case 'kfcat': S.kb.cat = S.kb.cat === val ? '' : val; paintKbFilter(); return;
    case 'kfstatus': S.kb.status = S.kb.status === val ? '' : val; paintKbFilter(); return;
    case 'applyKbFilter': closeLayer(); render(); return;
    case 'resetKbFilter': S.kb.cat = ''; S.kb.status = ''; paintKbFilter(); return;
    case 'kbEdit': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      kbDraft = { id: k.id, mode: kbStatusOf(k) === 'published' ? 'update' : 'draft', title: k.title, cat: k.cat, system: k.system, tags: (k.tags || []).join('，'), summary: k.summary || '', body: (k.body || []).join('\n'), steps: (k.steps || []).join('\n') };
      S.screen = 'kbEdit'; render(); return;
    }
    case 'kbEditCancel': S.screen = 'kb'; render(); return;
    case 'kbSaveMenu': collectKbDraft(); openKbSaveSheet(); return;
    case 'kbSaveDraft': saveKbDraft(false); return;
    case 'kbConfirmPublish': saveKbDraft(true); return;
    case 'kbPublishNew': publishKbNewVersion(); return;
    case 'kbDel': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      openDialog({ title: '删除知识卡', text: `确认删除知识卡「${k.title}」？删除后不可恢复。`, okLabel: '确认删除', okAct: 'kbConfirmDel', id, danger: true });
      return;
    }
    case 'kbConfirmDel': {
      closeLayer();
      const i = knowledge.findIndex(x => x.id === id);
      if (i < 0) { toast('知识卡不存在或已删除'); return; }
      knowledge.splice(i, 1);
      S.kbOpen = null; S.screen = 'module'; S.tab = 'kb';
      render(); toast('知识卡已删除'); return;
    }
    case 'kbApprove': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      k.status = 'published'; k.updated = NOW_S;
      render(); toast('审核通过，知识卡已发布'); return;
    }
    case 'kbUnpublish': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      k.status = 'draft'; k.updated = NOW_S;
      render(); toast('已取消发布，知识卡退回草稿'); return;
    }
    case 'kbExport': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      openSheet('导出知识卡', `
        <p class="tip" style="margin:0 0 10px">预览：查看知识卡导出效果。</p>
        <p class="tip" style="margin:0">导出为PDF：生成 PDF 导出窗口，在打印窗口选择「另存为 PDF」。</p>`,
        `<button class="btn" data-act="kbPreview" data-id="${id}">预览</button><button class="btn btn-primary" data-act="kbExportPdf" data-id="${id}">导出为PDF</button>`);
      return;
    }
    case 'kbPreview': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      openSheet('预览', kbPreviewHtml(k), `<button class="btn btn-primary" data-act="closeLayer">关闭</button>`);
      return;
    }
    case 'kbExportPdf': {
      const k = knowledge.find(x => x.id === id);
      if (!k) return;
      kbExportPdf(k); return;
    }

    /* 业务操作 */
    case 'do': handleDo(el.dataset.do, id, val); return;
    case 'seg': {
      S.seg[el.dataset.group] = val;
      $$(`.seg button[data-group="${el.dataset.group}"]`).forEach(b => b.classList.toggle('on', b.dataset.val === val));
      const note = $('#mNote');
      if (note && el.dataset.group === 'review') note.placeholder = val === 'reject' ? '请填写驳回原因（必填）' : '可填写实施建议（选填）';
      if (note && el.dataset.group === 'verify') note.placeholder = val === 'fail' ? '请填写不通过原因（必填）' : '可填写验收意见（选填）';
      if (el.dataset.group === 'verify' && $('#mVerifySubmit')) $('#mVerifySubmit').textContent = val === 'pass' ? (S.verifyPassLabel || '关闭归档') : '提交复测';
      if (el.dataset.group === 'rdreview') {
        const pass = val === 'pass';
        if ($('#rdPass')) $('#rdPass').style.display = pass ? 'block' : 'none';
        if ($('#rdReject')) $('#rdReject').style.display = pass ? 'none' : 'block';
      }
      if (el.dataset.group === 'devassign') {
        const inner = val === '内部开发';
        if ($('#rdInner')) $('#rdInner').style.display = inner ? 'flex' : 'none';
        if ($('#rdOuter')) $('#rdOuter').style.display = inner ? 'none' : 'flex';
      }
      if (el.dataset.group === 'bizreview') {
        if ($('#bizDevRow')) $('#bizDevRow').style.display = val === 'pass' ? 'flex' : 'none';
        const n = $('#bizRevNext');
        if (n) n.textContent = val === 'pass' ? '通过后进入开发流程，由业务负责人完成测试' : '不通过后由业务负责人重新填写';
      }
      return;
    }
    case 'rectifyMode': {
      S.rectifyMode = val;
      $$('#mMode button').forEach(b => b.classList.toggle('on', b.dataset.val === val));
      if ($('#mSelf')) $('#mSelf').style.display = val === '自行处理' ? 'block' : 'none';
      if ($('#mOut')) $('#mOut').style.display = val === '自行处理' ? 'none' : 'block';
      if ($('#mSubmit')) $('#mSubmit').textContent = val === '自行处理' ? '关闭并生成知识卡' : '提交整改';
      if (typeof paintProcHandlers === 'function') paintProcHandlers(val);
      return;
    }
    case 'star': {
      S.rateStars = Number(val);
      $$('button[data-act="star"]').forEach(b => b.classList.toggle('on', Number(b.dataset.val) <= S.rateStars));
      return;
    }
    case 'closeLayer': closeLayer(); return;
    case 'submitReview': submitReview(id); return;
    case 'submitAssign': submitAssign(id); return;
    case 'submitBizAssign': submitBizAssign(id); return;
    case 'bizRejectOk': applyBizAccept(id, 'reject'); return;
    case 'submitBizReview': submitBizReview(id); return;
    case 'submitProgress': submitProgress(id); return;
    case 'submitDevPlan': submitDevPlan(id); return;
    case 'submitDeliver': submitDeliver(id); return;
    case 'submitResearch': submitResearch(id); return;
    case 'submitRdReview': submitRdReview(id); return;
    case 'exportReq': exportReqSheet(id); return;
    case 'submitRectify': submitRectify(id); return;
    case 'submitVerify': submitVerify(id); return;
    case 'submitDelay': submitDelay(id); return;
    case 'submitResubmit': submitResubmit(id); return;
    case 'submitRate': submitRate(id); return;
    case 'submitSuggest': submitSuggest(id); return;
    case 'submitPublish': submitPublish(); return;
    case 'withdrawOk': applyWithdraw(id); return;
    case 'delDraftOk': applyDelDraft(id); return;
  }
});

/* 输入：搜索、表单字段 */
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.search === 'todo') { S.todo.q = t.value; paint('#todoList', todoListHtml()); return; }
  if (t.dataset.search === 'mine') { S.mine.q = t.value; paint('#mineList', mineListHtml()); return; }
  if (t.dataset.search === 'kb') { S.kb.q = t.value; paint('#kbArea', kbBodyHtml()); return; }
  if (t.dataset.kbf) { if (kbDraft) kbDraft[t.dataset.kbf] = t.value; return; }
  if (t.dataset.field) {
    const f = t.dataset.field;
    S.new[f] = t.value;
    if (S.new.err[f]) { delete S.new.err[f]; t.closest('.frow') && t.closest('.frow').classList.remove('bad'); }
    if (f === 'desc') { const ta = t.closest('.fsec') && t.closest('.fsec').querySelector('.err'); if (ta) ta.remove(); }
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.type === 'date') {
    const box = t.closest('.datebox');
    if (box) {
      const s = box.querySelector('.dtext');
      if (s) { s.textContent = t.value ? cnDate(t.value) : '请选择'; s.classList.toggle('ph', !t.value); }
    }
  }
  if (t.id === 'filePick') {
    Array.from(t.files || []).forEach(file => {
      S.new.files.push({ name: file.name, size: (file.size / 1024 > 1024 ? (file.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(file.size / 1024)) + 'KB'), pct: 15 });
    });
    render();
    setTimeout(() => { S.new.files.forEach(x => x.pct = 100); if (S.screen === 'module' && S.tab === 'new') render(); }, 500);
    t.value = '';
    return;
  }
  if (t.id === 'pick2') {
    Array.from(t.files || []).forEach(file => {
      S.sheetFiles.push({ name: file.name, size: (file.size / 1024 > 1024 ? (file.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(file.size / 1024)) + 'KB') });
    });
    paintSheetFiles();
    t.value = '';
  }
});

/* ---------- 下拉选择面板（系统 / 申请类型 / 使用终端） ---------- */
function openPickSheet(title, field, options) {
  const cur = S.new[field];
  openSheet(title, `<div class="osys-list">
      ${options.map(o => `<button class="osys ${cur === o ? 'on' : ''}" data-act="setPick" data-field="${field}" data-val="${esc(o)}">
        <span>${esc(o)}</span>${cur === o ? ic('check') : ''}
      </button>`).join('')}
    </div>`, `<button class="btn" data-act="closeLayer">关闭</button>`);
}

/* ---------- 使用终端（可多选） ---------- */
function paintTermOpts() {
  const box = $('#termOpts'); if (!box) return;
  const opts = ['PC端', '移动端'];
  box.innerHTML = opts.map(o => `<button class="osys ${S.termPick.includes(o) ? 'on' : ''}" data-act="toggleTerminal" data-val="${esc(o)}">
        <span>${esc(o)}</span>${S.termPick.includes(o) ? ic('check') : ''}
      </button>`).join('');
}
function openTerminalPick() {
  const opts = ['PC端', '移动端'];
  S.termPick = (S.new.terminal || '').split('、').filter(o => opts.includes(o));
  openSheet('选择使用终端', `<div class="osys-list" id="termOpts"></div>`, `<button class="btn" data-act="closeLayer">关闭</button><button class="btn btn-primary" data-act="confirmTerminal">确定</button>`);
  paintTermOpts();
}
function toggleTerminal(val) {
  S.termPick = S.termPick || [];
  const i = S.termPick.indexOf(val);
  if (i < 0) S.termPick.push(val); else S.termPick.splice(i, 1);
  paintTermOpts();
}
function confirmTerminal() {
  if (!(S.termPick || []).length) { toast('请选择使用终端'); return; }
  S.new.terminal = S.termPick.join('、');
  if (S.new.err) S.new.err.terminal = 0;
  S.termPick = null;
  closeLayer(); render();
}

/* ---------- 身份切换 ---------- */
function openIdentitySheet() {
  openSheet('切换演示身份', `
    <p class="tip" style="margin:0 0 10px">按钮与待办按当前身份的任务权限展示；正式环境由企业 APP 统一认证，无需独立登录。</p>
    <div class="idlist">
      ${IDENTITIES.map(id => {
        const p = P[id];
        return `<button class="idrow ${S.identity === id ? 'on' : ''}" data-act="setIdentity" data-id="${id}">
          ${avatar(id)}
          <span style="flex:1;min-width:0"><b>${p.name}</b><small>${p.dept}</small></span>
          <span class="idroles">${p.roles.map(r => `<em>${r}</em>`).join('')}</span>
          ${S.identity === id ? `<span class="idcheck">${ic('check')}</span>` : ''}
        </button>`;
      }).join('')}
    </div>`, `<button class="btn" data-act="closeLayer">关闭</button>`);
}

/* ---------- 待我处理筛选 ---------- */
function resetTodoFilter() {
  S.todo.type = ''; S.todo.pri = ''; S.todo.range = ''; S.todo.over = false;
  S.todo.quick = null; S.todo.q = '';
}
function filterBody() {
  const chip = (act, val, label, on) => `<button class="opt ${on ? 'on' : ''}" data-act="${act}" data-val="${val}">${label}</button>`;
  return `<div class="fl">申请类型</div>
    <div class="opts">${Object.keys(TYPES).map(t => chip('ftype', t, t, S.todo.type === t)).join('')}</div>
    <div class="fl">紧急程度</div>
    <div class="opts">${['普通', '一般', '紧急', '非常紧急'].map(p => chip('fpri', p, p, S.todo.pri === p)).join('')}</div>
    <div class="fl">提交时间</div>
    <div class="opts">${chip('frange', '7', '近 7 天', S.todo.range === '7')}${chip('frange', '30', '近 30 天', S.todo.range === '30')}</div>
    <div class="fl">超期情况</div>
    <div class="opts">${chip('fover', '1', '仅看已超期', S.todo.over)}</div>
    <p class="tip">排序规则：已超期 → 即将超期 → 高优先级 → 提交时间。</p>`;
}
function openFilterSheet() {
  openSheet('筛选任务', `<div id="filterBody">${filterBody()}</div>`,
    `<button class="btn" data-act="resetFilter">重置</button><button class="btn btn-primary" data-act="applyFilter">确定</button>`);
}
function paintFilter() { paint('#filterBody', filterBody()); }

/* ---------- 知识库筛选 ---------- */
function kbFilterBody() {
  const chip = (act, val, label, on) => `<button class="opt ${on ? 'on' : ''}" data-act="${act}" data-val="${val}">${label}</button>`;
  return `<div class="fl">知识类型</div>
    <div class="opts">${KCATS.map(c => chip('kfcat', c.name, c.name, S.kb.cat === c.name)).join('')}</div>
    <div class="fl">发布状态</div>
    <div class="opts">${Object.keys(KB_LABEL).map(v => chip('kfstatus', v, KB_LABEL[v], S.kb.status === v)).join('')}</div>
    <p class="tip">普通员工仅可查看已发布知识；知识管理员可查看审核中与草稿。</p>`;
}
function openKbFilterSheet() {
  openSheet('筛选知识', `<div id="kbfBody">${kbFilterBody()}</div>`,
    `<button class="btn" data-act="resetKbFilter">重置</button><button class="btn btn-primary" data-act="applyKbFilter">确定</button>`);
}
function paintKbFilter() { paint('#kbfBody', kbFilterBody()); }

/* ---------- 新建申请 ---------- */
function saveDraft() {
  const f = S.new;
  if (!f.title.trim() && !f.desc.trim() && !f.rtype && !f.type && !f.terminal) { toast('请先填写申请内容'); return; }
  let r = S.editing ? requests.find(x => x.id === S.editing) : null;
  if (!r) {
    r = {
      id: newId('r'), no: 'XQ20261225' + String(++SEQ).padStart(3, '0'), title: f.title.trim(),
      type: f.rtype || f.type || '其他需求', terminal: f.terminal, system: f.system || '待确认', dept: P[S.identity].dept,
      applicant: S.identity, priority: f.priority, status: 'DRAFT',
      desc: f.desc, expect: f.expect, files: f.files.map(x => ({ name: x.name, size: x.size })),
      created: NOW_S, updated: NOW_S, due: null, times: {}, notes: {},
    };
    requests.unshift(r);
  } else {
    Object.assign(r, {
      type: f.rtype || f.type || r.type, terminal: f.terminal || r.terminal, system: f.system || r.system, priority: f.priority,
      desc: f.desc, expect: f.expect, title: f.title || r.title,
      files: f.files.map(x => ({ name: x.name, size: x.size })), updated: NOW_S,
    });
  }
  S.editing = null;
  S.new = { type: '', rtype: '', terminal: '', title: '', system: '', priority: '一般', expect: '', desc: '', files: [], err: {} };
  toast('草稿已保存，可在「我的申请」继续编辑');
  S.screen = 'module'; S.tab = 'mine'; render();
}

function submitNew() {
  const f = S.new, err = {};
  if (!f.title.trim()) err.title = 1;
  if (!f.rtype) err.rtype = 1;
  if (!f.system) err.system = 1;
  if (!f.terminal) err.terminal = 1;
  if (!f.desc.trim()) err.desc = 1;
  S.new.err = err;
  if (Object.keys(err).length) {
    render();
    toast('请完善必填信息后提交');
    return;
  }
  let r = S.editing ? requests.find(x => x.id === S.editing) : null;
  if (r) {
    Object.assign(r, {
      type: f.rtype || f.type || '其他需求', terminal: f.terminal, system: f.system, title: f.title.trim(), priority: f.priority,
      desc: f.desc.trim(), expect: f.expect, dept: r.dept || P[S.identity].dept,
      files: f.files.map(x => ({ name: x.name, size: x.size })),
      status: 'PENDING_REVIEW', due: dueIn(48), updated: NOW_S,
      times: { submit: NOW_S }, notes: { submit: '需求已提交，等待信息化评审' },
    });
  } else {
    r = {
      id: newId('r'), no: 'XQ20261225' + String(++SEQ).padStart(3, '0'),
      type: f.rtype || f.type || '其他需求', terminal: f.terminal, system: f.system, title: f.title.trim(), dept: P[S.identity].dept,
      applicant: S.identity, priority: f.priority, desc: f.desc.trim(),
      expect: f.expect, files: f.files.map(x => ({ name: x.name, size: x.size })),
      status: 'PENDING_REVIEW',
      due: dueIn(48), created: NOW_S, updated: NOW_S,
      times: { submit: NOW_S }, notes: { submit: '需求已提交，等待信息化评审' },
    };
    requests.unshift(r);
  }
  S.result = { id: r.id, no: r.no, type: r.type, title: r.title, at: NOW_S };
  S.screen = 'result';
  S.editing = null;
  S.new = { type: '', rtype: '', terminal: '', title: '', system: '', priority: '一般', expect: '', desc: '', files: [], err: {} };
  render();
  toast(`提交成功，已通知 ${nameOf(FCFG[FACTORY_OF[S.identity] || '新沙'])} 初审`);
}

function loadDraftToForm(r) {
  S.new = {
    type: r.type === '其他需求' ? '其他需求' : r.type, rtype: ['问题', '需求'].includes(r.type) ? r.type : '',
    terminal: r.terminal || '', title: r.title, system: r.system,
    priority: r.priority, expect: r.expect || '', desc: r.desc || '',
    files: (r.files || []).map(x => ({ name: x.name, size: x.size, pct: 100 })), err: {},
  };
  S.editing = r.id;
  S.screen = 'module'; S.tab = 'new';
  render();
  toast('已载入草稿，可继续编辑');
}
