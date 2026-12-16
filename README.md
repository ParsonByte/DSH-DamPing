<p align="center">
  <img src="icon.svg" alt="星澜图标：两层蓝紫圆角窗口与波纹" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>让 DSH 更顺手，也更像你。</strong>
</p>

<p align="center">
  DamPing（星澜）是 DeepSeek Harness 的界面、交互与本地洞察增强插件：把模型选择与推理控制、智能体团队协作、可持久化的自定义背景、星澜用量工作台，以及可回放的上下文 / 团队工作台，收进一套克制、统一、跟随主题的体验里。
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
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
  <a href="#快速开始">快速开始</a> ·
  <a href="#它是什么">它是什么</a> ·
  <a href="#核心能力">核心能力</a> ·
  <a href="#星澜工作台">星澜工作台</a> ·
  <a href="#上下文与团队">上下文与团队</a> ·
  <a href="#安装与重载">安装与重载</a> ·
  <a href="#开发">开发</a>
</p>

## 快速开始

**环境要求**：DSH `0.3.0-rc.2`（声明范围 `^0.3.0-rc.2`）；本地构建需要 Node.js 24+ 与 npm。

**安装**

1. 在 DSH 的 **插件** 页面选择 **添加插件**，输入包名 `dsh-damping` 安装并启用；也可以直接选择本仓库目录，或让 Agent 通过 `plugin_manager` 的 `install_bundle` 安装。
2. 命令行方式：`dsh plugin --profile <profile> add dsh-damping`。本仓库当前以本地链接方式安装到 `desktop` profile。

**开始使用**

- 在输入框底部打开模型面板，切换模型、拖动或键盘调节推理档位，并可开启「智能体团队协作」。
- 在输入框输入文字后点击模型选择器右侧的 ✨ **优化提示词**按钮：可以附带图片；优化结果以打字效果替换草稿，确认后点击原发送按钮，或使用回退按钮恢复原文。
- 在 **设置 → 通用设置 → 常规 → 背景** 选择或移除自定义静态 / 动态背景。
- 从左侧 **星澜** 打开概览、请求、会话、上下文工作台；会话顶部有「上下文」「团队」标签页，右侧边栏也有「上下文」面板。
- 在 **Plugins → dsh-damping → Configuration** 调整入口、视图、自动压缩与系统提示词偏好；修改即时生效。

完整功能说明见下文，开发与验证命令见「开发」章节。

## 它是什么

DamPing（星澜）不只是一条推理滑条，而是围绕 DeepSeek Harness 日常界面的一层增强：让高频控制更顺手，让用量与上下文可回看，也让界面更像你自己的。

它覆盖 DSH 的多个高频入口：

- **输入框的模型席位。** Codex 风格模型面板，在一个入口里完成模型切换、推理档位调整和智能体团队控制；档位、名称、模型与提供方全部来自 DSH 目录快照，不维护本地档位表。
- **提示词优化。** 输入框中的圆形 ✨ 按钮使用当前会话模型优化草稿，支持带图理解、打字机预览、确认发送与一键回退，不自动发送消息。
- **自动上下文压缩增强。** 基于 DSH 官方压缩服务与 token 计量，提供回合结束预检、空闲兜底、工具结果轻量剪枝、结构化摘要校验、滑动窗口、约束保护与历史 / 笔记恢复。
- **设置里的自定义背景。** 在 **设置 → 通用设置 → 常规** 加入「背景」行，支持静态图片与动态素材，由当前 Host 持久保存并通过带鉴权的同源接口提供。
- **侧边栏的星澜工作台。** 在左侧面板列表「更多」下方加入「星澜」入口与浮层菜单，进入 **概览 / 请求 / 会话 / 上下文** 四个分区。
- **会话内的上下文与团队工作台。** 会话视图顶部新增「上下文」「团队」标签页；右侧边栏新增「上下文」标签；会话面板提供可折叠的「星澜」卡片；助手回复行动作行提供上下文跳转。
- **`/damping` 命令弹窗。** 输入 `/damping` 或从 `/` 菜单选择「星澜 damping」，打开居中的当前组成与上下文浏览器。
- **插件偏好设置。** 在 **Plugins → dsh-damping → Configuration** 调整入口位置、洞察显隐、默认视图、排序、余额来源与系统提示词前后缀，修改经 DSH Config / `configForms` 持久化并即时生效。

