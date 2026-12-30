/* ============ 交互 B：业务操作、抽屉表单、知识库操作 ============ */

function handleDo(doName, id, val) {
  const r = requests.find(x => x.id === id);
  if (!r) return;
  switch (doName) {
    case 'review': return sheetReview(r, val || 'pass');
    case 'assign': return sheetAssign(r);
    case 'bizassign': return sheetBizAssign(r);
    case 'bizaccept':
      if (val === 'reject') return openDialog({
        title: '拒绝接单', text: '拒绝后申请将退回郭丽丽重新分配业务负责人，确认拒绝？',
        okLabel: '拒绝退回', okAct: 'bizRejectOk', id: r.id, danger: true,
      });
      return applyBizAccept(r.id, 'accept');
    case 'bizreview': return sheetBizReview(r);
    case 'progress': return sheetProgress(r);
    case 'research': return sheetResearch(r);
    case 'rdreview': return sheetRdReview(r);
    case 'devplan': return sheetDevPlan(r);
    case 'rectify': return (r.status === 'DEVELOPING' || (r.type === '需求' && (r.status === 'IN_PROGRESS' || r.status === 'REWORK'))) ? sheetDeliver(r) : sheetRectifyIssue(r);
    case 'verify': return sheetVerify(r, val || 'pass');
    case 'delay': return sheetDelay(r);
    case 'withdraw':
      return openDialog({
        title: '撤回申请', text: '撤回后申请将终止流转，历史记录仍会保留。确认撤回？',
        okLabel: '确认撤回', okAct: 'withdrawOk', id: r.id, danger: true,
      });
    case 'resubmit': return sheetResubmit(r);
    case 'rate': return sheetRate(r);
    case 'editDraft': return loadDraftToForm(r);
    case 'delDraft':
      return openDialog({ title: '删除草稿', text: '删除后不可恢复，确认删除该草稿？', okLabel: '删除', okAct: 'delDraftOk', id: r.id, danger: true });
  }
}

/* ---------- 审核 ---------- */
function sheetReview(r, preset) {
  S.seg.review = preset;
  openSheet('初审', `<div class="sform">
      <div class="sfrow"><label>初审结果<i>*</i></label><div class="cf">
        <div class="seg">
          <button class="${preset === 'pass' ? 'on' : ''}" data-act="seg" data-group="review" data-val="pass">通过</button>
          <button class="${preset === 'reject' ? 'on' : ''}" data-act="seg" data-group="review" data-val="reject">驳回</button>
        </div>
      </div></div>
      <div class="sfrow"><label>初审意见</label><div class="cf">
        <textarea id="mNote" rows="3" placeholder="${preset === 'reject' ? '请填写驳回原因（必填）' : '可填写初审意见（选填）'}"></textarea>
      </div></div>
      <div class="sfrow"><label>下一步</label><div class="cf"><div class="note">${r.system === '其他' ? '通过后转评审负责人（郭丽丽）分配业务负责人' : '通过后转业务系统负责人（马庆海）分类并接单'}</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitReview" data-id="${r.id}">提交初审</button>`);
}
function submitReview(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const res = S.seg.review, note = (($('#mNote') || {}).value || '').trim();
  if (res === 'reject' && !note) { toast('驳回必须填写原因'); return; }
  r.times.review = NOW_S; r.updated = NOW_S; r.reviewerId = S.identity;
  if (res === 'reject') {
    r.notes.review = note; r.status = 'REJECTED'; r.due = null;
    toast(`已驳回，已通知申请人 ${nameOf(r.applicant)}`);
  } else if (r.system === '其他') {
    r.notes.review = note || `初审通过，无业务系统，转评审负责人分配业务负责人`;
    r.status = 'BIZ_ASSIGN'; r.dispatcherId = REVIEWER_ID; r.due = dueIn(48);
    toast(`初审通过，已转 ${P[REVIEWER_ID].name} 分配业务负责人`);
  } else {
    r.notes.review = note || '初审通过，转业务系统负责人分类并接单';
    r.status = 'PENDING_ASSIGN'; r.dispatcherId = SYS_OWNER; r.due = dueIn(48);
    toast(`初审通过，已转 ${P[SYS_OWNER].name} 分类并接单`);
  }
  closeLayer(); render();
}

/* ---------- 分类并接单 ---------- */
function sheetAssign(r) {
  const cur = ['问题', '需求'].includes(r.type) ? r.type : '问题';
  S.seg.classify = cur;
  openSheet('分类并接单', `<div class="sform">
      <div class="sfrow"><label>申请类型<i>*</i></label><div class="cf">
        <div class="seg">
          <button class="${cur === '问题' ? 'on' : ''}" data-act="seg" data-group="classify" data-val="问题">问题</button>
          <button class="${cur === '需求' ? 'on' : ''}" data-act="seg" data-group="classify" data-val="需求">需求</button>
        </div>
      </div></div>
      <div class="sfrow"><label>分类说明</label><div class="cf">
        <textarea id="mNote" rows="3" placeholder="可填写分类依据与处理建议（选填）"></textarea>
      </div></div>
      <div class="sfrow"><label>下一步</label><div class="cf"><div class="note">提交即完成接单，问题类进入处理，需求类进入需求调研分析</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitAssign" data-id="${r.id}">确认分类并接单</button>`);
}
function submitAssign(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const type = S.seg.classify, note = (($('#mNote') || {}).value || '').trim();
  if (!type) { toast('请选择申请类型'); return; }
  const fixer = SYS_OWNER;
  r.type = type; r.fixerId = fixer; r.ownerFixer = fixer;
  r.assignDept = r.assignDept || P[fixer].dept; r.dispatcherId = S.identity;
  r.assignBy = S.identity;
  r.assignRes = `${type} · ${P[fixer].name}`;
  r.notes.assign = note || `分类为${type}，由${P[fixer].name}接单处理`;
  r.times.assign = NOW_S; r.due = dueIn(72); r.updated = NOW_S;
  r.status = type === '需求' ? 'RESEARCH' : 'IN_PROGRESS';
  closeLayer(); render();
  toast(`已分类并接单为「${type}」，${P[fixer].name} ${type === '需求' ? '开始需求调研分析' : '开始处理'}`);
}

