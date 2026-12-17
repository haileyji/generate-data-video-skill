# 视觉系统

写 HTML 和 CSS 前先读取本文件。所有 scene 都必须通过统一 token 接入当前项目的视觉系统，
并以 `chart-patterns/` 中的单图表高保真 skeleton 作为主视觉结构来源。

## 视觉接入原则

所有视觉实现必须通过 `styles/tokens.css` 中的 token 接入当前视觉配置。chart-pattern 文件中的
HTML/CSS skeleton 是第一优先级；本文件只提供 token、字体、线条、图表 primitive 的使用边界。

不要把 primitive class 当成可自由组合的组件库，也不要把 scene 做成盒子阵列或仪表盘。主视觉
对象、版面比例和 slot 结构必须来自当前 `chart_type` 对应的 chart-pattern 文件。

## 职责边界

`styles/tokens.css` 负责：

- 调色板：shell、surface、text、rule、accent、grid。
- 图表系列色：`--chart-series-1..4`。
- 字体家族：中文 display、英文 display / 数字、无衬线正文、等宽元信息。
- 性格旋钮：舞台 padding、圆角、分割线粗细、hero 数字风格、暗角/网格、motion 默认时长和 easing。

scene 负责：

- 具体构图。
- 内容需要的局部字号和间距。
- 图表类型的选择与数据填充。
- GSAP timeline 编排。

scene CSS 不要硬编码颜色和字体家族。不要写配置专属 class，也不要依赖当前项目以外的视觉文件。
能进入 scene 的视觉信息只有 token、当前 chart skeleton 和下方允许的辅助 primitive。

## 必备 Token

scene 只使用下列 token。不要使用当前项目以外的私有变量。

```css
--shell
--surface
--surface-2
--surface-3
--text
--text-2
--text-mute
--text-faint
--ghost-type-color
--rule
--grid
--accent
--accent-soft
--accent-glow
--chart-series-1
--chart-series-2
--chart-series-3
--chart-series-4
--font-display-cn
--font-display-en
--font-body
--font-mono
--font-features
--canvas-w
--canvas-h
--stage-pad-x
--stage-pad-y
--r-flat
--r-sm
--rule-w
--rule-style
--hero-num-font
--hero-num-style
--hero-num-weight
--hero-num-track
--type-kicker
--type-meta
--type-body-min
--type-body
--type-callout
--type-node
--type-result
--type-headline-sm
--type-headline-md
--type-headline-lg
--type-headline-xl
--type-stat
--type-ghost
--dur-enter
--dur-emphasis
--ease-enter
--ease-draw
--ease-impact
--surface-vignette
--grain-opacity
```

## Chart Primitive

这些 class 是辅助图表语言，不是组件库。优先使用当前 chart-pattern 文件给出的 class 和 slot；
只有在 skeleton 明确需要时，才补充使用下面的 primitive。

- `.data-scene`：完整 scene 根节点，尺寸跟随画布（横屏 1920×1080，竖屏 1080×1920，由
  `--canvas-w` / `--canvas-h` 决定）。
- `.scene-pad`：token 控制的安全区和内容 padding。
- `.kicker`：等宽大写短标签和编号。
- `.headline`：画面第一阅读焦点的大标题。
- `.subline`：贴靠 headline 的内容性补充句。
- `.note`：次要说明或真实来源注记。
- `.label-mono`：大写等宽元信息和短标签。
- `.meta`：来源、单位、时间、索引等元信息。
- `.hero-num`：大号 tabular 数字。
- `.data-stat`：超大 tabular 数据数字。
- `.accent`：关键数字、短语或结论的强调色。
- `.ghost`：超大、低透明度英文背景字/背景数字。
- `.rule`：token 控制的细线分割线。
- `.chart-wrap`：图表主体容器。
- `.chart-svg`：SVG 图表承载层。
- `.chart-grid`：图表网格线。
- `.chart-axis`：图表坐标轴 / 基线。
- `.chart-bar`：柱状 / 条形块，默认 `--chart-series-1`。
- `.chart-line`：需要被 GSAP 绘制的折线 / 趋势线。
- `.chart-area`：面积填充区域。
- `.chart-dot`：折线数据点 / 关键 marker。
- `.chart-label`：轴标签、数据标签、图注。
- `.legend` / `.legend-item` / `.legend-swatch`：多系列图例。
- `.badge`：短标签、状态、编号或分类。

不同 token 值会改变这些 primitive 的气质，但不改变 class 名称。scene 层只组合这些 class，
不要为某套视觉配置另起一套组件名。

系列颜色通过 `.s1` `.s2` `.s3` `.s4` 或 `is-accent` 落到图表元素上：

- 普通系列按出现顺序使用 `.s1..s4`（对应 `--chart-series-1..4`）。
- 主强调柱/点/系列或最终结论使用 `is-accent`（对应 `--accent`）。

## 图形 primitive 使用边界

