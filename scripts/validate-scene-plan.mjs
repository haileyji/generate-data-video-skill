#!/usr/bin/env node
// 校验 creator 产出的 scene-plan：chart_type / chart_variant 合法性、重复度、
// visibleContent / focusPlan 契约，以及禁用的第二套时间字段。
import fs from "node:fs";
import path from "node:path";

const CHART_TYPES = new Set([
  "bar-column",
  "bar-horizontal",
  "line-trend",
  "donut-share",
  "big-number",
  "table-metrics",
]);

const CHART_VARIANTS = new Map([
  ["bar-column", ["single-series", "grouped-series", "stacked-series"]],
  ["bar-horizontal", ["ranked-bars", "comparison-bars"]],
  ["line-trend", ["single-line", "multi-line", "area-fill"]],
  ["donut-share", ["donut", "half-donut", "pie"]],
  ["big-number", ["stat-hero", "stat-delta", "stat-vs"]],
  ["table-metrics", ["metric-rows", "progress-bars"]],
]);

const CHART_FAMILIES = new Map([
  ["bar-column", "bar"],
  ["bar-horizontal", "bar"],
  ["line-trend", "line"],
  ["donut-share", "part"],
  ["big-number", "stat"],
  ["table-metrics", "table"],
]);

const REMOVED_SCHEMA_KEYS = new Set(["type", "motion_recipe", "layout_id", "layout_variant"]);
const FORBIDDEN_TIME_KEYS = new Set([
  "startMs",
  "endMs",
  "duration",
  "frame",
  "frames",
  "absoluteTime",
  "startTime",
  "relativeStart",
  "relativeDuration",
  "time",
]);

function fail(errors) {
  console.error("scene-plan validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  console.log(JSON.stringify({ success: false, errors }, null, 2));
  process.exit(1);
}

function loadJson(filePath, label) {
  if (!fs.existsSync(filePath)) throw new Error(`${label} not found: ${filePath}`);
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function findForbiddenTimeKeys(value, pointer = "$", found = []) {
  if (!value || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    value.forEach((item, index) => findForbiddenTimeKeys(item, `${pointer}[${index}]`, found));
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_TIME_KEYS.has(key)) found.push(`${pointer}.${key}`);
    findForbiddenTimeKeys(child, `${pointer}.${key}`, found);
  }
  return found;
}

function findRemovedSchemaKeys(value, pointer = "$", found = []) {
  if (!value || typeof value !== "object") return found;
  if (Array.isArray(value)) {
    value.forEach((item, index) => findRemovedSchemaKeys(item, `${pointer}[${index}]`, found));
    return found;
  }
  for (const [key, child] of Object.entries(value)) {
    if (REMOVED_SCHEMA_KEYS.has(key)) found.push(`${pointer}.${key}`);
    findRemovedSchemaKeys(child, `${pointer}.${key}`, found);
  }
  return found;
}

function validateFocusPlan(card, scene, errors) {
  if (!Array.isArray(card.focusPlan) || card.focusPlan.length === 0) {
    errors.push(`${scene.id} focusPlan must be a non-empty array`);
    return;
  }
  const coverage = [];
  card.focusPlan.forEach((cue, cueIndex) => {
    if (!cue || typeof cue !== "object" || Array.isArray(cue)) {
      errors.push(`${scene.id} focusPlan[${cueIndex}] must be an object`);
      return;
    }
    if (!Array.isArray(cue.segments) || cue.segments.length === 0) {
      errors.push(`${scene.id} focusPlan[${cueIndex}] must include non-empty segments`);
      return;
    }
    if (!isNonEmptyString(cue.target)) errors.push(`${scene.id} focusPlan[${cueIndex}].target must be a non-empty string`);
    if (!isNonEmptyString(cue.action)) errors.push(`${scene.id} focusPlan[${cueIndex}].action must be a non-empty string`);

    let previous = null;
    const localSeen = new Set();
    cue.segments.forEach((segmentIndex) => {
      if (!Number.isInteger(segmentIndex)) {
        errors.push(`${scene.id} focusPlan[${cueIndex}] contains a non-integer segment index`);
        return;
      }
      if (segmentIndex < 0 || segmentIndex >= scene.segments.length) {
        errors.push(`${scene.id} focusPlan[${cueIndex}] segment index out of range: ${segmentIndex}`);
      }
      if (localSeen.has(segmentIndex)) {
        errors.push(`${scene.id} focusPlan[${cueIndex}] repeats segment index: ${segmentIndex}`);
      }
      if (previous !== null && segmentIndex !== previous + 1) {
        errors.push(`${scene.id} focusPlan[${cueIndex}] may only merge adjacent segments`);
      }
      localSeen.add(segmentIndex);
      coverage.push(segmentIndex);
      previous = segmentIndex;
    });
  });

  const sorted = [...coverage].sort((a, b) => a - b);
  for (let index = 0; index < scene.segments.length; index += 1) {
    if (sorted[index] !== index) {
      errors.push(`${scene.id} focusPlan must uniquely cover every segment from 0 to ${scene.segments.length - 1}`);
      break;
    }
  }
  if (sorted.length !== scene.segments.length) {
    errors.push(`${scene.id} focusPlan covers ${sorted.length} segments, expected ${scene.segments.length}`);
  }
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index] === sorted[index - 1]) {
      errors.push(`${scene.id} focusPlan repeats segment index: ${sorted[index]}`);
      break;
    }
  }
}

