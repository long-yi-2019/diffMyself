## TimeCapsule / DiffOfSelf 施工方案（Vibe Coding 版）

### 一、目标与范围

实现一个**纯本地优先**的人生记录软件，核心目标：
- 极低门槛输入（一句话/拍照/录音/打点）
- 跨时间对话（提问给未来、随机回望、回复旧记录）
- 自动生成人格变更日志（基于关键词/语气统计）
- 时间轴叙事 + 反思视图
- 无社交、无打卡压力、无AI篡改内容

**不实现**程序员特殊模块（git diff等）。  
**运行形态**：Web App（桌面端优先，移动端响应式），数据存储在本地 IndexedDB 或 SQLite（通过 WebAssembly），或 Electron 打包成桌面应用。为降低复杂度，首选 **React + IndexedDB + 本地 NLP 轻量库**。

---

### 二、技术栈

| 层级 | 技术选型 | 理由 |
|------|----------|------|
| 前端框架 | React 18 + TypeScript | 生态丰富，状态管理清晰 |
| 构建工具 | Vite | 快速启动，HMR |
| 样式 | TailwindCSS + 自定义主题 | 快速搭建，不引入复杂组件库 |
| 本地数据库 | Dexie.js（封装 IndexedDB） | 支持复杂查询、版本升级 |
| 文本分析 | compromise（轻量NLP）或 纯规则（词频统计） | 不依赖后端，本地运行 |
| 图表/视觉 | 无图表，只用自然语言生成 | 避免数据焦虑 |
| 录音/拍照 | 浏览器 MediaRecorder + 文件存储（IndexedDB 存储 Blob） | 纯前端实现 |
| 定时提醒 | 浏览器 Notification API + 后台 Service Worker（可选） | 简单提醒 |

---

### 三、功能模块划分

#### 模块1：记录输入（RecordInput）
- **一句话输入框**：单行，无保存按钮，失去焦点自动存储。
- **零文字记录**：
  - 相机按钮 → 调用 `navigator.mediaDevices.getUserMedia`，拍照后存储图片（base64或blob）。
  - 录音按钮 → 录音30秒停止，存储音频 blob 和自动转换的文本（Web Speech API 可选）。
  - 打点按钮 → 仅存储时间戳 + 环境数据（通过浏览器API获取天气/位置需用户授权，默认不强制）。
- **模板引导**：
  - 提供问题库（本地存储的JSON）：例如“我今天感到____”等。
  - 随机抽问按钮 → 将问题预填入输入框（可修改）。
- **自动保存逻辑**：输入框失去焦点后，若内容非空且与上次不同，则调用 `saveRecord()`。保存后清空输入框（或保留，用户可选）。

#### 模块2：时间轴与对话系统（Timeline & Dialogue）
- **时间轴视图**：
  - 按年/月折叠，每年只显示用户“加星”的记录（最多5条） + 系统自动高亮的长记录（超过50字）。
  - 其余记录显示为“·”圆点，悬停显示预览。
  - 点击任意记录展开详情（内容/时间/媒体）。
- **跨时间对话**：
  - **提问给未来**：在记录详情页有“向未来提问”按钮 → 设置目标日期（年月日）→ 生成一条特殊类型的记录（type="question"，targetDate），并关联当前记录id。
  - **随机回望**：每次打开应用（或用户触发刷新），从数据库中随机选取一条日期在30天以前的记录（且未被“已回望”标记过），显示在顶栏卡片：“N年前的今天：...”。用户可点击“回应” → 弹出回复输入框，生成一条新记录，`parentId`指向旧记录。
  - **回应记录**：任何记录都可被回复。时间轴上显示对话线程（缩进方式）。
- **变量对比**（可选）：若用户使用模板中包含数字（如“焦虑程度1-5”），存储为`field_value`。对比时取同模板的最近两次记录，生成文本：“你去年此时焦虑4分，现在2分。”

#### 模块3：人格变更日志（ChangelogForYou）
- **生成方式**：每月1日凌晨自动触发（或者用户手动点击“生成本月日志”）。
- **数据来源**：过去30天所有文字记录（忽略媒体记录）。
- **算法**（纯本地）：
  1. 分词+去停用词（英文停用词表，中文常用词可简单过滤）。
  2. 统计词频TOP 20，与上月TOP 20比较 → 得出“新增关注点”（本月出现而上月未出现的高频词）和“消失的词”。
  3. 语气分析：使用 compromise 或简单情感词典，统计积极/消极词汇比例（可做但不做深度情感分数）。
  4. 活跃时间：统计记录的时间戳分布，计算最频繁的小时段，与前月比较偏移量。
