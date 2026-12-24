/* ============ 视图 B：待我处理 / 我的申请 / 知识库 ============ */

/* ---------- 待我处理 ---------- */
const TODO_CATS = [['ALL', '全部'], ['PENDING_REVIEW', '待审核'], ['PENDING_ASSIGN', '待分派'], ['PENDING_ACCEPT', '待接单'], ['IN_PROGRESS', '待整改'], ['PENDING_VERIFY', '待复测']];

function todoFiltered() {
  let L = todoOf(S.identity).slice();
  const q = (S.todo.q || '').trim().toLowerCase();
  if (q) L = L.filter(r => [r.title, r.no, P[r.applicant].name, r.dept, r.system].join(' ').toLowerCase().includes(q));
  if (S.todo.cat !== 'ALL') L = L.filter(r => taskOf(r).cat === S.todo.cat);
  if (S.todo.quick === 'over') L = L.filter(r => dueBucket(r) === 'over');
  if (S.todo.quick === 'soon') L = L.filter(r => dueBucket(r) === 'soon');
  if (S.todo.type) L = L.filter(r => r.type === S.todo.type);
  if (S.todo.pri) L = L.filter(r => r.priority === S.todo.pri);
  if (S.todo.range === '7') L = L.filter(r => dt(r.created) >= new Date(NOW.getTime() - 7 * 864e5));
  if (S.todo.range === '30') L = L.filter(r => dt(r.created) >= new Date(NOW.getTime() - 30 * 864e5));
  if (S.todo.over) L = L.filter(r => dueBucket(r) === 'over');
  return L.sort(sortTodo);
}

function viewTodo() {
  const base = todoOf(S.identity);
  const over = base.filter(r => dueBucket(r) === 'over').length;
  const soon = base.filter(r => dueBucket(r) === 'soon').length;
  const flt = S.todo.type || S.todo.pri || S.todo.range || S.todo.over;
  return `<div class="stats3">
      <button class="stat ${S.todo.quick === 'todo' ? 'on' : ''}" data-act="quick" data-val="todo"><b>${base.length}</b><span>待处理</span></button>
      <button class="stat ${S.todo.quick === 'soon' ? 'on amber-on' : ''}" data-act="quick" data-val="soon"><b class="amber">${soon}</b><span>即将超期</span></button>
      <button class="stat ${S.todo.quick === 'over' ? 'on red-on' : ''}" data-act="quick" data-val="over"><b class="red">${over}</b><span>已超期</span></button>
    </div>
    <div class="chips" style="margin-bottom:2px">
      ${TODO_CATS.map(([k, l]) => {
        const n = k === 'ALL' ? base.length : base.filter(r => taskOf(r).cat === k).length;
        return `<button class="chip ${S.todo.cat === k ? 'on' : ''}" data-act="cat" data-val="${k}" ${n ? '' : 'style="opacity:.55"'}>${l}<i>${n}</i></button>`;
      }).join('')}
    </div>
    <div class="toolbar">
      <div class="search">${ic('search')}<input data-search="todo" value="${esc(S.todo.q)}" placeholder="搜标题 / 编号 / 申请人 / 部门"/></div>
      <button class="filter-btn ${flt ? 'on' : ''}" data-act="filter">${ic('filter')}${flt ? '<i class="filter-dot"></i>' : ''}</button>
    </div>
    ${flt ? `<div class="filter-sum">
      ${S.todo.type ? `<span class="fsum">${esc(S.todo.type)}</span>` : ''}
      ${S.todo.pri ? `<span class="fsum">${esc(S.todo.pri)}</span>` : ''}
      ${S.todo.range ? `<span class="fsum">近${S.todo.range}天</span>` : ''}
      ${S.todo.over ? '<span class="fsum">仅看超期</span>' : ''}
      <button class="fsum" data-act="clearFilter" style="background:#f2f5fa;color:#727c8f">清除</button>
    </div>` : ''}
    <div class="tasks" id="todoList">${todoListHtml()}</div>`;
}

function todoListHtml() {
  const L = todoFiltered();
  const base = todoOf(S.identity);
  if (!L.length) {
    if (!base.length) {
      return `<div class="empty"><div class="eic">${ic('inbox')}</div><b>当前暂无需要处理的任务</b>
        <p>待办按当前身份的任务权限展示，可切换演示身份查看不同角色待办</p>
        <button class="btn btn-soft btn-sm" data-act="identity">切换身份查看</button></div>`;
    }
    return `<div class="empty"><div class="eic">${ic('search')}</div><b>未找到符合条件的任务</b>
      <p>可调整分类、关键词或筛选条件后重试</p>
      <button class="btn btn-soft btn-sm" data-act="clearFilter">清除筛选</button></div>`;
  }
  return L.map(taskCard).join('');
}

