# table-metrics

family: `table`

适用：多项指标并列、明细对比、带进度条的目标完成/占比。

> 竖屏项目需重排：保持上标题下指标表，行宽按竖屏比例重算（指标名列不宜过宽），必要时减少
> 行数或拆分进度条列。

## Chart Contract

- 指标行是 primary object，占据画面主区域。
- 每行包含：指标名、数值、单位，必要时一条进度条。
- 数值与单位必须来自 `scene.chart`。
- accent 只标出一行关键指标或关键进度。

## Chart Variants

- `metric-rows`：指标明细行，多项指标 + 数值 + 单位对齐。
- `progress-bars`：指标 + 进度条，表达目标完成、占比或对比比例。

## Content Adaptation Contract

- 行数、指标名、数值、单位、进度比例必须来自 `scene.chart`。
- `categories` 是指标名；`series[0].values` 是指标值。
- 行数过多（>7）时合并 Top N，或换 `bar-horizontal`。
- 进度条比例必须基于真实数值计算，不编造目标。

## Motion Direction

动作组合：标题先出现 → 表格/行框架建立 → 逐行 reveal → 数值 count-up 或归位 → 进度条 scaleX
增长到真实比例 → accent 行确认。

节奏特点：观众应感到指标「一行行落位」并停在真实读数。

## Design Intent

上标题下指标表的明细页。指标名靠左，数值靠右，进度条横向填充，accent 标出关键行。

## HTML Skeleton

```html
<section id="scene_xxx" class="data-scene" style="opacity: 0;">
  <div class="scene-pad tm-layout">
    <span class="kicker tm-kicker" data-anim="kicker">Metrics</span>
    <h1 class="headline tm-title" data-anim="headline">核心<span class="accent">指标</span></h1>
    <div class="chart-wrap tm-board" data-anim="board">
      <div class="tm-row" data-anim="row">
        <span class="tm-name">营收</span>
        <div class="tm-bar"><span class="tm-fill is-accent" data-anim="fill"></span></div>
        <span class="tm-val"><strong>4800</strong> 万元</span>
      </div>
      <div class="tm-row" data-anim="row">
        <span class="tm-name">用户数</span>
        <div class="tm-bar"><span class="tm-fill s1" data-anim="fill"></span></div>
        <span class="tm-val"><strong>120</strong> 万</span>
      </div>
      <div class="tm-row" data-anim="row">
        <span class="tm-name">续费率</span>
        <div class="tm-bar"><span class="tm-fill s2" data-anim="fill"></span></div>
        <span class="tm-val"><strong>86</strong> %</span>
      </div>
    </div>
  </div>
</section>
```

## CSS Skeleton

```css
#scene_xxx .tm-layout {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
#scene_xxx .tm-board {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 48px 56px;
}
#scene_xxx .tm-row {
  display: grid;
  grid-template-columns: 260px 1fr 260px;
  align-items: center;
  gap: 40px;
}
#scene_xxx .tm-name {
  font-size: var(--type-node);
  font-weight: 600;
}
#scene_xxx .tm-bar {
  height: 22px;
  background: var(--surface-3);
  border-radius: 999px;
  overflow: hidden;
}
#scene_xxx .tm-fill {
  display: block;
  height: 100%;
  width: 0;
  background: var(--accent);
  transform-origin: left center;
  border-radius: 999px;
}
#scene_xxx .tm-fill.s1 { background: var(--chart-series-1); }
#scene_xxx .tm-fill.s2 { background: var(--chart-series-2); }
#scene_xxx .tm-val {
  text-align: right;
  font-size: var(--type-body);
  color: var(--text-2);
}
#scene_xxx .tm-val strong {
  font-family: var(--font-display-en);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--text);
}
```

## Animation Hooks

`kicker`, `headline`, `board`, `row`, `fill`。

## Do Not Change

不要把指标表做成卡片网格；不要超过 7 行；不要编造进度目标；不要用 emoji 做状态图标。