所有扩展都建立在 DSH 的公开契约上：主题使用宿主 token，模型能力读取目录快照，背景写入独立数据目录，用量与上下文统计在本地 Host 中只读聚合原生日志。DamPing 不访问账户余额、平台 token 或外部计费接口，也不会上传会话内容。模型选择器以 `priority: -1` 遮蔽 `conversation.input.model` 席位，不重新声明其子槽位；停用或卸载插件后，官方选择器会自动恢复。当前适配 DSH `0.3.0-rc.2`；npm 包名为 `dsh-damping`，中文界面名为 **星澜**，英文产品名为 **DamPing**。

## 核心能力

| 模块 | 在哪里 | 你能做什么 |
| --- | --- | --- |
| 模型与推理 | 输入框底部 → 模型面板 | 切换与搜索模型，拖动或键盘调节推理强度，恢复默认档位。 |
| 提示词优化 | 模型选择器右侧的圆形 ✨ 按钮 | 用当前会话模型优化草稿；可参考草稿图片，逐字预览，确认后发送或回退原文。 |
| 自动压缩增强 | 自动触发 / `compress_context` / 自动压缩偏好 | 接近阈值前预警，回合结束预检与空闲兜底；结构化摘要校验、约束保护、滑动窗口与历史检索。 |
| 智能体团队协作 | 模型面板右上角 / 输入框左侧 | 一键开启；关闭前经过风险确认；在输入框查看开启状态。 |
| 自定义背景 | 设置 → 通用设置 → 常规 → 背景 | 选择静态或动态素材、解码预览、应用、更换与移除持久化背景。 |
| 星澜菜单 | 左侧全局面板列表 → 星澜 | 打开浮层菜单，在概览、请求、会话、上下文四个分区之间切换。 |
| 星澜工作台 | 星澜 → 概览 / 请求 / 会话 / 上下文 | 查看 Token 用量、费用估算、趋势、模型速度、热力图、会话画像、上下文树图与时间线；四页内嵌上下文洞察卡片。 |
| 上下文与团队 | 会话顶部标签 / 右侧边栏 / `/damping` / 会话面板 / 回复动作行 | 检查上下文组成、差异、历史、文件与命令；查看 Agent 网络、协作时间线与任务；在会话旁或弹窗中快速查看当前上下文。 |
| 偏好设置 | Plugins → dsh-damping → Configuration | 设置上下文入口位置、团队标签页、会话卡片、洞察显隐、默认范围 / 粒度 / 指标、排序与系统提示词前后缀。 |
| 原生质感与无障碍 | 以上全部界面 | 跟随 DSH 深浅主题；键盘可操作；焦点与弹窗可预期；尊重减少动态效果设置。 |

### 模型与推理控制

- 一条会呼吸的蓝紫推理滑条：20px 轨道、28px 白色旋钮、10px 内缩几何；支持点击、拖动与 `←` / `→` / `↑` / `↓`、`Home`、`End` 调档，松手吸附并提交。
- 填充渐变从明亮蓝青的起点随档位推进，最高档叠加蓝紫峰值；22 颗确定性星尘只在已填充层内、旋钮后方穿行，密度与速度随档位增长。
- 模型列表按提供方分组，展示名称、角标与当前选中项；模型多于 4 个时出现搜索框，支持方向键、`Home` / `End` 与 `Enter`。
- 加载、空目录、部分提供方失败、目录失败、无匹配搜索与缺少推理元数据各有独立状态、说明与重试入口；复位按钮恢复当前模型默认档位。
- 模型选择、推理档位与团队状态全部来自 DSH 的会话投影与目录服务；插件不保存自己的选择状态，也不发明模型未公布的档位。

### 智能体团队协作

- 模型面板右上角的圆形团队按钮读取标准 `agentTeam` 会话投影，并通过 `remote.agentTeams.setEnabled` 保存。关闭时点击一次直接开启；开启时再次点击进入关闭确认。
- 关闭确认沿用 DSH 官方风险确认的交互：警告图标、说明、必选确认复选框与主按钮都由本地标记和官方主题 token 实现；未勾选「我已了解这些风险，并愿意继续」前不能确认关闭。
- 弹窗支持 `Escape` / 遮罩 / 取消，具备焦点陷阱与归还、保存中锁定与失败内联提示；按钮状态只在投影更新后改变。开启后输入框左侧会出现独立的「团队协作」静态状态文字与图标。

