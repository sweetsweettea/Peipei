/* ============ 视图 C：统一申请详情（多角色复用） ============ */

const NODES = [['submit', '需求提交'], ['review', '需求审核'], ['assign', '责任分派'], ['accept', '接单确认'], ['rectify', '整改处理'], ['verify', '复测验证'], ['close', '关闭归档']];
const CURKEY = { PENDING_REVIEW: 'review', PENDING_ASSIGN: 'assign', PENDING_ACCEPT: 'accept', IN_PROGRESS: 'rectify', REWORK: 'rectify', PENDING_VERIFY: 'verify' };
const FOCUS = {
  PENDING_REVIEW: { need: '确认需求是否合理、是否具备实施条件', req: '驳回必须填写原因；通过后自动生成责任分派任务', next: '责任分派' },
  PENDING_ASSIGN: { need: '指定责任部门、整改负责人与计划完成时间', req: '必须明确负责人与计划完成时间', next: '待接单' },
  PENDING_ACCEPT: { need: '确认接单并启动整改', req: '按计划完成时间推进，逾期将进入超期预警', next: '整改处理' },
  IN_PROGRESS: { need: '完成整改并提交整改结果', req: '需填写整改内容与实际完成情况，可上传附件', next: '复测验证' },
  REWORK: { need: '按复测意见重新整改后再次提交', req: '需针对不通过原因逐项说明并补充附件', next: '复测验证' },
  PENDING_VERIFY: { need: '验证整改结果是否符合需求', req: '不通过必须填写原因，并退回整改', next: '关闭归档' },
};
const DO_LABEL = { PENDING_REVIEW: '审核需求', PENDING_ASSIGN: '责任分派', PENDING_ACCEPT: '确认接单', IN_PROGRESS: '提交整改', REWORK: '提交整改', PENDING_VERIFY: '复测验证' };

