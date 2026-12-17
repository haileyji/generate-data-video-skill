# Scene Creator Reference

本文件是 creator SubAgent 的主协议。creator 负责把 `scenesDataPath` 中列出的 storyboard scenes
（含绑定数据 `chart`）转成 scene-plan，并实现独立 chart scene 片段。

## 输入契约

主 Agent 只传入下列绝对路径和事实：

- `projectRoot`: 项目根目录。
- `scenesDataPath`: 当前任务的 scene 数据文件（每个 scene 含 `chart` 数据）。
- `planPath`: scene-plan JSON 输出路径。
- `referencesRoot`: skill 的 `references` 目录。
- `tokensPath`: 当前项目运行态 token 文件，通常是 `{projectRoot}/styles/tokens.css`。
- `orientation`: 当前项目画面方向，`portrait`（竖屏 9:16）或 `landscape`（横屏 16:9）。
- `validateScript`: `validate-scene-plan.mjs` 的绝对路径。
- `validateJsScript`: `validate-scene-js.mjs` 的绝对路径。

不要依赖 creator 编号、完整 `storyboard.json`、主题源码目录或最终 `index.html`。这些属于
主流程编排信息，不是 creator 的设计事实源。

## 必读顺序

开始工作前按顺序读取：

1. 全局 `hyperframes` skill：composition、layout、timeline 和 render 规则。
2. 全局 `gsap` skill：timeline、selector、tween、position parameter 和性能规则。
3. 全局 `hyperframes-cli` skill：lint、inspect、preview、render 和排查流程。
4. `{scenesDataPath}`：唯一内容与数据事实源（含 `chart`）。
5. `{tokensPath}`：当前主题的 token 声音。
6. `{referencesRoot}/CHART-ARCHETYPES.md`：图表选择索引、数据诚实性契约和图表通用契约。
7. `{referencesRoot}/VISUAL-SYSTEM.md`：token、chart primitive 和视觉红线。
8. `{referencesRoot}/TIMING-CANON.md`：SRT 相对时间、三态、`at(...)` 和 `cue(...)`。
9. `{referencesRoot}/MOTION-CANON.md`：通用动画契约和动画红线。

前三个全局 skill 是硬性前置门槛，不是可选参考。无法读取任一全局 skill 时，立即停止并返回失败。

不要一次性读取 `{referencesRoot}/chart-patterns/` 下的全部文件。creator 必须先只用
`CHART-ARCHETYPES.md` 的 Chart Selection Table 和 `scenesDataPath`，为当前分片建立内存中的
chart selection ledger；ledger 自检通过后，只读取实际使用到的
`{referencesRoot}/chart-patterns/<chart_type>.md`。每个 chart-pattern 文件只包含一个图表家族的
高保真图表契约、variants 和 motion direction。

## 工作流

对 `scenesDataPath` 中的每个 scene 依次完成：

1. 理解这段字幕真正要观众看懂哪个数据关系，不复述字幕原文。
2. 读取该 scene 的 `chart` 数据（`categories`、`series`、`unit`、`note`），确认要画哪些真实
   数值、标签和单位。
3. 用 `CHART-ARCHETYPES.md` 的 Chart Selection Table 判断每个 scene 应使用哪个 `chart_type` /
   `chart_variant`，并为当前 `scenesDataPath` 中全部 scenes 建立 chart selection ledger。
4. 在读取任何 chart-pattern 文件前，按 `CHART-ARCHETYPES.md` 的重复度约束自检 ledger。
5. ledger 自检通过后，只读取实际使用到的 chart-pattern 文件，确认每个 scene 的 `chart_variant`
   符合对应文件的 `Chart Variants`。
6. 按 `TIMING-CANON.md` 设计 initial state、progression state 和最终稳定态。
7. 写入 `{planPath}`，运行 scene-plan 校验。
8. 校验通过后，遵循 `CHART-ARCHETYPES.md` 的 Chart 通用契约，并参考所选 chart-pattern 的
   `HTML Skeleton` / `CSS Skeleton` / `Motion Direction` 完成 scene 最终稳定画面，再编写
   `src/scenes/SceneXXX.html/css/js`。
9. 如果当前 creator 内有多个 scene 使用同一 `chart_type`，实现第二个及后续 scene 前必须回看
   同 `chart_type` 的已写 scene，确认本 scene 的 `chart_variant` 在 HTML/CSS 中改变了图表骨架，
   而不是复制同一个 skeleton 后只替换数值。
10. 运行 `validate-scene-js.mjs` 校验当前 creator 的所有 SceneXXX.js。

chart skeleton 是视觉语法示例，不是固定数量模板。编码阶段只能使用 `scene.chart` 中的真实
数值、标签和单位，以及 scene-plan 里 `visibleContent`、`headline`、`body`、`screenShouldShow`
中声明的文字。如果 skeleton 的槽位多于真实数据，必须删减或更换图表，禁止为了填满示例新增
报告里没有的数字、类目、指标或系列。

