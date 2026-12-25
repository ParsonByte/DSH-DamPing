<p align="center">
  <img src="icon.svg" alt="星澜图标：两层蓝紫圆角窗口" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>让 DSH 更顺手，也更像你。</strong>
</p>

<p align="center">
  DamPing（星澜）是 DeepSeek Harness 的界面、交互与本地洞察增强插件：把模型选择与推理控制、智能体团队协作、提示词优化、`/damping btw` 会话内旁问、可持久化的自定义背景、星澜用量工作台、上下文 / 团队工作台与自动压缩增强，收进一套克制、统一、跟随主题的体验里。
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.4.0-alpha.1" src="https://img.shields.io/badge/DSH-0.4.0--alpha.1-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7.0-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
  <img alt="ECharts 6" src="https://img.shields.io/badge/ECharts-6-5470C6.svg">
  <img alt="Runtime dependencies: zod and schemastery" src="https://img.shields.io/badge/runtime_deps-zod_%2B_schemastery-3178C6.svg">
</p>

<p align="center">
  <a href="README.md"><strong>简体中文</strong></a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="#项目介绍">项目介绍</a> ·
  <a href="#核心能力">核心能力</a> ·
  <a href="#安装与使用">安装与使用</a> ·
  <a href="#功能说明">功能说明</a> ·
  <a href="#配置说明">配置说明</a> ·
  <a href="#数据费用与隐私">数据与隐私</a> ·
  <a href="#开发与验证">开发与验证</a>
</p>

## 项目介绍

DamPing（星澜）不是替换 DSH 的独立应用，而是围绕 DeepSeek Harness 日常界面的增强层。它在 DSH 公开的槽位、服务与主题体系之上工作：模型能力来自目录快照，背景与笔记写入本地数据目录，用量与上下文在 Host 本地聚合，压缩委托官方引擎，提示词优化、会话回顾、会话交接与旁问子会话调用当前会话模型。

它覆盖 DSH 的多个高频入口：

- **输入框的模型席位**：用 Codex 风格面板完成模型切换、推理档位调节与智能体团队控制。
- **提示词优化**：在模型选择器右侧用圆形 ✨ 按钮优化当前草稿；支持图片参考、暂停 / 继续、可编辑快捷键、打字机预览、确认发送与回退原文。
- **`/damping btw` 旁问**：在可拖动、可调整大小的悬浮窗中使用 DSH 的对话页面和输入框临时提问与追问，可拖动、调整大小，支持最小化与清除，不写入主上下文。
- **`/recap` 会话回顾**：只读回顾当前会话，支持最近 N 个用户轮次或全部；结果显示在会话内浮层，可复制、重试、关闭（Escape），不写入历史或后续上下文。
- **`/handoff` 会话交接**：生成结构化交接笔记并保存，创建同一工作区的新会话且只复制笔记；支持附加说明，重试复用已保存笔记，不重复创建会话。
- **会话工具包（`dsh-session-kit`）**：会话行「…」菜单新增「删除会话」（确认后永久删除日志、工作区记录和投影缓存；活会话先释放 handle 再删）；输入 `/clear` 在当前工作区新开一条空白会话；会话在后台跑完时弹系统通知，点击回到该会话；模型路由以 `INVALID_REQUEST`/400 等拒绝请求体时自动压缩一次并重试。
- **磁盘占用（`dsh-gc`）**：在 Settings 新增「磁盘占用」一节，查看 DSH 数据目录（`$DSH_HOME`，默认 `~/.dsh`）的总占用、按类别与文件类型的分布，以及可释放的缓存、旧日志、临时文件和长期无引用附件；清理前需二次确认，删完重新扫描并报告释放量。附件对账在任一会话日志不可读或没有本地日志时自动跳过。
- **自动上下文压缩增强**：在 DSH 官方压缩服务与 token 计量之上提供回合结束预检、空闲兜底、轻量剪枝、结构化摘要校验、滑动窗口、约束保护与历史恢复。
- **自定义背景**：在设置中管理静态与动态背景，由当前 Host 持久保存并通过带鉴权的同源接口提供。
- **星澜工作台**：左侧面板与浮层菜单提供 **概览 / 请求 / 会话 / 上下文** 四个分区。
- **会话内的上下文与团队工作台**：会话顶部「上下文」「团队」标签页、右侧「上下文」面板、会话面板「星澜」卡片、助手回复跳转，以及 `/damping` 命令弹窗。
- **插件偏好设置**：在 **Plugins → dsh-damping → Configuration** 中调整入口、视图、自动压缩与系统提示词偏好，修改经 DSH Config 持久化并即时生效。

当前适配 DSH `0.4.0-alpha.1`（`engines.dsh: ^0.4.0-alpha.1`）；DSH 0.4.0 已原生支持工作区多文件夹（workspace environments），星澜已移除原先重复的工作区编辑器与文件夹权限功能，请使用 DSH 自带的工作区编辑入口。npm 包名为 `dsh-damping`，中文界面名为 **星澜**，英文产品名为 **DamPing**。模型选择器以 `priority: -1` 遮蔽 `conversation.input.model` 席位，不重新声明其子槽位；停用或卸载插件后，官方选择器会自动恢复。

## 核心能力