function taskCard(r) {
  const t = taskOf(r);
  const d = dueInfo(r.due);
  return `<article class="task ${priCls(r.priority)}" data-act="open" data-id="${r.id}">
    <div class="task-top"><h3>${esc(r.title)}</h3>${statusTag(r.status)}</div>
    <div class="task-meta"><span class="no">${r.no}</span><i>·</i><span>${nameOf(r.applicant)}</span><i>·</i><span>${esc(r.dept)}</span></div>
    <div class="task-node">
      <span class="node-pill">${ic('flow')}${t.node}</span>
      ${priTag(r.priority)}
      ${d ? `<span class="due ${d.state === 'over' ? 'over' : d.state === 'soon' ? 'soon' : ''}">${ic('clock')}${d.label}</span>` : ''}
    </div>
    <div class="task-foot">
      <span class="next">当前任务：<b>${t.name}</b></span>
      <button class="btn btn-primary btn-sm" data-act="open" data-id="${r.id}">立即处理</button>
    </div>
  </article>`;
}

/* ---------- 我的申请 ---------- */
const MINE_CHIPS = ['全部', '待审核', '审核未通过', '待分派', '待整改', '待复测', '已完成', '已撤回'];
const MINE_MATCH = {
  '全部': () => true,
  '待审核': r => r.status === 'PENDING_REVIEW',
  '审核未通过': r => r.status === 'REJECTED',
  '待分派': r => r.status === 'PENDING_ASSIGN',
  '待整改': r => ['PENDING_ACCEPT', 'IN_PROGRESS', 'REWORK'].includes(r.status),
  '待复测': r => r.status === 'PENDING_VERIFY',
  '已完成': r => r.status === 'COMPLETED',
  '已撤回': r => r.status === 'WITHDRAWN',
};

function mineBase() { return requests.filter(r => r.applicant === S.identity); }
function mineFiltered() {
  let L = mineBase().slice();
  const q = (S.mine.q || '').trim().toLowerCase();
  if (q) L = L.filter(r => [r.title, r.no, r.type].join(' ').toLowerCase().includes(q));
  if (S.mine.stat === 'review') L = L.filter(r => r.status === 'PENDING_REVIEW');
  if (S.mine.stat === 'doing') L = L.filter(r => ['PENDING_ASSIGN', 'PENDING_ACCEPT', 'IN_PROGRESS', 'REWORK', 'PENDING_VERIFY'].includes(r.status));
  if (S.mine.stat === 'done') L = L.filter(r => r.status === 'COMPLETED');
  if (S.mine.chip !== 'ALL') L = L.filter(MINE_MATCH[S.mine.chip] || (() => true));
  return L.sort((a, b) => dt(b.updated) - dt(a.updated));
}

function viewMine() {
  const base = mineBase();
  const doing = base.filter(r => ['PENDING_ASSIGN', 'PENDING_ACCEPT', 'IN_PROGRESS', 'REWORK', 'PENDING_VERIFY'].includes(r.status)).length;
  return `<div class="stats4">
      <button class="stat sm ${S.mine.stat === '' ? 'on' : ''}" data-act="mstat" data-val=""><b>${base.length}</b><span>全部申请</span></button>
      <button class="stat sm ${S.mine.stat === 'review' ? 'on' : ''}" data-act="mstat" data-val="review"><b class="amber">${base.filter(r => r.status === 'PENDING_REVIEW').length}</b><span>待审核</span></button>
      <button class="stat sm ${S.mine.stat === 'doing' ? 'on' : ''}" data-act="mstat" data-val="doing"><b style="color:#2f6fde">${doing}</b><span>处理中</span></button>
      <button class="stat sm ${S.mine.stat === 'done' ? 'on' : ''}" data-act="mstat" data-val="done"><b class="green">${base.filter(r => r.status === 'COMPLETED').length}</b><span>已完成</span></button>
    </div>
    <div class="chips mine-chips">
      ${MINE_CHIPS.map(c => `<button class="chip ${(S.mine.chip === 'ALL' && c === '全部') || S.mine.chip === c ? 'on' : ''}" data-act="mchip" data-val="${c}">${c}</button>`).join('')}
    </div>
    <div class="toolbar">
      <div class="search">${ic('search')}<input data-search="mine" value="${esc(S.mine.q)}" placeholder="搜申请标题 / 编号 / 类型"/></div>
    </div>
    <div class="mcards" id="mineList">${mineListHtml()}</div>`;
}