- **输出**：生成一段自然语言文本，存储为一条特殊类型的记录（type="changelog"），显示在时间轴中，用户可加星。

#### 模块4：自传生成器（BioGenerator）
- 用户点击“生成此刻的自传”按钮。
- 提取所有记录的文本内容，按时间顺序拼接，过滤规则：
  - 只包含长度大于10字且包含关键词（“我”“第一次”“终于”“后悔”“不再”“学会”等）的记录。
  - 每年最多取3条。
- 生成结果展示在模态框中，允许用户复制或编辑（编辑后保存为普通记录）。

#### 模块5：归档与仪式（Archive & Ritual）
- **事件检测**：监听新保存的记录，若内容命中正则列表（如`毕业|离职|搬家|分手|手术|手术`），弹出询问：“是否将此阶段归档？”用户确认后，将该事件前后30天的记录打上一个阶段标签（phaseId）。
- **新章节欢迎**：当用户首次创建记录且距离上次记录超过7天时，展示“新章节开始，这是你上一章开始时的记录：……”（找上一个 phase 的第一条记录）。
- **阶段视图**：时间轴旁边显示阶段书签，点击只展示该阶段内容。

#### 模块6：隐私与安全感
- **加密存储**：使用 WebCrypto API 对记录内容进行对称加密（用户设置一个密码，该密码不存储，仅在解锁时输入）。默认不加密（降低门槛）。
- **回顾密码**：设置“回顾密码”后，浏览超过30天的记录时需要输入密码。这是前端模拟，不用于加密，只是交互屏障。
- **备份/导出**：导出全部数据为加密 zip 或明文 JSON，导入同理。

---

### 四、数据模型（TypeScript 类型）

```typescript
interface Record {
  id: string;                 // nanoid
  type: 'note' | 'photo' | 'audio' | 'beacon' | 'question' | 'reply' | 'changelog';
  content?: string;          // 文字内容，或音频转写的文本
  mediaBlobId?: string;      // 若为photo/audio，存储blob的id（单独表）
  location?: { lat, lon, name? }; // 可选
  weather?: string;          // 可选，调用免费API或者用户填写
  timestamp: number;         // 创建时间戳
  starred: boolean;          // 加星
  phaseId?: string;          // 所属阶段
  parentId?: string;         // 回复对象的id，或提问的问题id
  targetDate?: number;       // 仅当 type='question' 时，期待的未来时间戳
  answered?: boolean;        // 问题是否已被回答
  answerRecordId?: string;   // 回答对应的记录id
  metadata?: {               // 扩展
    mood?: number;           // 可选，1-5
    tags?: string[];
  };
}

interface Phase {
  id: string;
  name: string;              // 用户可修改，默认 "毕业季" 等
  startTimestamp: number;
  endTimestamp: number;
  description?: string;
}

interface BlobStore {
  id: string;
  mimeType: string;
  data: Blob;                // 实际存储 IndexedDB 中
}
```

**IndexedDB 表设计（Dexie）**：
- `records` 表：索引 `timestamp`, `phaseId`, `parentId`, `type`
- `phases` 表
- `blobs` 表

---

### 五、关键实现细节

#### 1. 自动保存防抖动与去重
```ts
let saveTimeout: number;
function onInputBlur(value: string) {
  if (value.trim() === '') return;
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    const lastRecord = await getLastRecord();
    if (lastRecord?.content === value) return;
    await saveRecord({ content: value, type: 'note' });
  }, 500);
}
```

#### 2. 随机回望的权重策略
- 避免每次都选到同一条：使用 `Math.random` 结合日期范围，或者维护一个 `lastShownRecordId` 临时存储，保证连续两次不同。
- 被回望过的记录可以标记一个 `lastReflectedAt` 字段，避免短期内重复。

#### 3. 每月日志生成时机
- 在应用启动时检查当前日期是否大于上次生成日志的月份，若是且不在当月已生成，则触发后台计算（Web Worker 以避免界面卡顿）。
- 结果存储为 `type='changelog'`，`content` 为生成的文本。

#### 4. 媒体文件处理
- 拍照：canvas 绘制video帧 → toBlob → 存储到 blobs 表，记录中 `mediaBlobId` 关联。
- 录音：MediaRecorder 生成 blob，同时使用 Web Speech API 进行实时或异步转写（注意：需要用户授权，部分浏览器不支持连续录音，可降级只存音频）。转写文本保存到 `content` 字段。

