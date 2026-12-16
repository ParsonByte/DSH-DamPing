<p align="center">
  <img src="icon.svg" alt="两层蓝紫圆角窗口与波纹组成的 DamPing 星澜图标" width="88" height="88">
</p>

<h1 align="center">DamPing · 星澜</h1>

<p align="center">
  <strong>让 DSH 更顺手，也更像你。</strong>
</p>

<p align="center">
  DamPing（星澜）是 DeepSeek Harness 的界面与交互增强插件。<br>
  它把模型选择、Codex 风格推理滑条、智能体团队协作，以及可持久化的静态 / 动态自定义背景，收进一个统一、克制又好看的体验里。
</p>

<p align="center">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-green.svg">
  <img alt="DSH 0.3.0-rc.2" src="https://img.shields.io/badge/DSH-0.3.0--rc.2-5b6ef5.svg">
  <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-339933.svg">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7.0-3178C6.svg">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB.svg">
  <img alt="GSAP 3.15" src="https://img.shields.io/badge/GSAP-3.15-88CE02.svg">
  <img alt="Runtime dependencies: none" src="https://img.shields.io/badge/runtime_deps-none-brightgreen.svg">
</p>

<p align="center">
  <a href="README.md"><strong>简体中文</strong></a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="#damping-是什么">它是什么</a> ·
  <a href="#核心能力">核心能力</a> ·
  <a href="#安装与重载">安装与重载</a> ·
  <a href="#使用">使用</a> ·
  <a href="#开发">开发</a> ·
  <a href="CHANGELOG.md">更新日志</a>
</p>

## DamPing 是什么

DamPing（星澜）不只是一条推理滑条，而是围绕 DeepSeek Harness 日常界面的一层增强：让高频控制更顺手，也让工作台更像你自己的。

它同时覆盖 DSH 的两处高频界面：

- **输入框的模型席位。** 用 Codex 风格的面板取代普通模型菜单，把模型切换、推理档位与智能体团队协作收进同一个入口；档位、名称、模型与提供方全部来自 DSH 的目录快照，不维护本地档位表，也不会写入模型未公布的能力。
- **设置里的自定义背景。** 在 **设置 → 通用设置 → 常规** 中加入「背景」行，让静态图片与动态素材成为持久化的 DSH 背景，并由当前 Host 保存、通过带鉴权的同源接口提供。

所有扩展都建立在 DSH 的公开契约上：主题使用宿主 token、模型能力读取目录快照、背景写入独立数据目录。DamPing 以 `priority: -1` 遮蔽 `conversation.input.model` 席位，不重新声明它的子槽位，因此其他插件追加到官方模型菜单的扩展项暂不在这里显示；停用或卸载后，官方选择器与原扩展会自动恢复。

当前适配 DSH `0.3.0-rc.2`；npm 包名为 `dsh-damping`，英文产品名为 **DamPing**，中文界面的显示名为 **星澜**。

图标用两层叠放的蓝紫圆角窗口表现「层澜」：后层带着柔和的蓝紫渐变，像可更换的自定义背景；前层是一条白色流线波纹与界面线条，像被精心整理过的 DSH 面板。它延续了原有的蓝紫配色，也把「星澜」从一条推理滑条延伸为对界面的多层增强。

## 核心能力

| 模块 | 在哪里 | 你能做什么 |
| --- | --- | --- |
| 模型与推理 | 输入框底部 → 模型面板 | 切换与搜索模型，拖动或按键调节推理强度，恢复默认档位。 |
| 智能体团队协作 | 模型面板右上角 / 输入框左侧 | 一键开启，在风险确认后关闭，并在输入框查看开启状态。 |
| 自定义背景 | 设置 → 通用设置 → 常规 → 背景 | 选择静态或动态素材、预览、应用、更换与移除持久化背景。 |
| 原生质感与无障碍 | 以上全部界面 | 跟随 DSH 深浅主题、键盘可操作、焦点可预期，并尊重减少动态效果设置。 |

### 模型与推理控制

