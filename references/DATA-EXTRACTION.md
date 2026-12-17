# 数据提取与对齐

本文件定义 `.docx` 报告如何被提取为 `report.json`，以及 storyboard SubAgent 如何把报告数据
语义对齐到 SRT 字幕场景，产出 `data-mapping.json`。

## 提取流程

`extract-report.mjs` 是确定性脚本，负责把 Word 报告变成结构化 `report.json`，不做任何语义
判断：

```bash
node "{scriptsRoot}/extract-report.mjs" --report-path "{reportPath}" --output "{projectRoot}/report.json"
```

脚本使用系统 `unzip` 读取 `word/document.xml`，解析正文段落、标题和表格，并用规则检测数字。
它不解析图片、不做 OCR。

## report.json 结构

```json
{
  "source": "/abs/path/report.docx",
  "title": "2026 年度经营报告",
  "paragraphs": [
    { "index": 0, "text": "全年营收 4800 万元，同比增长 23%。", "numbers": ["4800", "23%"] }
  ],
  "headings": [
    { "index": 0, "text": "经营概况" }
  ],
  "tables": [
    {
      "index": 0,
      "header": ["季度", "营收"],
      "rows": [
        ["Q1", "120"],
        ["Q2", "180"],
        ["Q3", "240"],
        ["Q4", "340"]
      ],
      "numericColumns": [1]
    }
  ]
}
```

字段说明：

- `paragraphs[].numbers`：段落里检测到的数字原始字符串（含 `%`，已去千分位逗号）。
- `tables[].numericColumns`：整列都是数值的列索引，帮助 SubAgent 快速识别数据列。
- `header`：当表格首行含非数值单元格时判定为表头，否则为 `null`。

## 数据对齐规则（SubAgent）

数据对齐是语义任务，由 storyboard SubAgent 完成，不是脚本。目标：为每个 storyboard scene 找到
与字幕语义最匹配的数据，写入 `data-mapping.json`。

对齐原则：

1. 先读 SRT，再读 `report.json`，理解整份报告讲了什么、哪些数据在哪些位置。
2. 每个 scene 只绑定「该场景字幕真正在讲的那组数据」，不要把一个表的所有数据塞进每个场景。
3. 优先用表格：表格的结构化程度最高，`header` + `numericColumns` 是天然的数据源。
4. 段落里的数字只在没有合适表格、且段落数字正是字幕结论时使用。
5. 数据必须与字幕语义一致：字幕说「Q4 冲高」，数据就应是 Q4 对应的最大/最新值，而不是任意
   一行；字幕说「占比」，数据就应是构成/份额。
6. 若报告里没有与字幕匹配的数据，不要在 `data-mapping` 中编造数字；应让该 scene 的
   `series` 为空并标记，或返回失败要求用户确认报告内容。
7. `sourceRef` 写数据真实来源，如 `table_0`、`table_1`、`paragraph_3`，便于溯源。

## data-mapping.json 结构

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

字段规则：

- `sceneId` 必须与 `groups.json` 中的 `sceneId` 一一对应，不多不少。
- `series` 非空；每个 series 有 `name` 和 `values`（数字数组）。
- `categories` 可选；提供时，每个 series 的 `values` 长度必须等于 `categories` 长度。
- `unit` 可选，是数字的单位（如「万元」「%」「人」）。
- `note` 可选，是数据的补充说明（可为空）。
- 不写时间字段、不写 chart_type（图表类型由 creator 在 scene-plan 中决定）。

`generate-storyboard.mjs` 会把 data-mapping 绑定进每个 scene 的 `chart` 字段，并做长度/类型/
覆盖完整性校验。
