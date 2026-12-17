# big-number

family: `stat`

适用：单个冲击数字、总量、计数、比例、同比/环比、两个数值直接对照。

> 竖屏项目需重排：保持居中大数字，纵向居中并加大字号，按竖屏安全区预留上下边距。

## Chart Contract

- 大数字是 primary object，占据画面视觉中心。
- 数字必须来自 `scene.chart`，count-up 结束停在真实数值。
- 单位必须贴靠数字可见。
- accent 用于强调关键数字或变化方向（增/减）。

## Chart Variants

- `stat-hero`：单个大数字，配 kicker 和一句结论。
- `stat-delta`：大数字 + 增减幅度（同比/环比），带方向（增/减）。
- `stat-vs`：两个数值直接对照，突出差异。

## Content Adaptation Contract

- 数值、单位、增减幅度必须来自 `scene.chart`。
- `series[0].values[0]` 是主数字；`stat-delta` 用第二个值表达增减；`stat-vs` 用两个值对照。
- 不要为了好看给大数字加无关的装饰数字。

## Motion Direction

动作组合：kicker/标题先出现 → 大数字 count-up → 单位归位 → 增减/对照项 reveal → accent 确认
变化方向。

节奏特点：观众应感到数字「数到」真实值并停在可读状态。

## Design Intent

居中大数字页。kicker 在顶，超大 tabular 数字在中心，单位贴靠，下方一句结论，必要时在侧边
放增减或对照读数。

## HTML Skeleton

```html
<section id="scene_xxx" class="data-scene" style="opacity: 0;">
  <div class="scene-pad bn-layout">
    <span class="kicker bn-kicker" data-anim="kicker">Total Revenue</span>
    <div class="bn-hero" data-anim="hero">
      <span class="hero-num bn-num" data-anim="num">4800</span>
      <span class="label-mono bn-unit">万元</span>
    </div>
    <p class="subline bn-line" data-anim="line">全年营收创历史新高，同比增长 23%。</p>
    <div class="bn-delta" data-anim="delta">
      <span class="accent">▲ 23%</span>
      <span class="label-mono">同比</span>
    </div>
  </div>
</section>
```

## CSS Skeleton

```css
#scene_xxx .bn-layout {
  align-items: center;
  justify-content: center;
  gap: 36px;
  text-align: center;
}
#scene_xxx .bn-hero {
  display: flex;
  align-items: baseline;
  gap: 24px;
}
#scene_xxx .bn-num {
  font-size: 240px;
  line-height: 0.85;
}
#scene_xxx .bn-unit {
  font-size: var(--type-node);
}
#scene_xxx .bn-line {
  max-width: 26ch;
}
#scene_xxx .bn-delta {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  font-family: var(--font-display-en);
  font-size: var(--type-result);
  font-weight: 800;
}
```

## Animation Hooks

`kicker`, `hero`, `num`, `line`, `delta`。

## Do Not Change

不要把大数字做成卡片阵列；不要停在不完整数值上；不要用 emoji 表示增减方向。
