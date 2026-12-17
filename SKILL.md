---
name: generate-data-video-skill
description: SRT 字幕 + Word 报告驱动的 HyperFrames + GSAP 数据动画视频。当用户说"根据 SRT 字幕和报告生成数据动画视频"，或提供 SRT 字幕与 .docx 报告文件要求制作数据图表动画视频时，使用这个 skill。
---

# HyperFrames Data Video

把 SRT 字幕文件和一份 Word 报告制作成 HyperFrames + GSAP 的数据图表动画视频。只支持
`.srt` + `.docx` 输入。

调用本 skill 时，用户必须提供：

- `srtPath`：SRT 字幕文件绝对路径。
- `reportPath`：Word（`.docx`）报告文件绝对路径。

缺少任一路径时，主 Agent 必须先暂停并要求用户补齐对应文件。

制作前必须先选择主题：

- 数据暗色（`data-dark`）
- 数据浅色（`data-light`）

制作前还必须确定画面方向（`orientation`）：

- 竖屏（`portrait`，9:16，1080×1920）—— **默认**
- 横屏（`landscape`，16:9，1920×1080）

用户未指定时默认使用竖屏（`portrait`），但主 Agent 仍应在开始制作前用一次确认向用户说明默认竖屏
并可切换为横屏。执行脚本时使用 orientation id。

## SubAgent 使用授权与硬性要求

当用户要求“根据 SRT 字幕和报告生成数据动画视频”或以其他方式触发本 skill 时，视为用户已经
显式要求按本 skill 工作流使用 SubAgent。主 Agent 不得因为通用工具说明中“仅在用户明确要求
sub-agent 时使用”的限制而跳过本 skill 规定的 SubAgent 阶段。

第 4 步和第 5 步是强制 SubAgent 阶段。若当前运行环境没有可用 SubAgent 工具，主 Agent 必须
立即暂停并向用户说明阻塞原因，不得降级为主 Agent 自行完成这些阶段。

## 核心原则

- SRT 时间是唯一时间事实源。
- 报告数据是唯一数据事实源（由 `extract-report.mjs` 提取，SubAgent 语义对齐）。
- AI 只负责语义分组、数据对齐、图表选择和局部 scene 设计。
- 脚本负责 SRT 解析、报告提取、连续性校验、数据校验、相对时间计算、creator 分片、
  scene-plan 校验和最终 composition 组装。
- creator 不直接修改最终 `index.html`，只写独立 scene 片段。
- 所有画面数值必须来自报告，禁止编造数据。

## Path Contract

主 Agent 和所有 SubAgent 统一使用绝对路径：

- `skillRoot`: 当前 `generate-data-video-skill` 目录绝对路径
- `referencesRoot`: `{skillRoot}/references`
- `scriptsRoot`: `{skillRoot}/scripts`
- `themesRoot`: `{skillRoot}/themes`
- `srtPath`: 用户提供的 SRT 文件绝对路径
- `reportPath`: 用户提供的 Word（`.docx`）报告绝对路径
- `projectBaseDir`: `{dirname(srtPath)}/hyperframes-data-video-projects`
- `projectRoot`: `{projectBaseDir}/{yyyy-mm-dd-hh-mm-ss}`

强制要求：

- SubAgent prompt 中必须写入展开后的绝对路径，不要只传变量名。
- 阶段协议文档只能从 `referencesRoot` 读取。
- 脚本只能从 `scriptsRoot` 执行。
- 所有运行态状态必须由主 Agent 显式传递。

## 工作流

### 0. 环境预检

进入正式制作前，主 Agent 必须先完成环境预检。预检失败时立即暂停并报告缺失项。

```bash
node --version
npm --version
npx hyperframes --version
ffmpeg -version
```

判定规则：

- `node --version` 必须是 `v22.0.0` 或更高。
- `npm --version` 必须成功输出版本号。
- `npx hyperframes --version` 必须成功输出版本号；若首次执行需要联网下载 CLI，应在正式制作前完成。
- `ffmpeg -version` 必须成功输出版本信息。
- 任一预检失败时，明确告诉用户是哪一项不符合要求，并附失败命令与输出。