#### 5. 时间轴性能
- 一次加载最近3年的记录，分页懒加载（虚拟滚动）。
- 折叠/展开状态存储在 localStorage。

---

### 六、UI/UX 设计草图（文字描述）

- **主界面**：左侧为时间轴（垂直列表），右侧为详情面板（默认显示随机回望卡片）。
- **顶部栏**：标题 “TimeCapsule”，加上“新记录”按钮（会聚焦到输入框），加上“生成自传”按钮。
- **输入区域**：固定在底部（类似聊天输入框），默认显示一句话输入框+四个小图标（相机、录音、打点、随机模板）。
- **时间轴**：
  - 年标题（黑色大号字）→ 下面显示5颗星标记录（加星按钮可点击）→ 然后显示一排圆点（代表普通记录），鼠标悬浮显示日期和预览。
  - 点击任意记录，右侧展开详情：内容、媒体、提问/回复按钮、归档按钮。
- **暗色模式**：默认跟随系统。

---

### 七、开发顺序（MVP 优先）

**Phase 1（核心输入+时间轴）**：
1. 搭建 React + Vite + Dexie 项目。
2. 实现 records 表的 CRUD。
3. 一句话记录 + 自动保存。
4. 时间轴视图（只显示文字记录，按年折叠，不加星标）。
5. 基础详情面板展示。

**Phase 2（互动对话）**：
1. 随机回望卡片 + 回复功能（生成 parentId 记录）。
2. 提问给未来：创建 type='question'，设置 targetDate，定时提醒（简单检查当前时间是否超过 targetDate，在应用启动时弹出通知）。
3. 在时间轴上显示回复的缩进关系。

**Phase 3（人格日志+模板）**：
1. 实现 monthly changelog 生成（使用 compromise 或自定义规则）。
2. 模板问题库 + 随机抽问。
3. 变量对比（如数字字段）。

**Phase 4（媒体+仪式）**：
1. 拍照、录音、打点功能。
2. 事件检测与阶段归档。
3. 导出/导入备份。

**Phase 5（优化与安全）**：
1. 回顾密码（前端拦截）。
2. 加密存储（可选）。
3. 性能优化（虚拟滚动）。

---

### 八、具体交付给 AI 的代码生成提示（可复制）

如果现在让 AI 写代码，你可以按模块逐个提供以下提示：

> “实现 React 组件 RecordInput，包含一个 textarea，失去焦点自动保存到 IndexedDB。使用 Dexie 的 `db.records.add`。保存前先获取最后一条记录避免重复。组件内使用 useState 存储当前输入值。”

> “实现 Timeline 组件，从 Dexie 查询所有 type='note' 的记录，按年份分组。每年默认只显示前5条加星记录（starred=true），其余记录用一个点数控件表示隐藏内容。点击点数展开当年所有记录。”

> “实现 RandomFlashback 组件：在应用顶部显示一条卡片，内容是随机选中的一条日期超过30天前的记录。卡片下方有一个输入框用于回复，回复时新建一条记录并设置 parentId。”

> “实现一个后台 Web Worker，每月1号在应用启动时运行，聚合最近30天的所有文字记录，统计词频变化，生成一段自然语言文本，存入 records 表 type='changelog'。”

> “实现拍照功能：使用 `getUserMedia` 展示视频预览，点击拍照将 canvas 转为 blob 存储到 blobs 表，同时生成一条 type='photo' 的记录。”

> “实现阶段归档检测：每次新增记录时，检查 content 是否匹配正则列表 /毕业|离职|搬家|分手|入职|手术/，如果匹配则弹出对话框让用户确认，确认后创建新的 phase 并将该记录前后30天的记录的 phaseId 设置为该 phase。”

---

### 九、测试与部署

- 本地测试：`npm run dev`，使用 Chrome DevTools 的 Applications → IndexedDB 查看数据。
- 构建：`npm run build`，产出静态文件，可部署到 Vercel/Netlify（注意：IndexedDB 是纯前端，无需后端）。
- 如果希望作为桌面应用，可以后续使用 Electron 包装，但 MVP 保持 Web 版即可。

---

### 十、哲学提醒（给未来的你）

这份施工方案不是为了做一个万能软件。而是为了让你 **敢开始写**。  
你此刻写下的每一行代码，都是你人生记录的一部分。当你完成这个软件，并看到自己第一次 commit 的时间戳，你会明白：**最好的记录方式，就是创造记录的工具本身**。

开始吧。在终端里敲下 `npm create vite@latest timecapsule -- --template react-ts`。
