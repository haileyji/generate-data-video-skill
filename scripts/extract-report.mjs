#!/usr/bin/env node
// 从 Word (.docx) 报告提取结构化文本与表格，输出 report.json。
// 依赖系统自带 unzip（macOS/Linux 均有）。不解析图片，不做 OCR。
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

function fail(message) {
  console.error(JSON.stringify({ success: false, error: message }, null, 2));
  process.exit(1);
}

function parseArgs(args) {
  let reportPath = "";
  let outputPath = "";
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--report-path") {
      reportPath = args[i + 1] || "";
      i += 1;
    } else if (args[i] === "--output") {
      outputPath = args[i + 1] || "";
      i += 1;
    } else {
      fail(`unknown argument: ${args[i]}`);
    }
  }
  return { reportPath, outputPath };
}

function decodeEntities(value) {
  const named = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&apos;": "'",
  };
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (match) => named[match] || match);
}

function readDocumentXml(docxPath) {
  try {
    return execFileSync("unzip", ["-p", docxPath, "word/document.xml"], {
      encoding: "utf8",
      maxBuffer: 128 * 1024 * 1024,
    });
  } catch (error) {
    fail(`failed to read docx with unzip: ${error.message}`);
  }
}

// 提取一个 XML 块内所有 <w:t> 文本并拼接。
function blockText(xml) {
  let out = "";
  const pattern = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let match;
  while ((match = pattern.exec(xml)) !== null) {
    out += decodeEntities(match[1]);
  }
  return out.replace(/\s+/g, " ").trim();
}

function isHeading(xml) {
  return (
    /<w:pStyle[^>]*w:val="(?:Heading|heading|标题)[^"]*"/i.test(xml) ||
    /<w:outlineLvl[^>]*w:val="0"/.test(xml)
  );
}

const NUMBER_RE = /-?\d{1,3}(?:,\d{3})+(?:\.\d+)?\s?%?|-?\d+(?:\.\d+)?\s?%?/g;

function extractNumbers(text) {
  return (text.match(NUMBER_RE) || []).map((raw) => raw.replace(/,/g, "").replace(/\s/g, ""));
}

function isNumericCell(text) {
  if (!text) return false;
  const cleaned = text.replace(/[,，\s]/g, "").replace(/%$/, "");
  return cleaned !== "" && !Number.isNaN(Number(cleaned));
}

function parseTableRows(tableXml) {
  const rows = [];
  const rowPattern = /<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g;
  let rowMatch;
  while ((rowMatch = rowPattern.exec(tableXml)) !== null) {
    const rowXml = rowMatch[1];
    const cells = [];
    const cellPattern = /<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g;
    let cellMatch;
    while ((cellMatch = cellPattern.exec(rowXml)) !== null) {
      cells.push(blockText(cellMatch[1]));
    }
    rows.push(cells);
  }
  return rows;
}

function parseTables(xml) {
  const normalized = [];
  const tablePattern = /<w:tbl(?:\s[^>]*)?>([\s\S]*?)<\/w:tbl>/g;
  let tableMatch;
  let tableIndex = 0;
  while ((tableMatch = tablePattern.exec(xml)) !== null) {
    const rows = parseTableRows(tableMatch[1]);
    if (rows.length === 0) {
      tableIndex += 1;
      continue;
    }
    const hasHeader = rows[0].some((cell) => cell && !isNumericCell(cell));
    const header = hasHeader ? rows[0] : null;
    const body = hasHeader ? rows.slice(1) : rows;

    const colCount = Math.max(...body.map((row) => row.length), 0);
    const numericColumns = [];
    for (let col = 0; col < colCount; col += 1) {
      const values = body.map((row) => row[col]).filter((v) => v !== undefined && v !== null && v !== "");
      if (values.length > 0 && values.every(isNumericCell)) numericColumns.push(col);
    }
    normalized.push({ index: tableIndex, header, rows: body, numericColumns });
    tableIndex += 1;
  }
  return normalized;
}

function parseParagraphs(xml, tables) {
  // 先移除表格块，避免把单元格内段落当成正文段落。
  let bodyXml = xml.replace(/<w:tbl(?:\s[^>]*)?>[\s\S]*?<\/w:tbl>/g, "");
  const paragraphs = [];
  const headings = [];
  const paragraphPattern = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
  let match;
  let index = 0;
  while ((match = paragraphPattern.exec(bodyXml)) !== null) {
    const text = blockText(match[1]);
    if (!text) continue;
    const entry = { index, text, numbers: extractNumbers(text) };
    paragraphs.push(entry);
    if (isHeading(match[1])) headings.push({ index, text });
    index += 1;
  }
  return { paragraphs, headings };
}

function main() {
  const { reportPath: reportPathArg, outputPath: outputPathArg } = parseArgs(process.argv.slice(2));
  if (!reportPathArg) fail("--report-path is required");
  if (!outputPathArg) fail("--output is required");

  const reportPath = path.resolve(reportPathArg);
  const outputPath = path.resolve(outputPathArg);
  if (!fs.existsSync(reportPath)) fail(`report file not found: ${reportPath}`);
  if (path.extname(reportPath).toLowerCase() !== ".docx") {
    fail(`only .docx reports are supported: ${reportPath}`);
  }

  const xml = readDocumentXml(reportPath);
  if (!xml || !/<w:document\b/.test(xml)) {
    fail(`word/document.xml is missing or empty in: ${reportPath}`);
  }

  const tables = parseTables(xml);
  const { paragraphs, headings } = parseParagraphs(xml, tables);

  // 文档标题：取第一个 heading，否则取第一个非空段落。
  const title = (headings[0] || paragraphs[0] || {}).text || "";

  const result = {
    source: reportPath,
    title,
    paragraphs,
    headings,
    tables,
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), "utf8");
  console.log(
    JSON.stringify(
      {
        success: true,
        reportPath,
        outputPath,
        title,
        paragraphCount: paragraphs.length,
        headingCount: headings.length,
        tableCount: tables.length,
      },
      null,
      2,
    ),
  );
}

main();