`chart_variant` 不是只影响 plan 的标签。编码阶段必须落实 variant 的构图差异，例如
`bar-column / single-series` 是单系列柱，`bar-column / grouped-series` 必须出现并排的多组柱，
`bar-column / stacked-series` 必须是堆叠柱。

## 方向与竖屏重排

`skeleton` 与 `chart-patterns/` 的 HTML/CSS 骨架以横屏为示例。当 `orientation` 为 `portrait`
时，实现前必须先重排构图，而不是缩放横屏骨架：

- 把 side-by-side 分栏改成上文案下图表；标题、结论在上，primary chart object 在中下部主区域。
- 重画 `viewBox`、`grid-template-*` 与 SVG 坐标为竖屏比例。
- 字号更大、每行更短；详情与竖屏安全区约束见 `VISUAL-SYSTEM.md` 的「方向与竖屏适配」和
  `CHART-ARCHETYPES.md` 的「Orientation Contract」。

`planPath` 里的 `visual_intent` / `skeleton` 应按实际方向描述构图，不要照抄横屏示例。

## Scene Plan

`{planPath}` 必须是 JSON 数组。每个元素对应一个 scene：

```json
[
  {
    "sceneId": "scene_001",
    "chart_type": "line-trend",
    "chart_variant": "single-line",
    "headline": "画面主结论",
    "body": "短标签、轴标签、数据点或关系说明",
    "visual_intent": "说明字幕内容如何转成图表对象",
    "skeleton": "场景开始阶段如何建立图表框架和主视觉锚点的未完成态",
    "screenShouldShow": ["最终画面中的图表关系", "关键读数锚点"],
    "visibleContent": [
      { "text": "画面中出现的内容对象", "sourceSegments": [0], "note": "它在画面中的用途" }
    ],
    "focusPlan": [
      { "segments": [0], "target": "主图表或核心读数", "action": "count-up / draw / reveal / marker 定位 / 状态确认等语义推进" }
    ]
  }
]
```

字段要求：

- `sceneId` 必须与当前 scenesData 中某个 scene 的 `id` 完全一致。
- `chart_type` 必须来自 `CHART-ARCHETYPES.md` 的 Chart Selection Table。
- `chart_variant` 必须来自所选 chart-pattern 文件的 `Chart Variants`。所有 chart-pattern 文件
  都必须声明具名 variants；不得写 `"default"`。
- `headline` 是画面第一阅读焦点对应的凝练结论。
- `body` 写图表对象清单、轴标签、数据点或关系说明，不写摘要段落。
- `visual_intent` 写观众会看到什么图表、使用哪个 `chart_type` 和 `chart_variant`，以及它如何
  帮助理解；同时用自然语言说明本 scene 的 primary chart object。
- `skeleton` 描述 scene 开始阶段如何建立图表框架和主视觉锚点的未完成态。
- `visibleContent` 是画面可见内容清单。每项的 `text` 表示画面上承担内容含义的文字、数字、
  轴标签、数据点或结论读数；`sourceSegments` 绑定当前 scene 的 segment index；`note` 是自由文本。
- `focusPlan` 只声明 segment 绑定和语义推进动作，不写时间字段。

`visibleContent` 不需要记录装饰性英文 ghost、kicker、纯编号、单位、来源等元信息，除非它们
承载 SRT 语义。编码时不得添加 `visibleContent`、`headline`、`body` 或 `screenShouldShow` 中
没有声明的内容性文字、数值、指标或对象。

## Chart Selection Ledger

creator 必须在读取任何 chart-pattern 文件前，按 `CHART-ARCHETYPES.md` 的 Chart Selection Table
为全部 scenes 建立 plan-stage chart selection ledger。ledger 是正式 plan 流程的一部分，只存在于
推理上下文，不落盘。

ledger 至少包含：`sceneId`、primary data relation、family、`chart_type`、`chart_variant`。
creator 必须按 `CHART-ARCHETYPES.md` 中的重复度约束自检 ledger。若超限，优先重选更匹配语义的
chart_type，其次才调整 chart_variant；不要为了通过重复校验而选择不匹配数据的图表。

最终只写入正式 `{planPath}`。`validate-scene-plan.mjs` 是重复度、合法 `chart_variant` 和字段契约
的权威校验来源。

## Focus Plan 规则

- 默认每个 segment 对应一个 focus cue。
- 相邻 segments 明显属于同一句连续表达时，可以合并；仅允许相邻合并；禁止跳跃组合如 `[0, 2]`。
- 当前 scene 的全部 segments 必须被完整覆盖且只覆盖一次。
- 禁止在 plan 中写 `startMs`、`duration`、`frame`、`absoluteTime`、`startTime` 等第二套时间。
- `action` 必须能让图表从 initial state 推进到最终稳定态，例如：柱增长、折线绘制、数字 count-up、
  marker 定位、分片展开、指标条推进。不能只写「闪一下」「变色一下」。

