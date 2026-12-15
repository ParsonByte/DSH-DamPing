<p align="center">
  <img src="icon.svg" alt="DamPing" width="88" height="88">
</p>

<h1 align="center">DamPing</h1>

<p align="center">
  <strong>让每一次模型选择，都顺手又赏心悦目。</strong>
</p>

<p align="center">
  一条带星尘光点的蓝紫推理滑条，收拢模型、思考强度与智能体团队协作。<br>
  DamPing 是 DeepSeek Harness 的 Codex 风格模型选择器与推理强度面板。
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
  <img alt="Runtime dependencies: none" src="https://img.shields.io/badge/runtime_deps-none-brightgreen.svg">
</p>

<p align="center">
  <a href="README.md"><strong>简体中文</strong></a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="#damping-是什么">它是什么</a> ·
  <a href="#亮点">亮点</a> ·
  <a href="#安装与重载">安装与重载</a> ·
  <a href="#使用">使用</a> ·
  <a href="#开发">开发</a> ·
  <a href="CHANGELOG.md">更新日志</a>
</p>

## DamPing 是什么

DamPing 接管 DeepSeek Harness 输入框里的模型选择席位，把模型、思考强度与智能体团队协作收进一张以推理滑条为中心的小面板。档位、名称、模型与提供方全部来自 DSH 的目录快照，不维护本地档位表，也不会写入模型未公布的能力。

DamPing 以 `priority: -1` 遮蔽 `conversation.input.model` 席位，不重新声明它的子槽位，因此其他插件追加到官方模型菜单的扩展项暂不在这里显示；停用或卸载后，官方选择器与原扩展会自动恢复。

当前适配 DSH `0.3.0-rc.2`；npm 包名为 `dsh-damping`，英文产品名为 **DamPing**，中文界面的显示名为 **星澜**。

## 亮点

- **一条会呼吸的推理滑条。** 20px 轨道、28px 白色旋钮、10px 内缩；点击、拖动，或用 `←` / `→` / `↑` / `↓`、`Home`、`End` 调档，拖动实时预览、松手吸附并提交。
- **蓝紫流光与星尘。** 填充从固定蓝色起点渐变到当前档位的终点色，最高档叠加蓝紫峰值渐变；22 颗确定性星尘只在已填充层内自旋钮后方向左穿行，数量与速度随档位生长，始终是浅色 `#eaf0ff`。
- **GSAP 编排的动效。** 滑块位置、按压缩放、星尘、峰值淡入、触发器箭头、面板开合、各级面板的方向感入场与关闭协作确认弹窗入场均由 GSAP core 驱动；`prefers-reduced-motion` 下全部即时跳到终态并隐藏星尘。加载时箭头原地不动，只在箭头外圈亮起细环。
- **模型列表与搜索。** 按提供方分组展示模型、角标与当前选中项；模型多于 4 个时出现带放大镜的搜索框，支持方向键、`Home` / `End` 与 `Enter`，并妥善处理加载、空态、失败重试与禁用状态。
- **智能体团队协作。** 模型面板右上角的圆形团队图标按钮读取 `agentTeam` 会话投影并通过 `remote.agentTeams.setEnabled` 保存：关闭状态下点击一次即开启；开启后再点一次会打开与 DSH 官方风险确认一致的危险操作弹窗——警告图标、说明、必选确认复选框与主按钮都由本地标记和官方主题 token 还原，勾选「我已了解这些风险，并愿意继续」后才可确认关闭；支持 `Esc` / 遮罩 / 取消、焦点陷阱与归还、保存中锁定及失败内联提示。按钮状态只在投影更新后改变。开启后，输入框左侧工具栏会显示独立的「团队协作」状态文字，图标带有轻微呼吸动效。
- **原生材质与无障碍。** 面板沿用 DSH 菜单材质、标签 token 与 CSS 锚点定位；`role="slider"`、`aria-valuetext`、`aria-disabled`、`aria-busy`、可见焦点环、`Escape` 逐级返回与焦点归还均已处理，界面文案跟随 DSH 在简体中文与英文之间切换。
- **完整而克制的反馈。** 复位按钮恢复模型默认档位；快速连续调档时最后一次提交胜出；目录加载失败、单个提供方失败、空目录、无匹配搜索与模型未提供推理元数据都有独立提示和重试入口。

