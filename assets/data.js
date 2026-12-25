/* ============ 演示数据（前端模拟，接口接入前用于交互验证） ============ */
const NOW = new Date('2026-12-25T10:30:00+08:00');
const NOW_S = '2026-12-25 10:30';

/* 人员与角色（RBAC） */
const P = {
  zhangwei:{name:'张伟', dept:'信息企管中心', roles:['提报人','审核人员'], color:'#2f6fde'},
  guolili:{name:'郭丽丽', dept:'信息化管理部', roles:['评审负责人'], color:'#7c5ce0'},
  maqinghai:{name:'马庆海', dept:'信息化管理部', roles:['业务系统负责人','知识管理员'], color:'#0f9b8e'},
  wangqian:{name:'王倩', dept:'系统运维组', roles:['整改负责人'], color:'#c47b0a'},
  cuiyiqi:{name:'崔亦琦', dept:'质量保障组', roles:['复测人员'], color:'#2f6fde'},
  zhangpeng:{name:'张鹏', dept:'信息企管中心', roles:['提报人'], color:'#5b6b85'},
  liulei:{name:'刘磊', dept:'仓储部', roles:['提报人'], color:'#5b6b85'},
  chenming:{name:'陈明', dept:'数据开发组', roles:['整改负责人'], color:'#5b6b85'},
  zhaolei:{name:'赵磊', dept:'应用开发组', roles:['整改负责人'], color:'#5b6b85'},
  daichuanliang:{name:'戴传良', dept:'应用开发组', roles:['开发人员'], color:'#3b82c4'},
  caoshu:{name:'曹树', dept:'数据开发组', roles:['开发人员'], color:'#7c5ce0'},
  linhao:{name:'林浩', dept:'新沙信息化', roles:['厂信息化负责人'], color:'#0f9b8e'},
  gaoyuan:{name:'高远', dept:'冶金信息化', roles:['厂信息化负责人'], color:'#c47b0a'},
  zhoumin:{name:'周敏', dept:'中融新大信息化', roles:['厂信息化负责人'], color:'#7c5ce0'},
};
/* 厂归属与初审负责人（各厂信息化负责人） */
const FACTORY_OF = {
  zhangwei:'中融新大', guolili:'中融新大', maqinghai:'中融新大', wangqian:'冶金', cuiyiqi:'新沙',
  zhangpeng:'新沙', liulei:'新沙', chenming:'中融新大', zhaolei:'冶金',
  daichuanliang:'中融新大', caoshu:'新沙', linhao:'新沙', gaoyuan:'冶金', zhoumin:'中融新大',
};
const FCFG = { '新沙':'linhao', '冶金':'gaoyuan', '中融新大':'zhoumin' };
const REVIEWER_ID = 'guolili';   // 需求评审负责人
const SYS_OWNER = 'maqinghai';   // 业务系统负责人
/* 可切换的演示身份 */
const IDENTITIES = ['zhangwei','guolili','maqinghai','wangqian','cuiyiqi','daichuanliang','caoshu','linhao','gaoyuan','zhoumin'];

/* 申请类型字典 */
const TYPES = {
  '系统问题':{ic:'alert', desc:'异常、故障、数据错误'},
  '功能新增':{ic:'plus', desc:'新增功能或模块'},
  '功能优化':{ic:'wrench', desc:'功能调整、流程优化'},
  '数据报表':{ic:'chart', desc:'报表、指标与分析'},
  '权限申请':{ic:'shield', desc:'账号、菜单、数据权限'},
  '其他需求':{ic:'folder', desc:'其他信息化事项'},
};
const SYSTEMS = ['企业门户','移动审批','中融云App','生产管理系统','物流看板','数据中台','合同管理','SRM采购','统一权限平台','经营分析平台','WMS仓储','安全管理','调研问卷'];
const DEPTS = ['信息化管理部','系统运维组','数据开发组','应用开发组','网络与安全组'];
const FIXERS = ['wangqian','chenming','zhaolei'];
const DEV_STAFF = ['daichuanliang','caoshu'];
const HINTS = ['当前遇到的问题','希望实现的功能','预期达到的效果','是否有参考资料'];

