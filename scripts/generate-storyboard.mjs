#!/usr/bin/env node
// 从 SRT + groups.json + data-mapping.json 生成 storyboard.json。
// 时间字段只由本脚本计算；data-mapping 绑定到每个 scene 的 chart 字段。
import fs from "node:fs";
import path from "node:path";

function fail(message, extra = {}) {
  console.error(JSON.stringify({ success: false, error: message, ...extra }, null, 2));
  process.exit(1);
}

function parseArgs(args) {
  let srtPath = "";
  let groupsPath = "";
  let dataMappingPath = "";
  let outputPath = "";
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--srt-path") {
      srtPath = args[i + 1] || "";
      i += 1;
    } else if (args[i] === "--groups-path") {
      groupsPath = args[i + 1] || "";
      i += 1;
    } else if (args[i] === "--data-mapping") {
      dataMappingPath = args[i + 1] || "";
      i += 1;
    } else if (args[i] === "--output") {
      outputPath = args[i + 1] || "";
      i += 1;
    } else {
      fail(`unknown argument: ${args[i]}`);
    }
  }
  return { srtPath, groupsPath, dataMappingPath, outputPath };
}

function parseTimeCode(timeStr) {
  const match = timeStr.trim().match(/(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/);
  if (!match) throw new Error(`invalid timecode: ${timeStr}`);
  const [, h, m, s, ms] = match;
  return Number(h) * 3600000 + Number(m) * 60000 + Number(s) * 1000 + Number(ms);
}

function parseSrt(content) {
  return content
    .trim()
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim().split(/\r?\n/))
    .filter((lines) => lines.length >= 3)
    .map((lines) => {
      const index = Number.parseInt(lines[0].trim(), 10);
      const timeMatch = lines[1].match(/(.+?)\s*-->\s*(.+)/);
      if (!Number.isInteger(index) || !timeMatch) return null;
      return {
        index,
        startMs: parseTimeCode(timeMatch[1]),
        endMs: parseTimeCode(timeMatch[2]),
        text: lines.slice(2).join("\n").trim(),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.index - b.index);
}

function validateGroups(groups, totalSubtitles) {
  const errors = [];
  if (!Array.isArray(groups) || groups.length === 0) return ["groups must be a non-empty array"];
  if (groups[0].fromIndex !== 1) errors.push(`first group fromIndex must be 1, got ${groups[0].fromIndex}`);
  if (groups.at(-1).toIndex !== totalSubtitles) {
    errors.push(`last group toIndex must be ${totalSubtitles}, got ${groups.at(-1).toIndex}`);
  }
  groups.forEach((group, index) => {
    const expectedSceneId = `scene_${String(index + 1).padStart(3, "0")}`;
    if (group.sceneId !== expectedSceneId) errors.push(`group ${index + 1} sceneId must be ${expectedSceneId}`);
    if (!Number.isInteger(group.fromIndex) || !Number.isInteger(group.toIndex)) {
      errors.push(`${group.sceneId || `group ${index + 1}`} fromIndex/toIndex must be integers`);
    } else if (group.fromIndex > group.toIndex) {
      errors.push(`${group.sceneId} fromIndex is greater than toIndex`);
    }
    if (index > 0 && group.fromIndex !== groups[index - 1].toIndex + 1) {
      errors.push(`${group.sceneId} is not continuous with previous group`);
    }
  });
  return errors;
}

function buildScenes(subtitles, groups) {
  const byIndex = new Map(subtitles.map((sub) => [sub.index, sub]));
  return groups.map((group) => {
    const groupSubs = [];
    for (let i = group.fromIndex; i <= group.toIndex; i += 1) {
      const sub = byIndex.get(i);
      if (!sub) throw new Error(`subtitle index not found: ${i}`);
      groupSubs.push(sub);
    }
    const startTime = groupSubs[0].startMs;
    const segments = groupSubs.map((sub, index) => ({
      text: sub.text,
      relativeStart: index === 0 ? 0 : sub.startMs - startTime,
      relativeDuration: sub.endMs - sub.startMs,
    }));
    const duration = Math.max(...segments.map((segment) => segment.relativeStart + segment.relativeDuration));
    return { id: group.sceneId, startTime, duration, segments };
  });
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateDataMapping(dataMapping, sceneIds) {
  const errors = [];
  if (!dataMapping || !Array.isArray(dataMapping.scenes)) return ["data-mapping must contain a non-empty scenes array"];
  const entries = dataMapping.scenes;
  if (entries.length === 0) return ["data-mapping scenes must be a non-empty array"];

  const entryIds = new Set();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || typeof entry.sceneId !== "string") {
      errors.push("each data-mapping entry must include a string sceneId");
      continue;
    }
    if (entryIds.has(entry.sceneId)) errors.push(`${entry.sceneId} appears more than once in data-mapping`);
    entryIds.add(entry.sceneId);

    if (!Array.isArray(entry.series) || entry.series.length === 0) {
      errors.push(`${entry.sceneId} must include a non-empty series array`);
    } else {
      entry.series.forEach((series, seriesIndex) => {
        if (!series || typeof series !== "object") {
          errors.push(`${entry.sceneId} series[${seriesIndex}] must be an object`);
          return;
        }
        if (typeof series.name !== "string" || series.name.trim() === "") {
          errors.push(`${entry.sceneId} series[${seriesIndex}].name must be a non-empty string`);
        }
        if (!Array.isArray(series.values) || series.values.length === 0) {
          errors.push(`${entry.sceneId} series[${seriesIndex}].values must be a non-empty array`);
        } else if (!series.values.every(isFiniteNumber)) {
          errors.push(`${entry.sceneId} series[${seriesIndex}].values must contain only finite numbers`);
        }
      });
    }

    if (entry.categories !== undefined) {
      if (!Array.isArray(entry.categories) || entry.categories.length === 0) {
        errors.push(`${entry.sceneId} categories must be a non-empty array when provided`);
      } else if (!entry.categories.every((c) => typeof c === "string" && c.trim() !== "")) {
        errors.push(`${entry.sceneId} categories must contain only non-empty strings`);
      }
    }

    if (entry.categories && Array.isArray(entry.series)) {
      for (const series of entry.series) {
        if (series && Array.isArray(series.values) && series.values.length !== entry.categories.length) {
          errors.push(
            `${entry.sceneId} series "${series.name}" values length (${series.values.length}) must match categories length (${entry.categories.length})`,
          );
        }
      }
    }
  }

  for (const sceneId of sceneIds) {
    if (!entryIds.has(sceneId)) errors.push(`${sceneId} is missing from data-mapping`);
  }
  for (const sceneId of entryIds) {
    if (!sceneIds.includes(sceneId)) errors.push(`${sceneId} in data-mapping is not a storyboard scene`);
  }
  return errors;
}

function validateStoryboard(storyboard) {
  const errors = [];
  if (storyboard.sceneCount !== storyboard.scenes.length) errors.push("sceneCount does not match scenes length");
  storyboard.scenes.forEach((scene, index) => {
    const expectedSceneId = `scene_${String(index + 1).padStart(3, "0")}`;
    if (scene.id !== expectedSceneId) errors.push(`scene id must be ${expectedSceneId}`);
    if (!Array.isArray(scene.segments) || scene.segments.length === 0) errors.push(`${scene.id} missing segments`);
    if (!scene.chart) errors.push(`${scene.id} missing chart data`);
    let computed = 0;
    let prevStart = -1;
    for (const [segmentIndex, segment] of scene.segments.entries()) {
      if (typeof segment.relativeStart !== "number" || segment.relativeStart < 0) {
        errors.push(`${scene.id} segment[${segmentIndex}] invalid relativeStart`);
      }
      if (typeof segment.relativeDuration !== "number" || segment.relativeDuration <= 0) {
        errors.push(`${scene.id} segment[${segmentIndex}] invalid relativeDuration`);
      }
      if (segment.relativeStart < prevStart) errors.push(`${scene.id} segments are not ordered`);
      prevStart = segment.relativeStart;
      computed = Math.max(computed, segment.relativeStart + segment.relativeDuration);
    }
    if (computed !== scene.duration) errors.push(`${scene.id} duration must be ${computed}, got ${scene.duration}`);
  });
  const expectedTotal = storyboard.scenes.length
    ? storyboard.scenes.at(-1).startTime + storyboard.scenes.at(-1).duration
    : 0;
  if (storyboard.totalDuration !== expectedTotal) errors.push(`totalDuration must be ${expectedTotal}`);
  return errors;
}

function main() {
  const { srtPath: srtPathArg, groupsPath: groupsPathArg, dataMappingPath: dataMappingPathArg, outputPath: outputPathArg } = parseArgs(process.argv.slice(2));
  if (!srtPathArg || !groupsPathArg || !dataMappingPathArg || !outputPathArg) {
    fail("usage: node generate-storyboard.mjs --srt-path <srt> --groups-path <groups> --data-mapping <dataMapping> --output <storyboard>");
  }
  const srtPath = path.resolve(srtPathArg);
  const groupsPath = path.resolve(groupsPathArg);
  const dataMappingPath = path.resolve(dataMappingPathArg);
  const outputPath = path.resolve(outputPathArg);
  for (const [filePath, label] of [[srtPath, "SRT"], [groupsPath, "groups"], [dataMappingPath, "data-mapping"]]) {
    if (!fs.existsSync(filePath)) fail(`${label} file not found: ${filePath}`);
  }

  const subtitles = parseSrt(fs.readFileSync(srtPath, "utf8"));
  if (subtitles.length === 0) fail(`no subtitles found in: ${srtPath}`);

  const groupsData = JSON.parse(fs.readFileSync(groupsPath, "utf8"));
  const groups = groupsData.groups;
  const groupErrors = validateGroups(groups, subtitles.length);
  if (groupErrors.length) fail("groups validation failed", { errors: groupErrors });

  const scenes = buildScenes(subtitles, groups);

  const dataMapping = JSON.parse(fs.readFileSync(dataMappingPath, "utf8"));
  const dataErrors = validateDataMapping(dataMapping, scenes.map((scene) => scene.id));
  if (dataErrors.length) fail("data-mapping validation failed", { errors: dataErrors });

  const bySceneId = new Map(dataMapping.scenes.map((entry) => [entry.sceneId, entry]));
  for (const scene of scenes) {
    const entry = bySceneId.get(scene.id);
    scene.chart = {
      categories: entry.categories || [],
      series: entry.series,
      unit: entry.unit || "",
      sourceRef: entry.sourceRef || "",
      note: entry.note || "",
    };
  }

  const storyboard = {
    totalDuration: scenes.length ? scenes.at(-1).startTime + scenes.at(-1).duration : 0,
    sceneCount: scenes.length,
    scenes,
  };
  const storyboardErrors = validateStoryboard(storyboard);
  if (storyboardErrors.length) fail("storyboard validation failed", { errors: storyboardErrors });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(storyboard, null, 2), "utf8");
  console.log(
    JSON.stringify(
      { success: true, storyboardPath: outputPath, sceneCount: storyboard.sceneCount, totalDuration: storyboard.totalDuration },
      null,
      2,
    ),
  );
}

main();
