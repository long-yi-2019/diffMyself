const zh = {
  // TitleBar
  appTitle: '时光胶囊',
  monthlyLog: '生成月报',
  generating: '生成中...',
  new: '新记录',
  settings: '设置',
  darkMode: '切换深色模式',

  // InputBar
  placeholder: '记录一个想法...',
  takePhoto: '拍照',
  startRecording: '开始录音',
  randomPrompt: '随机提问',

  // Timeline
  loading: '加载中...',
  noRecords: '还没有记录。在下方输入你的想法吧。',
  records: '条记录',
  record: '条记录',

  // DetailPanel
  keepRecording: '继续记录吧...',
  futureSelf: '未来的你会在这里找到回忆。',

  // RecordDetail
  note: '笔记',
  photo: '照片',
  audio: '音频',
  beacon: '打点',
  question: '提问',
  reply: '回复',
  changelog: '月报',
  viewOriginal: '查看原记录',
  questionAnswered: '这个问题已回答',
  waitingAnswer: '等待回答，截止日期：',
  replyBtn: '回复',
  askFuture: '提问给未来',

  // FlashbackCard
  daysAgo: '天前',
  refresh: '换一条',
  replyPlaceholder: '写一段回复...',
  replySubmit: '回复',

  // OverdueQuestions
  questionFrom: '来自',
  answerNow: '现在回答',
  view: '查看',
  answerPlaceholder: '你的回答...',
  cancel: '取消',
  answer: '回答',

  // AskFutureDialog
  askFutureTitle: '提问给未来',
  askFuturePlaceholder: '你想对未来的自己说什么？',
  targetDate: '这个问题什么时候到达？',
  cancelBtn: '取消',
  sendToFuture: '发送到未来',

  // CameraCapture
  takePhotoTitle: '拍照',
  startingCamera: '正在启动摄像头...',
  capture: '拍照',

  // AudioCapture
  recording: '录音中',
  stop: '停止',

  // PhaseDialog
  lifeEventDetected: '检测到人生事件',
  noticedEvent: '我们在你的记录中发现了「',
  archiveQuestion: '」。要将其归档为人生阶段吗？',
  phaseName: '阶段名称',
  phaseHint: '这将把前后30天的记录标记为此阶段。',
  skip: '跳过',
  archivePhase: '归档阶段',

  // ExportImport
  dataBackup: '数据备份',
  exportAll: '导出全部数据 (JSON)',
  exporting: '导出中...',
  importFrom: '从 JSON 导入',
  importing: '导入中...',
  importWarning: '导入将替换所有现有数据，请先导出备份。',
  encryptedBackup: '加密备份',
  encryptedBackupDesc: '默认导出密码加密 JSON。只有主动勾选时才会导出明文备份。',
  backupPasswordPlaceholder: '设置备份密码（至少 8 位）',
  importPasswordPlaceholder: '加密备份密码（明文备份可留空）',
  plainExportOption: '导出明文 JSON（不推荐）',
  exportFailed: '导出失败',
  importFailed: '导入失败',
  importComplete: '导入完成',
  importTooLarge: '导入文件过大',

  // BioGenerator
  generateBio: '生成自传',
  bioTitle: '此刻的自传',
  bioEmpty: '记录还不够多，继续记录来丰富你的人生故事吧。',
  copy: '复制',
  saveAsNote: '保存为笔记',
  copied: '已复制！',

  // PasswordGate
  reviewPassword: '回顾密码',
  enterPassword: '请输入回顾密码以查看30天前的记录',
  passwordPlaceholder: '输入密码',
  unlock: '解锁',
  wrongPassword: '密码错误',
  setVaultPassword: '设置本地加密密码',
  unlockVault: '解锁本地加密库',
  vaultSetupDesc: '首次使用需要设置至少 8 位密码。现有明文记录会在设置后迁移为 AES-GCM 加密存储。',
  vaultUnlockDesc: '记录、阶段说明、照片和音频都存放在本机 IndexedDB 中，解锁后才会解密显示。',
  confirmPasswordPlaceholder: '再次输入密码',
  passwordMismatch: '两次输入的密码不一致',
  unlocking: '处理中...',
  createVault: '创建并加密',

  // Encryption
  encryption: '加密存储',
  encryptionDesc: '开启后，所有记录内容将被加密存储。',
  setPassword: '设置加密密码',
  encryptionPassword: '加密密码',
  enableEncryption: '启用加密',
  disableEncryption: '关闭加密',
  confirmDisable: '确定要关闭加密吗？输入密码确认。',
  encryptionEnabled: '加密已启用',
  encryptionDisabled: '加密未启用',

  // Analysis
  recordsCount: '这个月你记录了 {count} 次。',
  newTopics: '新关注的话题：{words}。',
  fadedTopics: '渐渐淡出的话题：{words}。',
  moodPositive: '这个月整体情绪偏积极（积极表达占比 {ratio}%）。',
  moodMixed: '这个月情绪起伏较大，积极与消极交织（积极 {ratio}%）。',
  moodLow: '这个月似乎有些低落，记得照顾好自己。',
  activePeriod: '你最常在{period}记录{shift}。',
  lastMonthPeriod: '（上个月你常在{period}记录）',
  topWords: '高频词 TOP5：{words}',
  deepNight: '深夜',
  morning: '上午',
  noon: '中午',
  afternoon: '下午',
  evening: '晚上',

  // Language switch
  switchLang: 'Switch to English',

  // Review password (settings)
  reviewPasswordSet: '已设置',
  reviewPasswordDesc: '设置后，查看超过30天的记录需要输入密码。',
  removeReviewPassword: '移除回顾密码',
  setReviewPasswordPlaceholder: '设置回顾密码',
  set: '设置',

  // Encryption (settings)
  encryptionEnabledBadge: '已启用',
  encryptionDescDetail: '开启后，新记录内容将使用 AES-256 加密存储。需要输入密码解锁。',
  unlockPasswordPlaceholder: '输入密码解锁',
  close: '关闭',
  setEncryptionPasswordPlaceholder: '设置加密密码',
  enable: '启用',

  // Phase detection
  phaseSuffix: '季',
  phaseGraduation: '毕业',
  phaseResignation: '离职',
  phaseMoving: '搬家',
  phaseBreakup: '分手',
  phaseNewJob: '入职',
  phaseSurgery: '手术',
  phaseMarriage: '结婚',
  phaseDivorce: '离婚',
  phaseDischarge: '出院',
} as const;

export type TranslationKey = keyof typeof zh;
export default zh;
