/* ============ 工具、状态与通用组件 ============ */
/* iOS 聚焦输入框会强制放大页面，仅在该环境使用 16px 输入字号规避 */
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
  document.documentElement.classList.add('ios');
}
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = (n, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
const dt = s => new Date(String(s).replace(' ', 'T') + ':00+08:00');
const toStr = d => new Date(d.getTime() + 8 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const dueIn = h => toStr(new Date(NOW.getTime() + h * 3600000));
const hoursTo = s => Math.round((dt(s) - NOW) / 3600000);
const md = s => s.slice(5, 16).replace('-', '/');
const mdDay = s => s.slice(5, 10).replace('-', '/');
const nameOf = id => (P[id] ? P[id].name : '系统自动');
const can = role => (P[S.identity].roles || []).includes(role);
const KB_LABEL = { published: '已发布', reviewing: '审核中', draft: '草稿' };
const kbStatusOf = k => k.status || 'published';
const cnDate = v => {
  if (!v) return '';
  const [y, m, d] = String(v).split('-');
  return `${y}年${Number(m)}月${Number(d)}日`;
};
/* 日期选择：外层显示右对齐文本，原生选择器覆盖整行 */
const dateBox = (id, val, extra = '') => `<div class="datebox">
  <span class="dtext ${val ? '' : 'ph'}">${val ? cnDate(val) : '请选择'}</span>${ic('chev', 'dchev')}
  <input type="date" id="${id}" value="${val || ''}" ${extra}/></div>`;

/* 全局界面状态（保留各入口的搜索与筛选状态） */
const S = {
  screen: 'center',
  tab: 'new',
  identity: 'zhangwei',
  detail: null,
  kbOpen: null,
  result: null,
  new: { type: '', rtype: '', terminal: '', title: '', system: '', priority: '一般', expect: '', desc: '', files: [], err: {} },
  editing: null,
  expanded: false,
  todo: { q: '', quick: null, type: '', pri: '', over: false, range: '' },
  mine: { q: '', stat: '' },
  kb: { q: '', cat: '', status: '' },
  kbFb: {},
  kbFav: {},
  seg: { review: 'pass', verify: 'pass', rdreview: 'pass', devassign: '内部开发' },
  scroll: {},
  viewKey: '',
  loading: false,
};

/* ---------- 状态与派生 ---------- */
const statusTag = st => {
  const m = ST[st] || { label: st, tone: 'gray' };
  return `<span class="tag t-${m.tone}">${m.label}</span>`;
};
const priTag = p => `<span class="pri ${PRI[p] ? PRI[p].cls : 'p3'}">${p}</span>`;
const priCls = p => (PRI[p] ? PRI[p].cls : 'p3');

function dueInfo(due) {
  if (!due) return null;
  const h = hoursTo(due);
  if (h < 0) return { state: 'over', label: `已超期 ${Math.abs(h)}h` };
  if (h <= 36) return { state: 'soon', label: `剩余 ${h}h` };
  return { state: 'ok', label: `剩余 ${Math.ceil(h / 24)}天` };
}

/* 当前节点任务：返回 { node, name, handler, cat } */
const factoryOf = r => FACTORY_OF[r.applicant] || '新沙';
const factoryOwnerOf = r => FCFG[factoryOf(r)] || 'linhao';
function taskOf(r) {
  switch (r.status) {
    case 'PENDING_REVIEW':
      return { node: '初审', name: '完成申请初审', handler: factoryOwnerOf(r), cat: 'PENDING_REVIEW' };
    case 'PENDING_ASSIGN':
      return { node: '分类并接单', name: '确定申请类型并接单启动处理', handler: r.dispatcherId || 'maqinghai', cat: 'PENDING_ASSIGN' };
    case 'BIZ_ASSIGN':
      return { node: '业务负责人分配', name: '指定业务负责人与开发方式', handler: r.dispatcherId || REVIEWER_ID, cat: 'BIZ_ASSIGN' };
    case 'BIZ_ACCEPT':
      return { node: '确认接单', name: '确认接单或拒绝退回', handler: r.bizOwnerId || SYS_OWNER, cat: 'BIZ_ACCEPT' };
    case 'BIZ_REVIEW':
      return { node: '需求评审', name: '评审调研内容并确认开发安排', handler: r.rdReviewerId || REVIEWER_ID, cat: 'BIZ_REVIEW' };
    case 'RESEARCH':
      return { node: '需求调研分析', name: '完成调研分析并提交需求评审', handler: r.fixerId, cat: 'RESEARCH' };
    case 'PENDING_RD':
      return { node: '需求评审', name: '评审需求并分配开发方式', handler: r.rdReviewerId || REVIEWER_ID, cat: 'PENDING_RD' };
    case 'RD_ASSIGN':
      return r.devMode === '外部开发'
        ? { node: '外部开发登记', name: '登记外部开发责任人与预计完成时间', handler: r.fixerId, cat: 'RD_ASSIGN' }
        : { node: '开发安排', name: '填写预计完成时间与开发说明', handler: r.fixerId, cat: 'RD_ASSIGN' };
    case 'DEVELOPING':
      return { node: '开发实施', name: r.devMode === '外部开发' ? '同步外部开发进度并提交交付说明' : '同步开发进度并提交交付说明', handler: r.fixerId, cat: 'DEVELOPING' };
    case 'IN_PROGRESS':
      return { node: r.type === '需求' ? '开发处理' : '处理', name: r.type === '需求' ? '完成开发并提交结果' : '处理申请并提交整改', handler: r.fixerId, cat: 'IN_PROGRESS' };
    case 'REWORK':
      return { node: '处理', name: '按测试意见重新处理', handler: r.fixerId, cat: 'IN_PROGRESS' };
    case 'PENDING_VERIFY':
      return { node: '测试', name: '测试验证并关闭', handler: r.verifierId || SYS_OWNER, cat: 'PENDING_VERIFY' };
    default:
      return null;
  }
}
const todoOf = id => requests.filter(r => { const t = taskOf(r); return t && t.handler === id; });

function dueBucket(r) {
  const d = dueInfo(r.due);
  return d ? d.state : 'ok';
}
function sortTodo(a, b) {
  const w = { over: 0, soon: 1, ok: 2 };
  const wa = w[dueBucket(a)], wb = w[dueBucket(b)];
  if (wa !== wb) return wa - wb;
  const pa = PRI[a.priority].rank, pb = PRI[b.priority].rank;
  if (pa !== pb) return pa - pb;
  return dt(a.created) - dt(b.created);
}

/* 流程记录（由各节点处理时间派生，新增操作即时追加 extra） */
function logsOf(r) {
  const L = [], t = r.times || {}, n = r.notes || {};
  if (t.submit) L.push({ node: '需求提交', op: r.applicant, act: '提交申请', res: '已提交', note: n.submit || '需求已提交', at: t.submit });
  if (t.review) {
    const bad = r.status === 'REJECTED';
    L.push({ node: '初审', op: r.reviewerId || factoryOwnerOf(r), act: bad ? '审核驳回' : '审核通过', res: bad ? '驳回' : '通过', note: n.review || '', at: t.review });
  }
  if (t.assign) L.push({ node: '分类并接单', op: r.assignBy || r.dispatcherId || 'maqinghai', act: '分类并接单', res: r.assignRes || `${r.type || ''} · ${nameOf(r.fixerId)}`, note: n.assign || '', at: t.assign });
  if (t.bizassign) L.push({ node: '业务负责人分配', op: r.dispatcherId || REVIEWER_ID, act: '分配业务负责人', res: `${nameOf(r.bizOwnerId)} · ${r.devMode || ''}`, note: n.bizassign || '', at: t.bizassign });
  if (t.bizaccept) {
    const bad = (n.bizaccept || '').indexOf('拒绝') === 0;
    L.push({ node: '确认接单', op: r.bizOwnerId, act: bad ? '拒绝退回' : '确认接单', res: bad ? '退回重新分配' : '已接单', note: n.bizaccept || '', at: t.bizaccept });
  }
  if (t.research) L.push({ node: '需求调研分析', op: (r.research && r.research.by) || r.fixerId, act: '提交需求评审', res: '待评审', note: n.research || '', at: t.research });
  if (t.rdreview) {
    const bad = (n.rdreview || '').indexOf('驳回') === 0;
    L.push({ node: '需求评审', op: r.rdReviewerId || REVIEWER_ID, act: bad ? '评审驳回' : '评审通过', res: r.devMode || (bad ? '退回调研' : '通过'), note: n.rdreview || '', at: t.rdreview });
  }
  if (t.devplan) {
    const inner = r.devMode === '内部开发';
    L.push({ node: r.devMode === '外部开发' ? '外部开发登记' : '开发安排', op: (r.devPlan && r.devPlan.by) || (inner ? (r.devAssignee || r.fixerId) : (r.ownerFixer || r.fixerId)), act: inner ? '提交开发安排' : '登记外部开发', res: r.devMode || '', note: n.devplan || '', at: t.devplan });
  }
  if (t.dev) {
    const inner = r.devMode === '内部开发';
    L.push({ node: '开发实施', op: r.deliverBy || (inner ? (r.devAssignee || r.fixerId) : (r.ownerFixer || r.fixerId)), opLabel: inner ? (r.devOwnerName || '') : '', act: '提交交付', res: '开发完成', note: n.dev || '', at: t.dev });
  }
  if (t.rectify) L.push({ node: r.type === '需求' ? '开发处理' : (t.assign ? '整改处理' : '处理'), op: r.fixerId, act: '提交整改', res: '待复测', note: r.rectify ? r.rectify.summary : (n.rectify || ''), at: t.rectify });
  if (t.reject) L.push({ node: '测试', op: r.verifierId || SYS_OWNER, act: '复测不通过', res: '退回整改', note: n.reject || '', at: t.reject });
  if (t.verify) L.push({ node: '测试', op: r.verifierId || SYS_OWNER, act: '复测通过', res: '通过', note: n.verify || '', at: t.verify });
  if (t.close) L.push({ node: '关闭归档', op: 'system', act: '关闭归档', res: '已完成', note: '复测通过后自动归档', at: t.close });
  (r.extra || []).forEach(x => L.push(x));
  return L.sort((a, b) => dt(a.at) - dt(b.at));
}
const logByNode = (r, node) => logsOf(r).filter(l => l.node === node).pop();

/* ---------- 渲染入口 ---------- */
function render() {
  const old = $('.screen-body');
  if (old && S.viewKey) S.scroll[S.viewKey] = old.scrollTop;
  let html = '';
  if (S.screen === 'center') { S.viewKey = 'center'; html = viewCenter(); }
  else if (S.screen === 'module') { S.viewKey = 'tab:' + S.tab; html = viewModule(); }
  else if (S.screen === 'detail') { S.viewKey = 'detail:' + S.detail; html = viewDetail(); }
  else if (S.screen === 'kb') { S.viewKey = 'kb:' + S.kbOpen; html = viewKbDetail(); }
  else if (S.screen === 'kbEdit') { S.viewKey = 'kbEdit'; html = viewKbEdit(); }
  else if (S.screen === 'result') { S.viewKey = 'result'; html = viewResult(); }
  $('#app').innerHTML = html;
  const nb = $('.screen-body');
  if (nb && S.scroll[S.viewKey]) nb.scrollTop = S.scroll[S.viewKey];
}

/* 列表局部刷新，避免搜索框失焦 */
function paint(sel, html) { const el = $(sel); if (el) el.innerHTML = html; }

/* ---------- 遮罩层（支持两层叠加，选择弹窗盖在原弹窗之上） ---------- */
const layerStack = [];
function openLayer(html) {
  const id = layerStack.length ? '#layer2' : '#layer';
  const l = $(id);
  if (!l) return;
  l.innerHTML = html;
  l.classList.add('show');
  if (!layerStack.includes(id)) layerStack.push(id);
  document.body.classList.add('lock');
}
function closeLayer() {
  const id = layerStack.pop();
  if (!id) return;
  const l = $(id);
  if (l) { l.innerHTML = ''; l.classList.remove('show'); }
  if (!layerStack.length) document.body.classList.remove('lock');
}
function openSheet(title, body, footer) {
  openLayer(`<div class="scrim" data-act="closeLayer"></div>
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-h"><h3>${esc(title)}</h3><button class="close" data-act="closeLayer">${ic('x')}</button></div>
      <div class="sheet-b">${body}</div>
      <div class="sheet-f">${footer}</div>
    </div>`);
}
function openDialog({ title, text, okLabel = '确认', okAct = 'noop', okDo = '', id = '', danger = false }) {
  openLayer(`<div class="scrim" data-act="closeLayer"></div>
    <div class="dlg">
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      <div class="dlg-f">
        <button class="btn" data-act="closeLayer">取消</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="${okAct}" data-do="${okDo}" data-id="${id}">${esc(okLabel)}</button>
      </div>
    </div>`);
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* 头像 */
const avatar = (id, cls = 'avatar') => {
  const p = P[id];
  if (!p) return `<span class="${cls}" style="background:#8b96a8">${id === 'system' ? '系' : '—'}</span>`;
  return `<span class="${cls}" style="background:linear-gradient(140deg,${p.color}bb,${p.color})">${p.name.slice(0, 1)}</span>`;
};