- 一条会呼吸的蓝紫推理滑条：20px 轨道、28px 白色旋钮、10px 内缩；支持点击、拖动，以及 `←` / `→` / `↑` / `↓`、`Home`、`End` 调档。拖动实时预览，松手吸附并提交。
- 填充渐变从明亮蓝青的起点随档位推进，最高档叠加蓝紫峰值；22 颗确定性星尘只在已填充层内自旋钮后方穿行，密度与速度随档位增长。
- 模型列表按提供方分组，展示名称、角标与当前选中项；模型多于 4 个时出现搜索框，支持方向键、`Home` / `End` 与 `Enter`。
- 加载、空目录、部分提供方失败、目录失败、无匹配搜索与模型未提供推理元数据都有独立状态、说明与重试入口；复位按钮恢复当前模型默认档位。

### 智能体团队协作

- 模型面板右上角的圆形团队按钮读取标准 `agentTeam` 会话投影，并通过 `remote.agentTeams.setEnabled` 保存。关闭时点击一次直接开启；开启时再次点击进入关闭确认。
- 关闭确认沿用 DSH 官方风险确认的交互：警告图标、说明、必选确认复选框与主按钮都由本地标记和官方主题 token 实现。未勾选「我已了解这些风险，并愿意继续」前不能确认关闭。
- 弹窗支持 `Escape` / 遮罩 / 取消，具备焦点陷阱与归还、保存中锁定与失败内联提示。按钮状态只在投影更新后改变；开启后，输入框左侧会出现独立的「团队协作」状态文字与轻微呼吸的图标。

### 自定义 DSH 背景

- 支持静态 `PNG / JPEG / WebP / AVIF / BMP / SVG / ICO`，以及动态 `GIF / APNG / 动态 WebP / MP4 / WebM`；格式按文件实际字节识别，不依赖扩展名，单个文件上限 25 MB。
- 超宽或低分辨率素材会自动铺满窗口并居中裁切；动态素材循环播放。系统开启「减少动态效果」时，动态背景暂停并恢复 DSH 默认界面。
- 在选择弹窗中可以拖放或选择本地文件，先看到解码预览再点击 **应用背景**；也可更换背景，或确认后移除。保存过程可取消，另有 60 秒超时保护；预览或保存失败都会在原地提示，不会悄悄覆盖已有背景。
- 背景由当前 DSH Host 保存在 `$DSH_HOME/data/dsh-damping/background`，通过带鉴权的同源路由提供，刷新页面或重启后仍然保留，并可在连接同一 Host 的浏览器间共享。素材只在本机 Host 与当前页面之间传输，不会上传到远端。
- 背景打开时，界面通过 DSH 主题 token 层透出素材；遮罩与标签颜色 token 针对纯黑 / 纯白极端素材做了对比度校验，深浅主题下都保持可读。

### 原生质感与无障碍

- 面板沿用 DSH 菜单材质、标签 token 与 CSS 锚点定位；界面文案跟随 DSH 在简体中文与英文之间切换。
- 滑块使用 `role="slider"`、`aria-valuetext`、`aria-disabled`、`aria-busy` 与可见焦点环；`Escape` 逐级返回，弹窗与面板都会把焦点还给触发控件。
- 编排动效全部由 GSAP core 驱动：滑块与填充位置、按压回弹、星尘、峰值淡入、触发器箭头、面板开合、团队确认与背景选择弹窗入场；`prefers-reduced-motion` 下即时跳到终态。
- 加载时触发器箭头保持原位，只在箭头外圈亮起细环；网络失败、选择被打断或选择期间面板关闭，都不会留下错误预览或伪造的保存状态。

## 安装与重载

在 DSH 的 **插件** 页面点击 **添加插件**，输入包名 `dsh-damping` 即可从 npm 安装并启用；也可以直接选择本目录，或让 Agent 通过 `plugin_manager` 的 `install_bundle` 安装。安装后，DamPing 会出现在 **插件** 页的 **已安装插件** 列表中。命令行用法：`dsh plugin --profile <profile> add dsh-damping`。

本插件已以本地链接方式安装在当前 `desktop` profile 中。修改源码后先重新构建：

```sh
npm ci
npm run verify
```

随后让 Agent 调用 `plugin_manager` 的 `set_plugin`，目标为 `include:damping`、`enabled: true`，让运行中的 DSH 重新组合并加载新的 Client bundle；若未即时生效，再按 DSH 的提示重启。