/* 状态字典（编码与展示分离） */
const ST = {
  DRAFT:{label:'草稿', tone:'gray'},
  PENDING_REVIEW:{label:'待审核', tone:'blue'},
  REJECTED:{label:'审核驳回', tone:'red'},
  PENDING_ASSIGN:{label:'待分类', tone:'violet'},
  PENDING_ACCEPT:{label:'待接单', tone:'amber'},
  RESEARCH:{label:'需求调研分析', tone:'blue'},
  PENDING_RD:{label:'需求评审', tone:'amber'},
  RD_ASSIGN:{label:'待开发安排', tone:'amber'},
  DEVELOPING:{label:'开发实施', tone:'amber'},
  IN_PROGRESS:{label:'处理中', tone:'amber'},
  PENDING_VERIFY:{label:'待复测', tone:'violet'},
  REWORK:{label:'复测不通过', tone:'red'},
  COMPLETED:{label:'已完成', tone:'green'},
  WITHDRAWN:{label:'已撤回', tone:'gray'},
};
const PRI = {
  '非常紧急':{cls:'p0', rank:0},
  '紧急':{cls:'p1', rank:1},
  '一般':{cls:'p2', rank:2},
  '普通':{cls:'p3', rank:3},
};

let SEQ = 14; // 申请编号流水

