# 更新日志

DamPing 的重要变更记录在此。English version: [CHANGELOG.en.md](CHANGELOG.en.md)。

## [Unreleased]

### New Features

- **会话工具包（参考 `dsh-session-kit`，全部 TypeScript）**：会话行「…」菜单新增「删除会话」，确认后归档/停止活动、释放已捕获的 `AgentHandle`，再摘除工作区记录并删除日志与投影缓存；Host 新增 `sessionRelease` / `sessionPurge` 服务与鉴权同源 `POST /api/dsh-damping/session/delete`。Client 新增 `/clear`（当前工作区空白会话）与后台跑完系统通知（仅在页面不在前台且非子代理会话时弹，点击打开该会话）。请求恢复改为监听 `agent/request-finish`，对路由级 `INVALID_REQUEST` / 400/413/415/422 通过预设作用域的 `compaction` 最多压缩一次并重试。
- **磁盘占用（参考 `dsh-gc`，全部 TypeScript）**：Settings 新增「磁盘占用」一节和同名图标入口，扫描 `$DSH_HOME` 的字节/文件数、顶层类别与文件类型分布，并列出 `cache`、`logs`、`temp`、`orphans` 四类可释放垃圾及大小；支持二次确认清理、释放量回报、保留旧结果与错误提示。Host 新增通过 `connection.fetch.register` 注册的 `GET /api/dsh-damping/gc/scan` 与 `POST /api/dsh-damping/gc/clean`，不跟随符号链接，按固定年龄规则清理，并在会话日志读不全或没有本地日志时停手、不清理无人引用的附件。

### 其他变更

- **移除自动上下文压缩机制**：删除叠加在 DSH 官方压缩之上的自动压缩监督、结构化摘要校验、约束保护、滑动窗口与硬截断回退，以及 `compress_context`、`search_session_history`、`write_handoff_note`、`read_handoff_notes`、`new_context` 工具和对应动态上下文 / 系统提示词段落；配置中的「自动压缩」分组（`autoCompactTurnEnd`、`autoCompactIdleThreshold`、`autoCompactWarning`、`structuredCompaction`、`protectConstraints`）随之下线。上下文 / 团队工作台、`/handoff` 的交接笔记注入（改由独立模块继续写入系统提示词）、`/recap`、旁问以及 DSH 官方压缩与请求恢复行为不受影响。

## [0.1.8] - 2026-12-24

### 新增功能

- **升级到 DSH `0.4.0-alpha.1`**：`engines.dsh` 与开发依赖统一到 `^0.4.0-alpha.1` / `0.4.0-alpha.1`，适配 Cordis 关联服务键 `remote:*` 与 0.4.0 公共接口。
- **`/damping btw` 适配 0.4.0**：不再向 `sessions.fork` 传入已移除的 `origin`。新增同源鉴权 POST `/api/dsh-damping/btw/fork`，由 Host 校验有界的 `sessionId` / 标题并调用官方 `sessionController.forkSession`，创建带 `origin: 'side'` 与 `parentSession` 的子会话，在挂载预设前后清理继承的待处理输入、todo、计划模式与目标并写入本地化标题。拒绝子代理与 side 来源；`session/workspace-attach-failed` 时仍返回已创建的子会话 id。

### 体验优化

- **Chat 快照与历史分页迁移**：上下文浏览器、助手跳转与历史详情改为读取键控 `ChatSnapshot`（`order` / `nodes`）并派生最终节点，不再依赖已移除的 `ChatSnapshot.legacy`；历史内容回填改用 `remote.session.events`。
- **配色、圆角与层级统一到 DSH 0.4 语义主题**：清除 800 余处旧 token fallback 与重复的本地色板，把蓝色强调从已变为中性色的 `--dsw-alias-brand-primary` 改为 `--dsw-alias-state-business-primary`；卡片、菜单、对话框、输入框、筛选项和图表 tooltip 改用 DSH 的 radius、elevation、typography、focus 与 status 语义 token。中性发丝边框统一为 0.5px，浮层改为 `border: 0` + 原生 elevation，菜单使用独立半透明材质层。
- **移除主题分支与硬编码颜色**：删除全部 `--dsw-shadow-lv*`、`--dsw-font-family-mono`、`--dsw-alias-state-warning-primary` 及 `--color-*` 本地色板；除文档化的背景层与滑块 artwork 外，CSS 不再包含字面颜色，除 Timeline picker 例外外不再按 `data-ds-dark-theme` 分支。新增 `tests/native-theme-contract.test.ts` 锁定原生 token 与样式约束。
- **复用 DSH 原生 UI 基础件**：通过 0.4 `PLATFORM_MODULES` 基线复用 `@deepseek-ai/dsh-client-ui-primitives` 的 StateDot、Tooltip、MarkdownText、JsonTree、Menu、Tag、FileTypeIcon、useCodeHighlighter、writeClipboard、observeComposition 及原生命令高亮，删除本地重复实现；客户端构建将这些模块保持 external，Node 测试用同构 `window.__ModuleLoader__` shim 加载已发布的原生浏览器 bundle。

