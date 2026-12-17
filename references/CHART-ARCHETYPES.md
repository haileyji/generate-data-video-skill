# Chart Selection Guide

`storyboard scene` 对应一个 `.data-scene`；SRT 内部拍点由 `focusPlan` / `focusCue` 表达。
creator 先通过本文的 Chart Selection Table 选择 `chart_type` 和 `chart_variant`，自检重复度后，
再只读取实际用到的 `references/chart-patterns/<chart_type>.md`。

本文件只负责图表选择索引、数据诚实性契约和所有图表共用的实现契约。具体 slot、
HTML/CSS skeleton、motion direction 和图表专属禁令只写在单个 chart-pattern 文件中。
不要一次性读取整个 `chart-patterns/` 目录。

## 数据来源

每个 scene 的真实数据已由主流程绑定在 storyboard 的 `scene.chart` 中：

```json
{
  "categories": ["Q1", "Q2", "Q3", "Q4"],
  "series": [{ "name": "营收", "values": [120, 180, 240, 340] }],
  "unit": "万元",
  "sourceRef": "table_0",
  "note": "营收逐季增长"
}
```

creator 只消费这份数据，把数值、标签、单位写入 scene 片段。禁止引用 `scene.chart`
之外的数值；禁止为了填满 skeleton 而新增报告里没有的数字。

## 数据诚实性契约（硬性）

- 所有出现在画面上的数值、标签、单位、来源都必须来自 `scene.chart`。
- 不得编造、外推或四舍五入出报告里没有的精度。保留 `values` 的真实数字。
- 单位（`unit`）必须在关键读数、轴标签或 legend 中可见，不能只写裸数字。
- 柱状图（`bar-column` / `bar-horizontal`）的值轴基线必须从 0 开始，避免截断造成视觉误导；
  只有表达「差值 / 变化量」时才允许非零基线，并要显式标注。
- 折线（`line-trend`）可以自适应范围，但必须标注关键点（峰值、拐点、起点/终点）。
- 占比（`donut-share`）各分片之和应等于一个有意义的总量；若报告只给部分占比，不要把缺失
  部分补成虚构的「其他」来凑满 100%，除非报告明确有该分类。
- 如果一个 scene 的数据不足以支撑某个 chart_type，换更简单的图表，而不是硬凑。

## 选择规则

- 开工先问：这段字幕真正要观众看懂哪个数据关系？是大小比较、排行、随时间变化、还是占比构成？
- 单个冲击数字、比例、计数或关键读数 → `big-number`。
- 少量类目（2-8 个）之间的数值大小比较 → `bar-column`。
- 名次、排行、横向比较类别名较长 → `bar-horizontal`。
- 随时间/顺序推进的变化、趋势、增长、衰减 → `line-trend`。
- 整体中的构成、占比、份额 → `donut-share`。
- 多项指标并列、明细对比、带进度条的指标 → `table-metrics`。
- 图表的 primary object 必须是真实图表主体（柱、线、环、大数字或指标表），不能是卡片阵列或
  装饰性盒子。
- `big-number` 不是默认兜底；只有「数字本身就是结论」时才用，避免整条视频都是大数字页。

## Chart 通用契约

- 每个 scene 必须有且只有一个 primary chart object：大数字、柱组、折线、环图或指标表。
- 每个 scene 最多 1-2 个辅助读数（delta、副指标、来源 note），不能把报告所有数据都搬上屏。
- accent 只标一个关键柱、关键点、关键系列、目标分片或最大读数；不要把每个数据点都高亮。
- 图表主体必须占据画面主区域面积，不能缩成小 inset（除非 variant 明确要求侧边读数）。
- 数值、刻度、柱、线、点、环分片、指标行必须来自 `scene.chart` 的真实内容。
- 多系列（`series.length > 1`）时，系列颜色按顺序使用 `--chart-series-1..4`，主强调系列或
  最终结论用 `--accent`（或 `is-accent`），不要用语义色红黄绿去装饰普通系列。