/* ---------- 业务负责人分配（无业务系统 · 郭丽丽） ---------- */
function sheetBizAssign(r) {
  S.curReqId = r.id;
  S.bizOwner = r.bizOwnerId || '';
  S.bizWay = r.devMode || '内部开发';
  openSheet('业务负责人分配', `<div class="sform">
      <div class="sfrow"><label>业务负责人<i>*</i></label><div class="cf" id="bizOwnerBox"></div></div>
      <div class="sfrow"><label>开发方式<i>*</i></label><div class="cf">
        <div class="seg" id="bizWaySeg">
          <button class="${S.bizWay === '内部开发' ? 'on' : ''}" data-act="bizWay" data-val="内部开发">内部开发</button>
          <button class="${S.bizWay === '外部开发' ? 'on' : ''}" data-act="bizWay" data-val="外部开发">外部开发</button>
        </div>
      </div></div>
      <div class="sfrow"><label>分配建议</label><div class="cf"><textarea id="mNote" rows="3" placeholder="可填写分配依据与处理建议（选填）"></textarea></div></div>
      <div class="sfrow"><label>下一步</label><div class="cf"><div class="note" id="bizNext">提交后由业务负责人填写需求调研分析</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitBizAssign" data-id="${r.id}">提交分配</button>`);
  paintBizOwner();
  paintBizNext();
}
function paintBizOwner() {
  const box = $('#bizOwnerBox'); if (!box) return;
  const cur = S.bizOwner;
  box.innerHTML = `<button class="pick ${cur ? '' : 'ph'}" id="bizOwnerPick" data-act="bizOwnerPick"><span>${cur ? P[cur].name + ' · ' + P[cur].dept : '请选择'}</span>${ic('chev', 'dchev')}</button>`;
}
function paintBizNext() {
  const n = $('#bizNext');
  if (n) n.textContent = S.bizWay === '外部开发' ? '提交后由业务负责人填写外部开发登记' : '提交后由业务负责人填写需求调研分析';
}
function submitBizAssign(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const owner = S.bizOwner, way = S.bizWay, note = (($('#mNote') || {}).value || '').trim();
  if (!owner) { toast('请选择业务负责人'); return; }
  r.bizOwnerId = owner; r.fixerId = owner; r.ownerFixer = owner; r.devMode = way;
  r.notes.bizassign = note || `业务负责人 ${P[owner].name}，开发方式 ${way}`;
  r.times.bizassign = NOW_S; r.due = dueIn(72); r.updated = NOW_S;
  r.status = 'BIZ_ACCEPT';
  closeLayer(); render();
  toast(`已分配 ${P[owner].name}，等待确认接单`);
}

/* 业务负责人确认接单 / 拒绝退回 */
function applyBizAccept(id, res) {
  const r = requests.find(x => x.id === id); if (!r) return;
  r.times.bizaccept = NOW_S; r.updated = NOW_S;
  if (res === 'reject') {
    r.notes.bizaccept = '拒绝接单，已退回评审负责人重新分配';
    r.status = 'BIZ_ASSIGN'; r.dispatcherId = REVIEWER_ID; r.due = dueIn(48);
    closeLayer(); render();
    toast(`已拒绝接单，退回 ${P[REVIEWER_ID].name} 重新分配`);
    return;
  }
  r.notes.bizaccept = '已确认接单';
  r.status = r.devMode === '外部开发' ? 'RD_ASSIGN' : 'RESEARCH';
  r.due = dueIn(72);
  closeLayer(); render();
  toast(`已确认接单，${r.devMode === '外部开发' ? '进入外部开发登记' : '进入需求调研分析'}`);
}

/* ---------- 需求评审（无业务系统 · 郭丽丽） ---------- */
function sheetBizReview(r) {
  S.curReqId = r.id;
  S.seg.bizreview = 'pass';
  S.bizDev = r.devAssignee || '';
  const inner = r.devMode !== '外部开发';
  openSheet('需求评审', `<div class="sform">
      <div class="sfrow"><label>评审结果<i>*</i></label><div class="cf">
        <div class="seg" id="bizResSeg">
          <button class="on" data-act="seg" data-group="bizreview" data-val="pass">通过</button>
          <button data-act="seg" data-group="bizreview" data-val="reject">不通过</button>
        </div>
      </div></div>
      <div class="sfrow" id="bizDevRow" style="display:${inner ? 'flex' : 'none'}"><label>开发人员<i>*</i></label><div class="cf" id="bizDevBox"></div></div>
      <div class="sfrow"><label>审核意见</label><div class="cf"><textarea id="mNote" rows="3" placeholder="可填写评审意见（选填）"></textarea></div></div>
      <div class="sfrow"><label>下一步</label><div class="cf"><div class="note" id="bizRevNext">${inner ? '通过后由开发人员填写开发安排' : '通过后由业务负责人跟踪进度并提交整改交付'}</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitBizReview" data-id="${r.id}">提交评审</button>`);
  paintBizDev();
}
function paintBizDev() {
  const box = $('#bizDevBox'); if (!box) return;
  const cur = S.bizDev;
  box.innerHTML = `<button class="pick ${cur ? '' : 'ph'}" id="bizDevPick" data-act="bizDevPick"><span>${cur ? P[cur].name + ' · ' + P[cur].dept : '请选择'}</span>${ic('chev', 'dchev')}</button>`;
}
function submitBizReview(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const res = S.seg.bizreview, note = (($('#mNote') || {}).value || '').trim();
  if (res === 'reject' && !note) { toast('不通过必须填写审核意见'); return; }
  const inner = r.devMode !== '外部开发';
  r.rdReviewerId = S.identity; r.times.rdreview = NOW_S; r.updated = NOW_S;
  if (res === 'reject') {
    r.notes.rdreview = '驳回：' + note;
    r.status = inner ? 'RESEARCH' : 'RD_ASSIGN'; r.due = dueIn(48);
    closeLayer(); render(); toast('已驳回，退回业务负责人重新填写');
    return;
  }
  if (inner) {
    if (!S.bizDev) { toast('请选择开发人员'); return; }
    r.devAssignee = S.bizDev; r.fixerId = S.bizDev;
    r.notes.rdreview = `评审通过 · 内部开发（${P[S.bizDev].name}）` + (note ? `；${note}` : '');
    r.status = 'RD_ASSIGN'; r.verifierId = r.bizOwnerId || SYS_OWNER;
    toast(`评审通过，已分配开发人员 ${P[S.bizDev].name}`);
  } else {
    r.fixerId = r.bizOwnerId || SYS_OWNER; r.verifierId = r.fixerId;
    r.notes.rdreview = '评审通过 · 外部开发，由业务负责人跟踪进度' + (note ? `；${note}` : '');
    r.status = 'DEVELOPING';
    toast(`评审通过，由 ${nameOf(r.fixerId)} 跟踪外部开发进度`);
  }
  closeLayer(); render();
}

