# bar-horizontal

family: `bar`

适用：名次、排行、Top N、类别名较长、两组类别对照的横向比较。

> 竖屏项目需重排：把下方横屏 skeleton 改成纵向构图（标题在上、排行条在下方），并重画
> `viewBox` / SVG 坐标为竖屏比例。

## Chart Contract

- 条形水平排布，类别名放左侧，数值放右侧或条形末端。
- 值轴基线从 0 开始（差值/变化量除外，且显式标注）。
- 横向条形适合类别名较长的场景；排序方向（从大到小或按语义顺序）要与字幕结论一致。
- accent 只标出一个关键条（第一名、最大值、目标项）。

## Chart Variants

- `ranked-bars`：横向排行条形，单系列，按数值排序，突出名次。
- `comparison-bars`：横向对照条形，两组类别（两个 series）并列对照。

## Content Adaptation Contract

- 条数、类别名、数值、单位必须来自 `scene.chart`。
- `categories` 是类别名；`series[].values` 是条长。
- 条数过多（>8）时合并 Top N + 其他，或换 `table-metrics`。
- 多系列用 `.s1 .s2`；强调条用 `is-accent`。

## Motion Direction

动作组合：基线先绘制 → 条形按顺序 scaleX 增长 → 数值 label 归位 → accent 条最后确认。

节奏特点：观众应感到排行「从左向右排开」并停在真实长度。

## Design Intent

横向排行页。标题在顶部，条形从左侧类别名向右生长，右侧数值收尾，accent 条标出第一名或
关键项。

## HTML Skeleton

```html
<section id="scene_xxx" class="data-scene" style="opacity: 0;">
  <div class="scene-pad bh-layout">
    <span class="kicker bh-kicker" data-anim="kicker">Ranking</span>
    <h1 class="headline bh-title" data-anim="headline">渠道营收<span class="accent">排行</span></h1>
    <div class="chart-wrap bh-chart" data-anim="chart">
      <svg class="chart-svg" viewBox="0 0 1200 560" preserveAspectRatio="none" aria-hidden="true">
        <line class="chart-axis" data-anim="axis" x1="360" y1="120" x2="360" y2="480" />
        <rect class="chart-bar s1" data-anim="bar" x="360" y="140" width="620" height="54" />
        <rect class="chart-bar s1" data-anim="bar" x="360" y="230" width="470" height="54" />
        <rect class="chart-bar is-accent" data-anim="bar" x="360" y="320" width="780" height="54" />
        <rect class="chart-bar s1" data-anim="bar" x="360" y="410" width="320" height="54" />
      </svg>
    </div>
  </div>
</section>
```

## CSS Skeleton

```css
#scene_xxx .bh-layout {
  display: flex;
  flex-direction: column;
  gap: 32px;
}
#scene_xxx .bh-kicker {
  color: var(--text-mute);
  letter-spacing: 0.22em;
}
#scene_xxx .bh-title {
  font-size: var(--type-headline-lg);
}
#scene_xxx .bh-chart {
  flex: 1 1 auto;
  padding: 40px 48px;
}
#scene_xxx .chart-svg {
  height: 100%;
}
```

## Animation Hooks

`kicker`, `headline`, `chart`, `axis`, `bar`, `label`。

## Do Not Change

不要把横向条形做成纵向柱；不要把类别名塞进条形内部挤变形；不要给所有条都上 accent。
