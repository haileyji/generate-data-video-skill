# line-trend

family: `line`

适用：随时间/顺序推进的变化、趋势、增长、衰减、波动。

> 竖屏项目需重排：把下方横屏 skeleton 改成纵向构图，图表占据中下部主区域，并重画
> `viewBox` / SVG 坐标为竖屏比例。

## Chart Contract

- 折线是 primary object，占据画面主区域。
- 折线可自适应范围，但必须标注关键点（峰值、拐点、起点/终点）。
- 网格线和轴线只做参照，不抢戏。
- accent 只标出一个关键 marker 或一段关键趋势。
- 禁止用柱状图或卡片替代真实趋势线。

## Chart Variants

- `single-line`：单折线，一个 series，突出单一指标的变化轨迹。
- `multi-line`：多折线，2-4 个 series 同图对比，按顺序使用 `.s1..s4`。
- `area-fill`：面积趋势，折线下方填充，强调累积量或区间。

## Content Adaptation Contract

- 点数、刻度、数值、单位必须来自 `scene.chart`。
- `categories` 是 x 轴时间/顺序标签；`series[].values` 是 y 值。
- 关键点（峰值/拐点）用 `chart-dot` 标注，并给出真实数值。
- 多系列用 `.s1 .s2 .s3 .s4`；强调系列或拐点用 `is-accent`。

## Motion Direction

动作组合：网格/轴线先绘制 → 折线 path draw 展开 → 关键数据点 marker 出现 → 峰值/拐点
accent 确认 → 数据标签归位。

节奏特点：观众应感到趋势「从左向右画出来」并停在真实形态。

## Design Intent

全画面或大区域折线趋势页。标题在左上，折线从中缝区域展开，网格和轴线提供参照，accent
marker 标出峰值或拐点。

## HTML Skeleton

```html
<section id="scene_xxx" class="data-scene" style="opacity: 0;">
  <div class="scene-pad lt-layout">
    <div class="lt-head">
      <span class="kicker lt-kicker" data-anim="kicker">Trend</span>
      <h1 class="headline lt-title" data-anim="headline">营收<span class="accent">持续走高</span></h1>
      <div class="legend" data-anim="legend">
        <span class="legend-item"><i class="legend-swatch is-accent"></i>营收</span>
      </div>
    </div>
    <div class="chart-wrap lt-chart" data-anim="chart">
      <svg class="chart-svg" viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true">
        <line class="chart-grid" data-anim="grid" x1="80" y1="140" x2="1140" y2="140" />
        <line class="chart-grid" data-anim="grid" x1="80" y1="340" x2="1140" y2="340" />
        <line class="chart-axis" data-anim="axis" x1="80" y1="520" x2="1140" y2="520" />
        <line class="chart-axis" data-anim="axis" x1="80" y1="80" x2="80" y2="520" />
        <path class="chart-line" data-anim="line" pathLength="1"
          d="M120 460 C 260 430, 340 380, 480 360 S 760 260, 900 190 S 1060 150, 1100 120" />
        <circle class="chart-dot is-accent" data-anim="dot" cx="1100" cy="120" r="9" />
        <text class="chart-label" data-anim="label" x="1080" y="100">Q4 340万</text>
      </svg>
    </div>
  </div>
</section>
```

## CSS Skeleton

```css
#scene_xxx .lt-layout {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
#scene_xxx .lt-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}
#scene_xxx .lt-title {
  font-size: var(--type-headline-lg);
}
#scene_xxx .lt-chart {
  flex: 1 1 auto;
  padding: 32px 40px;
}
#scene_xxx .chart-svg {
  height: 100%;
}
```

## Animation Hooks

`kicker`, `headline`, `legend`, `chart`, `grid`, `axis`, `line`, `dot`, `label`。

## Do Not Change

不要把趋势做成柱状；不要只淡入不绘制；不要出现多个同权重 accent marker；不要编造折线走向。
