# generate-data-video-skill

基于 **SRT 字幕 + Word(.docx) 报告** 的 HyperFrames + GSAP 数据动画视频生成 skill。

输入一份 `.srt` 字幕和一份 `.docx` 报告，即可自动产出数据图表动画视频：从报告中
提取与字幕语义对应的数据，绘制并动画化柱状图、折线图、环图、大数字和指标表。

支持两种画面方向，默认竖屏：

- 竖屏 `portrait`（9:16，1080×1920）
- 横屏 `landscape`（16:9，1920×1080）

## 核心思路

- **SRT 是唯一时间事实源** —— 所有场景切换、动画拍点严格对齐字幕时间。
- **报告是唯一数据事实源** —— 所有画面数值从报告提取，禁止编造。
- **AI 只做语义与视觉** —— 语义分组、数据对齐、图表选择、局部 scene 设计由 AI（SubAgent）完成。
- **脚本做确定性计算** —— SRT 解析、报告提取、连续性/数据校验、时间计算、分片、组装、校验全部脚本化。

## 输入 / 输出

| 输入 | 说明 |
|---|---|
| `srtPath` | `.srt` 字幕文件（绝对路径） |
| `reportPath` | `.docx` 报告文件（绝对路径） |
| `themeId` | `data-dark`（数据暗色）/ `data-light`（数据浅色） |
| `orientation` | `portrait`（竖屏 9:16，默认）/ `landscape`（横屏 16:9） |

| 输出 | 说明 |
|---|---|
| `output.mp4` | 最终渲染视频（`{projectRoot}/output.mp4`） |
| `output-4k.mp4` | 可选 4K 60 帧版本 |

## 目录结构

```
generate-data-video-skill/
├── SKILL.md                          # 主入口协议
├── references/                       # 各阶段协议文档
│   ├── storyboard-parser.md          # 分镜 + 数据对齐协议
│   ├── DATA-EXTRACTION.md            # docx 提取与数据对齐规则
│   ├── scene-creator.md              # creator 图表实现协议
│   ├── CHART-ARCHETYPES.md           # 图表选择索引 + 数据诚实性契约
│   ├── VISUAL-SYSTEM.md              # token / chart primitive 规则
│   ├── TIMING-CANON.md               # SRT 相对时间与 focus cue 规则
│   ├── MOTION-CANON.md               # GSAP 动画规则
│   └── chart-patterns/               # 6 个图表的高保真 skeleton
├── scripts/                          # 11 个生成/校验脚本（.mjs）
├── themes/                           # data-dark / data-light
└── assets/template/                  # 基础 HTML/CSS 模板（横屏/竖屏样例 + portrait.css）
```

## 工作流（8 步）

1. 环境预检（node ≥ 22、npm、hyperframes CLI、ffmpeg）
2. 确定主题 + SRT + 报告路径
3. 初始化项目（`init-project.mjs`）
4. 提取报告数据（`extract-report.mjs` → `report.json`）
5. 分镜 + 数据对齐（storyboard SubAgent → `groups.json` / `data-mapping.json`）
6. creator 分片并行实现图表 scene（每 10 scene 一个 creator）
7. 组装 composition + 交付前校验
8. 渲染视频

## 支持的图表类型

| chart_type | 变体 | 用途 |
|---|---|---|
| `bar-column` | single / grouped / stacked | 柱状图 |
| `bar-horizontal` | ranked / comparison | 横向排行条形 |
| `line-trend` | single / multi / area | 折线趋势 |
| `donut-share` | donut / half-donut / pie | 占比环/饼 |
| `big-number` | hero / delta / vs | 大数字 KPI |
| `table-metrics` | rows / progress-bars | 指标明细表 |

## 环境要求

- Node.js ≥ v22.0.0
- npm
- `hyperframes` CLI（`npx hyperframes`）
- `ffmpeg`
- 系统自带 `unzip`（docx 解析依赖，macOS/Linux 默认提供）

## 快捷指令

- 「生成 4K 60 帧版本」→ 直接重渲染 `--resolution {landscape-4k|portrait-4k} --fps 60`（按项目方向）
- 「打开调试模式」→ `hyperframes preview` + 注入调试音频
- 「停止调试模式」→ 清空调试音频 + 停止 preview 进程