| 模块 | 在哪里 | 你能做什么 |
| --- | --- | --- |
| 模型与推理 | 输入框底部 → 模型面板 | 切换与搜索模型，拖动或键盘调节推理强度，恢复默认档位。 |
| 智能体团队协作 | 模型面板右上角 / 输入框左侧 | 一键开启；关闭前经过风险确认；在输入框查看开启状态。 |
| 提示词优化 | 模型选择器右侧的圆形 ✨ 按钮 | 用当前会话模型优化草稿；可参考草稿图片，暂停 / 继续预览，使用可编辑快捷键触发，确认后发送或回退原文。 |
| `/damping btw` 旁问 | 输入 `/damping btw <问题>`（兼容 `/btw <问题>`），或从斜杠命令菜单「星澜」分组选择「旁问 damping btw」 | 在可拖动、可调整大小的悬浮 Chat 窗中临时提问与追问，使用 DSH 对话页面和输入框；可拖动、调整大小，最小化后在右下角显示「旁问」恢复按钮；支持清除并关闭，不进入主会话上下文，不提供工具。 |
| `/recap` 会话回顾 | 输入 `/recap`、`/recap 10` 或 `/recap all`，或从斜杠命令菜单「星澜」分组选择「会话回顾」 | 用当前会话模型生成只读回顾；浮层支持复制、关闭、Escape、失败重试和空会话提示，不写入会话历史或后续上下文。 |
| `/handoff` 会话交接 | 输入 `/handoff` 或 `/handoff <附加说明>`，或从斜杠命令菜单「星澜」分组选择「会话交接」 | 生成并保存交接笔记，创建同工作区的新会话并只复制笔记；结果浮层显示新会话并可打开；失败保留草稿，重试不重复写笔记或建会话。 |
| 会话工具包 | 会话行「…」菜单 / `/clear` / 系统通知 | 永久删除会话（含活会话释放）、开启同工作区空白会话、后台完成通知；请求被拒时自动压缩重试。 |
| 磁盘占用 | 设置 → 磁盘占用 | 查看数据目录的总占用、分类与文件类型分布、四类可释放垃圾；先扫描后确认清理，并核对附件引用。 |
| 自动压缩增强 | 自动触发 / `compress_context` / 自动压缩偏好 | 阈值前预警、回合结束预检与空闲兜底；结构化摘要校验、约束保护、滑动窗口与历史检索。 |
| 自定义背景 | 设置 → 通用设置 → 常规 → 背景 | 选择静态或动态素材、解码预览、应用、更换与移除持久化背景。 |
| 星澜菜单 | 左侧全局面板列表 → 星澜 | 打开浮层菜单，在概览、请求、会话、上下文四个分区之间切换。 |
| 星澜工作台 | 星澜 → 概览 / 请求 / 会话 / 上下文 | 查看 Token 用量、费用估算、趋势、模型速度、热力图、会话画像、上下文树图与时间线；四页内嵌上下文洞察卡片。 |
| 上下文与团队 | 会话顶部标签 / 右侧边栏 / `/damping` / 会话面板 / 回复动作行 | 检查上下文组成、差异、历史、文件与命令；查看 Agent 网络、协作时间线与任务；在会话旁或弹窗中快速查看当前上下文。 |
| 偏好设置 | Plugins → dsh-damping → Configuration | 设置上下文入口位置、团队标签页、会话卡片、洞察显隐、默认范围 / 粒度 / 指标、排序与系统提示词前后缀。 |
| 原生质感与无障碍 | 以上全部界面 | 跟随 DSH 深浅主题；键盘可操作；焦点与弹窗可预期；尊重减少动态效果设置。 |

## 安装与使用

### 环境要求

- DSH `0.4.0-alpha.1`（`package.json` 声明 `engines.dsh: ^0.4.0-alpha.1`）；
- 本地构建需要 Node.js 24+ 与 npm；运行时依赖为 `zod` 与 `@deepseek-ai/schemastery`。

### 安装

1. 在 DSH 的 **插件** 页面选择 **添加插件**，输入包名 `dsh-damping` 安装并启用；也可以直接选择本仓库目录，或让 Agent 通过 `plugin_manager` 的 `install_bundle` 安装。
2. 命令行方式：`dsh plugin --profile <profile> add dsh-damping`。
3. 本仓库当前以本地链接方式安装在 `desktop` profile 中；修改源码后先重新构建，再在 **Plugins** 中重新启用 `dsh-damping` 让 DSH 重新组合加载。

### 上手