## 片段输出

每个 scene 输出三个文件：

```text
{projectRoot}/src/scenes/Scene001.html
{projectRoot}/src/scenes/Scene001.css
{projectRoot}/src/scenes/Scene001.js
```

HTML：

```html
<section id="scene_001" class="data-scene" style="opacity: 0;">
  ...
</section>
```

CSS：

```css
#scene_001 .scene-specific-class {
  color: var(--text);
}
```

JS：

```js
registerDataScene("scene_001", ({ tl, scene, storyScene, label, at, cue, q }) => {
  tl.set(q("[data-anim='bar']"), { scaleY: 0 }, at(0));
  tl.to(q("[data-anim='bar']"), { scaleY: 1, duration: 0.8, stagger: 0.12 }, at(760));
});
```

`registerDataScene` 的参数契约：

- `tl`: 最终 composition 传入的唯一 GSAP timeline。
- `scene`: 当前 scene 的 DOM element。需要测量布局或查找 scene 内 DOM 时可用
  `scene.querySelector(...)` / `scene.querySelectorAll(...)`。
- `storyScene`: 当前 scene 的 storyboard 数据对象，含只读 `segments` 和 `chart`。不要用它计算
  第二套时间；数据值已写入 HTML/CSS，不要在 JS 里重建第二份数据。
- `label`: 当前 scene id。
- `at(ms)`: 当前 scene 内相对毫秒转全局 timeline position。
- `cue(segmentIndex, offsetMs)`: 当前 scene 的字幕 segment 相对时间转全局 timeline position。
- `q(selector)`: 返回带当前 scene id 作用域的 CSS selector 字符串。

每个 `tl.to`、`tl.from`、`tl.fromTo`、`tl.set`、`tl.call` 都必须显式传入 `at(...)` 或 `cue(...)`
作为 position。creator 只写当前 scene 内的局部时间，不计算全局时间，不读取
`storyScene.startTime`、`storyScene.displayDuration`、`relativeStart` 或 `relativeDuration`
手动拼时间。`scene` 是 DOM element，不是 storyboard 数据。

凡是使用 `opacity: 0`、`autoAlpha: 0`、`scale`、`scaleX`、`scaleY`、`x`、`y` 作为入场起点的
目标，必须先在 `at(0)` 写 `tl.set(...)` 锁定初态，再用 `tl.to(...)` 入场。不要把晚于 scene
起点的 `tl.from(...)` / `tl.fromTo(...)` 当作初态声明，否则会造成闪烁。

动画选择器必须稳定指向实际渲染对象。重复的柱、点、分片可整体 stagger，或在 HTML 中添加
scene-local class / data attribute 后分别选择；不要用 `:nth-child()` 猜测节点顺序。

`q(...)` 返回 scoped CSS selector 字符串，不是 DOM element。它可以直接传给 GSAP 作为 target；
如果确实需要读取或修改 DOM（例如 count-up 更新文本），必须使用 `document.querySelector(q(...))`。

## 数据动画要点

- 柱状/条形：用 `scaleY`（纵向）或 `scaleX`（横向）增长，不要直接改 `height`/`width`。
- 折线：用 path draw（`strokeDashoffset` 从 1 到 0）。
- 圆环/饼：用 clip/mask reveal 或 `scale` + 分片 stagger。
- 大数字：用 count-up（有限时长 + `onUpdate` 更新 `document.querySelector(q(...))` 文本），
  结束停在真实数值。
- 指标表：逐行 reveal，进度条用 `scaleX` 增长到真实比例。
- 最终画面必须真实显示关键数值，不能停在初始占位值。

## 校验

生成 `{planPath}` 后必须执行：

```bash
node "{validateScript}" "{planPath}" "{scenesDataPath}"
```

完成 `src/scenes/SceneXXX.html/css/js` 后必须执行：

```bash
node "{validateJsScript}" "{projectRoot}" "{scenesDataPath}"
```

校验失败时先修正，再返回成功。不要等最终 `validate-data.mjs` 或 `generate-composition.mjs`
才发现问题。

## 完成后返回

成功：

```json
{
  "success": true,
  "globalSkillsRead": ["hyperframes", "gsap", "hyperframes-cli"],
  "planPath": "{planPath}",
  "jsTimingValidated": true,
  "implementedScenes": [
    {
      "sceneId": "scene_001",
      "htmlPath": "{projectRoot}/src/scenes/Scene001.html",
      "cssPath": "{projectRoot}/src/scenes/Scene001.css",
      "jsPath": "{projectRoot}/src/scenes/Scene001.js"
    }
  ]
}
```

失败：

```json
{ "success": false, "error": "失败原因", "globalSkillsRead": ["已成功读取的全局 skill"] }
```
