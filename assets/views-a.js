/* ============ 视图 A：应用中心 / 模块框架 / 新建申请 / 提交结果 ============ */

function viewCenter() {
  const todo = todoOf(S.identity).length;
  const mineCnt = requests.filter(r => r.applicant === S.identity && r.status !== 'WITHDRAWN').length;
  const rail = [
    ['行政管理系统', '7模块·12功能'], ['财务星瀚', '0功能'], ['电子招标系统', '0功能'],
    ['项目管理系统', '0功能'], ['财务EAS', '0功能'], ['绩效考核系统', '1功能'],
    ['AI', '0功能'], ['财务K', '0功能'], ['人员定位', '0功能']
  ];
  const tiles = [
    { tab: 'new', ic: 'plus', bg: 'linear-gradient(140deg,#6ea8ff,#2f6fde)', t: '新建申请', s: '提报信息化需求' },
    { tab: 'todo', ic: 'inbox', bg: 'linear-gradient(140deg,#ffbc63,#e8871a)', t: '待我处理', s: todo ? `${todo} 项待办` : '暂无待办', badge: todo },
    { tab: 'mine', ic: 'file', bg: 'linear-gradient(140deg,#6fd0ac,#12915f)', t: '我的申请', s: `${mineCnt} 条申请` },
    { tab: 'kb', ic: 'book', bg: 'linear-gradient(140deg,#a98cff,#6b4fe0)', t: '知识库', s: '问题与解决方案' },
  ];
  const mods = [
    ['车辆管理', '车队角色配置 · 出车登记 · 用车申请', 'grid', 'linear-gradient(140deg,#8fd0ff,#3b8fe0)'],
    ['餐厅管理', '食堂调研 · 菜品评价', 'folder', 'linear-gradient(140deg,#ffd08a,#e8a53d)'],
    ['工作日报', '向我汇报 · 我的日志', 'file', 'linear-gradient(140deg,#78b6ff,#3b7fe0)'],
    ['调研问卷', '食堂调研 · 调研问卷', 'msg', 'linear-gradient(140deg,#a3b4ff,#5b6ed6)'],
  ];
  return `<div class="screen center">
    <header class="appbar">
      <button class="icb" data-act="centerBack">${ic('back')}</button>
      <div class="center-title">应用中心</div>
      <button class="icb" data-act="centerRefresh">${ic('refresh')}</button>
    </header>
    <div class="center-tabs">
      <b data-act="demoTip">生产管控</b><b data-act="demoTip">经营分析</b><b data-act="demoTip">数据协同</b><b class="on">综合服务</b>
    </div>
    <div class="center-search">${ic('search')}<input placeholder="搜索系统 / 模块 / 功能" data-act="demoTip" readonly/></div>
    <div class="screen-body">
      <div class="center-body">
        <div class="rail">
          ${rail.map((x, i) => `<div class="rail-item ${i === 0 ? 'on' : ''}" data-act="demoTip">${x[0]}<small>${x[1]}</small></div>`).join('')}
        </div>
        <div class="mod-list">
          <div class="sys-head"><span class="sys-mark">信</span>信息化服务系统<span class="sys-count">6模块 · 16功能</span></div>
          <div class="svc-card">
            <div class="svc-head"><span class="dot"></span>信息化服务申请<em>新增</em></div>
            <div class="svc-grid">
              ${tiles.map(t => `<button class="svc-item" data-act="enter" data-tab="${t.tab}">
                <span class="svc-ic" style="background:${t.bg}">${ic(t.ic)}</span>
                <span style="min-width:0"><b>${t.t}</b><small>${t.s}</small></span>
                ${t.badge ? `<i class="svc-badge">${t.badge}</i>` : ''}
              </button>`).join('')}
            </div>
          </div>
          ${mods.map(m => `<button class="mod-row" data-act="demoTip">
            <span class="fic" style="background:${m[3]}">${ic(m[2])}</span>
            <b>${m[0]}</b><small>${m[1]}</small>${ic('chev', 'chev')}
          </button>`).join('')}
          <p style="font-size:9.5px;color:#a3aec2;text-align:center;padding:2px 0 6px">演示环境：仅开放「信息化服务申请」模块</p>
        </div>
      </div>
    </div>
  </div>`;
}

/* ---------- 模块框架 ---------- */
function viewModule() {
  const me = P[S.identity];
  const todo = todoOf(S.identity).length;
  const mineCnt = requests.filter(r => r.applicant === S.identity).length;
  const tabs = [
    ['new', 'plus', '新建申请', 0],
    ['todo', 'inbox', '待我处理', todo],
    ['mine', 'file', '我的申请', mineCnt],
    ['kb', 'book', '知识库', 0],
  ];
  return `<div class="screen module">
    <header class="appbar">
      <button class="icb" data-act="centerBack">${ic('back')}</button>
      <div class="ab-title"><b>信息化服务申请</b><small>信息化需求提报与处理服务</small></div>
      <button class="id-chip" data-act="identity">${avatar(S.identity)}<span>${me.name}</span></button>
    </header>
    <nav class="mtabs">
      ${tabs.map(([k, i, l, n]) => `<button class="mtab ${S.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">
        ${ic(i)}<span>${l}</span>${n ? `<i class="badge">${n > 99 ? '99+' : n}</i>` : ''}
      </button>`).join('')}
    </nav>
    <div class="screen-body">${S.tab === 'new' ? viewNew() : S.tab === 'todo' ? viewTodo() : S.tab === 'mine' ? viewMine() : viewKb()}</div>
    ${S.tab === 'new' ? newBar() : ''}
  </div>`;
}