### 问题修复

- **修正原生字号与浮层层级下的两处回归**：团队时间线泳道行高从 68px 调整为 84px，容纳 12px 字号下的两行名称与模型、用量、任务/流量三行元信息；ECharts 容器建立局部 stacking context，热力图 tooltip 不再盖住打开后的数据弹窗。

### 其他变更

- **移除重复的工作区多文件夹功能**：DSH 0.4.0 已原生支持工作区多文件夹（workspace environments）。删除星澜的“编辑工作区”弹窗、文件夹访问权限策略、Host 持久化与 `/api/dsh-damping/workspace-folders` 路由，以及对应文案、样式和测试；请使用 DSH 自带的工作区编辑入口。背景、概览、会话与上下文等既有功能不受影响。

## [0.1.7] - 2026-12-18

### 新增功能

- **`/recap` 会话回顾与 `/handoff` 会话交接（Issue #7 / #6）**：`/recap [all|<N>]` 以只读浮层展示当前会话回顾；`/handoff [附加说明]` 生成结构化交接笔记（任务目标、已完成工作、约束与未决问题、下一步、必须保留的上下文），保存到 `$DSH_HOME/data/dsh-damping/handoff-notes` 并通过 `sessionController.create` 在同一工作区创建新会话，只把笔记注入新会话的系统提示，不复制旧 transcript。同一源会话只保留一份自动笔记并记录 cursor 与界面语言；源会话无新事件且语言一致时直接复用（不调用模型），有新内容或切换语言才重新生成并替换，手动 `write_handoff_note` 笔记保留；生成、手写和重试复制按会话串行化，复制合并新会话已有手写笔记。重试会校验请求指纹与源 cursor，并将会话创建后的取消收敛为完整交接结果；已完成的交接结果（含 `handoffId`、请求指纹与语言）随源会话笔记持久化，Host 重启后相同 `handoffId` 仍返回原会话。切换 recap 会话会取消生成，打开中的 recap 浮层不会被 TTL 驱逐。recap 弹层适配 Windows 与 macOS 的窗口顶部安全区，handoff 等待说明与计时分行显示。生成中可取消，预算 32768 tokens / 300 秒；成功后短暂显示结果浮层并自动切换到新会话，导航不可用时保留结果浮层显示是否复用、覆盖事件序号与截断提示；等待生成时显示已等待秒数。

### 问题修复

- **会话浮层 store 被保留策略淘汰**：DSH 会缓存 slot inject 的返回值；recap、handoff 与既有的 context-modal store 现在在注入时固定到插件生命周期结束，10 分钟 TTL 或 16 项 LRU 不再导致命令写入新 store、浮层仍订阅旧 store。新增“slot 已注入 → TTL 过期 → 再次打开”的回归测试。
- **交接笔记的语言与附加说明**：自动笔记记录界面语言，只在 cursor 与语言都匹配时复用，切换语言会重新生成；`## Additional user notes` 改为按整节替换，不再因说明文字碰巧出现在正文中而被丢弃，重复复用也只保留一个附注节。旧版不含语言的笔记文件仍可读取。
- **文件附件轮次与 recap 弹层交互**：转录把 `file` 内容块记为 `[file]` 占位，仅文件消息也计入用户轮次；recap 焦点陷阱在卡片自身获得焦点时，按 Shift+Tab / Tab 分别落到最后 / 第一个控件；拖选文本在遮罩外松开不再关闭弹层并丢失回顾。
- **已完成交接的幂等结果保存**：移除 30 分钟 / 64 条内存淘汰，把完成结果与请求指纹写入源会话笔记状态；Host 重启后同 `handoffId` 重试仍复用原会话。进行中的“笔记已保存 / 会话已创建”阶段仍只存在 Host 内存。