function mineListHtml() {
  const L = mineFiltered();
  if (!L.length) {
    return `<div class="empty"><div class="eic">${ic('file')}</div><b>暂无申请记录</b>
      <p>点击新建申请开始提报，提交后可在此跟踪处理进度</p>
      <button class="btn btn-primary btn-sm" data-act="tab" data-tab="new">新建申请</button></div>`;
  }
  return L.map(r => {
    const t = taskOf(r);
    const owner = t ? nameOf(t.handler) : (r.status === 'COMPLETED' ? '—' : nameOf(r.fixerId || r.reviewerId));
    const dept = r.assignDept || (r.status === 'COMPLETED' ? r.dept : '信息化管理部');
    return `<article class="card mcard" data-act="open" data-id="${r.id}">
      <div class="mtop"><h3>${esc(r.title)}</h3>${statusTag(r.status)}</div>
      <div class="mline"><span class="no">${r.no}</span><i>·</i><span>${esc(r.type)}</span><i>·</i><span>提交 ${mdDay(r.created)}</span></div>
      <div class="mowner">
        <div><small>责任部门</small><b>${esc(dept)}</b></div>
        <div><small>当前处理人</small><b>${owner}</b></div>
      </div>
      <div class="mfoot"><span>最近更新 ${md(r.updated)}</span><span class="hl">${t ? t.node : (ST[r.status] ? ST[r.status].label : '')}</span></div>
    </article>`;
  }).join('');
}

/* ---------- 知识库 ---------- */
function kbFiltered() {
  let L = knowledge.slice();
  const q = (S.kb.q || '').trim().toLowerCase();
  if (S.kb.cat) L = L.filter(k => k.cat === S.kb.cat);
  if (q) L = L.filter(k => [k.title, k.summary, k.body.join(' '), k.steps.join(' '), k.tags.join(' '), k.cat, k.system].join(' ').toLowerCase().includes(q));
  return L;
}
const kbItem = (k, rank) => `<article class="card kitem" data-act="kbOpen" data-id="${k.id}">
  <div class="rank-wrap">
    ${rank ? `<span class="rank ${rank <= 3 ? 'r' + rank : ''}">${rank}</span>` : ''}
    <div>
      <div class="krow"><h4>${esc(k.title)}</h4><span class="kviews">${ic('eye')}${k.views}</span></div>
      <div class="kmeta"><span class="tag t-blue">${esc(k.cat)}</span><span>${esc(k.system)}</span><span>${mdDay(k.updated)} 更新</span></div>
    </div>
  </div>
</article>`;

function viewKb() {
  const admin = can('知识管理员');
  return `<div class="kb-hero">
      <span class="kic">${ic('book')}</span>
      <div><b>信息化知识库</b><p>典型问题、解决方案与操作指南</p></div>
      ${admin ? `<button class="btn btn-soft btn-sm" data-act="kbPublish">${ic('plus')}发布</button>` : ''}
    </div>
    <div class="toolbar" style="margin-top:0">
      <div class="search">${ic('search')}<input data-search="kb" value="${esc(S.kb.q)}" placeholder="请输入问题、系统名称或关键词"/></div>
    </div>
    <div id="kbArea">${kbBodyHtml()}</div>`;
}