### 自定义 DSH 背景

- 支持静态 `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO` 与动态 `GIF / APNG / 动态 WebP / MP4 / WebM`；格式按文件实际字节识别，不依赖扩展名，单个文件上限 25 MB。
- 超宽或低分辨率素材自动铺满窗口并居中裁切；动态素材循环播放。系统开启「减少动态效果」时，动态背景暂停并恢复 DSH 默认界面。
- 选择弹窗支持拖放或选择本地文件，先看到解码预览再点击 **应用背景**；支持更换、二次确认移除与取消保存，另有 60 秒超时保护；预览或保存失败都在原地提示。
- 背景由当前 DSH Host 保存在 `$DSH_HOME/data/dsh-damping/background`，通过带鉴权的同源路由提供，刷新页面或重启后仍然保留，并在连接同一 Host 的浏览器间共享。素材只在本机 Host 与当前页面之间传输。
- 背景打开时，界面通过 DSH 主题 token 层透出素材；遮罩与标签颜色 token 针对纯黑 / 纯白极端素材做过对比度校验，深浅主题下都保持可读。

### 原生质感与无障碍

- 界面沿用 DSH 菜单材质、标签 token 与 CSS 锚点定位；文案跟随 DSH 在简体中文与英文之间切换。
- 滑块使用 `role="slider"`、`aria-valuetext`、`aria-disabled`、`aria-busy` 与可见焦点环；`Escape` 逐级返回；弹窗与面板关闭后把焦点还给触发控件。
- 非图表编排动效由 GSAP core 驱动；图表由 ECharts 6 按需渲染并读取 DSH 主题 token，随主题切换重绘，数据更新可合并过渡，无变化刷新不会重播动画。`prefers-reduced-motion` 下关闭过渡，数据表仍可在无障碍弹窗中查看。
- 加载时触发器箭头保持原位，只在箭头外圈亮起细环；网络失败、选择被打断或选择期间面板关闭，都不会留下错误预览或伪造的保存状态。

## 星澜工作台

### 侧边栏入口与概览

- 左侧全局面板列表的「更多」下方新增「星澜」入口与线性单色图标；点击打开与 DSH 菜单同材质的浮层菜单，包含带图标的 **概览 / 请求 / 会话 / 上下文** 四项。
- **概览** 展示总 Token、输入 / 输出、缓存读取与命中率、会话数、调用次数与**估算费用**，可比较时间范围还显示环比；「Token 用量趋势」在 Token / 费用 / 调用间切换；「Token 构成」环形图展示未命中输入、缓存读取、缓存写入与输出；「本期洞察」汇总用量最高模型、最活跃会话、缓存节省与平均调用成本；下方列出使用过的模型与最近会话。
- 支持「今天 / 24 小时 / 7 天 / 30 天 / 全部」五个范围、手动刷新与每 15 秒后台更新。趋势柱状图由 ECharts 渲染，悬停显示时间段、Token、调用次数与估算费用，数据表在居中弹窗中打开。
- 已访问的分区保持挂载，切换后保留范围、筛选、展开与滚动状态；切换范围或刷新失败时保留上一份数据，后台失败显示可重试的非阻塞提示；指针或快捷键焦点停留在内容上或分区不可见时暂停后台轮询。

### 请求与会话

- **请求**：六张指标卡展示请求次数、Token、缓存命中率、输出速度、平均耗时与估算费用；趋势支持 Token / 费用 / 请求；「模型速度」汇总输出速度、首字耗时、平均耗时与估算费用；「用量热力图」展示最近 53 周的每日 Token / 请求用量，可打开 371 天数据表；请求明细支持搜索、模型筛选、40 条分批展开与最新 200 条上限，窄容器改为带字段标签的卡片网格。
- **会话**：顶部指标展示会话数（单会话 Token 中位 / p90）、Token、缓存读取、活跃时长、项目数与估算费用；「项目与模型」「工具使用 / 按时段」「会话形态」由 ECharts 展示并保持切换时挂载；「最耗会话」和「项目会话」可点击打开「会话画像」弹窗，查看 Token / 调用 / 工具 / 缓存 / 时长 / 估算费用、Token 拆分与模型占比。
- 请求耗时、首字耗时与速度由 `assistant/message`、`step/start` 和流式时间戳推导，缺少计时数据时显示「—」；DSH 会话记录没有官方账单、失败或重试状态，页面不会编造这些字段。