/* ---------- 外部开发进度更新 ---------- */
function sheetProgress(r) {
  S.sheetFiles = [];
  openSheet('进度更新', `<div class="sform">
      <div class="sfrow"><label>进度说明<i>*</i></label><div class="cf"><textarea id="mProgress" rows="3" placeholder="说明当前开发进度、风险与下一步计划"></textarea></div></div>
      <div class="sfrow"><label>附件</label><div class="cf">
        <button class="up-link" data-act="attach2">${ic('clip')}添加附件</button>
        <input type="file" id="pick2" multiple style="display:none"/>
        <div class="files" id="sheetFiles"></div>
      </div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitProgress" data-id="${r.id}">提交进度</button>`);
}
function submitProgress(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const note = (($('#mProgress') || {}).value || '').trim();
  if (!note) { toast('请填写进度说明'); return; }
  r.notes.progress = note;
  r.extra = r.extra || [];
  r.extra.push({ node: '开发实施', op: S.identity, act: '进度更新', res: '跟踪中', note, at: NOW_S });
  r.updated = NOW_S;
  closeLayer(); render();
  toast('进度已更新');
}

/* ---------- 需求调研分析 ---------- */
function sheetResearch(r) {
  S.sheetFiles = [];
  openSheet('需求调研分析', `<div class="sform">
      <div class="sfrow"><label>调研情况<i>*</i></label><div class="cf"><textarea id="mSituation" rows="3" placeholder="说明调研对象、现状与使用场景"></textarea></div></div>
      <div class="sfrow"><label>分析结论<i>*</i></label><div class="cf"><textarea id="mConclusion" rows="3" placeholder="说明可行性、范围与关键结论"></textarea></div></div>
      <div class="sfrow"><label>需求清单<i>*</i></label><div class="cf"><textarea id="mList" rows="3" placeholder="逐条列出功能点，每行一条"></textarea></div></div>
      <div class="sfrow"><label>资料附件</label><div class="cf">
        <button class="up-link" data-act="attach2">${ic('clip')}添加附件</button>
        <input type="file" id="pick2" multiple style="display:none"/>
        <div class="files" id="sheetFiles"></div>
      </div></div>
      <div class="sfrow"><label>下一步</label><div class="cf"><div class="note">提交后流转至需求评审负责人</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitResearch" data-id="${r.id}">提交需求评审</button>`);
}
function submitResearch(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const situation = ($('#mSituation').value || '').trim();
  const conclusion = ($('#mConclusion').value || '').trim();
  const list = ($('#mList').value || '').trim();
  if (!situation) { toast('请填写调研情况'); return; }
  if (!conclusion) { toast('请填写分析结论'); return; }
  if (!list) { toast('请填写需求清单'); return; }
  r.research = { situation, conclusion, list, by: S.identity, files: (S.sheetFiles || []).slice() };
  r.notes.research = conclusion;
  r.rdReviewerId = REVIEWER_ID;
  r.times.research = NOW_S; r.status = r.system === '其他' ? 'BIZ_REVIEW' : 'PENDING_RD'; r.due = dueIn(48); r.updated = NOW_S;
  closeLayer(); render();
  toast(`已提交需求评审，已通知 ${nameOf(r.rdReviewerId)}`);
}