## [0.1.6] - 2026-12-18

### 新增功能

- **左侧工作区多文件夹与权限**：工作区右键 / 「⋯」菜单新增「编辑工作区」，可在弹窗中重命名工作区、添加多个源文件夹、移除文件夹（允许移除到零个，此时显示「选择文件夹」空态并沿用 DSH 原工作区目录与默认工具行为），并为非主要文件夹设置 **只读 / 只写 / 读写** 和一个 **主要** 文件夹。**主要文件夹固定为读写**：主要行显示锁定的「读写」徽标，没有权限下拉；将其他文件夹设为主要或移除主要后接任首项时，会自动将其改为读写。Host 会拒绝主要文件夹为只读或只写的请求，并在加载旧记录时把主要文件夹迁移为读写。第一个添加的文件夹自动成为主要；移除主要文件夹时自动选择剩余首项，全部移除后无主要。编辑已有工作区时左下角可用 **移除工作区**（只从侧栏移除，不删除文件与会话）。主要文件夹会通过 DSH 官方 `workingDirectory.set` 用于该工作区的新会话与空白会话，已有非空会话保持原目录。文件夹配置由 Host 校验真实目录路径并持久保存到 `$DSH_HOME/data/dsh-damping/workspace-folders.json`，通过同源鉴权 `GET / HEAD / PUT /api/dsh-damping/workspace-folders` 读写。
- **文件夹权限由 Host 强制执行**：`read` / `read_image` / `glob` / `grep` 需要读权限，`write` / `edit` / `apply_patch` 需要写权限；所有目标按真实路径（包含符号链接与补丁内多个文件）判断，列表外路径被拒绝。包含只读或只写文件夹时，可绕过约束的命令执行工具会被禁用；写权限文件夹同时注册为 DSH 沙箱的可写根，模型通过动态提示上下文了解文件夹与权限。该策略是 DSH 工具层权限门，不是操作系统内核沙箱。


### 问题修复

- **Timeline 任务树选择器在深色模式下的可读性（#8）**：Windows 上原生下拉列表沿用浅色系统背景，而选项文字继承深色主题的浅色标签。现在为深色主题下的任务树选择器与 `<option>` 设置 DSH 主题 token 的背景、文字、选中态与 `color-scheme`，下拉项恢复清晰对比；浅色主题与其他 Timeline 控件不受影响。
- **工作区文件夹权限围栏补漏**：`apply_patch` 的文件头现在按 DSH 官方解析器的 Unicode 空白裁剪规则识别（缩进/制表符/NBSP 的 `*** Add File` / `Update File` / `Delete File` / `Move to` 不再绕过）；路径解析像 DSH 一样展开 `~` / `~/` 主目录前缀并使用磁盘真实大小写，修复 macOS 大小写变体被误拒。Office 工具 `document_render` / `document_convert` / `document_recalculate` 的输入路径及 `present` 的文件路径纳入读权限检查；工作区嵌套时按精确工作区路径优先解析归属；文件夹策略生效时拒绝非本机 `exec.host` 调用。
- **文件夹权限的强制与可用性**：权限检查除 `tools/pre-execute` 外同时注册单调 `tools.guard`（前置监听器无法放行）；工作目录在检查前经官方 `workingDirectory.ensure` 恢复，避免旧 cwd 造成误判；文件夹配置损坏/不可读时受保护的文件与命令工具会 fail-closed 拒绝，且本次失败期间不会在每次工具调用时重复刷告警。工作区文件夹请求体上限由 64 KiB 提高到 256 KiB，可容纳 24 个 4096 字符路径的合法配置。
- **“移除工作区”防误触**：编辑器数据加载完成前按钮禁用，点击后显示明确的「取消 / 确认移除工作区」按钮，仅确认时调用 `workspaces.delete`；Escape、遮罩点击或继续编辑会先取消确认，焦点移到安全的取消按钮；失败后恢复并保留内联错误。

## [0.1.5] - 2026-12-16