图表对象选择、主视觉锚点和 slot 归属由 `CHART-ARCHETYPES.md` 和对应
`chart-patterns/<chart_type>.md` 决定。本文件只定义 scene 如何消费 token，以及哪些辅助 primitive
可以安全接入主题视觉系统。

如果 chart-pattern 文件与本文件的 primitive 清单发生冲突，以 chart-pattern 文件为准；如果
creator 想添加 skeleton 没有声明的大矩形、卡片阵列、面板阵列、节点阵列或 highlight 区域，
应删除该元素，而不是自行扩展版式。

## 连线禁用规则

不要绘制从一个独立元素指向另一个独立元素的自由连线。图表中允许的线条只有：

- 坐标轴、基线、网格线。
- 折线 / 趋势线。
- 面积填充边界。
- 分割线和容器边界。
- 不需要精确接到元素边缘的参照线。

表达关系时优先用轴、网格、分组、编号、排序或相邻对齐，不要用 callout 线精确指向某个盒子。

## 字体分工

- 中文 display 用于主标题、结论句、结果主句。不要把长正文全设成 display。
- 英文 display 用于大数字、hero number、ghost 数字和少量气质词。
- 数字优先使用 `.hero-num` 或 `.data-stat`，保持 tabular nums；中文单位可贴靠数字。
- 等宽字体用于 kicker、编号、单位、来源、索引、极短英文分类标签和轴刻度。
- 正文说明、图注、数据标签使用 body 字体，保持无衬线可读性。

## 视频字号纪律

- 内容性中文文字不得低于 `--type-body-min`。
- 轴标签、数据标签、legend 优先使用 chart-pattern 的专用 class 和对应 type token。
- `.label-mono` 只能承载 kicker、编号、单位、来源、索引、极短英文/数字元信息，不承载中文内容句。
- `source` / `meta` 只能放真实元信息；来自 SRT 的语义内容应进入 headline、subline、轴标签、
  数据标签或结论读数。

## 线条和轴线

- 网格线细、少、克制；不要把画面做成复杂 dashboard。
- 坐标轴、基线、折线、趋势线适合用 GSAP 绘制出来。
- 一幕里不要同时使用多套轴线和复杂边框。

## Token 消费纪律

- scene CSS 可以写局部字号、布局、gap 和动画 selector。
- scene CSS 不要写颜色 hex、字体名或配置专属变量。
- SVG 的 `stroke`、`fill`、`background`、`border` 等视觉属性也必须使用 token、系列 class 或
  `currentColor`，不要写主题 hex。

## 方向与竖屏适配

画面方向由项目的 `orientation` 决定，最终画布由 `--canvas-w` / `--canvas-h` 定义：

- `portrait`：竖屏 9:16，`--canvas-w: 1080px`，`--canvas-h: 1920px`（默认）。
- `landscape`：横屏 16:9，`--canvas-w: 1920px`，`--canvas-h: 1080px`。

竖屏项目会额外加载 `styles/portrait.css`，它自动覆盖 `--stage-pad-x/y` 与整套 `--type-*`
字号 token（更大字号、更少横向留白、更多纵向安全区）。creator 使用这些 token 即可，无需在
scene CSS 里手动重定义字号或舞台 padding；如需局部差异，仍在 scene CSS 内按需覆盖。

`chart-patterns/` 中的 skeleton 以横屏为示例。竖屏项目不得原样照搬左右分栏，必须重排为
「上下堆叠」的纵向构图：

- 单主体居中、纵向堆叠；把横屏的 side-by-side（左文右图、左文右环）改成上文案下图表。
- 标题、大数字、图表主体从上到下依次排布，图表占据中下部主区域。
- 字号相对横屏更大（标题约 ×1.35）；可读文字不低于 `--type-body-min`，每行约 8 个中文字或
  5 个英文词，宁删词不缩字。
- 图表 SVG 的 `viewBox` 与版面改用接近 9:16 的比例，不要拉伸横屏 viewBox 塞进竖屏。
- 竖屏安全区按平台 UI 预留上下边距，关键文字和图表主体避开顶部状态区与底部操作区。
- 不要把竖屏画面做成一列小卡片或密集仪表盘；仍以单一 primary chart object 为主视觉。

## 禁止事项

- 不要在 scene CSS 里写任意 hex 颜色。
- 不要在 scene CSS 里硬编码字体名。
- 不要把中文内容句写成 `.label-mono`、`source`、`caption` 或底部注脚。
- 不要用 emoji 当视觉图标。
- 不要用紫蓝/粉紫对角渐变、彩色左边框卡片、网页 UI 尺寸卡片。
- 不要快速搭出三列、四宫格、步骤卡片、状态卡片。
- 不要所有 scene 都做居中堆叠；要锚定边缘、使用分屏，制造明确主次层级。
- 不要用稳定页眉、页脚、脚注系统来模拟 PPT；本 skill 是视频，不是 slide deck。
- 不要编造数据或把缺失数据补成虚构分类。