function kbBodyHtml() {
  const q = (S.kb.q || '').trim();
  const res = kbFiltered();
  const hot = knowledge.slice().sort((a, b) => b.views - a.views).slice(0, 3);
  const latest = knowledge.slice().sort((a, b) => dt(b.updated) - dt(a.updated)).slice(0, 5);
  const catName = S.kb.cat;
  return `${q ? `<div class="sec-h"><h3>搜索结果</h3><span>${res.length} 条</span></div>
      <div class="klist">${res.length ? res.map(k => kbItem(k)).join('') :
        `<div class="empty"><div class="eic">${ic('search')}</div><b>未找到相关内容</b><p>请更换关键词，或从下方分类中浏览</p></div>`}</div>` : ''}
    <div class="sec-h"><h3>知识分类</h3><span>共 ${knowledge.length} 篇</span></div>
    <div class="kcats">
      ${KCATS.map(c => {
        const n = knowledge.filter(k => k.cat === c.name).length;
        return `<button class="kcat ${catName === c.name ? 'on' : ''}" data-act="kbcat" data-val="${c.name}">
          <i>${ic(c.ic)}</i><span style="min-width:0"><b>${c.name}</b><small>${n} 篇</small></span>
        </button>`;
      }).join('')}
    </div>
    ${catName ? `<div class="sec-h"><h3>${esc(catName)}</h3><button data-act="kbcat" data-val="">查看全部${ic('chev')}</button></div>
      <div class="klist">${knowledge.filter(k => k.cat === catName).map(k => kbItem(k)).join('')}</div>`
      : (q ? '' : `
      <div class="sec-h"><h3>热门知识</h3><span>按浏览次数</span></div>
      <div class="klist">${hot.map((k, i) => kbItem(k, i + 1)).join('')}</div>
      <div class="sec-h"><h3>最新更新</h3><span>按更新时间</span></div>
      <div class="klist">${latest.map(k => kbItem(k)).join('')}</div>`)}`;
}

function viewKbDetail() {
  const k = knowledge.find(x => x.id === S.kbOpen);
  if (!k) return '<div class="screen"></div>';
  const fb = S.kbFb[k.id] || '';
  const fav = !!S.kbFav[k.id];
  const extra = fb === 'up' ? 1 : 0;
  const rel = knowledge.filter(x => x.id !== k.id && (x.cat === k.cat || x.system === k.system)).slice(0, 3);
  return `<div class="screen">
    <header class="appbar">
      <button class="icb" data-act="kbBack">${ic('back')}</button>
      <div class="ab-title"><b>知识详情</b><small>信息化知识库</small></div>
      <button class="icb" data-act="${fav ? 'kbFav' : 'kbFav'}" data-id="${k.id}">${ic('star')}</button>
    </header>
    <div class="screen-body">
      <div class="card kd-hero">
        <h2>${esc(k.title)}</h2>
        <div class="kd-meta">
          <span class="tag t-blue">${esc(k.cat)}</span>
          <span class="tag t-gray">${esc(k.system)}</span>
          ${k.tags.map(t => `<span class="tag t-violet">${esc(t)}</span>`).join('')}
        </div>
        <div class="kd-meta" style="margin-top:6px;font-size:10px;color:#98a3b4">
          <span>${nameOf(k.publisher)} 发布</span><i>·</i><span>${k.updated} 更新</span><i>·</i><span>${k.views} 次浏览</span>
        </div>
      </div>
      <div class="card pad" style="margin-bottom:9px">
        <div class="kd-body">${k.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>
      </div>
      <div class="card pad" style="margin-bottom:9px">
        <div class="sect-h"><b>操作步骤</b><span>${k.steps.length} 步</span></div>
        <div class="steps">${k.steps.map(s => `<div class="step">${esc(s)}</div>`).join('')}</div>
        ${k.files.length ? `<div class="att">${k.files.map(f => `<span>${ic('clip')}${esc(f.name)}<em>${f.size}</em></span>`).join('')}</div>` : ''}
      </div>
      <div class="card pad" style="margin-bottom:9px">
        <div class="sect-h"><b>相关知识推荐</b></div>
        <div class="rel">
          ${rel.map(x => `<button data-act="kbOpen" data-id="${x.id}">${ic('book')}<span style="flex:1">${esc(x.title)}</span>${ic('chev')}</button>`).join('')}
        </div>
      </div>
      <div class="card pad" style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div><div style="font-size:11.5px;color:#3d4859">这篇知识对你有帮助吗？</div>
          <div style="font-size:10px;color:#98a3b4;margin-top:2px">${k.helpful + extra} 人认为有帮助</div></div>
        <button class="btn btn-sm btn-ghost" data-act="kbSuggest" data-id="${k.id}">${ic('msg')}反馈建议</button>
      </div>
    </div>
    <div class="kb-helpbar">
      <button class="btn ${fb === 'up' ? 'on' : ''}" data-act="kbFb" data-val="up" data-id="${k.id}">${ic('thumb-up')}有帮助</button>
      <button class="btn ${fb === 'down' ? 'on bad' : ''}" data-act="kbFb" data-val="down" data-id="${k.id}">${ic('thumb-down')}没帮助</button>
      <button class="btn ${fav ? 'on' : ''}" data-act="kbFav" data-id="${k.id}">${ic('star')}${fav ? '已收藏' : '收藏'}</button>
    </div>
  </div>`;
}