> 主要更新：[Issue #5 — /btw 会话内旁问](https://github.com/ParsonByte/dsh-damping/issues/5)。

### 新增功能

- **旁问悬浮窗 GSAP 动效**：打开或恢复时淡入、轻微上移与缩放；最小化时向右下淡出缩小，衔接恢复胶囊；清除并关闭时淡出并卸载。动画使用 GSAP core，最小化/关闭期间保留窗口至动画结束再卸载，`prefers-reduced-motion` 下立即切换。
- **提示词优化暂停与可编辑快捷键**：优化中 ✨ 按钮可点击或通过同一快捷键切换暂停 / 继续：等待结果的保留待写入内容，打字机冻结当前草稿并从原位置恢复；进度环停转并切换暂停 / 继续图标，暂停时停止呼吸边框。通过 DSH 官方 `ctx.shortcuts.register` 注册可编辑的「优化提示词」命令，默认桌面端及 Web macOS/Windows 为 `⇧⌘E` / `Ctrl+Shift+E`（Web Linux 默认不绑定），在「设置 → 通用设置 → 快捷键」中支持搜索、右侧铅笔录制与底部「恢复全部默认」，不在插件内写死按键。影响范围仅限提示词优化按钮及其快捷键，不改变官方发送按钮或其他快捷键。
- **会话内旁问（`/damping btw`，兼容 `/btw`；[Issue #5](https://github.com/ParsonByte/dsh-damping/issues/5)）**：新增 `/damping btw <问题>` 输入与斜杠菜单「星澜」分组中的「旁问 damping btw」入口（与 `/damping` 同组）；菜单选中会进入 DSH 原生输入框的命令模式。旁问在插件提供的可拖动、可调整大小、默认右侧居中的悬浮窗中嵌入 DSH 原生 `conversation.content` Chat 页面与输入框；通过官方 `ctx.sessions.fork({ origin: 'side' })` 创建隐藏子会话，并经官方 `Session.prompt` 发送问题，不新增插件 HTTP 路由或自造聊天界面。标题栏的横线图标按钮是「最小化」（仅关闭悬浮窗、不收进侧边栏，并在右下角保留带「旁问」文字的恢复按钮），× 图标按钮是「清除并关闭」（归档当前旁问子会话并关闭悬浮窗；下次打开会新建旁问）；Host 对所有 `origin:'side'` 子 Agent 移除继承工具、用工具 guard 拒绝残留调用并注入只读提示词。旁问日志由 DSH 的 side 会话存储管理，不写入主会话日志或后续上下文；主会话模型、预设、上下文与工具状态不变。

### 问题修复

- **输入法组字时的 Escape 不再关闭弹窗**：输入法组字过程中按 Escape 不再触发弹窗关闭；组字结束后的 Escape 仍正常关闭。
- **启用自定义背景后 DSH 主窗口无法拖拽**：全屏背景层通过 document portal 渲染，DSH 给 `body > [data-document-portal] > *` 设置了 `-webkit-app-region: no-drag`；Electron 的拖拽区域按几何而不是 z-index 计算，所以即使背景层 `pointer-events: none` 也会扣掉整条主窗口标题栏拖拽区。已对背景层及所有后代强制恢复 `-webkit-app-region: initial !important`，主窗口标题栏拖拽恢复；背景显示、选择与窗口其他交互不变。
- **启用自定义背景后旁问窗口无法拖拽**：拖拽起点也由 window 捕获阶段的原生 `pointerdown` 识别标题栏/缩放手柄；随后用 window 捕获阶段的 `pointermove` / `pointerup` 监听，不再依赖 React 的事件委托、标题栏或右下角继续收到后续指针事件；拖拽期间仍设置 pointer capture。自定义背景层及所有后代强制 `pointer-events: none`（并加内联保障），不会遮挡或拦截旁问窗口的拖拽区域。背景选择、显示效果和其他交互保持不变。
- **旁问窗内不再显示主会话的 DSH 目标条**：`session.fork` 会继承主会话的 `goal` 投影，DSH 的 GoalDock 通过 `conversation.input.dock` 将其显示在旁问窗输入框上方。现在只在旁问悬浮窗内隐藏该 `[data-goal-bar]`，主会话的目标条不受影响。
- **助手回复的上下文跳转图标**：原来的三条实心横条替换为与「星澜」上下文一致的线性层叠图标（stroke-only、无填充矩形），保持 16px 图标和现有按钮尺寸。
- **自定义背景下的界面过透**：有背景图时主画布原本完全透明、侧栏仅 34% 底色，整屏被素材冲淡。最终只把对话内容根层的 `--dsw-alias-bg-base` 设为 35% 表面色（输入区底部渐变也使用该 token），侧栏、菜单与遮罩恢复原值，背景图保持明显可见；浅深主题与极端素材对比度仍通过校验。
- **旁问子会话不再在星澜统计中重复出现**：DSH 官方 side conversation 会创建隐藏的 `origin: 'side'` 子会话，星澜的用量 / 会话统计与项目会话洞察现在会排除这些子会话，避免主会话与继承历史的旁问子会话同时显示并重复统计 Token 与费用。只影响星澜统计，不改变旁问对话内容或 DSH 的原生 Chat。
- **侧边栏「星澜」浮层菜单闪烁**：菜单进入 / 退出不再对浮层容器做 GSAP 透明度、位移和缩放动画，改为仅对子元素与 macOS backing 层应用透明度 CSS 动画，避免 `backdrop-filter` 材质反复重绘和闪烁；菜单项补充悬停 / 选中浅灰底色的平滑过渡，并统一图标尺寸与间距。影响范围仅限「星澜」全局面板的四项浮层菜单，不改变菜单结构、位置、命令或其他弹窗。

### 其他变更

- 自动化测试扩展至 **286 项**，新增原生旁问 side 会话控制器、斜杠命令、资源注册、悬浮窗拖动 / 调整大小、标题栏最小化 / 清除交互、只读工具策略、星澜统计排除 `origin: 'side'` 子会话，以及最小化胶囊悬停 / 聚焦不透明背景、输入法组字 Escape 忽略等回归覆盖。

## [0.1.4] - 2026-12-16

### 新增功能

- **自动上下文压缩监督**：Host 在 DSH 官方 `ctx.compaction` 与 `ctx.tokenMeter` 之上增加监督层。回合结束前通过官方 `compactIfNeeded('pressure')` 预检；会话空闲达到阈值时先执行官方 `toolResultPruner.pruneSession` 并重新计量，仍超阈值才通过官方 `compactNow` 在维护任务中兜底，并保留官方阈值、尾部保留、锁与溢出恢复。尊重官方压缩后端 `auto: false` 的仅手动模式。
- **压缩预警与主动压缩**：接近阈值前 10 个百分点时，通过独立的 `dsh-damping:compaction-warning` 上下文提醒 Agent；新增无参数 `compress_context` 工具，优先按 turn 边界立即调用官方 `compactRegion` 做滑动窗口压缩，条件不足或忙碌时调度空闲 `compactNow`，自动模式关闭时仍可使用。
- **结构化摘要、约束保护与恢复**：通过官方 `llm/stream` 为压缩调用追加 `task_overview`、`current_state`、`important_discoveries`、`next_steps`、`context_to_preserve` 五个字段并做结构校验与语义复核；被拒时经 `compaction/summary-error` 先剪枝工具结果再让官方重试。自动提取用户原话约束并重注入独立 system prompt；官方摘要事务失败时以 DSH 合法 `user/message` replacement 做硬截断兜底，只移除最旧消息组并保留可搜索日志。
- **历史检索、交接笔记与 `new_context`**：新增 `search_session_history`、`write_handoff_note`、`read_handoff_notes` 工具；笔记以会话 SHA-256 命名保存在 `$DSH_HOME/data/dsh-damping/handoff-notes`。`new_context` 通过官方 `sessionController.create` 新建同工作区会话并复制笔记（返回新会话 id，需在界面打开）。
- **提示词优化**：模型选择器右侧新增圆形 ✨ 按钮，与官方发送按钮共用蓝色填充、悬停、白色图标、32px 尺寸、圆角与工具栏间距。点击后用当前会话模型优化草稿，支持参考草稿中的图片、打字机预览、确认发送与回退原文、失败保留原文和等待期间编辑保护；优化中显示白色 SVG 进度环与 1.8 秒缓入缓出的白色呼吸边框，完成后恢复正常状态。系统指令避免描述附件本身，而是将图片元素改写为专业、自然口语化、AI 可直接执行的修改指令。

### 体验优化

- **自动压缩偏好**：Plugins → dsh-damping → Configuration 的「自动压缩」组提供回合结束预检、空闲兜底阈值（90% / 85% / 80% / 关闭）、缓冲预警、结构化摘要与用户约束直达通道开关，实时生效。
- **防抖与退避**：空闲兜底要求上下文至少再增长 2% 窗口（最低 1024 tokens）后才再次尝试；失败按 1 分钟起指数退避至 15 分钟，忙碌或已取消的尝试直接跳过。
- **原生一致的输入体验**：提示词优化按钮复用官方发送按钮的 token 与几何尺寸，不修改官方发送 / 停止按钮；失败提示、回退与进度状态都在输入框内就地反馈，并尊重减少动态效果设置。

### 其他变更

- 新增同源鉴权 POST `/api/dsh-damping/prompt/optimize`：校验草稿与图片后调用当前会话模型的官方 `ctx.llm.stream`，提示词正文与模型输出不落盘；图片由 DSH 官方附件服务校验和持久化。
- 自动化测试扩展至 **257 项**，新增提示词优化路由与 UI、图片输入、摘要校验、滑动窗口、历史检索、交接笔记、硬截断与自动压缩策略覆盖。

## [0.1.3] - 2026-12-16

### 新增功能

- **上下文与团队工作台**：会话视图新增「上下文」「团队」标签页，右侧边栏新增「上下文」面板；新增 `/damping` 命令弹窗、可折叠的会话面板「星澜」卡片与助手回复的上下文跳转。上下文视图包含组成、Token / 耗时统计、逐请求时间线、可展开提示词 / 消息 / 推理 / 工具内容与系统提示词差异的上下文浏览器、上下文事件、文件活动和命令记录；团队视图包含 Agent 网络、协作时间线、任务与事件检查。
- **上下文数据层**：Host 通过 `sessionProjections` 注册 `dampingContextTimeline`、`dampingContextHeaders`、`dampingContextActivity`，以事件形状驱动的 fold 处理压缩、剪枝与替换归档，保留逐请求的历史组成；Detail、历史、增量、fact、命令、快照、概览、团队、技能与附件通过按需分页的同源只读路由回填。支持时间线粒度 / 全量或增量模式、DNA 模式、步骤差异、工具与文件排序、会话切换与 pin。
- **四页内嵌上下文洞察**：概览加入 26 周流式活跃度热力图；会话加入「技能加载 / 命令执行」汇总与按项目分组的「项目会话」卡片；上下文加入按会话统计的「Token 统计」计费构成环图。洞察使用星澜原生卡片、不另起标题 / 范围栏，与页面快照一起出现，并在手动或自动刷新时同步重取并显示进行中状态。
- **偏好设置**：Plugins → dsh-damping → Configuration 提供上下文入口位置、洞察显隐、团队标签页、会话卡片显隐、默认概览范围、时间线粒度 / 模式 / 指标 / 自动总览、对比基线、工具与文件排序、余额来源，以及系统提示词前缀 / 后缀。Host 导出 schemastery `Config`，Client 经 `configForms` 的 `damping` 命名空间持久化并即时应用，Prompt 前后缀在 Host 端注入。
- **价格与估算**：上下文折叠、上下文总览、技能、团队与洞察接口统一接入本地 `price-book` / `pricing` 估算，沿用既有峰谷与模型单价规则，不读取外部账单。

### 体验优化

- **星澜原生视觉**：四页洞察改用原生卡片并以分组方式融入页面；概览活跃度改为流式 26 周日历；精简卡片标题图标、插件信息卡与冗余标题；会话卡片与组成环图、上下文用量、团队与上下文页使用蓝色单色阶或克制多色分类调色板；统一 14px 卡片、0.5px 边框、16–18px 内边距与等宽数字。
- **团队与上下文细节**：团队页去掉渐变横幅与节点发光，改原生统计条、纯色 Agent 节点与统一圆角事件行；上下文页精简统计、文件/事件列表与标点；右侧、会话面板与移动端布局适配；会话面板「星澜」卡片重做用量、百分比胶囊、步骤条与四列小卡。
- **弹窗与命令**：`/damping` 命令候选标题与分组改为「星澜」并使用品牌图标；命令关键字从 `/context` 改为 `/damping`，旧关键字不再触发；弹窗标题统一为「星澜」，重做为 18px 圆角外壳、品牌浅蓝主卡片、32px 用量数字、圆形进度条、胶囊图例与中性可点击分类行。
- **刷新与状态**：保留上一份数据跨范围切换与失败刷新；后台轮询在指针或焦点停留、分区隐藏时暂停；已访问分区保持挂载以保存筛选、展开与滚动；上下文首次加载后 pin 当前会话；请求、会话、上下文与概览的 busy 状态与洞察同步。

### 问题修复

- 修复项目会话卡片错误展开子代理导致计数重复的问题：按顶层会话统计，将子代理用量并入父会话，并按工作区项目分组。
- 修复刷新或范围切换失败时清空旧快照、自动刷新丢状态与上下文分页回填遗漏；修复请求明细窄宽溢出与小时表最后一列被截断。
- 修复 Plugins 配置卡片不出现的问题：`configForms` 使用 Host profile 条目 id `damping`（而非包名）挂载并同步 Store；`plugins.bundle.config` 继续使用包名 `dsh-damping` 作为 key。
- 修复背景替换取消后残留半透明、背景弹窗关闭后焦点被延迟卸载拉回、团队确认复用上次勾选状态等问题。

### 其他变更

- 用本地 `src/components/ui-kit.tsx` 替换 DSH UI primitives 运行时导入；客户端打包 `diff`，运行时依赖为 `zod` 与 `@deepseek-ai/schemastery`，并加入 `@deepseek-ai/dsh-session`、`@deepseek-ai/dsh-session-projection` 开发依赖。
- 自动化测试 **212 项** 全部通过，覆盖上下文折叠、Host 路由与分页、上下文洞察、四页组件交互、团队事件、会话面板、偏好卡片、弹窗与真实 SlotCore 契约；`npm run verify` 同时校验类型、Host / Client 构建与语法。

## [0.1.2] - 2026-12-16

### 新增功能

- **星澜用量工作台**：左侧面板新增「星澜」入口与浮层菜单（概览 / 请求 / 会话 / 上下文）；四个分区提供 Token、缓存、费用估算、趋势、模型、请求明细、热力图、会话画像与请求时间线等完整仪表盘。
- **本地费用估算与只读接口**：新增 `/api/dsh-damping/overview`、`/requests`、`/sessions`、`/context` 同源鉴权聚合接口与 `src/core/pricing.ts`，按公开 DeepSeek 单价时期与北京时间峰谷窗口估算费用与缓存节省，不访问外部账单。
- **ECharts 6 图表**：柱状图、热力图、折线面积图、树图与环形图迁移到 ECharts，统一响应式封装、主题重绘、数据合并过渡与减弱动态。
- **自定义背景**：设置 → 通用设置 → 常规新增「背景」行，支持静态与动态素材、字节格式识别、25 MB 上限、持久化 Host 存储、鉴权路由、解码预览、更换与确认移除，以及浅深色对比度校验。
- **统一弹窗与源码结构**：数据表与详情统一进入可访问的居中弹窗；源码按 `components` / `core` / `hook` / `client` / `i18n` / `styles` / `host` 分层。

### 问题修复

- 修复上下文类别表 Token 列显示原始翻译键、项目与模型卡片高度不一致、缓存进度条基线不齐与小时数据表最后一列被截断。

### 其他变更

- 自动化测试扩展至 **179 项**；补充 `AGENTS.md`、双语 README、双语更新日志与插件简介；重绘两层窗口与波纹图标，发布 `0.1.2`。

## [0.1.1] - 2026-12-16

### 体验优化

- 将模型面板底部的团队协作摘要行替换为标题栏右上角的圆形按钮：关闭时一键开启，开启后再次点击进入风险确认。
- 关闭确认沿用 DSH 官方风险确认的版式与必选复选框，支持 `Escape` / 遮罩 / 取消、焦点陷阱与归还、保存中锁定与内联失败提示；开启状态来自 `agentTeam` 投影，不在本地伪造。
- 输入框左侧保留静态的「团队协作」状态文字与图标。

## [0.1.0] - 2026-12-15

首个版本：把 DeepSeek Harness 的模型选择器换成一条会呼吸的蓝紫推理滑条。

### 新增功能

- 以 `priority: -1` 接管 `conversation.input.model` 席位，停用或卸载后恢复官方选择器。
- 推理滑条：20px 轨道、28px 旋钮、10px 内缩；支持点击、拖动、方向键、`Home` / `End`、预览与吸附，并展示 22 颗随档位增长的星尘。
- 按提供方分组的模型列表、搜索、键盘操作、加载 / 空 / 失败状态与重试；复位默认档位；智能体团队协作与中英双语界面。
- 全新星澜图标与双语文档，支持通过 npm `dsh-damping` 安装。