### 1. 确定主题、方向、SRT 路径与报告路径

SRT 与报告路径都是必须输入。用户未提供时，先暂停并要求提供。

用户必须明确选择一个主题。展示时优先使用 `theme.json` 中的 `nameZh`，并标明 `themeId`：

- 数据暗色（`data-dark`）
- 数据浅色（`data-light`）

用户未指定主题时，先暂停要求选择；不要默认代选。执行脚本时使用 `themeId`。

画面方向（`orientation`）默认竖屏（`portrait`），用户可切换为横屏（`landscape`）。未指定时使用
`portrait`，但仍应在开始前向用户确认一次默认方向。执行脚本时使用 orientation id。

如果用户给的是相对路径，主 Agent 必须先解析为绝对路径并确认文件存在；报告必须是 `.docx`。

### 2. 初始化项目

```bash
node "{scriptsRoot}/init-project.mjs" --srt-path "{srtPath}" --report-path "{reportPath}" --theme "{themeId}" --orientation "{orientation}"
```

脚本会创建 `{projectRoot}`，复制数据模板样式、复制主题 token、写入 `.theme` 与 `.orientation`，
并创建 `src/scenes/` 与 `scene-plans/`。

### 3. 提取报告数据

```bash
node "{scriptsRoot}/extract-report.mjs" --report-path "{reportPath}" --output "{projectRoot}/report.json"
```

脚本从 `.docx` 提取正文段落、标题、表格与数字，产出 `report.json`。它不解析图片、不做 OCR、
不做语义判断。

### 4. 生成 groups.json 和 data-mapping.json

本阶段必须使用 storyboard SubAgent 执行。主 Agent 禁止自行生成 `groups.json` 或
`data-mapping.json` 来替代 storyboard SubAgent。主 Agent 只负责计算并展开：

- `storyboardReference = {referencesRoot}/storyboard-parser.md`
- `storyboardScript = {scriptsRoot}/generate-storyboard.mjs`

SubAgent 先读取 `storyboard-parser.md`，再读取 SRT 和 `{projectRoot}/report.json`，按语义与
时间分组生成 `{projectRoot}/groups.json`，并按数据对齐规则生成
`{projectRoot}/data-mapping.json`。随后运行：

```bash
node "{storyboardScript}" \
  --srt-path "{srtPath}" \
  --groups-path "{projectRoot}/groups.json" \
  --data-mapping "{projectRoot}/data-mapping.json" \
  --output "{projectRoot}/storyboard.json"
```

脚本负责解析 SRT、校验 groups 连续性、校验 data-mapping，计算时间并把数据绑定进每个 scene 的
`chart` 字段，生成 `storyboard.json`。

### 5. 按 creator 分片并并行实现 chart scene

主 Agent 读取 `{projectRoot}/storyboard.json` 后，每 10 个 storyboard scene 分配一个 creator。
creator 命名规则固定：

```js
const creatorId = `creator-${String(index + 1).padStart(2, "0")}`;
```

对每个 creator 执行：

```bash
node "{scriptsRoot}/generate-creator-scenes.mjs" \
  "{projectRoot}/storyboard.json" \
  "{creatorId}" \
  "10" \
  "{projectRoot}/scene-plans/{creatorId}.scenes.json"
```

必须为每个 creator 分片启动独立 creator SubAgent；如果 creator 数量大于 1，必须在同一轮尽量
并行启动全部 creator SubAgent。每个 creator 只接收自己的 `.scenes.json` 事实源（含 `chart`
数据）和 `references/scene-creator.md` 协议。

主 Agent 禁止直接编写任何 `SceneXXX.html`、`SceneXXX.css` 或 `SceneXXX.js` 文件来代替 creator
SubAgent。主 Agent 的职责是分片、启动 creator SubAgent、等待完成、审查结果、组装 composition
和运行最终校验。