- 打开输入框底部的模型面板：切换模型、拖动或键盘调节推理档位，并在面板右上角开启或关闭「智能体团队协作」。
- 输入文字后点击模型选择器右侧的 ✨ **优化提示词**按钮：草稿中的图片会一并参考；优化结果以打字效果写回输入框，可点击原有发送按钮发送，或点击回退按钮恢复原文。
- 在输入框输入 `/damping btw <问题>`（兼容 `/btw <问题>`），或从斜杠命令菜单的 **星澜** 分组选择「旁问 damping btw」后在 DSH 输入框中输入问题；旁问会在悬浮 Chat 窗中打开（标题栏可拖动、右下角可调整大小；默认位于右侧居中）；标题栏的横线图标按钮是「最小化」（不收回侧边栏，只在右下角留下「旁问」恢复按钮），× 图标按钮是「清除并关闭」，会归档当前旁问并关闭窗口。
- 输入 `/recap`、`/recap 10` 或 `/recap all`，或从斜杠菜单的 **星澜** 分组选择「会话回顾」，在只读浮层中查看当前会话的回顾；浮层支持复制、关闭、Escape 和失败重试，空会话会提示先开始对话。
- 输入 `/handoff` 或 `/handoff <附加说明>`，或从斜杠菜单的 **星澜** 分组选择「会话交接」，生成并保存交接笔记；成功后从结果浮层打开同工作区的新会话。
- 在 **设置 → 通用设置 → 常规 → 背景** 选择或移除自定义背景。
- 从左侧 **星澜** 打开用量与上下文工作台；会话顶部有「上下文」「团队」标签页，右侧边栏有「上下文」面板，输入 `/damping` 可打开居中的上下文弹窗。
- 在 **Plugins → dsh-damping → Configuration** 调整偏好，修改即时生效。

### 更新与重载

```sh
npm ci
npm run verify
```