/* 申请主表 + 关联任务/流程记录（times 记录各节点处理时间，用于生成流程记录） */
const requests = [
  {
    id:'r1', no:'XQ20261225001', title:'物流看板新增运输成本分析', type:'功能新增', system:'物流看板',
    dept:'物流部', applicant:'zhangwei', priority:'紧急', status:'PENDING_REVIEW',
    desc:'当前物流看板仅展示运量与在途情况，缺少运输成本维度。希望新增按承运商、线路、车型三个维度的成本分析，支持月度趋势对比与异常成本标记，便于每月运输例会直接使用。',
    expect:'2026-12-30', due:'2026-12-26 18:00', created:'2026-12-23 09:12', updated:'2026-12-23 09:12',
    reviewerId:'guolili', dispatcherId:'maqinghai', verifierId:'cuiyiqi',
    files:[{name:'运输成本指标说明.xlsx', size:'186KB'},{name:'看板原型.png', size:'742KB'}],
    times:{submit:'2026-12-23 09:12'},
    notes:{submit:'需求已提交，等待信息化评审'}
  },
  {
    id:'r2', no:'XQ20261225002', title:'生产管理系统新增设备运行报表', type:'数据报表', system:'生产管理系统',
    dept:'生产部', applicant:'zhangwei', priority:'非常紧急', status:'IN_PROGRESS',
    desc:'设备运行数据已在系统中留存，但缺少汇总报表。需按产线、设备类型统计开机率、故障停机时长与 OEE，支持按日/周导出，作为设备管理考核依据。',
    expect:'2026-12-26', due:'2026-12-24 18:00', created:'2026-12-18 14:05', updated:'2026-12-24 09:30',
    reviewerId:'guolili', dispatcherId:'maqinghai', fixerId:'wangqian', verifierId:'cuiyiqi', assignDept:'系统运维组',
    files:[{name:'设备OEE口径.docx', size:'92KB'}],
    times:{submit:'2026-12-18 14:05', review:'2026-12-18 16:20', assign:'2026-12-19 09:40', accept:'2026-12-19 14:10'},
    notes:{submit:'产线设备考核亟需该报表', review:'需求合理，具备实施条件，同意分派', assign:'由系统运维组承接，优先保障产线考核节点', accept:'已确认接单，进入数据口径核对'},
    extra:[{node:'整改处理', op:'wangqian', act:'进展反馈', res:'处理中', note:'已完成开机率口径核对，故障停机数据存在缺失，正在补充采集规则', at:'2026-12-24 09:30'}]
  },
  {
    id:'r3', no:'XQ20261225003', title:'门户附件预览偶发失败', type:'系统问题', system:'企业门户',
    dept:'信息企管中心', applicant:'wangqian', priority:'一般', status:'PENDING_ASSIGN',
    desc:'企业门户部分 Word、PDF 附件在移动端点击预览时偶发白屏，刷新后可恢复。近一周约 20 起反馈，影响日常流程审批查看附件。',
    expect:'2026-12-28', due:'2026-12-27 18:00', created:'2026-12-24 10:36', updated:'2026-12-24 15:02',
    reviewerId:'guolili', dispatcherId:'maqinghai', verifierId:'cuiyiqi',
    files:[{name:'预览失败截图.png', size:'318KB'}],
    times:{submit:'2026-12-24 10:36', review:'2026-12-24 15:02'},
    notes:{submit:'已复现，附移动端截图', review:'确认为缺陷，转分类处理'}
  },
  {
    id:'r4', no:'XQ20261225004', title:'移动审批支持手写签名', type:'功能新增', system:'移动审批',
    dept:'信息企管中心', applicant:'zhangpeng', priority:'普通', status:'PENDING_ACCEPT',
    desc:'现场作业审批需在移动端完成签字确认，希望审批页支持手写签名并写入审批记录，签名图片可随审批单一同归档。',
    expect:'2027-01-08', due:'2026-12-25 18:00', created:'2026-12-22 11:20', updated:'2026-12-23 10:10',
    reviewerId:'guolili', dispatcherId:'maqinghai', fixerId:'wangqian', verifierId:'cuiyiqi', assignDept:'系统运维组',
    files:[],
    times:{submit:'2026-12-22 11:20', review:'2026-12-22 15:30', assign:'2026-12-23 10:10'},
    notes:{submit:'现场审批场景刚需', review:'同意实施，按标准功能新增处理', assign:'由系统运维组承接，计划 1 月初完成'}
  },
  {
    id:'r5', no:'XQ20261225005', title:'合同台账导出金额格式错误', type:'系统问题', system:'合同管理',
    dept:'财务部', applicant:'zhangwei', priority:'紧急', status:'PENDING_VERIFY',
    desc:'合同台账导出 Excel 后金额列变为文本格式，无法直接求和，需财务手工转换。影响月度合同台账汇总，希望修复导出格式。',
    expect:'2026-12-26', due:'2026-12-26 18:00', created:'2026-12-20 08:50', updated:'2026-12-24 17:40',
    reviewerId:'guolili', dispatcherId:'maqinghai', fixerId:'zhaolei', verifierId:'cuiyiqi', assignDept:'应用开发组',
    files:[{name:'导出样例.xlsx', size:'64KB'}],
    times:{submit:'2026-12-20 08:50', review:'2026-12-20 11:00', assign:'2026-12-20 16:30', accept:'2026-12-21 09:00', rectify:'2026-12-24 17:40'},
    notes:{submit:'影响月度台账汇总', review:'缺陷明确，转分类', assign:'应用开发组修复导出模板', accept:'已接单', verify:'导出金额已按数值格式输出，待财务确认'},
    rectify:{summary:'修正导出模板金额单元格类型，增加千分位格式，并回归其余 6 个导出场景'}
  },
  {
    id:'r6', no:'XQ20261225006', title:'中融云App消息推送到达率低', type:'功能优化', system:'中融云App',
    dept:'信息企管中心', applicant:'wangqian', priority:'一般', status:'PENDING_REVIEW',
    desc:'近两周移动端审批消息推送到达率约 72%，部分用户需手动进入待办才发现新任务。希望排查推送通道并优化重试机制，目标到达率 95% 以上。',
    expect:'2026-12-31', due:'2026-12-24 18:00', created:'2026-12-19 13:10', updated:'2026-12-19 13:10',
    reviewerId:'zhangwei', dispatcherId:'maqinghai', verifierId:'cuiyiqi',
    files:[{name:'推送到达率统计.xlsx', size:'121KB'}],
    times:{submit:'2026-12-19 13:10'},
    notes:{submit:'已整理两周到达率数据'}
  },
  {
    id:'r7', no:'XQ20261225007', title:'能耗数据接入运营看板', type:'数据报表', system:'数据中台',
    dept:'生产部', applicant:'zhangwei', priority:'普通', status:'COMPLETED',
    desc:'将水、电、气能耗数据接入运营看板，按车间与班次展示单位能耗趋势，支撑节能考核。',
    expect:'2026-12-22', due:null, created:'2026-12-10 09:20', updated:'2026-12-22 16:10',
    reviewerId:'guolili', dispatcherId:'maqinghai', fixerId:'chenming', verifierId:'cuiyiqi', assignDept:'数据开发组',
    files:[{name:'能耗指标清单.xlsx', size:'58KB'}],
    times:{submit:'2026-12-10 09:20', review:'2026-12-10 14:00', assign:'2026-12-11 09:30', accept:'2026-12-11 15:00', rectify:'2026-12-20 17:20', verify:'2026-12-22 10:00', close:'2026-12-22 16:10'},
    notes:{submit:'节能考核需要', review:'实施方案清晰，同意', assign:'数据开发组承接', accept:'已接单', verify:'看板数据与能耗抄表一致，验收通过', close:'复测通过，自动关闭归档'},
    rectify:{summary:'完成 3 类能耗数据采集与看板配置，输出车间、班次两组视图'},
    rating:{stars:5, comment:'响应及时，看板口径清晰'}
  },
  {
    id:'r8', no:'XQ20261225008', title:'新增供应商准入审批流', type:'功能新增', system:'SRM采购',
    dept:'采购部', applicant:'zhangwei', priority:'一般', status:'DRAFT',
    desc:'现有供应商准入靠线下表单流转，希望上线线上审批流，覆盖资质提交、采购审核、质量评估与准入生效四个环节。',
    expect:'2027-01-15', due:null, created:'2026-12-25 09:02', updated:'2026-12-25 09:02',
    files:[],
    times:{}, notes:{}
  },
  {
    id:'r9', no:'XQ20261225009', title:'账号权限批量申请', type:'权限申请', system:'统一权限平台',
    dept:'人力资源部', applicant:'zhangpeng', priority:'普通', status:'WITHDRAWN',
    desc:'新员工入职需逐个申请系统权限，希望支持按岗位模板批量授权。',
    expect:'2026-12-26', due:null, created:'2026-12-15 10:00', updated:'2026-12-16 09:30',
    files:[],
    times:{submit:'2026-12-15 10:00'},
    notes:{submit:'岗位模板批量授权需求'},
    extra:[{node:'需求提交', op:'zhangpeng', act:'撤回申请', res:'已撤回', note:'需求范围调整，改为下月合并提报', at:'2026-12-16 09:30'}]
  },
  {
    id:'r10', no:'XQ20261225010', title:'报表导出超时优化', type:'功能优化', system:'经营分析平台',
    dept:'财务部', applicant:'zhangwei', priority:'紧急', status:'REWORK',
    desc:'经营分析平台导出年度报表时经常 30 秒超时失败，希望优化异步导出与进度提示，支持大报表后台生成后下载。',
    expect:'2026-12-30', due:'2026-12-26 18:00', created:'2026-12-17 10:40', updated:'2026-12-23 10:20',
    reviewerId:'guolili', dispatcherId:'maqinghai', fixerId:'wangqian', verifierId:'cuiyiqi', assignDept:'系统运维组',
    files:[{name:'超时日志.txt', size:'23KB'}],
    times:{submit:'2026-12-17 10:40', review:'2026-12-17 15:00', assign:'2026-12-18 09:20', accept:'2026-12-18 11:00', rectify:'2026-12-22 16:00', reject:'2026-12-23 10:20'},
    notes:{submit:'月度结账前必须解决', review:'同意优化', assign:'系统运维组承接', accept:'已接单', reject:'异步导出已生效，但 5 万行以上报表仍超时，导出进度提示缺失，退回继续整改', verify:'部分场景未覆盖'},
    rectify:{summary:'改为异步导出任务，增加进度轮询与下载中心入口'},
    extra:[]
  },
  {
    id:'r11', no:'XQ20261225011', title:'WMS库存预警短信通知', type:'功能优化', system:'WMS仓储',
    dept:'仓储部', applicant:'liulei', priority:'一般', status:'PENDING_ASSIGN',
    desc:'库存低于安全库存时仅有系统内提醒，仓管人员外出时无法及时响应。希望增加短信通知，按仓库维度配置接收人。',
    expect:'2027-01-05', due:'2026-12-28 18:00', created:'2026-12-23 15:45', updated:'2026-12-24 09:20',
    reviewerId:'guolili', dispatcherId:'maqinghai', verifierId:'cuiyiqi',
    files:[],
    times:{submit:'2026-12-23 15:45', review:'2026-12-24 09:20'},
    notes:{submit:'库房响应时效需提升', review:'需求合理，转分类'}
  },
  {
    id:'r12', no:'XQ20261225012', title:'安全巡检记录移动端录入', type:'功能新增', system:'安全管理',
    dept:'安环部', applicant:'liulei', priority:'普通', status:'PENDING_VERIFY',
    desc:'安全巡检目前使用纸质表格，希望移动端录入巡检记录，支持拍照、隐患登记与整改跟踪。',
    expect:'2026-12-27', due:'2026-12-27 18:00', created:'2026-12-14 08:30', updated:'2026-12-24 11:30',
    reviewerId:'guolili', dispatcherId:'maqinghai', fixerId:'chenming', verifierId:'cuiyiqi', assignDept:'数据开发组',
    files:[],
    times:{submit:'2026-12-14 08:30', review:'2026-12-14 13:10', assign:'2026-12-15 09:00', accept:'2026-12-15 10:30', rectify:'2026-12-24 11:30'},
    notes:{submit:'纸质单据不便归档', review:'同意实施', assign:'数据开发组承接', accept:'已接单', verify:'已上线巡检录入与隐患跟踪，待安环部验收'},
    rectify:{summary:'完成巡检表单配置、拍照上传与隐患整改闭环'}
  },
  {
    id:'r13', no:'XQ20261225013', title:'运输结算对账自动化', type:'功能新增', system:'数据中台',
    dept:'物流部', applicant:'zhangpeng', priority:'非常紧急', status:'PENDING_REVIEW',
    desc:'运输费用结算依赖人工比对运单与结算单，每月约 3 人天。希望实现运单、运价、结算单自动核对并输出差异清单。',
    expect:'2026-12-31', due:'2026-12-25 18:00', created:'2026-12-21 09:00', updated:'2026-12-21 09:00',
    reviewerId:'zhangwei', dispatcherId:'maqinghai', verifierId:'cuiyiqi',
    files:[{name:'对账规则说明.docx', size:'133KB'}],
    times:{submit:'2026-12-21 09:00'},
    notes:{submit:'月末结算前需完成评估'}
  },
  {
    id:'r14', no:'XQ20261225014', title:'食堂满意度调研结果看板', type:'数据报表', system:'调研问卷',
    dept:'行政部', applicant:'wangqian', priority:'普通', status:'REJECTED',
    desc:'希望为食堂调研问卷增加结果看板，展示满意度分布与意见词云。',
    expect:'2026-12-24', due:null, created:'2026-12-13 10:20', updated:'2026-12-14 10:30',
    reviewerId:'guolili', dispatcherId:'maqinghai', verifierId:'cuiyiqi',
    files:[],
    times:{submit:'2026-12-13 10:20', review:'2026-12-14 10:30'},
    notes:{submit:'行政部门季度调研需要', review:'问卷系统已内置结果统计，与本次需求重复，建议直接使用现有统计功能，暂不单独立项'}
  },
];