function validateVisibleContent(card, scene, errors) {
  if (!Array.isArray(card.visibleContent) || card.visibleContent.length === 0) {
    errors.push(`${scene.id} visibleContent must be a non-empty array`);
    return;
  }
  card.visibleContent.forEach((item, itemIndex) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      errors.push(`${scene.id} visibleContent[${itemIndex}] must be an object`);
      return;
    }
    if (!isNonEmptyString(item.text)) {
      errors.push(`${scene.id} visibleContent[${itemIndex}].text must be a non-empty string`);
    }
    if (!Array.isArray(item.sourceSegments) || item.sourceSegments.length === 0) {
      errors.push(`${scene.id} visibleContent[${itemIndex}].sourceSegments must be a non-empty array`);
    } else {
      const localSeen = new Set();
      item.sourceSegments.forEach((segmentIndex) => {
        if (!Number.isInteger(segmentIndex)) {
          errors.push(`${scene.id} visibleContent[${itemIndex}] contains a non-integer source segment index`);
          return;
        }
        if (segmentIndex < 0 || segmentIndex >= scene.segments.length) {
          errors.push(`${scene.id} visibleContent[${itemIndex}] source segment index out of range: ${segmentIndex}`);
        }
        if (localSeen.has(segmentIndex)) {
          errors.push(`${scene.id} visibleContent[${itemIndex}] repeats source segment index: ${segmentIndex}`);
        }
        localSeen.add(segmentIndex);
      });
    }
    if (Object.hasOwn(item, "note") && !isNonEmptyString(item.note)) {
      errors.push(`${scene.id} visibleContent[${itemIndex}].note must be a non-empty string when provided`);
    }
  });
}

function validateCard(card, scene, errors) {
  const requiredStrings = ["sceneId", "chart_type", "chart_variant", "headline", "body", "visual_intent", "skeleton"];
  for (const field of requiredStrings) {
    if (!isNonEmptyString(card[field])) errors.push(`${scene.id} ${field} must be a non-empty string`);
  }
  if (!CHART_TYPES.has(card.chart_type)) {
    errors.push(`${scene.id} has invalid chart_type: ${card.chart_type}`);
  } else {
    const variants = CHART_VARIANTS.get(card.chart_type) || [];
    if (isNonEmptyString(card.chart_variant) && !variants.includes(card.chart_variant)) {
      errors.push(`${scene.id} has invalid chart_variant "${card.chart_variant}" for ${card.chart_type}; expected one of: ${variants.join(", ")}`);
    }
  }
  if (!Array.isArray(card.screenShouldShow) || card.screenShouldShow.length === 0) {
    errors.push(`${scene.id} screenShouldShow must be a non-empty array`);
  } else if (card.screenShouldShow.some((item) => !isNonEmptyString(item))) {
    errors.push(`${scene.id} screenShouldShow items must be non-empty strings`);
  }
  const removedSchemaKeys = findRemovedSchemaKeys(card);
  if (removedSchemaKeys.length > 0) errors.push(`${scene.id} contains removed scene-plan fields: ${removedSchemaKeys.join(", ")}`);
  const forbidden = findForbiddenTimeKeys(card);
  if (forbidden.length > 0) errors.push(`${scene.id} contains forbidden timing fields: ${forbidden.join(", ")}`);
  validateVisibleContent(card, scene, errors);
  validateFocusPlan(card, scene, errors);
}

function incrementCount(map, key, sceneId) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(sceneId);
}