/* ---------- 新建申请 ---------- */
function viewNew() {
  const f = S.new, e = f.err || {}, me = P[S.identity];
  return `<div class="form">
    <div class="fsec">
      <div class="fsec-h"><b>申请类型</b><span>选择后自动匹配字段</span></div>
      <div class="types">
        ${Object.entries(TYPES).map(([name, t]) => `<button class="type ${f.type === name ? 'on' : ''}" data-act="type" data-val="${name}">
          <i>${ic(t.ic)}</i><span><b>${name}</b><small>${t.desc}</small></span>
        </button>`).join('')}
      </div>
      ${e.type ? '<p class="err">请选择申请类型</p>' : ''}
    </div>

    <div class="fsec">
      <div class="fsec-h"><b>基本信息</b><span>带 * 为必填</span></div>
      <div class="frows">
        <div class="frow ${e.title ? 'bad' : ''}">
          <label>申请标题<i>*</i></label>
          <input type="text" data-field="title" value="${esc(f.title)}" placeholder="一句话说明你的需求" maxlength="40"/>
        </div>
        <div class="frow ${e.system ? 'bad' : ''}">
          <label>所属系统<i>*</i></label>
          <select data-field="system">
            <option value="">请选择</option>
            ${SYSTEMS.map(s => `<option ${f.system === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="frow">
          <label>申请部门</label>
          <div class="ro">${me.dept}<em>自动</em></div>
        </div>
        <div class="frow" style="align-items:flex-start;padding-top:8px;padding-bottom:8px">
          <label style="padding-top:5px">紧急程度<i>*</i></label>
          <div class="seg plain" style="flex:1">
            ${['普通', '一般', '紧急', '非常紧急'].map(p => `<button class="${f.priority === p ? 'on' : ''}" data-act="priority" data-val="${p}">${p}</button>`).join('')}
          </div>
        </div>
        <div class="frow">
          <label>期望完成</label>
          <input type="date" data-field="expect" value="${esc(f.expect)}" min="2026-12-25"/>
        </div>
        <div class="frow">
          <label>联系方式</label>
          <div class="ro">138****6621<em>自动</em></div>
        </div>
      </div>
      <p class="tip">紧急程度仅用于任务优先级排序，不直接决定审批权限。</p>
    </div>

    <div class="fsec">
      <div class="fsec-h"><b>需求描述</b><span>描述越清晰，处理越高效</span></div>
      <textarea class="ta ${e.desc ? 'bad' : ''}" data-field="desc" rows="4" maxlength="600"
        placeholder="当前遇到的问题、希望实现的功能、预期效果与参考资料">${esc(f.desc)}</textarea>
      ${e.desc ? '<p class="err">请填写需求描述</p>' : ''}
      <div class="hints">${HINTS.map(h => `<button class="hint" data-act="hint" data-val="${h}">${h}</button>`).join('')}</div>
      <div class="upload">
        <button class="up-btn" data-act="attach">${ic('clip')}<span>添加图片 / PDF / Word / Excel</span></button>
        <input type="file" id="filePick" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" style="display:none"/>
        <div class="files">${f.files.map((x, i) => `<div class="file">
          ${ic('file')}<span>${esc(x.name)}</span><em>${x.size}</em>
          <i class="prog"><i style="width:${x.pct}%"></i></i>
          <button class="rm" data-act="rmFile" data-i="${i}">${ic('x')}</button>
        </div>`).join('')}</div>
      </div>
      <p class="tip">附件格式与大小由后台配置，演示环境单个附件不超过 20MB。</p>
    </div>

    <div class="notice">${ic('bell')}<span>提交后将自动生成申请编号并通知审核人员，可在「我的申请」中查看进度。</span></div>
  </div>`;
}

function newBar() {
  return `<div class="actionbar">
    <button class="btn btn-ghost" data-act="saveDraft">保存草稿</button>
    <button class="btn btn-primary" data-act="submitNew">提交申请</button>
  </div>`;
}

/* ---------- 提交结果 ---------- */
function viewResult() {
  const r = S.result || {};
  const req = requests.find(x => x.id === r.id);
  return `<div class="screen result">
    <header class="appbar">
      <button class="icb" data-act="resultBack">${ic('back')}</button>
      <div class="ab-title"><b>提交结果</b><small>信息化服务申请</small></div>
      <span style="width:32px"></span>
    </header>
    <div class="screen-body">
      <div class="result-hero">
        <div class="ok-ring">${ic('check')}</div>
        <h2>申请已提交</h2>
        <p>已生成审核任务并通知审核人员${req ? ' · ' + nameOf(req.reviewerId || 'guolili') : ''}</p>
      </div>
      <div class="card res-card">
        <div class="kv">
          <div><small>申请编号</small><b class="mono" style="font-size:12px">${esc(r.no)}</b></div>
          <div><small>当前状态</small><b>待审核</b></div>
          <div><small>申请类型</small><b>${esc(r.type)}</b></div>
          <div><small>提交时间</small><b style="font-size:11.5px">${esc(r.at)}</b></div>
          <div style="grid-column:1/-1"><small>申请标题</small><b>${esc(r.title)}</b></div>
        </div>
        <div class="divider"></div>
        <div class="notice">${ic('flow')}<span>下一环节：需求审核。审核通过后进入责任分派，可在「我的申请」随时查看处理进度。</span></div>
      </div>
      <div class="res-actions">
        <button class="btn btn-primary" data-act="open" data-id="${r.id}">查看申请</button>
        <button class="btn btn-ghost" data-act="tab" data-tab="new">返回新建申请</button>
      </div>
    </div>
  </div>`;
}
