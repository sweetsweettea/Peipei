/* ============ 视图 C：统一申请详情（多角色复用） ============ */

const NODES = [['submit', '需求提交'], ['review', '需求审核'], ['assign', '分类并接单'], ['rectify', '整改处理'], ['verify', '复测验证'], ['close', '关闭归档']];
const CURKEY = { PENDING_REVIEW: 'review', PENDING_ASSIGN: 'assign', BIZ_ASSIGN: 'bizassign', BIZ_ACCEPT: 'bizaccept', RESEARCH: 'research', BIZ_REVIEW: 'rdreview', PENDING_RD: 'rdreview', RD_ASSIGN: 'devplan', DEVELOPING: 'dev', IN_PROGRESS: 'rectify', REWORK: 'rectify', PENDING_VERIFY: 'verify' };
const nodesOf = r => {
  if (r.system === '其他') {
    return r.devMode === '外部开发'
      ? [['submit', '需求提交'], ['review', '初审'], ['bizassign', '业务负责人分配'], ['bizaccept', '确认接单'], ['devplan', '外部开发登记'], ['rdreview', '需求评审'], ['dev', '开发实施'], ['verify', '测试'], ['close', '关闭归档']]
      : [['submit', '需求提交'], ['review', '初审'], ['bizassign', '业务负责人分配'], ['bizaccept', '确认接单'], ['research', '需求调研分析'], ['rdreview', '需求评审'], ['devplan', '开发安排'], ['dev', '开发实施'], ['verify', '测试'], ['close', '关闭归档']];
  }
  if (r.type === '需求') {
    return [['submit', '需求提交'], ['review', '初审'], ['assign', '分类并接单'], ['research', '需求调研分析'], ['rdreview', '需求评审'], ['devplan', '开发安排'], ['dev', '开发实施'], ['verify', '测试'], ['close', '关闭归档']];
  }
  const selfClosed = r.rectify && r.rectify.mode === '自行处理';
  return selfClosed
    ? [['submit', '需求提交'], ['review', '初审'], ['assign', '分类并接单'], ['rectify', '处理'], ['close', '关闭归档']]
    : [['submit', '需求提交'], ['review', '初审'], ['assign', '分类并接单'], ['rectify', '处理'], ['devplan', '开发安排'], ['dev', '开发实施'], ['verify', '测试'], ['close', '关闭归档']];
};

function nodeMeta(r, key) {
  const cur = CURKEY[r.status] || (r.status === 'DRAFT' ? 'submit' : null);
  const nodeName = nodesOf(r).find(n => n[0] === key)[1];
  const lg = logByNode(r, nodeName);
  if (cur === key) return { state: 'current', lg };
  if (lg) {
    if (lg.act.indexOf('驳回') >= 0 || lg.act.indexOf('不通过') >= 0) return { state: 'fail', lg };
    return { state: 'done', lg };
  }
  return { state: 'pending', lg: null };
}

