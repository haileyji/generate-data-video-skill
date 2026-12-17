#!/usr/bin/env node
// 交付前静态校验最终 index.html：composition 结构、timeline 注册、
// scene clip 元数据、registerDataScene 契约与 scene JS timing。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateSceneJsTiming } from "./scene-js-timing-utils.mjs";

const file = process.argv[2] || "index.html";
const storyboardPathArg = process.argv[3] || "";
const html = fs.readFileSync(file, "utf8");
const errors = [];
const warnings = [];
const projectDir = path.dirname(path.resolve(file));
const skillDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function has(pattern) {
  return pattern.test(html);
}

function readAttr(attrs, name) {
  const match = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match ? match[2] : "";
}

function parseNumberAttr(attrs, name) {
  const value = readAttr(attrs, name);
  if (!value) return NaN;
  return Number(value);
}

function hasClass(attrs, className) {
  return readAttr(attrs, "class").split(/\s+/).filter(Boolean).includes(className);
}

function formatSeconds(ms) {
  return (ms / 1000).toFixed(3).replace(/\.?0+$/, "");
}

function sceneIdToNumber(sceneId) {
  const match = /^scene_(\d{3})$/.exec(sceneId);
  return match ? match[1] : "";
}

function readStoryboard() {
  const candidate = storyboardPathArg ? path.resolve(storyboardPathArg) : path.join(projectDir, "storyboard.json");
  if (!fs.existsSync(candidate)) return null;
  return JSON.parse(fs.readFileSync(candidate, "utf8"));
}