function formatCountError(kind, key, sceneIds, max) {
  return `${kind} "${key}" appears ${sceneIds.length} times, max ${max}; scenes: ${sceneIds.join(", ")}`;
}

function validateChartVariety(plan, sceneCount, errors) {
  for (const chartType of CHART_TYPES) {
    if (!CHART_VARIANTS.has(chartType) || CHART_VARIANTS.get(chartType).length === 0) {
      errors.push(`chart_type "${chartType}" has no chart_variant list in validate-scene-plan.mjs`);
    }
    if (!CHART_FAMILIES.has(chartType)) {
      errors.push(`chart_type "${chartType}" has no family mapping in validate-scene-plan.mjs`);
    }
  }

  const comboCounts = new Map();
  const chartCounts = new Map();
  const familyCounts = new Map();
  const maxCombo = 1;
  const maxChart = 2;
  const maxFamily = sceneCount >= 8 ? 3 : Math.max(2, Math.ceil(sceneCount / 2));

  for (const card of plan) {
    if (!card || typeof card !== "object" || Array.isArray(card)) continue;
    if (!isNonEmptyString(card.sceneId)) continue;
    if (!CHART_TYPES.has(card.chart_type)) continue;

    const variants = CHART_VARIANTS.get(card.chart_type) || [];
    const family = CHART_FAMILIES.get(card.chart_type);
    if (!family) continue;

    incrementCount(chartCounts, card.chart_type, card.sceneId);
    incrementCount(familyCounts, family, card.sceneId);
    if (isNonEmptyString(card.chart_variant) && variants.includes(card.chart_variant)) {
      incrementCount(comboCounts, `${card.chart_type} + ${card.chart_variant}`, card.sceneId);
    }
  }

  for (const [combo, sceneIds] of comboCounts.entries()) {
    if (sceneIds.length > maxCombo) errors.push(formatCountError("chart combo", combo, sceneIds, maxCombo));
  }
  for (const [chartType, sceneIds] of chartCounts.entries()) {
    if (sceneIds.length > maxChart) errors.push(formatCountError("chart_type", chartType, sceneIds, maxChart));
  }
  for (const [family, sceneIds] of familyCounts.entries()) {
    if (sceneIds.length > maxFamily) errors.push(formatCountError("family", family, sceneIds, maxFamily));
  }
}

function main() {
  const [planPathArg, scenesDataPathArg] = process.argv.slice(2);
  if (!planPathArg || !scenesDataPathArg) {
    fail(["usage: node validate-scene-plan.mjs <planPath> <scenesDataPath>"]);
  }
  const planPath = path.resolve(planPathArg);
  const scenesDataPath = path.resolve(scenesDataPathArg);
  const errors = [];
  let plan;
  let scenesData;
  try {
    plan = loadJson(planPath, "scene-plan");
    scenesData = loadJson(scenesDataPath, "scenesData");
  } catch (error) {
    fail([error.message]);
  }
  if (!Array.isArray(plan)) fail(["scene-plan root must be an array"]);
  if (!Array.isArray(scenesData) || scenesData.length === 0) fail(["scenesData must be a non-empty array"]);
  if (plan.length !== scenesData.length) errors.push(`scene-plan has ${plan.length} cards, expected ${scenesData.length}`);

  const scenesById = new Map(scenesData.map((scene) => [scene.id, scene]));
  const planIds = [];
  for (const [index, card] of plan.entries()) {
    if (!card || typeof card !== "object" || Array.isArray(card)) {
      errors.push(`scene-plan[${index}] must be an object`);
      continue;
    }
    if (!isNonEmptyString(card.sceneId)) {
      errors.push(`scene-plan[${index}] missing sceneId`);
      continue;
    }
    planIds.push(card.sceneId);
    const scene = scenesById.get(card.sceneId);
    if (!scene) {
      errors.push(`${card.sceneId} is not in current scenesData`);
      continue;
    }
    validateCard(card, scene, errors);
  }
  for (const scene of scenesData) {
    if (!planIds.includes(scene.id)) errors.push(`scene-plan missing ${scene.id}`);
  }
  if (new Set(planIds).size !== planIds.length) errors.push("scene-plan contains duplicate sceneId");
  validateChartVariety(plan, scenesData.length, errors);
  if (errors.length) fail(errors);
  console.log(JSON.stringify({ success: true, planPath, validatedSceneIds: scenesData.map((scene) => scene.id) }, null, 2));
}

main();