/* ---------- 需求评审 ---------- */
function sheetRdReview(r, pre) {
  const p = pre || {};
  S.curReqId = r.id;
  S.seg.rdreview = p.res || 'pass';
  S.seg.devassign = p.way || '内部开发';
  if (p.dev !== undefined) S.rdDev = p.dev;
  const pass = S.seg.rdreview === 'pass', inner = S.seg.devassign === '内部开发';
  const dev = S.rdDev;
  openSheet('需求评审', `<div class="sform">
      <div class="sfrow"><label>评审意见<i>*</i></label><div class="cf">
        <div class="seg">
          <button class="${pass ? 'on' : ''}" data-act="seg" data-group="rdreview" data-val="pass">通过</button>
          <button class="${pass ? '' : 'on'}" data-act="seg" data-group="rdreview" data-val="reject">驳回</button>
        </div>
      </div></div>
      <div id="rdPass" style="display:${pass ? 'block' : 'none'}">
        <div class="sfrow"><label>开发分配<i>*</i></label><div class="cf">
          <div class="seg">
            <button class="${inner ? 'on' : ''}" data-act="seg" data-group="devassign" data-val="内部开发">内部开发</button>
            <button class="${inner ? '' : 'on'}" data-act="seg" data-group="devassign" data-val="外部开发">外部开发</button>
          </div>
        </div></div>
        <div class="sfrow" id="rdInner" style="display:${inner ? 'flex' : 'none'}"><label>开发人员<i>*</i></label><div class="cf">
          <button class="pick ${dev ? '' : 'ph'}" id="mDevPick" data-act="rdDevPick" data-id="${r.id}"><span>${dev ? P[dev].name + ' · ' + P[dev].dept : '请选择'}</span>${ic('chev', 'dchev')}</button>
        </div></div>
        <div class="sfrow" id="rdOuter" style="display:${inner ? 'none' : 'flex'}"><label>需求申请单</label><div class="cf">
          <button class="up-link" data-act="exportReq" data-id="${r.id}">${ic('file')}打印/导出需求申请单</button>
        </div></div>
      </div>
      <div id="rdReject" style="display:${pass ? 'none' : 'block'}">
        <div class="sfrow"><label>审核意见<i>*</i></label><div class="cf"><textarea id="mNote" rows="3" placeholder="请填写驳回原因">${esc(p.note || '')}</textarea></div></div>
      </div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitRdReview" data-id="${r.id}">提交评审</button>`);
}
function submitRdReview(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const res = S.seg.rdreview, note = (($('#mNote') || {}).value || '').trim();
  r.rdReviewerId = S.identity; r.times.rdreview = NOW_S; r.updated = NOW_S;
  if (res === 'reject') {
    if (!note) { toast('驳回必须填写审核意见'); return; }
    r.notes.rdreview = '驳回：' + note; r.devMode = '';
    r.status = 'RESEARCH'; r.due = dueIn(48);
    closeLayer(); render();
    toast(`已驳回，退回 ${nameOf(r.fixerId)} 重新调研`);
    return;
  }
  const way = S.seg.devassign;
  let dev = null;
  if (way === '内部开发') {
    dev = S.rdDev;
    if (!dev) { toast('请选择开发人员'); return; }
    r.devAssignee = dev; r.fixerId = dev;
    r.notes.rdreview = `评审通过 · 内部开发（${P[dev].name}）` + (note ? `；${note}` : '');
  } else {
    r.devAssignee = null; r.ownerFixer = SYS_OWNER; r.fixerId = SYS_OWNER;
    r.notes.rdreview = '评审通过 · 外部开发，由业务系统负责人跟进，需求申请单可打印/导出' + (note ? `；${note}` : '');
  }
  r.devMode = way;
  if (way === '外部开发') r.fixerId = r.ownerFixer || r.fixerId;
  r.status = 'RD_ASSIGN'; r.due = dueIn(48);
  closeLayer(); render();
  toast(dev ? `评审通过，已分配内部开发：${P[dev].name}，等待填写开发安排` : '评审通过，由整改负责人登记外部开发责任人');
}
function exportReqSheet(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const lines = [
    '信息化服务申请单',
    `申请编号：${r.no}`,
    `申请标题：${r.title}`,
    `申请类型：${r.type || '—'}`,
    `所属系统：${r.system || '—'}`,
    `使用终端：${r.terminal || '—'}`,
    `紧急程度：${r.priority}`,
    `申请人：${nameOf(r.applicant)} · ${r.dept}`,
    `提交时间：${r.created}`,
    `期望完成：${r.expect || '—'}`,
    '',
    '需求描述：',
    r.desc || '—',
    '',
    '调研情况：',
    r.research ? r.research.situation : '—',
    '',
    '分析结论：',
    r.research ? r.research.conclusion : '—',
    '',
    '需求清单：',
    r.research ? r.research.list : '—',
    '',
    `评审负责人：${nameOf(r.rdReviewerId || 'maqinghai')}`,
    `打印时间：${NOW_S}`,
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `需求申请单_${r.no}.txt`;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  r.printed = true;
  toast('需求申请单已导出，可打印盖章后交付外部开发');
}

/* ---------- 开发安排 ---------- */
function sheetDevPlan(r) {
  const inner = r.devMode !== '外部开发';
  const extOther = r.system === '其他';
  const rs = r.research || {};
  S.sheetFiles = (r.devPlan && r.devPlan.files) || [];
  const oldDue = (r.devPlan && r.devPlan.due) || '';
  S.curReqId = r.id;
  openSheet(inner ? '开发安排' : '外部开发登记', `<div class="sform">
      <div class="sfrow"><label>责任人<i>*</i></label><div class="cf">${inner
        ? `<input type="text" id="mDevOwnerName" value="${esc(r.devOwnerName || '')}" placeholder="填写开发责任人姓名">`
        : `<input type="text" id="mOwnerName" value="${esc(r.extOwnerName || '')}" placeholder="填写外部开发责任人及所属单位">`}</div></div>
      <div class="sfrow"><label>预计完成时间<i>*</i></label><div class="cf">${dateBox('mDevDue', oldDue, 'min="2026-12-26"')}</div></div>
      ${inner ? `<div class="sfrow"><label>开发说明<i>*</i></label><div class="cf"><textarea id="mDevNote" rows="3" placeholder="说明开发方案、范围与所需配合"></textarea></div></div>`
      : extOther
        ? `<div class="sfrow"><label>调研情况<i>*</i></label><div class="cf"><textarea id="mSituation" rows="3" placeholder="说明调研对象、现状与使用场景">${esc(rs.situation || '')}</textarea></div></div>
           <div class="sfrow"><label>分析结论<i>*</i></label><div class="cf"><textarea id="mConclusion" rows="3" placeholder="说明可行性、范围与关键结论">${esc(rs.conclusion || '')}</textarea></div></div>
           <div class="sfrow"><label>需求清单<i>*</i></label><div class="cf"><textarea id="mList" rows="3" placeholder="逐条列出功能点，每行一条">${esc(rs.list || '')}</textarea></div></div>
           <div class="sfrow"><label>附件</label><div class="cf">
             <button class="up-link" data-act="attach2">${ic('clip')}添加附件</button>
             <input type="file" id="pick2" multiple style="display:none"/>
             <div class="files" id="sheetFiles"></div>
           </div></div>`
        : `<div class="sfrow"><label>跟踪说明</label><div class="cf"><textarea id="mTrack" rows="3" placeholder="说明外部开发跟踪方式与进度计划（选填）">${esc((r.devPlan && r.devPlan.track) || '')}</textarea></div></div>
           <div class="sfrow"><label>附件</label><div class="cf">
             <button class="up-link" data-act="attach2">${ic('clip')}添加附件</button>
             <input type="file" id="pick2" multiple style="display:none"/>
             <div class="files" id="sheetFiles"></div>
           </div></div>`}
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitDevPlan" data-id="${r.id}">提交</button>`);
  if (!inner) paintSheetFiles();
}
function submitDevPlan(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const inner = r.devMode !== '外部开发';
  const due = $('#mDevDue').value;
  if (!due) { toast('请选择预计完成时间'); return; }
  if (inner) {
    const ownerName = (($('#mDevOwnerName') || {}).value || '').trim();
    if (!ownerName) { toast('请填写责任人'); return; }
    const note = ($('#mDevNote').value || '').trim();
    if (!note) { toast('请填写开发说明'); return; }
    r.devPlan = { due, note, ownerName, by: S.identity };
    r.devOwnerName = ownerName;
    r.notes.devplan = `责任人 ${ownerName} · 预计 ${due}；${note}`;
  } else {
    const ownerName = ($('#mOwnerName') ? $('#mOwnerName').value : '').trim();
    if (!ownerName) { toast('请填写责任人'); return; }
    const files = (S.sheetFiles || []).slice();
    r.extOwnerName = ownerName;
    if (r.system === '其他') {
      const situation = (($('#mSituation') || {}).value || '').trim();
      const conclusion = (($('#mConclusion') || {}).value || '').trim();
      const list = (($('#mList') || {}).value || '').trim();
      if (!situation) { toast('请填写调研情况'); return; }
      if (!conclusion) { toast('请填写分析结论'); return; }
      if (!list) { toast('请填写需求清单'); return; }
      r.research = { situation, conclusion, list, files };
      r.notes.research = conclusion;
      r.devPlan = { due, ownerName, files };
      r.fixerId = r.ownerFixer || SYS_OWNER;
      r.notes.devplan = `外部开发 · 责任人 ${ownerName} · 预计 ${due}`;
    } else {
      const track = ($('#mTrack') ? $('#mTrack').value : '').trim();
      r.devPlan = { due, ownerName, track, files };
      r.fixerId = r.ownerFixer || SYS_OWNER;
      r.notes.devplan = `外部开发 · 责任人 ${ownerName} · 预计 ${due}` + (track ? `；${track}` : '');
    }
  }
  r.times.devplan = NOW_S; r.due = due + ' 18:00';
  if (!inner && r.system === '其他') {
    r.rdReviewerId = REVIEWER_ID;
    r.status = 'BIZ_REVIEW';
    r.updated = NOW_S; closeLayer(); render();
    toast(`外部开发已登记，已转 ${nameOf(r.rdReviewerId)} 需求评审`);
    return;
  }
  r.status = 'DEVELOPING'; r.updated = NOW_S;
  closeLayer(); render();
  toast(inner ? '开发安排已提交，进入开发实施' : `外部开发已登记，责任人 ${r.extOwnerName}`);
}

/* ---------- 开发交付（提交整改） ---------- */
function sheetDeliver(r) {
  S.sheetFiles = [];
  const closeMode = r.type === '问题' && r.devMode === '外部开发' && r.system !== '其他';
  S.closeAfterDeliver = closeMode;
  const extTrack = r.system === '其他' && r.devMode === '外部开发';
  openSheet(extTrack ? '整改交付' : '提交整改', `<div class="sform">
      <div class="sfrow"><label>交付说明<i>*</i></label><div class="cf"><textarea id="mNote" rows="3" placeholder="说明交付内容、范围与验证方式"></textarea></div></div>
      <div class="sfrow"><label>交付附件</label><div class="cf">
        <button class="up-link" data-act="attach2">${ic('clip')}添加附件</button>
        <input type="file" id="pick2" multiple style="display:none"/>
        <div class="files" id="sheetFiles"></div>
      </div></div>
      <div class="sfrow"><label>下一步</label><div class="cf"><div class="note">${closeMode ? '关闭申请并自动生成知识卡' : '提交后进入测试（复测验证）'}</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitDeliver" data-id="${r.id}">${closeMode ? '关闭并生成知识卡' : extTrack ? '整改交付' : '提交整改'}</button>`);
}
function submitDeliver(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const note = ($('#mNote').value || '').trim();
  if (!note) { toast('请填写交付说明'); return; }
  const files = (S.sheetFiles || []).slice();
  const prev = r.rectify && r.rectify.summary ? r.rectify.summary + '；' : '';
  r.notes.dev = note;
  if (S.closeAfterDeliver) {
    r.rectify = { summary: prev + '交付：' + note, actual: '外部开发交付完成', mode: '外部开发交付', doneAt: NOW_S.slice(0, 10), files };
    r.times.dev = NOW_S; r.times.close = NOW_S;
    r.notes.close = `外部开发（${r.extOwnerName || '外部责任人'}）交付完成，申请已关闭并自动生成知识卡`;
    r.status = 'COMPLETED'; r.completedAt = NOW_S; r.due = null; r.updated = NOW_S;
    knowledge.unshift({
      id: newId('k'), title: r.title, cat: '故障处理', system: r.system,
      tags: ['问题处理', '外部开发', '知识卡'], views: 0, helpful: 0, updated: NOW_S, publisher: S.identity,
      summary: note.slice(0, 50),
      body: [`问题现象：${r.desc || r.title}`, `处理方式：外部开发 · 责任人 ${r.extOwnerName || '外部责任人'}`, `交付说明：${note}`],
      steps: ['参照原申请描述确认问题现象', '由外部开发责任人按方案实施', '验证交付内容后关闭归档'],
      files: (r.files || []).concat(files), status: 'draft',
    });
    r.rectify.files = files;
    closeLayer(); render();
    toast('申请已关闭，并已生成知识卡（草稿状态，待审核发布）');
    return;
  }
  r.rectify = { summary: prev + '交付：' + note, actual: '交付完成，已进入测试阶段', mode: '开发交付', files };
  r.deliverBy = S.identity;
  if (r.system === '其他') r.verifierId = r.bizOwnerId || S.identity;
  r.times.dev = NOW_S; r.status = 'PENDING_VERIFY'; r.due = dueIn(48); r.updated = NOW_S;
  closeLayer(); render();
  toast(`已提交，进入测试阶段，已通知复测人员 ${nameOf(r.verifierId || 'maqinghai')}`);
}

/* ---------- 整改提交 ---------- */
/* 问题类：处理方式 + 处理人 + 整改说明；自行处理关闭并生成知识卡 */
function sheetRectifyIssue(r, pre) {
  const p = pre || {};
  S.curReqId = r.id;
  const mode = p.mode || '自行处理';
  S.rectifyMode = mode; S.procHandler = p.handler || '';
  const modes = ['自行处理', '内部开发', '外部开发'];
  openSheet('提交整改', `<div class="sform">
      <div class="sfrow"><label>处理方式<i>*</i></label><div class="cf">
        <div class="seg" id="mMode">${modes.map(m => `<button class="${m === mode ? 'on' : ''}" data-act="rectifyMode" data-val="${m}">${m}</button>`).join('')}</div>
      </div></div>
      <div id="mSelf" style="display:${mode === '自行处理' ? 'block' : 'none'}">
        <div class="sfrow"><label>原因分析<i>*</i></label><div class="cf"><textarea id="mCause" rows="3" placeholder="说明问题根因与影响范围">${esc(p.cause || '')}</textarea></div></div>
        <div class="sfrow"><label>处理结果<i>*</i></label><div class="cf"><textarea id="mResult" rows="3" placeholder="说明处理动作与最终结果">${esc(p.result || '')}</textarea></div></div>
        <div class="sfrow"><label>下一步</label><div class="cf"><div class="note">关闭申请并自动生成知识卡</div></div></div>
      </div>
      <div id="mOut" style="display:${mode === '自行处理' ? 'none' : 'block'}">
        <div class="sfrow"><label id="mLbl">处理人<i>*</i></label><div class="cf" id="mHandlerBox"></div></div>
        <div class="sfrow"><label>整改说明<i>*</i></label><div class="cf"><textarea id="mDesc" rows="3" placeholder="说明整改方案、范围与要求">${esc(p.desc || '')}</textarea></div></div>
        <div class="sfrow"><label>下一步</label><div class="cf"><div class="note" id="mNextNote">提交后由进度负责人同步处理进度，完成后提交交付</div></div></div>
      </div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitRectify" data-id="${r.id}" id="mSubmit">${mode === '自行处理' ? '关闭并生成知识卡' : '提交整改'}</button>`);
  paintProcHandlers(mode);
}
function paintProcHandlers(mode) {
  const box = $('#mHandlerBox'), lbl = $('#mLbl');
  const note = $('#mNextNote');
  if (note) note.textContent = mode === '内部开发' ? '提交后由处理人同步处理进度，完成后提交交付' : '提交后由进度负责人同步处理进度，完成后提交交付';
  if (!box || !lbl) return;
  if (mode === '外部开发') {
    const me = P[S.identity] || P[SYS_OWNER];
    lbl.innerHTML = '进度负责人<i>*</i>';
    box.innerHTML = `<div style="line-height:30px;text-align:right;color:#1f2937;font-size:12.5px">${me.name} · ${me.dept}</div>`;
    return;
  }
  S.procHandler = S.procHandler || '';
  const cur = S.procHandler;
  lbl.innerHTML = '处理人<i>*</i>';
  box.innerHTML = `<button class="pick ${cur ? '' : 'ph'}" id="mHandlerPick" data-act="procHandlerPick" data-id="${S.curReqId || ''}"><span>${cur ? P[cur].name + ' · ' + P[cur].dept : '请选择'}</span>${ic('chev', 'dchev')}</button>`;
}

/* 统一的人员选择弹窗（与所属系统一致的底部列表） */
function openPersonPick(title, list, cur, back, reqId, extra) {
  S.pickBack = back; S.pickId = reqId; S.pickExtra = extra || {};
  openSheet(title, `<div class="osys-list">
      ${list.map(f => `<button class="osys ${cur === f ? 'on' : ''}" data-act="setPersonPick" data-val="${f}">
        <span>${P[f].name} · ${P[f].dept}</span>${cur === f ? ic('check') : ''}
      </button>`).join('')}
    </div>`, `<button class="btn" data-act="closeLayer">关闭</button>`);
}
function submitRectify(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const issue = r.type === '问题';
  if (issue && S.rectifyMode !== '自行处理') {
    const desc = ($('#mDesc').value || '').trim();
    const handler = S.rectifyMode === '外部开发' ? S.identity : S.procHandler;
    if (!handler) { toast('请选择处理人'); return; }
    if (!desc) { toast('请填写整改说明'); return; }
    r.procMode = S.rectifyMode; r.devMode = S.rectifyMode;
    r.fixerId = handler;
    r.extOwner = S.rectifyMode === '外部开发' ? handler : null;
    r.rectify = { summary: desc, actual: '已进入' + S.rectifyMode + '，待处理人填写开发安排', mode: S.rectifyMode };
    r.notes.rectify = `${S.rectifyMode} · 处理人 ${P[handler].name}；整改说明：${desc}`;
    r.times.rectify = NOW_S; r.status = 'RD_ASSIGN'; r.due = dueIn(48); r.updated = NOW_S;
    closeLayer(); render();
    toast(`${S.rectifyMode}已提交，请${P[handler].name}填写开发安排`);
    return;
  }
  if (issue && S.rectifyMode === '自行处理') {
    const cause = ($('#mCause').value || '').trim(), result = ($('#mResult').value || '').trim();
    if (!cause) { toast('请填写原因分析'); return; }
    if (!result) { toast('请填写处理结果'); return; }
    r.rectify = { summary: cause, actual: result, doneAt: NOW_S.slice(0, 10), files: [], mode: '自行处理' };
    r.notes.rectify = `自行处理 · 原因：${cause}；处理结果：${result}`;
    r.times.rectify = NOW_S; r.times.close = NOW_S;
    r.notes.close = '自行处理完成，申请已关闭并自动生成知识卡';
    r.status = 'COMPLETED'; r.completedAt = NOW_S; r.due = null; r.updated = NOW_S;
    knowledge.unshift({
      id: newId('k'), title: r.title, cat: '故障处理', system: r.system,
      tags: ['问题处理', '知识卡'], views: 0, helpful: 0, updated: NOW_S, publisher: S.identity,
      summary: result.slice(0, 50),
      body: [`问题现象：${r.desc || r.title}`, `原因分析：${cause}`, `处理结果：${result}`],
      steps: ['参照原申请描述确认问题现象', '按原因分析排查相关配置与日志', '按处理结果执行并验证效果'],
      files: (r.files || []).slice(), status: 'draft',
    });
    closeLayer(); render();
    toast('申请已关闭，并已生成知识卡（草稿状态，待审核发布）');
    return;
  }

}

/* ---------- 复测 ---------- */
function sheetVerify(r, preset) {
  S.seg.verify = preset;
  const cardMode = r.type === '问题' && r.system !== '其他';
  S.closeAfterVerify = cardMode;
  S.verifyPassLabel = cardMode ? '关闭并生成知识卡' : '关闭归档';
  const btnText = preset === 'pass' ? S.verifyPassLabel : '提交复测';
  openSheet('复测验证', `<div class="sform">
      <div class="sfrow"><label>复测结果<i>*</i></label><div class="cf">
        <div class="seg">
          <button class="${preset === 'pass' ? 'on' : ''}" data-act="seg" data-group="verify" data-val="pass">通过</button>
          <button class="${preset === 'fail' ? 'on' : ''}" data-act="seg" data-group="verify" data-val="fail">不通过</button>
        </div>
      </div></div>
      <div class="sfrow"><label>验证意见</label><div class="cf"><textarea id="mNote" rows="3" placeholder="${preset === 'fail' ? '请填写不通过原因（必填）' : '可填写验收意见（选填）'}"></textarea></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitVerify" data-id="${r.id}" id="mVerifySubmit">${btnText}</button>`);
}
function submitVerify(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const res = S.seg.verify, note = ($('#mNote').value || '').trim();
  if (res === 'fail' && !note) { toast('复测不通过必须填写原因'); return; }
  r.updated = NOW_S;
  if (res === 'fail') {
    r.times.reject = NOW_S; r.notes.reject = note; r.status = 'REWORK'; r.due = dueIn(48);
    closeLayer(); render(); toast(`已退回整改，已通知 ${nameOf(r.fixerId)}`);
  } else {
    r.times.verify = NOW_S; r.times.close = NOW_S; r.notes.verify = note || '复测通过，符合需求验收标准';
    r.status = 'COMPLETED'; r.due = null; r.completedAt = NOW_S;
    if (S.closeAfterVerify) {
      const cause = (r.rectify && r.rectify.summary) || '';
      const result = r.notes.dev || (r.rectify && r.rectify.actual) || note || '验证通过，问题已解决';
      const files = (r.rectify && r.rectify.files) || [];
      r.notes.close = '复测通过，申请已关闭并自动生成知识卡';
      knowledge.unshift({
        id: newId('k'), title: r.title, cat: '故障处理', system: r.system,
        tags: ['问题处理', '知识卡'], views: 0, helpful: 0, updated: NOW_S, publisher: S.identity,
        summary: String(result).slice(0, 50),
        body: [`问题现象：${r.desc || r.title}`, cause ? `原因分析：${cause}` : '原因分析：见原申请处理记录', `处理结果：${result}`],
        steps: ['参照原申请描述确认问题现象', '按原因分析排查相关配置与日志', '按处理结果执行并验证效果'],
        files: (r.files || []).concat(files), status: 'draft',
      });
      closeLayer(); render(); toast('复测通过，申请已关闭并生成知识卡（草稿状态，待审核发布）');
      return;
    }
    closeLayer(); render(); toast('复测通过，申请已关闭归档');
  }
}

/* ---------- 延期 ---------- */
function sheetDelay(r) {
  openSheet('申请延期', `<div class="sform">
      <div class="sfrow"><label>延期至<i>*</i></label><div class="cf">${dateBox('mPlan', '2026-12-30', 'min="2026-12-26"')}</div></div>
      <div class="sfrow"><label>延期原因<i>*</i></label><div class="cf"><textarea id="mNote" rows="3" placeholder="说明延期原因与补偿措施"></textarea></div></div>
      <div class="sfrow"><label>记录</label><div class="cf"><div class="note">延期记录将写入流程记录</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitDelay" data-id="${r.id}">提交延期</button>`);
}
function submitDelay(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const plan = $('#mPlan').value, note = ($('#mNote').value || '').trim();
  if (!plan) { toast('请选择延期后的完成时间'); return; }
  if (!note) { toast('请填写延期原因'); return; }
  r.due = plan + ' 18:00'; r.updated = NOW_S;
  r.extra = r.extra || [];
  r.extra.push({ node: taskOf(r) ? taskOf(r).node : '整改处理', op: S.identity, act: '申请延期', res: `延期至 ${plan}`, note, at: NOW_S });
  closeLayer(); render(); toast(`已延期至 ${plan}，并通知申请人与处理人`);
}

/* ---------- 撤回 / 删除 / 重新提交 / 评价 ---------- */
function applyWithdraw(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  r.status = 'WITHDRAWN'; r.due = null; r.updated = NOW_S;
  r.extra = r.extra || [];
  r.extra.push({ node: '需求提交', op: r.applicant, act: '撤回申请', res: '已撤回', note: '申请人主动撤回，申请终止流转', at: NOW_S });
  closeLayer(); render(); toast('申请已撤回');
}
function applyDelDraft(id) {
  const i = requests.findIndex(x => x.id === id);
  if (i >= 0) requests.splice(i, 1);
  closeLayer();
  S.screen = 'module'; S.tab = 'mine';
  render(); toast('草稿已删除');
}
function sheetResubmit(r) {
  openSheet('修改后重新提交', `<div class="sform">
      <div class="sfrow"><label>申请标题<i>*</i></label><div class="cf"><input type="text" id="mTitle" value="${esc(r.title)}" maxlength="40"/></div></div>
      <div class="sfrow"><label>需求描述<i>*</i></label><div class="cf"><textarea id="mNote" rows="4">${esc(r.desc)}</textarea></div></div>
      <div class="sfrow"><label>驳回意见</label><div class="cf"><div class="note red" style="line-height:1.6;text-align:left">${esc(r.notes.review || '—')}</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitResubmit" data-id="${r.id}">重新提交</button>`);
}
function submitResubmit(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const title = ($('#mTitle').value || '').trim(), desc = ($('#mNote').value || '').trim();
  if (!title || !desc) { toast('标题与描述不能为空'); return; }
  r.title = title; r.desc = desc;
  r.status = 'PENDING_REVIEW'; r.reviewerId = null;
  r.times = { submit: NOW_S }; r.notes = { submit: '按驳回意见修改后重新提交' };
  r.extra = r.extra || [];
  r.extra.push({ node: '需求提交', op: r.applicant, act: '重新提交', res: '已提交', note: '已按驳回意见修改', at: NOW_S });
  r.due = dueIn(48); r.updated = NOW_S;
  closeLayer(); render(); toast('已重新提交，等待初审');
}
function sheetRate(r) {
  S.rateStars = 5;
  openSheet('评价服务', `<div class="sform">
      <div class="sfrow"><label>服务评分</label><div class="cf">
        <div class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="on" data-act="star" data-val="${n}">★</button>`).join('')}</div>
      </div></div>
      <div class="sfrow"><label>评价内容</label><div class="cf"><textarea id="mNote" rows="3" placeholder="可填写服务体验与改进建议"></textarea></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitRate" data-id="${r.id}">提交评价</button>`);
}
function submitRate(id) {
  const r = requests.find(x => x.id === id); if (!r) return;
  const stars = S.rateStars || 5, note = ($('#mNote').value || '').trim();
  r.rating = { stars, comment: note };
  r.extra = r.extra || [];
  r.extra.push({ node: '服务评价', op: r.applicant, act: '评价服务', res: `${stars} 星`, note: note || '服务满意', at: NOW_S });
  r.updated = NOW_S;
  closeLayer(); render(); toast('评价已提交，感谢反馈');
}