### 嵌入在四页中的上下文洞察

- **概览** 的原生「活跃度」卡片是近 26 周的流式日历热力图，随卡片宽度铺满，月份与星期标签对齐，底部显示统计区间与活跃天数。
- **会话** 页内嵌「技能加载」「命令执行」汇总（只展示前 6 项与剩余数量），以及可搜索、排序、分组的「项目会话」卡片。项目会话按工作区项目列出全部顶层会话（子代理用量并入父会话，不展开为独立行），不随页面用量范围过滤。
- **上下文** 页内嵌按当前会话统计的「Token 统计」计费构成环图，展示系统提示词、工具定义、用户消息、注入上下文、技能注入、工具调用、推理与回答等估算组成。
- 这些卡片使用星澜原生卡片外观，不另起标题 / 范围栏 / 分隔线；页面快照出现后与主内容一起渲染，主页面或洞察刷新时显示同步的进行中状态，页面自动刷新也会使洞察一起重取。

## 上下文与团队

### 会话顶部标签与右侧边栏

- 会话视图顶部新增「上下文」「团队」两个标签页。
  - **上下文**：会话统计、Token 统计、耗时统计、当前上下文、逐请求时间线、上下文浏览器（可展开提示词、消息、推理、工具参数与工具结果、系统提示词分块与差异）、上下文事件、文件活动与命令执行。
  - **团队**：Agent 网络、跨 Agent 协作时间线、协作任务与事件检查；顶部统计条展示运行中与消息数等指标。
- **右侧边栏「上下文」面板**：在右侧边栏的标签或指南中选择「上下文」，即可在聊天旁打开同一套上下文面板；面板与主视图共享同一份数据源，可按需切换位置。
- **会话面板「星澜」卡片**：可折叠，展示当前上下文用量、百分比胶囊、增量 / 时间线段、以及工具 / 命令 / 技能 / 子 Agent 四列统计；适合在会话过程里快速查看。

### 命令、弹窗与回复跳转

- 输入 `/damping`（或从 `/` 菜单选择）会打开居中的命令弹窗，复用「当前上下文」组成与上下文浏览器；弹窗标题为「星澜」，包含品牌多色分类调色板与统一圆角卡片。
- 每条助手回复的操作行提供上下文跳转按钮，可打开上下文侧面面板或上下文标签页并定位到对应步骤。
- 所有数据表格与详情弹窗使用同一套无障碍交互：`role="dialog"`、`aria-modal="true"`、遮罩 / 关闭按钮 / `Escape` 关闭、Tab 焦点陷阱与关闭后焦点归还；弹窗内部滚动，不推动页面主体。

### 自动压缩增强