function nodeMeta(r, key) {
  const cur = CURKEY[r.status] || (r.status === 'DRAFT' ? 'submit' : null);
  const nodeName = NODES.find(n => n[0] === key)[1];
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
  const doKey = r.status === 'REWORK' ? 'PENDING_VERIFY' : r.status;
  const f = FOCUS[r.status];
  const owner = t ? t.handler : (r.status === 'COMPLETED' ? null : (r.fixerId || null));
  const last = logsOf(r).slice(-1)[0];
  const rated = !!(r.rating);

  /* 整改 / 复测 / 归档结果 */
  const resultCard = (r.rectify || r.times.verify || r.times.reject) ? `<section class="sect">
      <div class="sect-h"><b>处理结果</b><span>${r.status === 'COMPLETED' ? '已关闭归档' : '处理中'}</span></div>
      <div class="kv">
        ${r.rectify ? `<div style="grid-column:1/-1"><small>整改内容</small><b style="line-height:1.55">${esc(r.rectify.summary)}</b></div>` : ''}
        ${r.rectify && r.rectify.actual ? `<div style="grid-column:1/-1"><small>实际完成情况</small><b style="line-height:1.55">${esc(r.rectify.actual)}</b></div>` : ''}
        ${r.times.verify ? '<div><small>复测结论</small><b style="color:#12915f">通过</b></div>' : (r.times.reject ? '<div><small>复测结论</small><b style="color:#d93a3a">不通过，退回整改</b></div>' : '')}
        <div><small>${r.completedAt ? '归档时间' : '计划完成'}</small><b style="font-size:11.5px">${r.completedAt ? md(r.completedAt) : (r.due ? md(r.due) : '—')}</b></div>
      </div>
    </section>` : '';

  /* 处理重点 / 当前进度 */
  let focus = '';
  if (isHandler && f) {
    focus = `<section class="focus">
      <div class="focus-h">${ic('flow')}<b>处理重点</b><em>${t.node}</em></div>
      <div class="frow2"><small>当前节点</small><p>${t.node} · ${nameOf(t.handler)}</p></div>
      <div class="frow2"><small>需要完成</small><p>${f.need}</p></div>
      <div class="frow2"><small>处理要求</small><p>${f.req}</p></div>
      <div class="frow2"><small>下一步</small><p>${f.next}</p></div>
      <button class="btn btn-primary btn-block" data-act="do" data-do="${actDo(r.status)}" data-id="${r.id}">${DO_LABEL[r.status] || '立即处理'}</button>
    </section>`;
  } else {
    const recent = last ? `${last.act}${last.res ? ' · ' + last.res : ''}` : '暂无处理记录';
    focus = `<section class="focus">
      <div class="focus-h">${ic('clock')}<b>${isApplicant ? '申请进度' : '当前进展'}</b><em>${ST[r.status].label}</em></div>
      <div class="frow2"><small>当前环节</small><p>${t ? t.node : ST[r.status].label}</p></div>
      <div class="frow2"><small>当前处理人</small><p>${owner ? `${nameOf(owner)} · ${P[owner] ? P[owner].dept : ''}` : '—'}</p></div>
      <div class="frow2"><small>计划完成</small><p>${r.due ? `${r.due}${d ? `（${d.label}）` : ''}` : '—'}</p></div>
      <div class="frow2"><small>最近进展</small><p>${esc(recent)}</p></div>
      ${d && d.state === 'over' ? `<div class="frow2"><small></small><p class="red" style="font-size:11px">${ic('alert')} 当前任务已超期，可联系处理人跟进</p></div>` : ''}
      ${r.status === 'REJECTED' ? `<div class="frow2"><small>驳回原因</small><p class="red">${esc(r.notes.review || '')}</p></div>` : ''}
    </section>`;
  }

  const showReadonly = !isHandler && !isApplicant;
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
          <div><small>当前处理人</small><b>${t ? nameOf(t.handler) : (r.status === 'COMPLETED' ? '已归档' : '—')}</b></div>
          <div><small>计划完成</small><b>${r.due ? md(r.due) : '—'}</b></div>
          <div><small>剩余时间</small><b class="${d ? (d.state === 'over' ? 'red' : d.state === 'soon' ? 'amber' : '') : ''}">${d ? d.label : '—'}</b></div>
        </div>
      </section>

      <div style="display:flex;flex-direction:column;gap:9px">
        ${focus}

        <section class="sect">
          <div class="sect-h"><b>申请信息</b><span>申请人自动带出</span></div>
          <div class="kv">
            <div><small>申请人</small><b>${nameOf(r.applicant)} · ${esc(r.dept)}</b></div>
            <div><small>申请类型</small><b>${esc(r.type)}</b></div>
            <div><small>所属系统</small><b>${esc(r.system)}</b></div>
            <div><small>紧急程度</small><b>${priTag(r.priority)}</b></div>
            <div><small>提交时间</small><b style="font-size:11.5px">${md(r.created)}</b></div>
            <div><small>期望完成</small><b style="font-size:11.5px">${esc(r.expect || '—')}</b></div>
            <div><small>责任部门</small><b>${esc(r.assignDept || '待分派')}</b></div>
            <div><small>联系方式</small><b>138****6621</b></div>
          </div>
        </section>

        <section class="sect">
          <div class="sect-h"><b>需求内容</b><span>${r.files.length ? r.files.length + ' 个附件' : '无附件'}</span></div>
          <div class="desc ${S.expanded ? '' : 'clamp'}">${esc(r.desc || '暂无需求描述')}</div>
          ${(r.desc || '').length > 62 ? `<button class="more-btn" data-act="toggleDesc">${S.expanded ? '收起' : '展开全部'}${ic('down')}</button>` : ''}
          ${r.files.length ? `<div class="att">${r.files.map(x => `<span>${ic('clip')}${esc(x.name)}<em>${x.size}</em></span>`).join('')}</div>` : ''}
        </section>

        <section class="sect">
          <div class="sect-h"><b>流程进度</b><span>需求提交 → 关闭归档</span></div>
          <div class="timeline">
            ${NODES.map(([key, label]) => {
              const m = nodeMeta(r, key);
              const tag = m.state === 'done' ? (key === 'submit' ? '已提交' : '已完成') : m.state === 'current' ? '处理中' : m.state === 'fail' ? '未通过' : '待开始';
              return `<div class="tl ${m.state}">
                <div class="tl-top"><b>${label}</b><span class="tl-tag">${tag}</span>${m.lg ? `<span class="faint" style="font-size:9.5px">${nameOf(m.lg.op)}</span>` : ''}</div>
                <div class="tl-meta">${m.lg ? md(m.lg.at) : (m.state === 'current' ? '等待处理' : '未开始')}</div>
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
              <span class="ravatar" style="background:${P[l.op] ? P[l.op].color : '#8b96a8'}">${nameOf(l.op).slice(0, 1)}</span>
              <div class="rbody">
                <div class="rec-top"><b>${nameOf(l.op)}</b><span>${esc(l.node)}</span><span class="faint" style="margin-left:auto">${md(l.at)}</span></div>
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

function actDo(status) {
  return {
    PENDING_REVIEW: 'review', PENDING_ASSIGN: 'assign', PENDING_ACCEPT: 'accept',
    IN_PROGRESS: 'rectify', REWORK: 'rectify', PENDING_VERIFY: 'verify',
  }[status] || '';
}

function detailBar(r, isHandler, isApplicant, rated) {
  const b = [];
  const btn = (label, cls, doName, val) => `<button class="btn ${cls}" data-act="do" data-do="${doName}" data-id="${r.id}"${val ? ` data-val="${val}"` : ''}>${label}</button>`;
  if (isHandler) {
    if (r.status === 'PENDING_REVIEW') b.push(btn('驳回', 'btn-ghost', 'review', 'reject'), btn('审核通过', 'btn-primary', 'review', 'pass'));
    if (r.status === 'PENDING_ASSIGN') b.push(btn('责任分派', 'btn-primary', 'assign'));
    if (r.status === 'PENDING_ACCEPT') b.push(btn('确认接单', 'btn-primary', 'accept'));
    if (r.status === 'IN_PROGRESS' || r.status === 'REWORK') b.push(btn('申请延期', 'btn-ghost', 'delay'), btn('提交整改', 'btn-primary', 'rectify'));
    if (r.status === 'PENDING_VERIFY') b.push(btn('复测不通过', 'btn-ghost', 'verify', 'fail'), btn('复测通过', 'btn-primary', 'verify', 'pass'));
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