creator 的职责：读取 `scene-creator.md`，为每个 scene 选择 `chart_type`/`chart_variant` 并写
scene-plan，然后实现 scene 片段：

1. 生成 `{projectRoot}/scene-plans/{creatorId}.json`
2. 运行 `validate-scene-plan.mjs`
3. 编写 `{projectRoot}/src/scenes/SceneXXX.html`
4. 编写 `{projectRoot}/src/scenes/SceneXXX.css`
5. 编写 `{projectRoot}/src/scenes/SceneXXX.js`
6. 运行 `validate-scene-js.mjs`

creator 不得修改最终 `index.html`。

给 creator SubAgent 的 prompt 必须保持低噪声。主 Agent 先展开：

```text
scenesDataPath = "{projectRoot}/scene-plans/{creatorId}.scenes.json"
planPath = "{projectRoot}/scene-plans/{creatorId}.json"
tokensPath = "{projectRoot}/styles/tokens.css"
orientation = "{orientation}"
validateScript = "{scriptsRoot}/validate-scene-plan.mjs"
validateJsScript = "{scriptsRoot}/validate-scene-js.mjs"
```

然后使用推荐模板：

```text
你是 HyperFrames Data scene creator，负责 scenesDataPath 中列出的所有 scenes。

## 路径

- projectRoot: "{projectRoot}"
- scenesDataPath: "{scenesDataPath}"
- planPath: "{planPath}"
- referencesRoot: "{referencesRoot}"
- tokensPath: "{tokensPath}"
- orientation: "{orientation}"
- validateScript: "{validateScript}"
- validateJsScript: "{validateJsScript}"

## 任务

读取 "{referencesRoot}/scene-creator.md"，按其中协议完成 scene-plan、校验和
SceneXXX.html/css/js 片段实现。全局 skill 和二级参考文档的读取顺序以 scene-creator.md 为准。

scene-plan 校验命令：
node "{validateScript}" "{planPath}" "{scenesDataPath}"

写完 SceneXXX.html/css/js 后的 JS timing 校验命令：
node "{validateJsScript}" "{projectRoot}" "{scenesDataPath}"

不要修改最终 index.html。完成后按 scene-creator.md 的返回格式报告结果。
```

### 6. 组装 HyperFrames composition

所有 creator 完成后执行：

```bash
node "{scriptsRoot}/generate-composition.mjs" \
  "{projectRoot}" \
  "{projectRoot}/storyboard.json"
```

脚本会生成最终 `{projectRoot}/index.html`，创建唯一 paused GSAP timeline，硬切 scene，并调用
每个 scene 片段注册的 builder。

最终 HTML 必须同时服务两套 HyperFrames 事实源：

- GSAP 主 timeline：每个 scene 用 `tl.addLabel(scene.id, scene.startTime / 1000)` 注册 label，
  并按 SRT 时间硬切显示。
- Studio/调试时间轴：每个 `<section id="scene_xxx" class="data-scene">` 必须由脚本自动补齐
  `class="clip"`、`data-start`、`data-duration` 和 `data-track-index="0"`。`data-start` 来自
  `storyScene.startTime / 1000`；`data-duration` 对非最后一个 scene 使用“到下一个 scene 的
  间隔减 0.001 秒”，避免浮点边界被 `npx hyperframes lint` 判成 `overlapping_clips_same_track`。

creator 片段不需要、也不得手写这些 clip 元数据。

### 7. 交付前校验

至少运行：

```bash
node "{scriptsRoot}/validate-data.mjs" "{projectRoot}/index.html" "{projectRoot}/storyboard.json"
npx hyperframes lint "{projectRoot}"
storyboardDerivedTimes=$(node "{scriptsRoot}/generate-inspect-times.mjs" "{projectRoot}/storyboard.json")
npx hyperframes inspect "{projectRoot}" --at "$storyboardDerivedTimes" --json
```

`npx hyperframes lint` 必须达到 `errorCount: 0`，尤其不得出现 `timed_element_missing_clip_class`
或 `overlapping_clips_same_track`。

`inspect` 不使用 `--strict`；errors 必须修复，warnings 由主 Agent 结合语义判断。

