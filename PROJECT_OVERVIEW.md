# DamPing（星澜）项目简介

DamPing（星澜）是面向 **DeepSeek Harness（DSH）0.4.0-alpha.1** 的开源插件，npm 包名为 `dsh-damping`。它不替代 DSH，而是在 DSH 公开的槽位、服务与主题体系之上，把日常高频操作、上下文观察和界面个性化集中到一套统一的体验中。

## 项目定位

- **输入体验增强**：Codex 风格模型与推理档位选择、智能体团队协作开关、带图提示词优化。
- **本地可观测性**：在星澜工作台和会话内查看 Token 用量、费用估算、请求、会话、上下文组成与历史回放。
- **个性化界面**：遵循 DSH 主题 token 的自定义静态 / 动态背景，以及可即时生效的插件偏好。
- **官方能力之上的上下文管理**：在 DSH 官方压缩引擎、token 计量和附件服务之上增加预警、触发、校验、保护与恢复层。

## 主要用途

- 在输入框里更直观地切换模型、调节推理强度，并确认后启用或关闭团队协作。
- 一键优化当前提示词草稿；可参考草稿中的图片，逐字预览结果，再决定发送或回退。
- 用 `/recap`、`/recap <N>` 或 `/recap all` 在只读浮层中回顾当前会话，支持复制、关闭、Escape 与失败重试。
- 用 `/handoff`（可附加说明）生成并保存交接笔记，创建只带笔记的新会话；结果浮层支持打开新会话，失败重试不会重复写笔记或建会话。
- 回顾本地会话的 Token 消耗、估算费用、模型速度、活跃时段与上下文构成。
- 检查上下文压缩、差异、工具调用与团队协作过程，定位长会话中的信息变化。
- 个性化 DSH 界面，同时保持与深浅主题、键盘操作和减少动态效果设置的一致。

## 边界与原则

- 基于 DSH 公开契约实现；不修改官方发送按钮，不另起认证或授权体系。
- 会话数据与费用估算在本地处理；插件不读取平台 token、不上传会话内容或提示词。
- 自动压缩、摘要写入、锁与恢复委托 DSH 官方服务；提示词优化经当前会话所选模型完成，图片由 DSH 官方附件服务校验和管理。
- 采用 MIT 许可证；当前适配 DSH `0.4.0-alpha.1`，本地构建需要 Node.js 24+。

## English summary

DamPing (星澜) is an open-source DeepSeek Harness (DSH) plugin (`dsh-damping`) that enhances the everyday DSH interface without replacing it. It adds model and reasoning controls, agent teamwork controls, image-aware prompt optimization, read-only session recaps, idempotent session handoffs, persistent static/dynamic backgrounds, local usage dashboards, context/team workbenches, and context-compaction safeguards built over DSH's public services. Session data, prompt text, and cost estimates stay local; compaction and attachment handling delegate to DSH's official services.