/* ---------- 附件（抽屉内） ---------- */
function paintSheetFiles() {
  const box = $('#sheetFiles');
  if (!box) return;
  box.innerHTML = S.sheetFiles.map((x, i) => `<div class="file">
    ${ic('file')}<span>${esc(x.name)}</span><em>${x.size}</em>
    <button class="rm" data-act="rmSheetFile" data-i="${i}">${ic('x')}</button>
  </div>`).join('');
}

/* ---------- 知识库 ---------- */
function openSuggestSheet(id) {
  const k = knowledge.find(x => x.id === id);
  openSheet('反馈建议', `<div class="sform">
      <div class="sfrow"><label>反馈内容</label><div class="cf"><textarea id="mNote" rows="4" placeholder="指出内容不准确、步骤缺失或需要补充的说明"></textarea></div></div>
      <div class="sfrow"><label>处理人</label><div class="cf"><div class="note">知识管理员 马庆海</div></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitSuggest" data-id="${id}">提交反馈</button>`);
}
function submitSuggest(id) {
  const note = ($('#mNote').value || '').trim();
  if (!note) { toast('请填写反馈内容'); return; }
  closeLayer(); toast('反馈已提交，知识管理员将跟进处理');
}
function openPublishSheet() {
  openSheet('发布知识', `<div class="sform">
      <div class="sfrow"><label>标题<i>*</i></label><div class="cf"><input type="text" id="mTitle" placeholder="例如：移动端附件预览失败的处理"/></div></div>
      <div class="sfrow"><label>分类<i>*</i></label><div class="cf"><select id="mCat">${KCATS.map(c => `<option>${c.name}</option>`).join('')}</select></div></div>
      <div class="sfrow"><label>适用系统</label><div class="cf"><select id="mSystem">${SYSTEMS.map(s => `<option>${s}</option>`).join('')}</select></div></div>
      <div class="sfrow"><label>标签</label><div class="cf"><input type="text" id="mTags" placeholder="多个标签用逗号分隔"/></div></div>
      <div class="sfrow"><label>正文内容<i>*</i></label><div class="cf"><textarea id="mNote" rows="4" placeholder="问题现象、原因说明与处理结论"></textarea></div></div>
      <div class="sfrow"><label>操作步骤</label><div class="cf"><textarea id="mSteps" rows="3" placeholder="每行一个步骤"></textarea></div></div>
    </div>`, `<button class="btn" data-act="closeLayer">取消</button><button class="btn btn-primary" data-act="submitPublish">发布</button>`);
}
function submitPublish() {
  const title = ($('#mTitle').value || '').trim();
  const content = ($('#mNote').value || '').trim();
  if (!title || !content) { toast('请填写标题与正文内容'); return; }
  const steps = ($('#mSteps').value || '').split('\n').map(s => s.trim()).filter(Boolean);
  const tags = ($('#mTags').value || '').split(/[,，\s]+/).filter(Boolean);
  knowledge.unshift({
    id: newId('k'), title, cat: $('#mCat').value, system: $('#mSystem').value,
    tags: tags.length ? tags : ['新建知识'], views: 0, helpful: 0, updated: NOW_S,
    publisher: S.identity, summary: content.slice(0, 50),
    body: [content], steps: steps.length ? steps : ['暂无步骤说明'], files: [],
  });
  S.kb.cat = ''; S.kb.q = '';
  closeLayer(); S.tab = 'kb'; S.screen = 'module'; render();
  toast('知识已发布，普通用户可搜索浏览');
}