/* 知识库 */
const KCATS = [
  {name:'系统操作指南', ic:'book'},
  {name:'常见问题', ic:'msg'},
  {name:'故障处理', ic:'wrench'},
  {name:'数据报表说明', ic:'chart'},
  {name:'业务流程说明', ic:'flow'},
  {name:'其他知识', ic:'folder'},
];
const knowledge = [
  {
    id:'k1', title:'门户附件预览失败的排查与修复', cat:'故障处理', system:'企业门户',
    tags:['附件','预览','移动端'], views:1280, helpful:96, updated:'2026-12-22 15:40', publisher:'maqinghai',
    summary:'移动端预览白屏多为文件转换服务缓存异常导致，按本文步骤可在 10 分钟内恢复。',
    body:['企业门户附件预览依赖文件转换服务，Word、PDF 会先转换为图片再展示。当转换服务缓存写入失败时，移动端会出现白屏或空白页，刷新后偶发恢复。','建议先确认转换服务状态，再清理异常缓存，最后验证移动端预览效果。'],
    steps:['登录运维后台，查看「文件转换服务」运行状态与最近失败日志','清理 portal-preview 缓存目录，并重启转换服务','使用移动端重新打开历史失败附件，确认可正常预览','若仍失败，收集附件 ID 与时间点提交信息化服务申请'],
    files:[{name:'转换服务排查手册.pdf', size:'1.2MB'}]
  },
  {
    id:'k2', title:'移动审批手写签名的开通步骤', cat:'系统操作指南', system:'移动审批',
    tags:['签名','审批','移动端'], views:860, helpful:74, updated:'2026-12-20 09:10', publisher:'maqinghai',
    summary:'按角色开通手写签名权限，并在审批节点配置签名控件即可生效。',
    body:['手写签名能力默认关闭，需由模块管理员为审批角色开通权限，再在对应审批节点启用签名控件。'],
    steps:['进入「移动审批 - 角色权限」，为审批角色勾选「手写签名」','进入「流程配置 - 节点属性」，开启「需要签字确认」','保存后重新发布流程版本','在移动端发起一次测试审批，确认签名可正常写入记录'],
    files:[]
  },
  {
    id:'k3', title:'数据中台报表导出超时的处理', cat:'故障处理', system:'数据中台',
    tags:['导出','超时','大数据量'], views:742, helpful:63, updated:'2026-12-23 11:25', publisher:'maqinghai',
    summary:'单次导出建议控制在 5 万行以内，超出请改用异步导出并到下载中心获取。',
    body:['报表导出为同步任务，数据量过大时容易触发 30 秒网关超时。建议缩小筛选范围或使用异步导出。'],
    steps:['确认筛选条件是否包含全量时间范围','将导出改为按季度或按部门拆分','大数据量使用「异步导出」，完成后在下载中心获取文件'],
    files:[]
  },
  {
    id:'k4', title:'合同台账金额字段格式说明', cat:'数据报表说明', system:'合同管理',
    tags:['台账','金额','导出'], views:615, helpful:52, updated:'2026-12-18 16:00', publisher:'maqinghai',
    summary:'金额导出为数值型并保留两位小数，如需文本请使用「带格式导出」。',
    body:['合同台账导出提供两种模式：数值导出用于二次计算，文本导出用于对外报送。','如金额列无法求和，请确认使用的是数值导出模板。'],
    steps:['在台账页选择「导出 - 数值模板」','确认金额列为数值型且保留两位小数','如仍需文本格式，改用「带格式导出」'],
    files:[]
  },
  {
    id:'k5', title:'账号与菜单权限申请流程', cat:'业务流程说明', system:'统一权限平台',
    tags:['权限','账号','审批'], views:903, helpful:81, updated:'2026-12-16 14:20', publisher:'maqinghai',
    summary:'权限申请由直属主管审批后，由系统负责人授权，一般 1 个工作日内完成。',
    body:['账号与菜单权限统一在权限平台申请，权限最小化授权，按岗位模板匹配。'],
    steps:['进入权限平台「我的申请 - 新增」','选择系统与岗位模板，填写申请理由','提交后由直属主管审批','审批通过后由系统负责人完成授权'],
    files:[]
  },
  {
    id:'k6', title:'中融云App消息推送原理与排查', cat:'常见问题', system:'中融云App',
    tags:['推送','消息','到达率'], views:528, helpful:41, updated:'2026-12-21 10:05', publisher:'maqinghai',
    summary:'推送失败常见于系统通知权限关闭、设备离线与厂商通道限流三类原因。',
    body:['移动端消息推送走厂商通道与自建通道双链路，任一链路异常都会降低到达率。','排查请先确认用户设备通知权限，再查看推送服务失败明细。'],
    steps:['确认手机系统通知权限与应用后台运行权限','在推送服务后台按用户查询最近失败原因','针对限流通道调整推送时间窗口','批量异常时提交信息化服务申请'],
    files:[]
  },
  {
    id:'k7', title:'WMS库存预警短信模板配置', cat:'系统操作指南', system:'WMS仓储',
    tags:['库存','预警','短信'], views:431, helpful:35, updated:'2026-12-15 09:40', publisher:'maqinghai',
    summary:'按仓库配置安全库存与接收人，短信模板支持变量替换。',
    body:['库存预警短信按仓库维度配置，接收人可设置多个，模板变量包括物料、仓库、当前库存与安全库存。'],
    steps:['进入「WMS - 预警设置 - 短信通知」','选择仓库并维护接收人手机号','选择模板并确认变量映射','保存后使用测试发送验证'],
    files:[]
  },
  {
    id:'k8', title:'生产设备运行报表口径说明', cat:'数据报表说明', system:'生产管理系统',
    tags:['设备','OEE','报表'], views:389, helpful:30, updated:'2026-12-12 17:15', publisher:'maqinghai',
    summary:'开机率、故障停机时长与 OEE 的计算口径及数据来源说明。',
    body:['报表数据来源于设备采集网关与班组手工补录，口径以设备管理部发布的最新版本为准。'],
    steps:['开机率 = 实际运行时长 / 计划运行时长','故障停机时长取设备状态为「故障」的累计时长','OEE = 时间开动率 × 性能开动率 × 合格率'],
    files:[{name:'设备OEE口径.docx', size:'92KB'}]
  },
];
/* 知识发布状态：仅知识管理员可见非公开条目 */
const KB_STATUS = { k7: 'reviewing', k8: 'draft' };
knowledge.forEach(k => { k.status = KB_STATUS[k.id] || 'published'; });

/* 运行时生成的实体 ID（避免同一毫秒内重复） */
let UID = 1000;
const newId = prefix => prefix + (++UID);
