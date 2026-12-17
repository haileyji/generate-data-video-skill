# bar-column

family: `bar`

适用：少量类目（2-8 个）之间的数值大小比较、单指标跨类目、多系列同轴对比、构成 + 总量。

> 竖屏项目需重排：把下方横屏 skeleton 的左文右图改成上下堆叠（上文案下图表），并重画
> `viewBox` / SVG 坐标为竖屏比例。

## Chart Contract

- 图表主体必须占据画面右侧或主区域的大面积，不能缩成小 inset。
- 值轴基线必须从 0 开始（差值/变化量除外，且要显式标注）。
- 左侧文字组负责说结论，图表负责让大小关系可见。
- accent 只标出一个关键柱（最大值、最新值、目标值或异常值）。
- 禁止用列表、卡片或抽象节点替代真实柱状图。

## Chart Variants

`chart_variant` 必须选择下列之一：

- `single-series`：单系列柱状图，一个 `series`，柱宽较宽，突出类目间的绝对大小。
- `grouped-series`：多系列并列柱状图，2-3 个 `series` 在同一类目下并排，用于同轴比较。
- `stacked-series`：堆叠柱状图，多个 `series` 在同一柱内上下堆叠，表达构成 + 总量。

## Content Adaptation Contract

- 柱数、刻度、标签、单位必须来自 `scene.chart` 的真实数据。
- `categories` 是 x 轴标签；`series[].values` 是柱高；`unit` 是值轴单位。
- 柱数少于示例时减少柱；多于 8 类时换 `bar-horizontal` 或合并 Top N。
- 多系列按顺序使用 `.s1 .s2 .s3 .s4`；强调柱用 `is-accent`。

## Motion Direction

动作组合：坐标轴/网格先绘制 → 柱按顺序 scaleY 增长 → 强调柱最后确认 → 数据标签归位。

节奏特点：观众应感到数值「长出来」并停在真实高度。

## Design Intent

左文右图的柱状对比页。左侧 kicker、两行以内大标题、短 note 和一个关键读数；右侧是柱状图，
低权重网格 + 基线建立上下文，accent 柱标出真正要看的位置。

## HTML Skeleton

```html
<section id="scene_xxx" class="data-scene" style="opacity: 0;">
  <div class="scene-pad bc-layout">
    <div class="bc-copy">
      <span class="kicker bc-kicker" data-anim="kicker">Bar Compare</span>
      <h1 class="headline bc-title" data-anim="headline">季度营收，<span class="accent">Q4 冲高</span></h1>
      <p class="subline bc-note" data-anim="note">从 Q1 到 Q4 稳定抬升，最后一季创下新高。</p>
      <div class="bc-readout" data-anim="readout">
        <span class="hero-num accent">340</span>
        <span class="label-mono">万元 · Q4 峰值</span>
      </div>
    </div>
    <div class="chart-wrap bc-chart" data-anim="chart">
      <svg class="chart-svg" viewBox="0 0 900 560" preserveAspectRatio="none" aria-hidden="true">
        <line class="chart-grid" data-anim="grid" x1="60" y1="120" x2="860" y2="120" />
        <line class="chart-grid" data-anim="grid" x1="60" y1="320" x2="860" y2="320" />
        <line class="chart-axis" data-anim="axis" x1="60" y1="500" x2="860" y2="500" />
        <rect class="chart-bar s1" data-anim="bar" x="140" y="420" width="120" height="80" />
        <rect class="chart-bar s1" data-anim="bar" x="330" y="370" width="120" height="130" />
        <rect class="chart-bar s1" data-anim="bar" x="520" y="310" width="120" height="190" />
        <rect class="chart-bar is-accent" data-anim="bar" x="710" y="180" width="120" height="320" />
      </svg>
      <div class="bc-labels">
        <span class="chart-label" data-anim="label">Q1</span>
        <span class="chart-label" data-anim="label">Q2</span>
        <span class="chart-label" data-anim="label">Q3</span>
        <span class="chart-label" data-anim="label">Q4</span>
      </div>
    </div>
  </div>
</section>
```

## CSS Skeleton

```css
#scene_xxx .bc-layout {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: 96px;
  align-items: stretch;
}
#scene_xxx .bc-copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 28px;
}
#scene_xxx .bc-kicker {
  color: var(--text-mute);
  letter-spacing: 0.22em;
}
#scene_xxx .bc-title {
  font-size: var(--type-headline-lg);
  line-height: 1.06;
}
#scene_xxx .bc-note {
  max-width: 26ch;
}
#scene_xxx .bc-readout {
  display: flex;
  align-items: baseline;
  gap: 20px;
  margin-top: 20px;
  border-top: var(--rule-w) var(--rule-style) var(--rule);
  padding-top: 24px;
}
#scene_xxx .bc-readout .hero-num {
  font-size: 96px;
}
#scene_xxx .bc-chart {
  display: grid;
  grid-template-rows: 1fr auto;
  gap: 20px;
  padding: 48px 56px;
}
#scene_xxx .bc-labels {
  display: flex;
  justify-content: space-between;
  padding: 0 24px;
}
```

## Animation Hooks

`kicker`, `headline`, `note`, `readout`, `chart`, `grid`, `axis`, `bar`, `label`.

## Do Not Change

不要把柱状图做成小装饰；不要用均分卡片解释大小；不要出现多个同权重 accent 柱；不要用
非零基线制造视觉误导（除非是差值/变化量并显式标注）。