如果重新生成过 scene 数量、`data-start`、`data-duration` 或 `class="clip"`，并且用户正在使用
Studio/调试模式，主 Agent 应备份或清理 `{projectRoot}/.thumbnails`，优先使用非破坏性备份目录，
例如 `.thumbnails.bak-<timestamp>`。

例外：ghost 文字允许刻意溢出画面。若 `inspect` 报出的 `text_box_overflow` 只发生在 `.ghost`
类装饰性大字上，且主体内容、图表、标签和关键视觉没有被遮挡，则视为设计允许的 overflow，
主 Agent 只需在校验总结中注明并继续渲染。

### 8. 渲染最终视频

交付前校验通过后，执行：

```bash
npx hyperframes render "{projectRoot}" --quality high --output "{projectRoot}/output.mp4" > "{projectRoot}/render.log" 2>&1
node "{scriptsRoot}/validate-render-log.mjs" "{projectRoot}/render.log"
```

最终视频固定输出到 `{projectRoot}/output.mp4`。如果文件已存在，主 Agent 必须先确认是否覆盖。

默认渲染不指定 `--resolution`，输出分辨率由 `{projectRoot}/index.html` 中 `#main` 的
`data-width` / `data-height` 决定（竖屏 1080×1920，横屏 1920×1080），与项目的
`{projectRoot}/.orientation` 保持一致。

渲染完成后必须检查 `{projectRoot}/render.log`。如果出现 timeline 未注册、JS exception、
`q(...)` 被当作 DOM 元素使用、或 GSAP target not found，主 Agent 必须先回到对应
`src/scenes/SceneXXX.js` 修复，再重新运行 `generate-composition.mjs`、交付前校验和 render。
不要只修改最终 `index.html`。

## 数据结构

### storyboard.json

```ts
interface Storyboard {
  totalDuration: number;
  sceneCount: number;
  scenes: {
    id: string;
    startTime: number;
    duration: number;
    segments: { text: string; relativeStart: number; relativeDuration: number }[];
    chart: {
      categories: string[];
      series: { name: string; values: number[] }[];
      unit: string;
      sourceRef: string;
      note: string;
    };
  }[];
}
```

## 资源导航

- `assets/template/`：HyperFrames composition 数据样式模板（`index.html` 横屏样例、
  `index-portrait.html` 竖屏样例；`styles/` 含 `base.css`、`motion.css` 与竖屏覆盖
  `portrait.css`）。
- `themes/`：内置主题，每个主题包含 `theme.json` 和 `tokens.css`。
- `references/storyboard-parser.md`：SRT + 报告到 groups / data-mapping / storyboard 的协议。
- `references/DATA-EXTRACTION.md`：docx 提取与数据-字幕对齐规则。
- `references/scene-creator.md`：creator 图表规划与片段实现协议。
- `references/TIMING-CANON.md`：SRT 相对时间和 focus cue 规则。
- `references/VISUAL-SYSTEM.md`：token、chart primitive 和主题规则。
- `references/CHART-ARCHETYPES.md`：图表选择索引、数据诚实性契约和图表通用契约。
- `references/chart-patterns/`：按 `chart_type` 渐进读取的单图表详细约束。
- `references/MOTION-CANON.md`：GSAP 与 HyperFrames 通用动画规则。
- `scripts/init-project.mjs`：从 SRT、报告和主题创建项目。
- `scripts/extract-report.mjs`：从 `.docx` 报告提取 `report.json`。
- `scripts/generate-storyboard.mjs`：从 SRT、groups 和 data-mapping 生成 storyboard。
- `scripts/generate-creator-scenes.mjs`：为 creator 切分局部 scenesData。
- `scripts/validate-scene-plan.mjs`：校验 creator scene-plan。
- `scripts/validate-scene-js.mjs`：在 creator 阶段校验 SceneXXX.js timing。
- `scripts/generate-composition.mjs`：组装最终 `index.html`。
- `scripts/generate-inspect-times.mjs`：从 `storyboard.json` 生成 `inspect --at` 时间点。
- `scripts/validate-data.mjs`：补充静态检查。
- `scripts/validate-render-log.mjs`：检查最终 render 日志中的黑屏级运行时错误。