`npm run verify` 会执行严格类型检查、完整测试套件、Host / Client 构建与两个入口的语法检查。构建后在 DSH 的插件管理中重新启用 `dsh-damping`（或调用 `plugin_manager.set_plugin`，目标 `include:damping`、`enabled: true`）。源码结构见「[开发与验证](#开发与验证)」。

## 功能说明

### 模型与推理控制

- Codex 风格推理滑条：20px 轨道、28px 白色旋钮、10px 内缩几何；支持点击、拖动与 `←` / `→` / `↑` / `↓`、`Home`、`End` 调档，松手吸附并提交。
- 填充色随档位位置连续变化，最高档叠加蓝紫峰值；22 颗确定性星尘只在已填充层内穿行，密度与速度随档位增长。
- 模型列表按提供方分组，展示名称、角标与当前选中项；模型多于 4 个时出现搜索框，支持方向键、`Home` / `End` 与 `Enter`。
- 加载、空目录、部分提供方失败、目录失败、无匹配搜索与缺少推理元数据各有独立状态、说明与重试入口；复位按钮恢复当前模型默认档位。
- 模型选择、推理档位与团队状态来自 DSH 会话投影与目录服务；插件不保存自己的选择状态，也不发明模型未公布的档位。

### 智能体团队协作

- 模型面板右上角的圆形团队按钮读取标准 `agentTeam` 会话投影，并通过 `remote.agentTeams.setEnabled` 保存。关闭时点击一次直接开启；开启时再次点击进入关闭确认。
- 关闭确认沿用 DSH 官方风险确认的交互：警告图标、说明、必选确认复选框与主按钮均由本地标记与官方主题 token 实现；未勾选「我已了解这些风险，并愿意继续」前不能确认关闭。
- 弹窗支持 `Escape` / 遮罩 / 取消，具备焦点陷阱与归还、保存中锁定与失败内联提示；按钮状态只在投影更新后改变。开启后输入框左侧会出现「团队协作」静态状态文字与图标。

### 提示词优化

- 模型选择器右侧有一个独立的圆形 ✨ 按钮。普通状态完全复用官方发送按钮的蓝色 token `--dsw-alias-button-info-fill`、悬停 `--dsw-alias-button-info-hover`、白色图标 `--dsw-alias-label-on-color`，同为 32px 正圆、相同圆角与原生工具栏间距 / 对齐，不使用自定义渐变或描边。
- 优化中按钮保持满色蓝底，显示白色 SVG 圆形进度环与暂停图标，并出现 2px 白色呼吸边框（1.8 秒缓入缓出循环明暗变化）；优化完成、失败或回退后恢复正常无边框状态。`prefers-reduced-motion` 下停止呼吸与旋转动画。
- **暂停 / 继续**：优化过程中按钮可点击或通过快捷键切换暂停 / 继续。等待模型返回时暂停会保留待写入结果，打字预览时暂停会冻结当前草稿；暂停后进度环停转、显示继续图标并停止呼吸动画，恢复后从当前位置继续。
- **可编辑快捷键**：空闲时可用快捷键触发优化，默认 `⇧⌘E`（桌面端 Windows/Linux 及 Web macOS/Windows 为 `Ctrl+Shift+E`；Web Linux 默认未绑定），优化中同一快捷键切换暂停 / 继续。**设置 → 通用设置 → 快捷键 → 编辑快捷键** 中显示可搜索的「优化提示词」条目、当前按键与右侧铅笔录制入口，底部「恢复全部默认」会一并重置该快捷键；按键完全由 DSH 快捷键偏好管理，不在插件内写死。
- 点击后读取当前草稿，通过同源鉴权路由 `/api/dsh-damping/prompt/optimize` 使用当前会话选择的模型优化；Host 调用官方 `ctx.llm.stream`（purpose `damping-prompt-optimize`，45 秒超时，最大 4096 输出 tokens），不自动发送消息、不写会话日志、不持久化提示词正文或优化结果。
- 草稿中的图片会随请求一起发送：Client 只从当前 `attachmentIds` 中经官方 `conversation.resolveDraftAttachments` / `serializeDraftAttachments` 解析图片（PNG / JPEG / WebP / GIF，最多 8 张、base64 合计不超过 24 MiB）；Host 经官方 `ctx.attachments.admitPromptContent` 校验、规范化并引用图片，再作为多模态内容交给当前模型。普通文件附件不参与优化。
- 系统指令禁止描述附件本身、文件名、尺寸、分辨率或截图质量；模型需结合用户目标，把图片中相关的图标 / 界面元素（形状、细节、颜色、层级、间距、状态、目标效果等）改写成专业、自然口语化、AI 可直接执行的修改指令。
- 结果以打字效果逐步替换草稿（`prefers-reduced-motion` 下直接替换），预览期间显示圆形回退按钮，可一键恢复原草稿；用户确认后点击原有发送按钮发送，或继续手动编辑。等待优化期间修改草稿或附件不会被旧结果覆盖；失败时保留原文并显示本地化错误；空白草稿、锁定或提交中的输入框不触发优化。

### 旁问（`/damping btw`）

- 输入 `/damping btw <问题>` 可直接提问，并兼容 `/btw <问题>`；从斜杠菜单「星澜」分组选择「旁问 damping btw」会把 `/damping btw` 命令放入 DSH 输入框，由 DSH 原生对话输入框继续输入问题并发送。旁问候选与 `/damping` 共用同一个「星澜」分组和来源。
- 旁问使用 DSH 自己的对话页面和输入框，不再是插件自造的面板或聊天界面：首次调用通过同源鉴权 POST `/api/dsh-damping/btw/fork`，由 Host 调用官方 `sessionController.forkSession` 从当前会话最近已开始的轮次分支出一个隐藏的 side 子会话（记录 `origin: 'side'` 与 `parentSession`，并清除继承的待处理输入、todo、计划模式与目标），并在插件提供的悬浮窗中显示 DSH 原生 `conversation.content` 的 Chat 页面与输入框，复用原生消息渲染、输入框和消息操作。悬浮窗由插件在 `shell.overlay` 中承载，提供可拖动标题栏、右下角调整大小和默认右侧居中位置；对话框页面与输入框仍全部是 DSH 原生的。再次调用同一主会话的旁问会复用该 side 子会话及已打开的悬浮窗。
- 悬浮窗标题栏只保留 **最小化**（横线）和 **清除并关闭**（×）两个图标按钮。最小化会直接关闭旁问悬浮窗（不会收进侧边栏），并在右下角（DSH 右侧栏按钮旁）保留一个带「旁问」文字的恢复按钮，点击即可重新以悬浮窗打开同一个子会话（打开、最小化、关闭与恢复都有 GSAP 动效，减少动态效果时立即切换）；× 是「清除并关闭」：使用 DSH 官方归档接口停止并归档当前旁问子会话（不可用时仅取消），然后关闭悬浮窗；下次 `/damping btw` 会新建一个旁问子会话。当前会话没有完成的对话轮次时会提示先完成一轮对话。旁问窗口会隐藏从主会话继承的 DSH 目标进度条（GoalBar）；主会话里的目标条保持显示。
- 旁问子会话对主会话隔离：事件只写入 DSH 为 `origin: 'side'` 创建的子会话及其持久日志，不写入主会话，也不进入后续主会话上下文；主会话的模型、预设、上下文和工具状态不变。Host 对所有 `origin: 'side'` 的子 Agent 应用只读策略：通过每个 Agent 作用域的 `tools.restrict({ allow: [] })` 移除继承工具，用 `tools.guard` 拒绝残留工具调用，并注入只读系统提示词。星澜的用量 / 会话统计和项目会话洞察会排除这些 `origin: 'side'` 子会话，避免继承历史被重复统计，也不会让旁问以同名会话卡再次出现。
- 旁问新增同源鉴权 `POST /api/dsh-damping/btw/fork`（只接受有界的 `sessionId` 与本地化标题），不产生插件自定义持久化文件；对话和 side 会话存储由 DSH 自己的会话存储管理；悬浮窗位置 / 大小是插件当前页面的内存状态，不写插件文件，也不修改 DSH 侧栏。

### 会话回顾（`/recap`）

- 输入 `/recap` 生成当前会话的只读回顾；`/recap <N>` 只回顾最近 N 个用户轮次（N 为正整数，最大 10000）；`/recap all` 回顾整个会话。也可以从斜杠菜单的 **星澜** 分组选择「会话回顾」后在 DSH 输入框中确认。
- 回顾由当前会话选择的模型生成，使用 DSH 官方 `ctx.llm.stream`（purpose `damping-recap`，32768 输出 tokens，300 秒超时）。Host 只读取当前会话自己的持久事件并构造有界摘录；提示词、转录和生成结果都不会写入会话日志、插件文件或缓存，也不会触发压缩、改变模型、预设或工具状态。
- 结果显示在插件自有的会话内浮层中，支持复制与复制反馈、重新生成、关闭按钮与 Escape；正文使用清晰的章节层级和行内代码样式，并提供滚动提示与截断提示。关闭或按 Escape 后焦点回到输入框；切换会话或卸载浮层会取消仍在进行的生成并清理状态，打开中的浮层不会因缓存 TTL 被突然驱逐。失败时保留浮层并提供重试；没有可回顾的用户消息时，浮层会提示先开始一段对话。
- `/recap` 不写入 `command/run` 事件，不进入后续主请求上下文；浮层中的 Markdown 只作为 React 文本渲染，不执行 HTML。

### 会话交接（`/handoff`）

- 输入 `/handoff` 生成当前会话的结构化交接笔记；`/handoff <附加说明>` 会把附加说明追加为独立小节，并且重试时不会重复出现。
- Host 通过当前会话模型生成笔记，保存到现有 `$DSH_HOME/data/dsh-damping/handoff-notes` 存储，再通过官方 `sessionController.create` 创建同工作区新会话，只把交接笔记复制给新会话；旧会话的日志、上下文和模型状态不变。创建时优先传出源会话所属的 workspaceId，让新会话真正归入该工作区并出现在侧栏；只有找不到归属时才回退到 cwd。
- 生成预算为 32768 输出 tokens、300 秒超时（Client 多等 10 秒后中止），为会先消耗隐藏 reasoning tokens 的模型留足空间；生成期间显示可取消的「正在生成交接笔记」浮层；取消会中止请求并回到可编辑的草稿，已保存的笔记不会回滚。
- 同一个源会话只保留一份自动生成的交接笔记，并记录它覆盖到的源事件 `cursor`。源会话没有新事件时，再次执行 `/handoff` 会直接复用这份笔记，不再调用模型，只创建新会话；有新事件才生成并替换上一份自动笔记。`write_handoff_note` 写入的手动笔记不受影响。新会话复制到的笔记也记为当前笔记（cursor -1），之后从该会话再次交接不会累积重复摘要。
- 交接事务按 `handoffId` 记录“笔记已保存 / 会话已创建 / 完成”阶段；保存笔记后创建会话失败、或创建会话后复制笔记失败时，再按 Enter 重试会复用已保存笔记和已创建会话，不会重复写入或重复建会话。新会话创建成功后即使请求随后被取消，也会继续复制笔记并完成记账，避免留下没有交接上下文的新会话；复制时会合并新会话里已经写入的手动笔记，而不是整份覆盖。
- 同一个未决 attempt 绑定到当前标签页与 `(附加说明, 语言)` 请求指纹，并在收到结果前保存在 sessionStorage；刷新页面后仍可收敛未知结果。已完成的同一 `handoffId` 只有在请求指纹和源会话 cursor 都未变化时才直接复用，继续工作或修改附加说明会按新交接处理。
- 成功后先短暂显示命令结果浮层，再自动切换到刚创建的新会话；客户端导航服务不可用时保留该结果浮层，显示笔记已保存、新会话标题和“打开新会话”，并标注是否复用了现有笔记、笔记覆盖到的事件序号以及是否基于 80,000 字符截断摘录。失败保留输入框草稿并给出稳定错误。结果不进入主会话模型上下文，也不写入会话消息。

### 自动上下文压缩

- **统一计量与多条件触发**：Host 用官方 `ctx.tokenMeter` 计量占用；`agent/turn-stopping` 时调用官方 `compactIfNeeded(agent, 'pressure', signal)` 预检，官方阈值、保留尾段与工具结果剪枝全部沿用。会话进入空闲且占用达到所选阈值（90% 默认 / 85% / 80% / 关闭）时，通过官方 `compactNow` 在 `runMaintenance` 中兜底；官方溢出恢复与 `/compact` 继续生效，并尊重官方 `auto: false` 仅手动模式。
- **预警与主动压缩**：占用达到触发阈值前 10 个百分点时，通过 `dsh-damping:compaction-warning` 动态上下文提醒 Agent。`compress_context` 工具优先按 turn 边界立即调用官方 `compactRegion` 做滑动窗口压缩，条件不足或忙碌时再调度空闲 `compactNow`；自动模式关闭时仍可手动使用。
- **由轻到重与防抖**：空闲兜底先调用官方 `toolResultPruner.pruneSession` 轻量剪枝并复测；只有仍超阈值才摘要。连续尝试至少需要 2% 窗口（最低 1024 tokens）的新增占用；失败按 1 分钟起指数退避至 15 分钟，忙碌或已取消的尝试跳过。
- **结构化摘要与验证回退**：通过官方 `llm/stream` 为 `purpose: 'compaction'` 的请求追加 `task_overview / current_state / important_discoveries / next_steps / context_to_preserve` 五个字段并做结构校验，拒绝工具调用、无文字输出或缺失字段；随后用 `purpose: 'compaction-probe'` 做 PASS/FAIL 语义复核，官方 finish reason 仍负责拒绝截断。摘要被拒时经官方 `compaction/summary-error` 先剪枝工具结果并让官方重试。
- **滑动窗口、约束与硬截断**：回合结束与 `compress_context` 使用按 turn 边界选择的窗口，默认保留最近 2 个用户轮次；自动提取真实用户消息中的原话约束，通过独立 system prompt section 重注入（可关闭）。官方摘要事务失败时，以 DSH 合法 `user/message` replacement 做硬截断兜底，只移除最旧消息组并保留可搜索的完整日志。
- **历史与交接**：`search_session_history` 搜索完整持久日志（含被压缩隐藏的消息、工具调用 / 结果与摘要）；`write_handoff_note` / `read_handoff_notes` 把笔记按会话 SHA-256 持久保存到 `$DSH_HOME/data/dsh-damping/handoff-notes` 并重注入系统提示；`new_context` 通过官方 `sessionController.create` 新建同工作区会话并复制笔记（返回新会话 id，需在界面打开）。

### 星澜工作台

- 左侧全局面板列表的「更多」下方新增「星澜」入口与线性单色图标；点击打开与 DSH 菜单同材质的浮层菜单，包含 **概览 / 请求 / 会话 / 上下文** 四项；已访问分区保持挂载，切换后保留范围、筛选、展开与滚动状态。
- **概览** 展示总 Token、输入 / 输出、缓存读取与命中率、会话数、调用次数与估算费用、时间范围环比、用量趋势、Token 构成环图、本期洞察、模型用量与最近会话；支持今天 / 24 小时 / 7 天 / 30 天 / 全部范围、手动刷新与后台静默刷新。
- **请求** 展示请求次数、Token、缓存命中率、输出速度、平均耗时与估算费用；趋势可在 Token / 费用 / 请求间切换；模型速度表、最近 53 周日历热力图与可搜索 / 筛选的请求明细（最新 200 条、40 条分批）均可展开查看。
- **会话** 展示会话数、Token、缓存读取、活跃时长、项目数与估算费用；「项目与模型」「工具使用 / 按时段」「会话形态」图表可切换；最耗会话与项目会话可打开「会话画像」弹窗，查看 Token / 调用 / 工具 / 缓存 / 时长 / 估算费用与模型占比。
- **上下文** 展示当前会话的上下文窗口、已用 / 剩余 Token、缓存命中率、组成树图、可筛选内容项与逐请求时间线；支持在不同会话间切换并固定当前查看的会话。
- 四页内嵌原生上下文洞察卡片：概览为 26 周流式活跃度热力图；会话为技能加载 / 命令执行汇总与按项目分组的项目会话卡片；上下文为按会话统计的计费 Token 构成环图。洞察卡片不另起标题、范围栏或分隔线，并与页面快照一起渲染。
- 请求耗时、首字耗时与速度从 `assistant/message`、`step/start` 与流式时间戳推导；缺少计时数据时显示「—」。DSH 会话日志没有官方账单、失败或重试状态，页面不会编造这些字段。后台轮询会在指针或输入焦点停留在内容上、或分区隐藏时暂停；刷新失败保留上一份快照并显示可重试提示。

### 上下文与团队工作台

- **会话顶部标签页**：「上下文」提供组成、Token / 耗时统计、逐请求时间线、可展开提示词 / 消息 / 推理 / 工具参数与结果 / 系统提示词分块差异的上下文浏览器、上下文事件、文件活动与命令执行；「团队」提供 Agent 网络、跨 Agent 协作时间线、协作任务与事件检查。
- **右侧边栏「上下文」面板**：与主视图共享同一份数据源，可在聊天旁查看或切换位置；**会话面板「星澜」卡片**可折叠，显示当前上下文用量、增量 / 时间线段与工具 / 命令 / 技能 / 子 Agent 四列统计。
- **命令与跳转**：输入 `/damping` 或从 `/` 菜单选择会打开居中命令弹窗，复用当前上下文组成与浏览器；助手回复操作行提供上下文跳转按钮（与「星澜」上下文一致的线性层叠图标），打开侧边面板或上下文标签并定位到对应步骤。
- **折叠、历史与回放**：Host 通过 `sessionProjections` 注册 `dampingContextTimeline`、`dampingContextHeaders`、`dampingContextActivity`，以事件形状驱动的 fold 处理压缩、剪枝与替换归档，保留逐请求的历史组成；detail / delta / facts / history / heads / commands / snapshot / overview / fleet / skills / attachment / backfill 等同源只读路由按需回填完整日志。上下文数据面保持只读，不写会话日志。
- 所有数据表格与详情弹窗均支持 `role="dialog"`、`aria-modal="true"`、遮罩 / 关闭按钮 / `Escape` 关闭、Tab 焦点陷阱与关闭后焦点归还；弹窗内部滚动，不推动页面主体。

### 自定义 DSH 背景

- 支持静态 `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO` 与动态 `GIF / APNG / 动态 WebP / MP4 / WebM`；按文件实际字节识别格式，不依赖扩展名，单文件上限 25 MB。
- 选择弹窗支持拖放或本地文件选择、解码预览、应用背景、更换、二次确认移除与取消保存，并有 60 秒超时保护；失败在原地提示，取消替换不会残留半透明或旧图层。宽 / 低分辨率素材自动铺满并居中裁切；动态素材循环播放。
- 背景由当前 Host 持久保存在 `$DSH_HOME/data/dsh-damping/background`，通过带鉴权的同源路由 `/api/dsh-damping/background` 与 `/meta` 提供，刷新、重启及连接同一 Host 的浏览器都共享。
- 背景显示通过 DSH 主题 token 层透出素材；仅把对话内容根层的 `--dsw-alias-bg-base` 调为 35% 表面色（输入区底部渐变也使用该 token）；侧栏 34% / 46%、菜单 88% 与遮罩 72% / 68% 保持原值，让背景图保持明显可见避免背景图把整个界面冲得过透，遮罩与标签颜色经过深浅主题与纯黑 / 纯白极端素材的对比度校验。`prefers-reduced-motion` 下暂停动态背景并恢复默认界面。在 macOS 上，背景层及其后代恢复 `-webkit-app-region: initial`，避免 Electron 把全屏门户当作 no-drag 区域而吞掉主窗口的拖拽区域。

### 视觉与无障碍

- 所有界面使用 DSH 语义主题 token，并遵循 DSH 的 radius、elevation、typography 与 focus 变量；界面跟随 DSH 深浅主题，文案跟随 DSH 在中国简体中文与英文之间切换。只有全圆控件使用 `corner-shape: round` 保持正圆；普通圆角沿用 DSH 的全局平滑曲线。
- 滑块、模型列表、按钮与弹窗均支持键盘操作；提供 `aria-label` / `aria-valuetext` / `aria-busy` 与可见焦点环，关闭弹窗后把焦点还给触发控件。
- 非图表编排动效由 GSAP core 驱动；图表由 ECharts 6 按需渲染、读取 DSH 主题 token、随主题切换重绘并合并更新。`prefers-reduced-motion` 下关闭非必要过渡与动画，数据表仍可在无障碍弹窗中查看。
- 共享基础件复用 DSH 0.4 模块表基线里的 `@deepseek-ai/dsh-client-ui-primitives`（如 StateDot、Tooltip、MarkdownText、JsonTree、Menu、Tag、FileTypeIcon 等），由本地 `src/components/ui-kit.tsx` 转出；其余交互使用插件自有的纯 CSS 与插件专用组件，不依赖 Tailwind，也不在运行时导入其他功能插件。

## 配置说明

配置入口：**Plugins → dsh-damping → Configuration**。Host 导出 schemastery `Config`；Client 通过 `configForms` 的 `damping` 命名空间持久化并即时应用，Prompt 前后缀在 Host 端注入。当前分组与选项如下：

- **入口**：上下文面板入口（全部 / 仅标签页 / 仅侧边栏 / 隐藏）；上下文洞察显隐；团队标签页显示；会话面板「星澜」卡片显示。
- **视图**：默认概览范围；时间线粒度（步 / 轮）；展示方式（全量 / 增量）；右轴指标（耗时 / 速度 / 缓存命中率 / 关闭）；自动总览步数（100 / 200 / 300 / 关闭）；上下文浏览器对比基线（步 / 轮）；工具定义排序；文件活动排序；上下文洞察余额来源。
- **自动压缩**：回合结束预检（开启 / 关闭）；空闲兜底阈值（90% / 85% / 80% / 关闭）；缓冲预警（开启 / 关闭）；结构化摘要（开启 / 关闭）；用户约束直达通道（开启 / 关闭）。
- **提示词**：系统提示词前缀与后缀；拼接在所有会话系统提示词最前 / 最后，对所有代理（含子代理）生效，修改从下一轮对话开始应用。

## 数据费用与隐私

- **本地数据**：插件自身数据仅保存在 `$DSH_HOME/data/dsh-damping/` 下（背景素材、以会话 SHA-256 命名的交接笔记）以及 `$DSH_HOME/storages/dsh-damping/` 的缓存（价格表与概览缓存）。用量聚合、上下文投影与历史回放读取当前 DSH Host 的会话日志；旁问子会话由 DSH 自己的 `origin: 'side'` 会话存储管理，不由插件额外写入数据文件。
- **会话与压缩**：DamPing 不直接改写会话日志；自动压缩通过 DSH 公开的 `ctx.compaction` / `ctx.toolResultPruner` 服务委托官方后端，工具结果剪枝、压缩事件与摘要写入、锁、保留策略和溢出恢复都由官方后端负责。压缩监督器只解析当前 Agent 预设作用域内的官方服务，不复制摘要或保留策略。
- **提示词优化**：路由只接收当前会话的 `sessionId`、草稿与可选图片；模型来自该会话当前 Agent 的选择，不接收客户端指定 provider、model 或文件路径。草稿中的图片由官方 `ctx.attachments.admitPromptContent` 校验并持久化；提示词正文与模型输出不落盘、不写会话日志。优化失败或取消不会发消息。
- **`/recap` 会话回顾**：同源鉴权 POST `/api/dsh-damping/recap` 只接收 `sessionId`、`scope`（`all` 或正整数用户轮次）和 `language`（`zh` / `en`）；Host 通过官方 `sessionQuery.observeSession` 读取当前会话自己的事件，构造有界摘录后调用当前会话 Agent 的模型。转录和回顾不落盘、不写会话日志、不写入后续上下文；错误只返回固定错误码，不包含转录、模型输出或内部路径。
- **`/handoff` 会话交接**：同源鉴权 POST `/api/dsh-damping/handoff` 只接收 `sessionId`、可选 `extra`（最多 2000 字）、`handoffId` 和 `language`；Host 读取当前会话事件生成交接笔记，保存到现有交接笔记目录，再创建同工作区新会话并复制笔记。`handoffId` 与“笔记已保存 / 会话已创建 / 完成”阶段用于幂等重试：同一写入不会被重复执行，附加说明只保留一个“Additional user notes”小节，且不触碰旧会话日志、模型或上下文。已完成的交接结果（含 `handoffId`、请求指纹与语言）随源会话笔记持久保存，Host 重启后相同 `handoffId` 仍返回原会话；生成中的暂存阶段仅保存在 Host 内存。自动笔记仅在 cursor 与界面语言都匹配时复用；文件附件占位也计为用户轮次。
- **`/damping btw` 旁问**：同源鉴权 POST `/api/dsh-damping/btw/fork` 只接受有界的 `sessionId` 与本地化标题，经官方 `sessionController.forkSession` 创建隐藏的 `origin: 'side'` 子会话（设置 `parentSession` 并清除继承的待处理输入、todo、计划模式与目标）；Host 拒绝子代理与 side 来源，失败只返回固定错误码。Client 经官方 `Session.prompt` 发送问题，并在插件悬浮窗中嵌入官方 `conversation.content` / Chat 视图与输入框。Host 对所有 `origin: 'side'` 子 Agent 以 `tools.restrict({ allow: [] })`、`tools.guard` 和只读系统提示词限制为无工具只读；子会话日志由 DSH 管理，主会话日志与上下文不会被写入或修改。
- **路由边界**：概览、请求、会话、上下文和上下文数据面均为只读同源路由；背景通过 `/api/dsh-damping/background` 与 `/meta` 提供；`/api/dsh-damping/prompt/optimize`、`/api/dsh-damping/recap`、`/api/dsh-damping/handoff` 与 `/api/dsh-damping/btw/fork` 为同源鉴权 POST。全部路由依赖 DSH 的实时连接准入与来源校验，插件不自行实现认证或授权逻辑，自动压缩没有客户端 HTTP 触发入口。
- **费用与上下文口径**：费用是根据会话日志 Token、模型名称与请求时刻计算的**本地估算**，不是官方账单。估算使用 `src/core/pricing.ts` 中的公开 DeepSeek 单价时期与北京时间峰谷窗口（09:00–12:00、14:00–18:00；含 2026-08-17、2026-09-10、2026-09-14 的价格规则；未识别模型按 Pro 保守估算），缓存写入按未命中输入价计算。上下文组成按文本长度归一化为估算，树图对占比不足 6% 的小块隐藏文字标签但保留在提示与分类表中。
- 插件不访问账户余额、平台 token 或外部计费接口，不上传会话内容、提示词、工具参数、工具结果、完整 cwd 或凭证。费用与配额以 DeepSeek 官方为准。

## 开发与验证

需要 Node.js 24+，依赖由 `package.json` 与 `package-lock.json` 锁定：

```sh
npm ci
npm run verify
```

`npm run verify` 依次执行：

- `npm run typecheck`：TypeScript 严格类型检查（Host、Client 与测试）；
- `npm test`：Node 测试运行器 + `tsx` + `jsdom`，当前 **418 项测试** 覆盖模型目录与档位推导、滑块几何、指针与键盘交互、GSAP 动效清理、ECharts 渲染与主题、团队协作、背景格式与元数据、Host 存储与同源路由、上下文折叠 / 洞察 / 入口注册、自动压缩、提示词优化（含图片输入、暂停 / 继续与可编辑快捷键）、旁问（原生 side 会话控制器、斜杠命令、资源注册、悬浮窗拖动 / 调整大小和最小化恢复按钮交互和只读工具策略）`/recap` 会话回顾（轮次截取、Host 路由、命令声明、浮层复制 / 关闭 / Escape、卸载取消和空状态）与 `/handoff` 会话交接（幂等阶段、请求指纹、并发提交、合并复制、附加说明、命令和结果浮层）及真实 SlotCore 契约；
- `npm run build`：清理后由 `tsc` 编译 Host、`esbuild` 打包 Client，写入 DSH 的 `window.__ModuleLoader__.load` 包装；
- `node --check dist/index.js` 与 `node --check dist/client.js` 检查入口语法。

源码按职责组织在 `src/` 下：`components/` 为 React UI（模型选择器、上下文 / 团队视图、浏览器、弹窗、旁问标签工具栏、本地 UI 组件）；`core/` 为共享协议、定价、纯客户端控制、上下文折叠 / 估算与提示词优化 / 旁问契约；`hook/` 为共享 hooks；`client/` 为浏览器入口、stores 与控制器（含旁问 side 会话控制器）；`i18n/messages.ts` 为合并的中英双语字典；`styles/styles.ts` 为唯一 CSS 字符串；`host/` 为 Host 聚合、折叠、持久化、压缩保护、提示词优化、旁问只读策略与鉴权路由；`index.ts` 为 Host 入口。修改前请阅读 [AGENTS.md](AGENTS.md) 与 [`.agents/rules`](.agents/rules)。

发布由 [`.github/workflows/release.yml`](.github/workflows/release.yml) 负责：更新 `package.json` 版本、双语 README 与双语更新日志后推送到 `main`，工作流会校验、发布 npm、打包 tarball 并创建 `v*` 标签与双语 GitHub Release。首次发布与 Trusted Publishing 配置见 [`.github/RELEASING.md`](.github/RELEASING.md)；项目定位简述见 [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)。

## 更新日志

完整版本记录见 [CHANGELOG.md](CHANGELOG.md)；English version: [CHANGELOG.en.md](CHANGELOG.en.md)。

## 许可证

本项目基于 [MIT 许可证](LICENSE) 开源，Copyright © 2026 ParsonByte。

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