- 同一个 scene 内最多 4 个系列；超过 4 个应合并成 Top N + 其他，或换成 `table-metrics`。
- `sourceRef`（如 `table_0` / `paragraph_3`）属于真实元信息，可以进入来源标注，但不要
  承载 SRT 语义内容。

## Orientation Contract

画面方向由项目 `orientation` 决定，`chart-patterns/` 的 skeleton 是横屏示例。竖屏项目必须
重排而非缩放：

- 把 side-by-side 分栏（柱状左文右图、环图左文右环）改成上文案下图表；标题和结论在上，
  primary chart object 占据中下部主区域。
- 图表 `viewBox`、`grid-template-*`、SVG 坐标和 slot 按竖屏比例重画，不要复用横屏坐标拉伸。
- 同一 scene 仍只有一个 primary chart object；不要为了填满竖屏高度堆多张图或卡片。
- 详情与字号约束见 `VISUAL-SYSTEM.md` 的「方向与竖屏适配」。

## Video Text Hierarchy Contract

本 skill 输出的是数据视频（竖屏 1080×1920 / 横屏 1920×1080），不是网页仪表盘或 PPT 脚注系统。

- 禁止 orphan copy：数字、单位、标签不能孤立出现在画面边角，必须贴靠 headline、图表主体、
  轴、legend 或指标行。
- 禁止 footnote-style copy：来自 SRT 的语义内容不能被做成 16-24px 小字脚注。
- 数字优先使用 `.hero-num` 或 `.data-stat`，保持 tabular numerals；中文单位可贴靠数字。
- 等宽字体用于 kicker、编号、单位、来源、索引和极短英文/数字元标签；不承载中文内容句。
- 内容性中文文字最低使用 `--type-body-min`；结论、结果数字使用 `--type-result` 或 headline 档位。
- 轴标签、图例、数据标签使用 body 或 mono，保持可读，不追求装饰。

## Chart Selection Table

在读取任何 `chart-patterns/<chart_type>.md` 前，creator 只能通过下表选择 `chart_type` 和
候选 `chart_variant`。先用表格完成当前 creator 分片的 selection ledger，检查重复度约束后，
再读取实际用到的 chart-pattern 文件。

硬性重复度约束：

- 同一 `chart_type + chart_variant` 组合最多出现 1 次。
- 同一 `chart_type` 最多出现 2 次。
- 同一 chart family 通常最多出现 3 次；短分片以 `validate-scene-plan.mjs` 为准。

| family | chart_type | chart_variant | 作用 | 适用场景 |
|---|---|---|---|---|
| bar | `bar-column` | `single-series` | 单系列柱状图 | 一类数据跨类目比较 |
| bar | `bar-column` | `grouped-series` | 多系列并列柱状图 | 2-3 个系列同轴比较 |
| bar | `bar-column` | `stacked-series` | 堆叠柱状图 | 各类目构成 + 总量 |
| bar | `bar-horizontal` | `ranked-bars` | 横向排行条形 | 名次、Top N、排序 |
| bar | `bar-horizontal` | `comparison-bars` | 横向对照条形 | 两组类别对照 |
| line | `line-trend` | `single-line` | 单折线趋势 | 单一指标随时间变化 |
| line | `line-trend` | `multi-line` | 多折线对比 | 2-4 个指标趋势对比 |
| line | `line-trend` | `area-fill` | 面积趋势 | 强调累积量或区间 |
| part | `donut-share` | `donut` | 圆环占比 | 份额/构成（中心可放总读数） |
| part | `donut-share` | `half-donut` | 半环仪表 | 完成率、占比突出单值 |
| part | `donut-share` | `pie` | 饼图占比 | 少数类目的清晰构成 |
| stat | `big-number` | `stat-hero` | 单个大数字 | 冲击数字、总量、计数 |
| stat | `big-number` | `stat-delta` | 大数字 + 增减 | 同比/环比、变化幅度 |
| stat | `big-number` | `stat-vs` | 大数字对比 | 两个数值直接对照 |
| table | `table-metrics` | `metric-rows` | 指标明细行 | 多项指标并列、单位对齐 |
| table | `table-metrics` | `progress-bars` | 指标 + 进度条 | 目标完成、占比、对比 |