function viewDetail() {
  const r = requests.find(x => x.id === S.detail);
  if (!r) return '<div class="screen"></div>';
  if (S.loading) return viewDetailSkeleton(r);
  const t = taskOf(r);
  const me = S.identity;
  const isHandler = !!(t && t.handler === me);
  const isApplicant = r.applicant === me;
  const d = dueInfo(r.due);
  const rated = !!(r.rating);

  /* 整改 / 复测 / 归档结果 */
  const resultCard = (r.rectify || r.times.verify || r.times.reject) ? `<section class="sect">
      <div class="sect-h"><b>处理结果</b><span>${r.status === 'COMPLETED' ? '已关闭归档' : '处理中'}</span></div>
      <div class="kv">
        ${r.rectify ? `<div style="grid-column:1/-1"><small>${r.rectify.mode === '自行处理' ? '原因分析' : r.rectify.mode === '开发交付' ? '交付说明' : '整改说明'}</small><b style="line-height:1.55">${esc(r.rectify.summary)}</b></div>` : ''}
        ${r.rectify && r.rectify.actual ? `<div style="grid-column:1/-1"><small>${r.rectify.mode === '自行处理' ? '处理结果' : r.rectify.mode === '开发交付' ? '交付状态' : '处理进度'}</small><b style="line-height:1.55">${esc(r.rectify.actual)}</b></div>` : ''}
        ${r.times.verify ? '<div><small>测试结论</small><b style="color:#12915f">通过</b></div>' : (r.times.reject ? '<div><small>测试结论</small><b style="color:#d93a3a">不通过，退回处理</b></div>' : '')}
        <div><small>${r.completedAt ? '归档时间' : '计划完成'}</small><b style="font-size:11.5px">${r.completedAt ? md(r.completedAt) : (r.due ? md(r.due) : '—')}</b></div>
      </div>
    </section>` : '';

  const showReadonly = !isHandler && !isApplicant;
  const devOwnerDisp = r.devOwnerName && r.status === 'DEVELOPING' && r.devMode !== '外部开发' ? esc(r.devOwnerName) : '';
  return `<div class="screen">
    <header class="appbar">
      <button class="icb" data-act="detailBack">${ic('back')}</button>
      <div class="ab-title"><b>申请详情</b><small>${r.no}</small></div>
      <button class="id-chip" data-act="identity">${avatar(S.identity)}<span>${P[S.identity].name}</span></button>
    </header>
    <div class="screen-body">
      <section class="card pad" style="margin-bottom:9px">
        <h2 class="dtitle">${esc(r.title)}</h2>
        <div class="detail-top" style="margin-top:6px">${statusTag(r.status)}${priTag(r.priority)}<span class="no-badge">${r.no}</span></div>
        <div class="dgrid">
          <div><small>当前状态</small><b>${ST[r.status].label}</b></div>
          <div><small>当前处理人</small><b>${devOwnerDisp || (t ? nameOf(t.handler) : (r.status === 'COMPLETED' ? '已归档' : '—'))}</b></div>
          <div><small>计划完成</small><b>${r.due ? md(r.due) : '—'}</b></div>
          <div><small>剩余时间</small><b class="${d ? (d.state === 'over' ? 'red' : d.state === 'soon' ? 'amber' : '') : ''}">${d ? d.label : '—'}</b></div>
        </div>
      </section>

      <div style="display:flex;flex-direction:column;gap:9px">
        <section class="sect">
          <div class="sect-h"><b>申请信息</b><span>申请人自动带出</span></div>
          <div class="kv">
            <div><small>申请人</small><b>${nameOf(r.applicant)} · ${esc(r.dept)}</b></div>
            <div><small>申请类型</small><b>${esc(r.type)}</b></div>
            <div><small>所属系统</small><b>${esc(r.system)}</b></div>
            <div><small>使用终端</small><b>${esc(r.terminal || '—')}</b></div>
            <div><small>提交时间</small><b style="font-size:11.5px">${md(r.created)}</b></div>
            <div><small>期望完成</small><b style="font-size:11.5px">${esc(r.expect || '—')}</b></div>
            <div><small>责任人</small><b>${devOwnerDisp || (t ? nameOf(t.handler) : (r.fixerId ? nameOf(r.fixerId) : '待分类'))}</b></div>
            <div><small>紧急程度</small><b>${priTag(r.priority)}</b></div>
          </div>
        </section>

        ${r.research ? `<section class="sect">
          <div class="sect-h"><b>需求调研</b><span>${r.times.rdreview ? (r.devMode ? '评审通过 · ' + r.devMode : '评审通过') : '调研结果'}</span></div>
          <div class="kv">
            <div style="grid-column:1/-1"><small>调研情况</small><b style="line-height:1.55">${esc(r.research.situation)}</b></div>
            <div style="grid-column:1/-1"><small>分析结论</small><b style="line-height:1.55">${esc(r.research.conclusion)}</b></div>
            <div style="grid-column:1/-1"><small>需求清单</small><b style="line-height:1.55">${esc(r.research.list).replace(/\n/g, '<br/>')}</b></div>
            ${r.research.files && r.research.files.length ? `<div style="grid-column:1/-1"><small>资料附件</small><div class="att">${r.research.files.map(x => `<span>${ic('clip')}${esc(x.name)}<em>${x.size}</em></span>`).join('')}</div></div>` : ''}
            ${r.notes && r.notes.rdreview ? `<div style="grid-column:1/-1"><small>评审意见</small><b style="line-height:1.55">${esc(r.notes.rdreview)}</b></div>` : ''}
          </div>
        </section>` : ''}

        <section class="sect">
          <div class="sect-h"><b>需求内容</b><span>${r.files.length ? r.files.length + ' 个附件' : '无附件'}</span></div>
          <div class="desc ${S.expanded ? '' : 'clamp'}">${esc(r.desc || '暂无需求描述')}</div>
          ${(r.desc || '').length > 62 ? `<button class="more-btn" data-act="toggleDesc">${S.expanded ? '收起' : '展开全部'}${ic('down')}</button>` : ''}
          ${r.files.length ? `<div class="att">${r.files.map(x => `<span>${ic('clip')}${esc(x.name)}<em>${x.size}</em></span>`).join('')}</div>` : ''}
        </section>

        <section class="sect">
          <div class="sect-h"><b>流程进度</b><span>需求提交 → 关闭归档</span></div>
          <div class="timeline">
            ${nodesOf(r).map(([key, label]) => {
              const m = nodeMeta(r, key);
              const tag = m.state === 'done' ? (key === 'submit' ? '已提交' : '已完成') : m.state === 'current' ? '处理中' : m.state === 'fail' ? '未通过' : '待开始';
              return `<div class="tl ${m.state}">
                <div class="tl-top"><b>${label}</b><span class="tl-tag">${tag}</span>${m.lg ? `<span class="faint" style="font-size:9.5px">${m.lg.opLabel || nameOf(m.lg.op)}</span>` : ''}<span class="tl-time">${m.lg ? md(m.lg.at) : ''}</span></div>
                ${m.lg ? '' : `<div class="tl-meta">${m.state === 'current' ? '等待处理' : '未开始'}</div>`}
                ${m.lg && m.lg.note ? `<div class="tl-note">${esc(m.lg.note)}</div>` : ''}
              </div>`;
            }).join('')}
          </div>
        </section>

        ${resultCard}

        <section class="sect">
          <div class="sect-h"><b>处理记录</b><span>${logsOf(r).length} 条</span></div>
          <div class="records">
            ${logsOf(r).slice().reverse().map(l => `<div class="rec">
              <span class="ravatar" style="background:${P[l.op] ? P[l.op].color : '#8b96a8'}">${(l.opLabel || nameOf(l.op)).slice(0, 1)}</span>
              <div class="rbody">
                <div class="rec-top"><b>${l.opLabel || nameOf(l.op)}</b><span>${esc(l.node)}</span><span class="faint" style="margin-left:auto">${md(l.at)}</span></div>
                <div class="rec-act">${esc(l.act)}${l.res ? `<em> · ${esc(l.res)}</em>` : ''}</div>
                ${l.note ? `<div class="rec-note">${esc(l.note)}</div>` : ''}
              </div>
            </div>`).join('')}
          </div>
        </section>

        ${showReadonly ? `<div class="readonly">${ic('eye')}<span>当前身份（${P[me].name} · ${P[me].roles.join('/')}）仅可查看该申请，操作按钮按任务处理人与权限动态展示。</span></div>` : ''}
        ${rated ? `<div class="readonly">${ic('star')}<span>已评价：${'★'.repeat(r.rating.stars)}${'☆'.repeat(5 - r.rating.stars)} ${esc(r.rating.comment || '')}</span></div>` : ''}
      </div>
    </div>
    ${detailBar(r, isHandler, isApplicant, rated)}
  </div>`;
}