## 安装与重载

在 DSH 的 **插件** 页面点击 **添加插件**，输入包名 `dsh-damping` 即可从 npm 安装并启用；也可以直接选择本目录，或让 Agent 通过 `plugin_manager` 的 `install_bundle` 安装。安装后，DamPing 会出现在 **插件** 页的 **已安装插件** 列表中。命令行用法：`dsh plugin --profile <profile> add dsh-damping`。

本插件已以本地链接方式安装在当前 `desktop` profile 中。修改源码后先重新构建：

```sh
npm ci
npm run verify
```

随后让 Agent 调用 `plugin_manager` 的 `set_plugin`，目标为 `include:damping`、`enabled: true`，让运行中的 DSH 重新组合并加载新的 Client bundle；若未即时生效，再按 DSH 的提示重启。

## 使用

1. 点击输入框底部的模型选择器（当前模型名、推理档位与箭头），打开推理面板。
2. 拖动或点击滑块，或用方向键、`Home`、`End` 调整推理强度；每次改变都会提交给当前会话，下一条请求生效。
3. 点击顶部的档位标题 / 模型名打开模型列表；选择模型后回到推理面板。
4. 点击左侧的复位按钮，恢复当前模型的默认档位。
5. 点击右上角的团队图标按钮直接开启智能体团队协作；开启后再次点击会打开关闭确认弹窗，勾选「我已了解这些风险，并愿意继续」并点击「确认关闭」，或取消 / 按 `Escape` / 点击遮罩保留开启状态。
6. 按 `Escape`：在模型列表中先返回推理面板；在关闭确认弹窗中只关闭弹窗；在推理面板中关闭面板并回到触发器；点击面板外部也会关闭。

## 开发

需要 Node.js 24+。依赖由 `package.json` 与 `package-lock.json` 锁定，提交前运行完整检查：

```sh
npm ci
npm run verify
```

`npm run verify` 依次执行：

- `npm run typecheck`：TypeScript 严格类型检查（Host、Client 与测试）。
- `npm test`：Node 测试运行器 + `tsx` + `jsdom`，覆盖档位推导、滑块几何与对比度、指针与键盘交互、菜单 presence 生命周期、GSAP timeScale 与清理、减弱动态、箭头挂载稳定性与真实 SlotCore 契约。
- `npm run build`：`tsc` 编译 Host 入口，`esbuild` 打包 Client 并写入 DSH 的 `window.__ModuleLoader__.load` 包装。
- `node --check dist/index.js` 与 `node --check dist/client.js` 检查最终 Host 与 Client 入口语法。

源码位于 `src/client/`：`core/` 存放 `model-control.ts`（档位、色板与几何的纯函数）与 `types.ts`（DSH 边界契约），`components/` 下的 `selector.tsx` 负责触发器与面板、`reasoning-slider.tsx` 负责滑块与 GSAP 星尘，`hooks/`、`i18n/`、`styles/` 分别存放动效 hook、双语文案与样式。修改前请阅读 [AGENTS.md](AGENTS.md) 与 [`.agents/rules`](.agents/rules)；真机验证独立于自动化套件，完成后恢复模型强度、团队开关与外观设置，并确认停用插件时官方选择器恢复。

发布由 [`.github/workflows/release.yml`](.github/workflows/release.yml) 自动完成：更新 `package.json` 版本并补齐两份更新日志后推送到 `main`，工作流会校验、发布 npm、打包 tarball、创建 `v*` 标签与双语 GitHub Release；首次 npm 发布与 Trusted Publishing 配置见 [`.github/RELEASING.md`](.github/RELEASING.md)。

## 更新日志

完整版本记录见 [CHANGELOG.md](CHANGELOG.md)；English version: [CHANGELOG.en.md](CHANGELOG.en.md)。

## 许可证

本项目基于 [MIT 许可证](LICENSE) 开源，Copyright © 2026 ParsonByte。

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
