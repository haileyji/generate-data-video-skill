# donut-share

family: `part`

适用：整体中的构成、占比、份额、完成率。

> 竖屏项目需重排：把下方横屏 skeleton 的左文右环改成上下堆叠（上文案下环图），并重画
> `viewBox` / SVG 坐标为竖屏比例。

## Chart Contract

- 环/饼是 primary object，占据画面主区域，中心可放总读数或关键占比。
- 分片之和应对应有意义的总量；缺失部分不得虚构「其他」来凑满 100%，除非报告明确有该分类。
- 分片按顺序使用 `.s1..s4`；关键分片用 `is-accent`。
- 分片数量 ≤ 5；超过 5 时合并 Top N + 其他，或换 `table-metrics`。

## Chart Variants

- `donut`：圆环占比，中心放总读数或最大占比，外围 legend 标注分类。
- `half-donut`：半环仪表，突出单个占比/完成率。
- `pie`：饼图占比，适合少数类目的清晰构成。

## Content Adaptation Contract

- 分片数量、比例、标签、单位必须来自 `scene.chart`。
- `categories` 是分片名；`series[0].values` 是分片数值（或占比）。
- 中心读数与 legend 必须使用真实数值。

## Motion Direction

动作组合：环/饼骨架先出现 → 分片按顺序展开（clip/mask 或 scale）→ 关键分片 accent 确认 →
中心读数 count-up 到真实值。

节奏特点：观众应感到占比「一块块拼出来」并停在真实构成。

## Design Intent

左文右环的占比页。左侧结论 + legend，右侧环图，中心放总读数，accent 标出最大或关键分片。

## HTML Skeleton

```html
<section id="scene_xxx" class="data-scene" style="opacity: 0;">
  <div class="scene-pad ds-layout">
    <div class="ds-copy">
      <span class="kicker ds-kicker" data-anim="kicker">Share</span>
      <h1 class="headline ds-title" data-anim="headline">营收<span class="accent">构成</span></h1>
      <div class="legend ds-legend" data-anim="legend">
        <span class="legend-item"><i class="legend-swatch is-accent"></i>线上 60%</span>
        <span class="legend-item"><i class="legend-swatch s2"></i>线下 40%</span>
      </div>
    </div>
    <div class="chart-wrap ds-chart" data-anim="chart">
      <svg class="chart-svg" viewBox="0 0 600 600" aria-hidden="true">
        <circle class="chart-axis" data-anim="ring" cx="300" cy="300" r="200" fill="none" stroke-width="60" opacity="0.12" />
        <circle class="chart-line is-accent" data-anim="slice" cx="300" cy="300" r="200" fill="none"
          stroke-width="60" stroke-dasharray="754 1256" stroke-dashoffset="0" transform="rotate(-90 300 300)" />
        <circle class="chart-line s2" data-anim="slice" cx="300" cy="300" r="200" fill="none"
          stroke-width="60" stroke-dasharray="502 1508" stroke-dashoffset="-754" transform="rotate(-90 300 300)" />
      </svg>
      <div class="ds-center" data-anim="center">
        <span class="hero-num">4800</span>
        <span class="label-mono">万元 · 总量</span>
      </div>
    </div>
  </div>
</section>
```

## CSS Skeleton

```css
#scene_xxx .ds-layout {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 96px;
  align-items: center;
}
#scene_xxx .ds-copy {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
#scene_xxx .ds-chart {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
}
#scene_xxx .ds-chart .chart-svg {
  width: 620px;
  height: 620px;
}
#scene_xxx .ds-center {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
#scene_xxx .ds-center .hero-num {
  font-size: 112px;
}
```

## Animation Hooks

`kicker`, `headline`, `legend`, `chart`, `ring`, `slice`, `center`。

## Do Not Change

不要把环图做成仪表盘；不要超过 5 个分片；不要虚构「其他」分片凑 100%；不要用环图表示
随时间变化的数据。
