# Storyboard Parser Reference

本文件是 `generate-data-video-skill` 工作流中的「分镜 + 数据对齐」阶段协议，由主 Agent 指派 SubAgent 读取并执行。

## 输入契约

- `skillRoot`：`generate-data-video-skill` skill 的绝对路径
- `projectRoot`：项目根目录绝对路径
- `srtPath`：SRT 文件绝对路径
- `reportPath`：`{projectRoot}/report.json`（由 `extract-report.mjs` 生成）

强制要求：

- 所有输入路径均由主 Agent 提供为绝对路径。
- 不要猜测仓库根目录。
- 不要使用相对路径。
- 不要直接生成 `storyboard.json` 的时间字段；时间字段由脚本计算。

## 输出

1. `{projectRoot}/groups.json`（语义分组，无时间字段）
2. `{projectRoot}/data-mapping.json`（每 scene 的数据绑定）
3. `{projectRoot}/storyboard.json`（由脚本生成）
4. 返回结构化结果

## 工作流程

### 1. 读取并分析 SRT 与报告数据

读取 `srtPath`，记录字幕总条数、每条字幕的开始时间、结束时间和文本。
读取 `reportPath`，理解报告标题、段落、表格与可用的数值数据。
数据对齐规则以 `{referencesRoot}/DATA-EXTRACTION.md` 为权威来源。

### 2. 语义分组

把连续字幕分组为 storyboard scene。每组对应最终视频中的一个 `.data-scene`。

分组原则：

- 一个 storyboard scene 只承载一个主语义动作：提出结论、展示数据、解释趋势、对比大小、
  说明占比、给出指标或行动结论。
- 当字幕从一种主语义动作切换到另一种时，优先拆成新 scene。
- 单 scene 目标时长为 12-18 秒；5-10 秒内形成清晰主语义动作也可以接受，不要为了凑时长合并。
- 接近 15-18 秒时主动寻找自然边界；超过 18 秒且存在合理切分点时优先拆分；避免超过 25 秒。
- 避免把「数据展示」和「行动结论」放进同一 scene。

优先切分边界：明显停顿、语义转折、结论切解释、解释切举例、数据结果切原则/方法、
对比事实切结论句（「关键在于 / 所以 / 因此」）。

### 3. 数据对齐

为每个 scene 从 `report.json` 中找到与该场景字幕语义匹配的数据，按 `DATA-EXTRACTION.md`
的对齐规则生成 `data-mapping.json`。

- 每个 scene 绑定一组真实数据，不多不少。
- 数据与字幕语义一致；报告里没有匹配数据时不得编造。
- 写清 `sourceRef`、`unit`、`categories`、`series`。

### 4. 写入 groups.json

只写连续字幕分组，不写时间字段：

```json
{
  "groups": [
    { "sceneId": "scene_001", "fromIndex": 1, "toIndex": 3 }
  ]
}
```

### 5. 写入 data-mapping.json

```json
{
  "scenes": [
    {
      "sceneId": "scene_001",
      "categories": ["Q1", "Q2", "Q3", "Q4"],
      "series": [{ "name": "营收", "values": [120, 180, 240, 340] }],
      "unit": "万元",
      "sourceRef": "table_0",
      "note": "营收逐季增长"
    }
  ]
}
```

### 6. 验证

1. 第一组 `fromIndex === 1`；每组 `fromIndex === 上一组.toIndex + 1`；最后一组
   `toIndex === SRT 总条数`；`sceneId` 连续递增。
2. 每个分组累计时长合理，明显超过 18 秒时回看是否过粗，超过 25 秒优先拆分。
3. 每个分组只包含一个主语义动作。
4. `data-mapping.scenes` 的 `sceneId` 与 `groups` 一一对应，无遗漏、无多余。

### 7. 运行脚本生成 storyboard.json

```bash
node "{skillRoot}/scripts/generate-storyboard.mjs" \
  --srt-path "{srtPath}" \
  --groups-path "{projectRoot}/groups.json" \
  --data-mapping "{projectRoot}/data-mapping.json" \
  --output "{projectRoot}/storyboard.json"
```

脚本负责解析 SRT、校验 groups、校验 data-mapping、计算时间并把数据绑定进每个 scene 的
`chart` 字段。

## 完成后返回

成功：

```json
{
  "success": true,
  "storyboardPath": "{projectRoot}/storyboard.json",
  "groupsPath": "{projectRoot}/groups.json",
  "dataMappingPath": "{projectRoot}/data-mapping.json",
  "sceneCount": 12
}
```

失败：

```json
{ "success": false, "error": "失败原因" }
```