/* ---------- 知识卡编辑 / 删除 / 导出 ---------- */
let kbDraft = null;
function collectKbDraft() {
  if (!kbDraft) return;
  document.querySelectorAll('[data-kbf]').forEach(el => { kbDraft[el.dataset.kbf] = el.value; });
}
function openKbSaveSheet() {
  openSheet('保存 / 发布', `
    <p class="tip" style="margin:0 0 10px">保存草稿：保存为草稿，仅知识管理员可见，可稍后继续编辑。</p>
    <p class="tip" style="margin:0">确认发布：发布知识卡，供全员在知识库中查阅复用。</p>`,
    `<button class="btn" data-act="kbSaveDraft">保存草稿</button><button class="btn btn-primary" data-act="kbConfirmPublish">确认发布</button>`);
}
function applyKbDraft(k) {
  collectKbDraft();
  k.title = (kbDraft.title || '').trim() || k.title;
  k.cat = (kbDraft.cat || '').trim() || k.cat;
  k.system = (kbDraft.system || '').trim() || k.system;
  k.tags = String(kbDraft.tags || '').split(/[,，、]/).map(x => x.trim()).filter(Boolean);
  k.summary = (kbDraft.summary || '').trim();
  k.body = String(kbDraft.body || '').split('\n').map(x => x.trim()).filter(Boolean);
  k.steps = String(kbDraft.steps || '').split('\n').map(x => x.trim()).filter(Boolean);
  k.updated = NOW_S;
}
function saveKbDraft(publish) {
  while (layerStack.length) closeLayer();
  const k = knowledge.find(x => x.id === kbDraft.id);
  if (!k) return;
  collectKbDraft();
  if (!(kbDraft.title || '').trim()) { toast('请填写知识标题'); return; }
  applyKbDraft(k);
  k.status = publish ? 'published' : 'draft';
  k.publisher = S.identity;
  kbDraft = null;
  S.screen = 'kb'; S.kbOpen = k.id;
  render(); toast(publish ? '知识卡已发布' : '已保存草稿');
}
function publishKbNewVersion() {
  const k = knowledge.find(x => x.id === kbDraft.id);
  if (!k) return;
  collectKbDraft();
  if (!(kbDraft.title || '').trim()) { toast('请填写知识标题'); return; }
  applyKbDraft(k);
  k.status = 'published';
  k.publisher = S.identity;
  kbDraft = null;
  S.screen = 'kb'; S.kbOpen = k.id;
  render(); toast('新版本已发布');
}
function kbExportPdf(k) {
  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${esc(k.title)}</title><style>body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;padding:32px;color:#1f2937;line-height:1.7}h1{font-size:20px;margin:0 0 8px}.meta{font-size:12px;color:#6b7280;margin-bottom:18px}h2{font-size:14px;margin:16px 0 6px}p{font-size:12.5px;margin:0 0 6px;white-space:pre-wrap}.summary{font-size:12.5px;color:#4b5563;margin-bottom:12px;white-space:pre-wrap}.src{margin-top:22px;font-size:11px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:10px}</style></head><body><h1>${esc(k.title)}</h1><div class="meta">${esc(k.cat)} · ${esc(k.system)} · ${KB_LABEL[kbStatusOf(k)]} · ${esc(nameOf(k.publisher))} 发布 · ${esc(k.updated)} 更新</div>${k.summary ? `<div class="summary">${esc(k.summary)}</div>` : ''}<h2>正文内容</h2>${(k.body || []).map(p => `<p>${esc(p)}</p>`).join('')}<h2>操作步骤</h2>${(k.steps || []).map((s, i) => `<p>${i + 1}. ${esc(s)}</p>`).join('')}<div class="src">信息化服务系统 · 知识库</div></body></html>`;
  const w = window.open('', '_blank');
  if (!w) { toast('请允许弹出窗口后重试'); return; }
  w.document.write(html); w.document.close(); w.focus();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 300);
  toast('已生成 PDF 导出窗口，请选择「另存为 PDF」');
}

/* ---------- 初始化 ---------- */
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLayer(); });
render();