if (!has(/data-composition-id=["']main["']/)) {
  errors.push('missing root data-composition-id="main"');
}

if (!has(/window\.__timelines\s*\[\s*["']main["']\s*\]\s*=/)) {
  errors.push('missing window.__timelines["main"] registration');
}

if (!has(/gsap\.timeline\s*\(\s*\{[^}]*paused\s*:\s*true/)) {
  errors.push("GSAP timeline must be created with paused:true");
}

if (has(/repeat\s*:\s*-1/)) {
  errors.push("repeat:-1 is forbidden in HyperFrames renderable timelines");
}

if (has(/setTimeout\s*\(|setInterval\s*\(|async\s+function|Promise\s*\./)) {
  warnings.push("timeline may include async/timer logic; keep timeline construction synchronous");
}

const themeFile = path.join(projectDir, ".theme");
const tokensFile = path.join(projectDir, "styles", "tokens.css");
if (fs.existsSync(themeFile)) {
  const theme = fs.readFileSync(themeFile, "utf8").trim();
  if (!fs.existsSync(path.join(skillDir, "themes", theme, "tokens.css"))) {
    errors.push(`unknown theme in .theme: ${theme}`);
  }
  if (!fs.existsSync(tokensFile)) {
    errors.push("missing styles/tokens.css in generated project");
  }
}

const orientationFile = path.join(projectDir, ".orientation");
if (fs.existsSync(orientationFile)) {
  const orientation = fs.readFileSync(orientationFile, "utf8").trim();
  if (!["landscape", "portrait"].includes(orientation)) {
    errors.push(`unknown orientation in .orientation: ${orientation}`);
  }
}

const localStyleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
const inlineStyles = [...html.matchAll(/style=["']([^"']*)["']/g)].map((m) => m[1]).join("\n");
const colorSources = `${localStyleBlocks}\n${inlineStyles}`;
const hexes = [...colorSources.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
for (const hex of hexes) {
  warnings.push(`hardcoded hex in inline/style block; prefer theme tokens: ${hex}`);
}

const storyboard = readStoryboard();
if (storyboard) {
  if (!Array.isArray(storyboard.scenes) || storyboard.sceneCount !== storyboard.scenes.length) {
    errors.push("storyboard has invalid scenes / sceneCount");
  } else {
    const durationMatch = html.match(/data-duration=["']([^"']+)["']/);
    const htmlDurationMs = durationMatch ? Math.round(Number(durationMatch[1]) * 1000) : NaN;
    if (!Number.isFinite(htmlDurationMs)) {
      errors.push("root composition missing numeric data-duration");
    } else if (htmlDurationMs !== storyboard.totalDuration) {
      errors.push(`data-duration must match storyboard totalDuration (${storyboard.totalDuration}ms), got ${htmlDurationMs}ms`);
    }

    for (const scene of storyboard.scenes) {
      const sectionPattern = new RegExp(`<section\\b([^>]*)\\bid=["']${scene.id}["']([^>]*)>`);
      const sectionMatch = html.match(sectionPattern);
      if (!sectionMatch || !hasClass(`${sectionMatch[1]} ${sectionMatch[2]}`, "data-scene")) {
        errors.push(`missing .data-scene section for ${scene.id}`);
      } else {
        const sectionAttrs = `${sectionMatch[1]} ${sectionMatch[2]}`;
        const nextScene = storyboard.scenes[storyboard.scenes.indexOf(scene) + 1];
        const displayDuration = nextScene ? nextScene.startTime - scene.startTime : scene.duration;
        const expectedClipDuration = nextScene ? Math.max(1, displayDuration - 1) : displayDuration;
        const dataStart = parseNumberAttr(sectionAttrs, "data-start");
        const dataDuration = parseNumberAttr(sectionAttrs, "data-duration");
        const trackIndex = readAttr(sectionAttrs, "data-track-index");
        if (!hasClass(sectionAttrs, "clip")) {
          errors.push(`${scene.id} section must include class="clip" so HyperFrames Studio can list it as a timed scene`);
        }
        if (!Number.isFinite(dataStart)) {
          errors.push(`${scene.id} section missing numeric data-start="${formatSeconds(scene.startTime)}"`);
        } else if (Math.abs(dataStart * 1000 - scene.startTime) > 0.5) {
          errors.push(`${scene.id} data-start must match storyboard startTime ${scene.startTime}ms, got ${Math.round(dataStart * 1000)}ms`);
        }
        if (!Number.isFinite(dataDuration)) {
          errors.push(`${scene.id} section missing numeric data-duration="${formatSeconds(expectedClipDuration)}"`);
        } else if (Math.abs(dataDuration * 1000 - expectedClipDuration) > 0.5) {
          errors.push(`${scene.id} data-duration must be ${expectedClipDuration}ms, got ${Math.round(dataDuration * 1000)}ms`);
        }
        if (trackIndex !== "0") {
          errors.push(`${scene.id} data-track-index must be "0", got "${trackIndex || "<missing>"}"`);
        }
      }
      const registerPattern = new RegExp(`registerDataScene\\(\\s*["']${scene.id}["']`);
      if (!registerPattern.test(html)) {
        errors.push(`missing registerDataScene call for ${scene.id}`);
      }
      const number = sceneIdToNumber(scene.id);
      if (number) {
        const sceneDir = path.join(projectDir, "src", "scenes");
        for (const ext of ["html", "css", "js"]) {
          const partPath = path.join(sceneDir, `Scene${number}.${ext}`);
          if (!fs.existsSync(partPath)) warnings.push(`scene source part not found: ${partPath}`);
        }
        const jsPartPath = path.join(sceneDir, `Scene${number}.js`);
        if (fs.existsSync(jsPartPath)) {
          const sceneJs = fs.readFileSync(jsPartPath, "utf8");
          const timingValidation = validateSceneJsTiming(sceneJs, { sceneId: scene.id, filePath: jsPartPath });
          errors.push(...timingValidation.errors);
          warnings.push(...timingValidation.warnings);
        }
      }
      if (!Array.isArray(scene.segments) || scene.segments.length === 0) {
        errors.push(`${scene.id} has no storyboard segments`);
      }
      if (!scene.chart || !Array.isArray(scene.chart.series)) {
        errors.push(`${scene.id} has no chart data in storyboard`);
      }
    }
  }
} else if (storyboardPathArg) {
  errors.push(`storyboard not found: ${path.resolve(storyboardPathArg)}`);
}

if (!has(/function\s+registerDataScene|const\s+__dataSceneBuilders/)) {
  warnings.push("registerDataScene helper was not found; generated data compositions should include it");
}

if (errors.length || warnings.length) {
  console.log(`Data validation for ${path.resolve(file)}`);
  for (const error of errors) console.log(`ERROR: ${error}`);
  for (const warning of warnings) console.log(`WARN: ${warning}`);
}

if (errors.length) process.exit(1);
console.log(`Data validation passed: ${path.resolve(file)}`);