## 使用

### 模型与推理

1. 点击输入框底部的模型选择器（当前模型名、推理档位与箭头），打开模型面板。
2. 拖动或点击滑块，或用方向键、`Home`、`End` 调整推理强度；每次改变都会提交给当前会话，下一条请求生效。
3. 点击顶部的档位标题 / 模型名打开模型列表；选择模型后回到推理面板。
4. 点击左侧的复位按钮，恢复当前模型的默认档位。
5. 点击右上角的团队图标按钮直接开启智能体团队协作；开启后再次点击会打开关闭确认弹窗，勾选「我已了解这些风险，并愿意继续」并点击「确认关闭」，或取消 / 按 `Escape` / 点击遮罩保留开启状态。
6. 按 `Escape`：在模型列表中先返回推理面板；在关闭确认弹窗中只关闭弹窗；在推理面板中关闭面板并回到触发器；点击面板外部也会关闭。

### 自定义背景

1. 打开 **设置 → 通用设置 → 常规**，找到默认偏好分组中的 **背景**。
2. 点击 **选择背景**，把本地素材拖到选择区，或点击 **选择文件** 在系统文件选择器里挑选。素材会自动识别为静态或动态，并在弹窗内显示解码预览。
3. 点击 **应用背景**；之后可用 **更换背景** 替换，或点击 **移除** 并确认以恢复 DSH 默认背景。保存时可点击 **取消** 或按 `Escape` 中止本次上传。

支持的格式：静态 PNG / JPEG / WebP / AVIF / BMP / SVG / ICO，动态 GIF / APNG / 动画 WebP / MP4 / WebM。单个文件上限 25 MB。背景由当前 DSH Host 保存，同一 Host 上的浏览器共享；素材只在本机 Host ↔ 当前页面之间传输，不会上传到远端。

## 开发

需要 Node.js 24+。依赖由 `package.json` 与 `package-lock.json` 锁定，提交前运行完整检查：

```sh
npm ci
npm run verify
```

`npm run verify` 依次执行：

- `npm run typecheck`：TypeScript 严格类型检查（Host、Client 与测试）。
- `npm test`：Node 测试运行器 + `tsx` + `jsdom`，覆盖模型目录与档位推导、滑块几何、指针与键盘交互、GSAP 动效清理、团队协作投影与确认弹窗、背景格式与元数据、Host 存储与同源路由、背景设置与主题 token 对比度，以及真实 SlotCore 契约。
- `npm run build`：`tsc` 编译 Host 入口，`esbuild` 打包 Client 并写入 DSH 的 `window.__ModuleLoader__.load` 包装。
- `node --check dist/index.js` 与 `node --check dist/client.js` 检查最终 Host 与 Client 入口语法。

客户端源码位于 `src/client/`：`core/` 存放 `background-control.ts`、`model-control.ts` 与 `types.ts`，`components/` 下的 `background.tsx` 负责背景层与设置弹窗，`selector.tsx` 负责模型触发器与面板，`reasoning-slider.tsx` 负责滑块与 GSAP 星尘；Host 的素材存储与鉴权路由位于 `src/host/`，共享格式识别与元数据契约位于 `src/core/background.ts`。修改前请阅读 [AGENTS.md](AGENTS.md) 与 [`.agents/rules`](.agents/rules)；真机验证独立于自动化套件，完成后恢复背景、模型强度、团队开关与外观设置，并确认停用插件时官方选择器恢复。

发布由 [`.github/workflows/release.yml`](.github/workflows/release.yml) 自动完成：更新 `package.json` 版本并补齐两份更新日志后推送到 `main`，工作流会校验、发布 npm、打包 tarball、创建 `v*` 标签与双语 GitHub Release；首次 npm 发布与 Trusted Publishing 配置见 [`.github/RELEASING.md`](.github/RELEASING.md)。

## 更新日志

完整版本记录见 [CHANGELOG.md](CHANGELOG.md)；English version: [CHANGELOG.en.md](CHANGELOG.en.md)。

## 许可证

本项目基于 [MIT 许可证](LICENSE) 开源，Copyright © 2026 ParsonByte。

<p align="center">
  Made with care by <strong>ParsonByte</strong>.
</p>