- **统一计量与多条件触发。** Host 用官方 `ctx.tokenMeter`（消息、工具 schema 与固定材料统一计量）评估占用。`agent/turn-stopping` 时调用官方 `compactIfNeeded(agent, 'pressure', signal)` 预检，官方阈值、保留尾段与工具结果剪枝全部沿用；会话进入空闲且占用达到所选阈值（90% 默认 / 85% / 80% / 关闭）时，通过官方 `compactNow` 在 `runMaintenance` 中兜底压缩。官方已有的溢出恢复与 `/compact` 命令继续生效。
- **缓冲预警与 Agent 主动压缩。** 占用达到触发阈值前 10 个百分点时，通过独立的 `dsh-damping:compaction-warning` 动态上下文提醒 Agent 可主动压缩（可在偏好中关闭）。工具服务可用时注册无参数 `compress_context` 工具：Agent 调用后优先按 turn 边界立即调用官方 `compactRegion` 完成滑动窗口压缩，条件不足或忙碌时再调度到空闲时调用官方 `compactNow`；即使自动触发关闭或官方处于 `auto: false` 仅手动模式也可使用。
- **结构化摘要与验证回退。** 通过官方 `llm/stream` 瀑布为 `purpose: 'compaction'` 的摘要请求追加 `task_overview / current_state / important_discoveries / next_steps / context_to_preserve` 字段协议；结构校验会拒绝工具调用、无文字输出或缺失字段，随后再发起一次 `purpose: 'compaction-probe'` 的语义复核（PASS/FAIL）检查摘要是否忠实覆盖进展、决策、约束、事实与下一步，官方 FinishReason 仍会拒绝截断输出。摘要被拒时通过官方 `compaction/summary-error` 先做工具结果轻量剪枝并请求官方重试；无法恢复时保留已裁剪结果、不提交虚假摘要。
- **由轻到重的策略管道。** 回合结束 / 空闲兜底在调用摘要前，若官方 `ctx.toolResultPruner` 存在，会先执行 `pruneSession` 并重新计量；若剪枝已把占用降至阈值以下，就不发起摘要调用，否则再调用官方压缩引擎。`turn-stopping` 与 `compress_context` 使用按 turn 边界选择的窗口，默认保留最近 2 个用户轮次，避免把最近消息组全部摘要掉；其余范围校验、工具调用 / 结果配对、系统提示与工具定义排除、摘要非空且必须变小的校验、锁与持久化都由官方压缩后端负责。
- **保护、恢复与退避。** 从真实用户消息提取原话约束并通过独立 system prompt section 原样重注入（可关闭）；`search_session_history` 可搜索完整持久日志（含已被压缩隐藏的消息、工具调用/结果与摘要），`write_handoff_note` / `read_handoff_notes` 保存并重注入持久交接笔记；`new_context` 通过官方 `sessionController.create` 新建同工作区会话并复制交接笔记（返回新会话 id，需在界面打开）。当回合路径或 `compress_context` 的官方摘要事务失败时，按保留下来的 turn 边界窗口以 DSH 合法 `user/message` replacement 做硬截断兜底，只移除最旧消息组并保留搜索历史。空闲兜底按会话要求上下文至少再增长 2% 窗口（不少于 1024 tokens）才会再次尝试；连续失败按 1 分钟起指数退避，最高 15 分钟；忙碌或已取消的尝试直接跳过。若官方压缩后端显式配置 `auto: false`（仅手动压缩），自动触发会暂停。

### 提示词优化

- 输入框发送按钮前（模型选择器右侧的 `conversation.input.activity` 槽位）新增独立的圆形 ✨ 图标按钮，与原生发送/停止按钮分开排列，不修改官方发送/停止按钮的尺寸、圆角、间距或点击逻辑。正常状态完全复用官方发送按钮的蓝色 token `--dsw-alias-button-info-fill`、悬停 `--dsw-alias-button-info-hover`、白色图标 `--dsw-alias-label-on-color`，同为 32px 正圆、相同圆角与原生工具栏间距/对齐，不使用自定义渐变或描边。仅在优化中状态，按钮显示 2px 半透明白色边框并以 1.8 秒缓入缓出循环明暗呼吸；优化完成、失败或回退后恢复正常无边框状态，`prefers-reduced-motion` 下停止呼吸动画。点击后读取当前草稿，通过同源鉴权路由从当前会话选择的模型请求优化，不发送消息、不覆盖其它草稿。
- Host 用 `dsh-damping` 路由 `/api/dsh-damping/prompt/optimize` 校验 `sessionId` 与草稿（上限 12000 字符），从活动 Agent 的当前模型读取 provider/model/effort，经官方 `ctx.llm.stream` 调用（purpose `damping-prompt-optimize`，45 秒超时），返回不超过 12000 字符的优化文本。请求不持久化正文、不写会话日志、不记录提示词或模型输出。Client 从当前草稿的 `attachmentIds` 中经官方 `conversation.resolveDraftAttachments` / `serializeDraftAttachments` 解析图片，只把图片（PNG/JPEG/WebP/GIF，最多 8 张、base64 合计不超过 24 MiB）连同草稿一起发送；Host 用官方 `ctx.attachments.admitPromptContent` 校验、规范化并引用附件，再作为多模态内容交给当前模型。系统指令禁止描述附件本身、文件名、尺寸、分辨率或截图质量，要求模型结合用户目标，把图片中相关的图标/界面元素（形状、细节、颜色、层级、间距、状态、目标效果等）转化成专业、自然口语化、AI 可直接执行的修改指令；图片由 DSH 官方附件服务持久化，文字提示词与模型输出仍不落盘。
- 优化结果通过打字效果逐步替换输入框草稿（`prefers-reduced-motion` 下直接替换），预览期间显示回退按钮，可一键恢复原始草稿；用户可在确认后点击原有发送按钮发送，或继续编辑。优化等待期间手动编辑草稿不会被覆盖；失败时保留原文并显示本地化错误。空白草稿、锁定或提交中的输入框不触发优化。