function detailBar(r, isHandler, isApplicant, rated) {
  const b = [];
  const btn = (label, cls, doName, val) => `<button class="btn ${cls}" data-act="do" data-do="${doName}" data-id="${r.id}"${val ? ` data-val="${val}"` : ''}>${label}</button>`;
  if (isHandler) {
    if (r.status === 'PENDING_REVIEW') b.push(btn('驳回', 'btn-ghost', 'review', 'reject'), btn('初审通过', 'btn-primary', 'review', 'pass'));
    if (r.status === 'PENDING_ASSIGN') b.push(btn('分类并接单', 'btn-primary', 'assign'));
    if (r.status === 'BIZ_ASSIGN') b.push(btn('业务负责人分配', 'btn-primary', 'bizassign'));
    if (r.status === 'BIZ_ACCEPT') b.push(btn('拒绝退回', 'btn-ghost', 'bizaccept', 'reject'), btn('确认接单', 'btn-primary', 'bizaccept', 'accept'));
    if (r.status === 'RESEARCH') b.push(btn('提交需求评审', 'btn-primary', 'research'));
    if (r.status === 'BIZ_REVIEW') b.push(btn('需求评审', 'btn-primary', 'bizreview'));
    if (r.status === 'PENDING_RD') b.push(btn('需求评审', 'btn-primary', 'rdreview'));
    if (r.status === 'RD_ASSIGN') b.push(btn(r.devMode === '外部开发' ? '外部开发登记' : '开发安排', 'btn-primary', 'devplan'));
    if (r.status === 'DEVELOPING') {
      if (r.system === '其他' && r.devMode === '外部开发') b.push(btn('进度更新', 'btn-ghost', 'progress'), btn('整改交付', 'btn-primary', 'rectify'));
      else b.push(btn('申请延期', 'btn-ghost', 'delay'), btn('提交整改', 'btn-primary', 'rectify'));
    }
    if (r.status === 'IN_PROGRESS' || r.status === 'REWORK') b.push(btn('申请延期', 'btn-ghost', 'delay'), btn('提交整改', 'btn-primary', 'rectify'));
    if (r.status === 'PENDING_VERIFY') b.push(btn('测试不通过', 'btn-ghost', 'verify', 'fail'), btn('测试通过', 'btn-primary', 'verify', 'pass'));
  } else if (isApplicant) {
    if (r.status === 'DRAFT') b.push(btn('删除', 'btn-danger', 'delDraft'), btn('继续编辑', 'btn-primary', 'editDraft'));
    if (r.status === 'PENDING_REVIEW') b.push(btn('撤回申请', 'btn-ghost', 'withdraw'));
    if (r.status === 'REJECTED') b.push(btn('修改并重新提交', 'btn-primary', 'resubmit'));
    if (r.status === 'COMPLETED') b.push(rated ? '<button class="btn" disabled>已评价</button>' : btn('评价服务', 'btn-primary', 'rate'));
  }
  if (!b.length) return '';
  return `<div class="actionbar">${b.join('')}</div>`;
}

function viewDetailSkeleton(r) {
  return `<div class="screen">
    <header class="appbar">
      <button class="icb" data-act="detailBack">${ic('back')}</button>
      <div class="ab-title"><b>申请详情</b><small>${r.no}</small></div>
      <span style="width:32px"></span>
    </header>
    <div class="screen-body">
      <div class="sk-block">
        <div class="skeleton sk-head" style="width:72%"></div>
        <div class="skeleton sk-line" style="width:42%"></div>
        <div style="display:flex;gap:10px;margin-top:10px">
          <div class="skeleton" style="height:26px;flex:1"></div>
          <div class="skeleton" style="height:26px;flex:1"></div>
        </div>
      </div>
      <div class="skeleton sk-card"></div>
      <div class="sk-block">
        <div class="skeleton sk-line" style="width:56%"></div>
        <div class="skeleton sk-line" style="width:88%"></div>
        <div class="skeleton sk-line" style="width:76%"></div>
      </div>
      <div class="skeleton sk-card" style="height:150px"></div>
    </div>
  </div>`;
}