## 用户快捷指令

### 生成 4K 60 帧版本

当用户说“将某个视频生成 4K 60 帧版本”、“生成 4K60”、“导出 4k 60fps”等语义等价指令时，
主 Agent 自动执行本流程，不需要重新走分组、数据对齐、creator 或 composition 流程。

先确定 `projectRoot`：

- 用户给 HyperFrames 项目目录时直接使用。
- 用户给 `{projectRoot}/output.mp4` 且同目录存在 `index.html` 时，使用该目录作为 `projectRoot`。
- 只能拿到孤立视频文件时，先要求用户提供对应 HyperFrames 项目目录。

执行前若 `{projectRoot}/output-4k.mp4` 已存在，必须先询问用户是否覆盖。

4K 分辨率必须与项目方向一致：横屏用 `--resolution landscape-4k`，竖屏用
`--resolution portrait-4k`。先读取 `{projectRoot}/.orientation` 决定使用哪个。

```bash
npx hyperframes render "{projectRoot}" \
  --resolution {orientation == "portrait" ? "portrait-4k" : "landscape-4k"} \
  --fps 60 \
  --quality high \
  --output "{projectRoot}/output-4k.mp4" \
  > "{projectRoot}/render-4k.log" 2>&1
node "{scriptsRoot}/validate-render-log.mjs" "{projectRoot}/render-4k.log"
```

### 打开调试模式

当用户说“打开调试模式”、“进入调试模式”、“预览调试”等语义等价指令时，主 Agent 自动执行本
流程。调试模式使用 HyperFrames Studio preview。

先确定 `projectRoot`（必须包含 `index.html`），再要求用户提供调试音频文件路径。拿到音频后：

1. 确认音频文件存在。
2. 若音频不在 `{projectRoot}` 内，复制到 `{projectRoot}/assets/debug-audio{ext}`。
3. 在 `{projectRoot}/index.html` 的固定调试音频槽位内写入/替换 `<audio>`，不要改动槽位以外
   内容（槽位为 `ED_DEBUG_AUDIO_SLOT_START` / `ED_DEBUG_AUDIO_SLOT_END`）。
4. 不调用 `audio.play()`；HyperFrames 负责媒体播放和 timeline sync。

启动 preview：

```bash
npx hyperframes preview "{projectRoot}" --port "{port}"
```

端口优先从 `3002` 开始，被占用则递增。启动成功后把 Studio URL 告诉用户：

```text
http://localhost:{port}/#project/{project-directory-name}
```

调试期间，当用户反馈“第 N 个场景有问题”、“scene_00N 有问题”、“某个图表遮挡、错位、不出现、
节奏不对”时：

1. 定位 storyboard scene，映射到 `SceneNNN.html/css/js` 和 `scene_00N`。
2. 读取对应 `src/scenes/SceneNNN.*`、scene-plan 和 `storyboard.json` 片段。
3. 只修改对应 scene 源文件；不要直接改最终 `index.html` 中拼接后的片段。
4. 重新组装 composition：

```bash
node "{scriptsRoot}/generate-composition.mjs" "{projectRoot}" "{projectRoot}/storyboard.json"
```

5. 重新把调试音频写入固定槽位。
6. 保持 preview 运行。调试模式下不要自动运行校验脚本；只有用户明确要求检查/验收/渲染前确认时
   再运行校验。

### 停止调试模式

当用户说“停止调试模式”、“关闭调试模式”、“退出调试”等语义等价指令时：

1. 清空 `{projectRoot}/index.html` 中调试音频槽位内的临时 `<audio>`，保留槽位注释本身。
2. 停止之前记录的 `npx hyperframes preview` 进程 / session。
3. 不删除用户原始音频文件；`assets/debug-audio{ext}` 是调试副本，可保留。
4. 报告调试模式已停止。