### 折叠、历史与回放

- Host 使用同一套按事件形状驱动的 fold 读取会话日志，并通过 `sessionProjections` 注册 `dampingContextTimeline`、`dampingContextHeaders`、`dampingContextActivity` 三个投影。
- 压缩（compaction）、剪枝与替换事件会归档被移除的上下文节点，并保留逐请求的历史组成；完整历史请求、事件、surface 节点、存档、文件操作、命令与 span 由按需分页的 detail / history / delta / facts 路由从持久日志回填。
- 上下文数据面保持只读，所有相关 HTTP 路由都不写入日志；自动压缩增强仅通过 Host 的官方压缩服务委托执行。上下文首次成功加载后固定当前会话，之后的 8 秒后台刷新不会自动跳到其他会话。切换会话或刷新失败时保留旧数据并标明仍在显示的范围，可重试。
- 所有界面使用 DamPing 自有的纯 CSS 与本地 UI 组件（`src/components/ui-kit.tsx`），样式集中在单一 `src/styles/styles.ts`，文案集中在单一 `src/i18n/messages.ts`，不依赖 Tailwind，也不在运行时导入 DSH UI primitives。

### 偏好设置

在 **Plugins → dsh-damping → Configuration** 中提供以下偏好，修改通过 DSH Config / `configForms` 持久化并即时生效：

- **入口**：上下文面板入口（全部 / 仅标签页 / 仅侧边栏 / 隐藏）、上下文洞察显隐、团队标签页显示、会话面板「星澜」卡片显示。
- **视图**：默认概览范围、时间线粒度（步 / 轮）、展示方式（全量 / 增量）、右轴指标（耗时 / 速度 / 缓存命中率 / 关闭）、自动总览步数（100 / 200 / 300 / 关闭）、上下文浏览器对比基线（步 / 轮）、工具定义排序、文件活动排序、上下文洞察余额来源。
- **自动压缩**：回合结束预检（开启 / 关闭）；空闲兜底压缩阈值（90% / 85% / 80% / 关闭）；缓冲预警、结构化摘要开关；用户约束直达通道开关。
- **提示词**：系统提示词前缀与后缀；会拼接在所有会话系统提示词最前 / 最后，对所有代理（含子代理）生效，修改从下一轮对话开始应用。

## 安装与重载

在 DSH 的 **插件** 页面点击 **添加插件**，输入包名 `dsh-damping` 即可从 npm 安装并启用；也可以直接选择本目录，或让 Agent 通过 `plugin_manager` 的 `install_bundle` 安装。命令行用法：`dsh plugin --profile <profile> add dsh-damping`。

本插件已以本地链接方式安装在当前 `desktop` profile 中。修改源码后先重新构建：

```sh
npm ci
npm run verify
```

随后调用 `plugin_manager` 的 `set_plugin`，目标为 `include:damping`、`enabled: true`，让运行中的 DSH 重新组合并加载新的 Client bundle；若未即时生效，再按 DSH 提示重启。

## 数据、费用与隐私

- **本地处理，压缩委托官方。** 用量聚合、上下文投影与历史回放都读取当前 DSH Host 的会话日志；插件自身数据仅保存在 `$DSH_HOME/data/dsh-damping/` 下（背景素材、以会话哈希命名的交接笔记、缓存）。自动压缩增强仅在 Host 通过 DSH 公开的 `ctx.compaction` / `ctx.toolResultPruner` 服务委托官方后端处理：工具结果剪枝、压缩事件与摘要的写入、锁、保留策略和溢出恢复都由官方后端负责；DamPing 没有自己的压缩写入路由，也不直接修改会话日志。它不访问账户余额、平台 token 或外部计费接口，不上传会话内容、提示词、工具参数、工具结果、完整 cwd 或凭证。
- **Host 路由边界。** 概览、请求、会话、上下文有 `/api/dsh-damping/overview`、`/requests`、`/sessions`、`/context` 四个同源只读接口；背景素材通过 `/api/dsh-damping/background` 与 `/meta` 提供。上下文数据面在 `/api/dsh-damping/context/*` 下提供 detail、delta、facts、history、heads、commands、snapshot、overview、fleet、skills、attachment、backfill 等只读同源路由。新增的 `/api/dsh-damping/prompt/optimize` 是同源鉴权 POST：仅接收当前草稿与会话 id，转发到该会话当前模型生成优化文本并返回内存结果，不落盘、不写会话日志；全部路由依赖 DSH 的实时连接准入与来源校验，不自行添加认证或授权逻辑；自动压缩没有客户端 HTTP 触发入口。
- **估算费用。** 费用是根据会话日志里的 Token 用量、模型名称与请求时刻计算的**本地估算**，不读取任何 DeepSeek 账单。估算使用 `src/core/pricing.ts` 中的公开单价时期与北京时间峰谷窗口（09:00–12:00、14:00–18:00；2026-08-17 起峰谷价，2026-09-10 起 Flash 新价与工作日峰时，2026-09-14 起 v4-pro 按 Flash 承接价，未识别模型按 Pro 保守估算），缓存写入按未命中输入价计算。折扣、赠金、官方账单与配额以 DeepSeek 为准；页面所有费用均标注「估算」。
- **上下文口径。** 上下文窗口来自记录的 `request/context`，已用 / 剩余 Token 与缓存命中率来自最新 `assistant/message` 输入；组成占比为按日志文本长度归一化的**估算**。上下文树图对占比不足 6% 的小块隐藏文字标签，细节保留在悬停提示与分类表中。

## 开发

需要 Node.js 24+。依赖由 `package.json` 与 `package-lock.json` 锁定：

```sh
npm ci
npm run verify
```

`npm run verify` 依次执行：

- `npm run typecheck`：TypeScript 严格类型检查（Host、Client 与测试）。
- `npm test`：Node 测试运行器 + `tsx` + `jsdom`，**257 项测试**覆盖模型目录与档位推导、滑块几何、指针与键盘交互、GSAP 动效清理、ECharts 渲染与主题、团队协作投影与确认弹窗、背景格式与元数据、Host 存储与同源路由、上下文折叠 / 洞察 / 入口注册、自动压缩策略与偏好卡片、提示词优化交互与带图路由，以及真实 SlotCore 契约。
- `npm run build`：`npm run clean` 后由 `tsc` 编译 Host，`esbuild` 打包 Client，写入 DSH 的 `window.__ModuleLoader__.load` 包装。
- `node --check dist/index.js` 与 `node --check dist/client.js` 检查最终入口语法。

源码按职责组织在 `src/` 下：`components/` 为 React UI（含上下文 / 团队视图、浏览器、弹窗与本地 UI 组件），`core/` 同时存放共享契约、定价、纯客户端控制与上下文折叠 / 估算逻辑，`hook/` 为共享 hooks，`client/` 为浏览器入口与上下文 stores / controllers，`i18n/messages.ts` 为合并后的中英双语字典，`styles/styles.ts` 为唯一 CSS 字符串，`host/` 为 Host 聚合、折叠、持久化与鉴权路由，`index.ts` 为 Host 入口。修改前请阅读 [AGENTS.md](AGENTS.md) 与 [`.agents/rules`](.agents/rules)；真机验证独立于自动化套件，完成后恢复背景、模型强度、团队开关与外观设置，并确认停用插件时官方选择器恢复。

发布由 [`.github/workflows/release.yml`](.github/workflows/release.yml) 自动完成：更新 `package.json` 版本并补齐双语更新日志后推送到 `main`；工作流会校验、发布 npm、打包 tarball、创建 `v*` 标签与双语 GitHub Release。首次 npm 发布与 Trusted Publishing 配置见 [`.github/RELEASING.md`](.github/RELEASING.md)。

## 更新日志

完整版本记录见 [CHANGELOG.md](CHANGELOG.md)；English version: [CHANGELOG.en.md](CHANGELOG.en.md)。

## 许可证

本项目基于 [MIT 许可证](LICENSE) 开源，Copyright © 2026 ParsonByte。

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
