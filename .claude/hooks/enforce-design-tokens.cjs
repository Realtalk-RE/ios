#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");

function readStdin() {
	try {
		return fs.readFileSync(0, "utf8");
	} catch {
		return "";
	}
}

function allow() {
	process.stdout.write(JSON.stringify({ continue: true }));
	process.exit(0);
}

function deny(reason) {
	process.stdout.write(
		JSON.stringify({
			continue: true,
			hookSpecificOutput: {
				hookEventName: "PreToolUse",
				permissionDecision: "deny",
				permissionDecisionReason: reason
			}
		})
	);
	process.exit(0);
}

let input;
try {
	input = JSON.parse(readStdin());
} catch {
	allow();
}

const toolName = input.tool_name || "";
if (!/^(Write|Edit|MultiEdit)$/.test(toolName)) allow();

const toolInput = input.tool_input || {};
const filePath = toolInput.file_path || "";
if (!filePath) allow();

const ext = path.extname(filePath).toLowerCase();
if (![".svelte", ".css", ".ts", ".swift", ".kt"].includes(ext)) allow();

const BUILD_OUTPUT_DIR_SEGMENTS = [
	"/node_modules/",
	"/.svelte-kit/",
	"/.build/",
	"/.gradle/",
	"/build/",
	"/dist/",
	"/.git/"
];
if (BUILD_OUTPUT_DIR_SEGMENTS.some((seg) => filePath.includes(seg))) allow();

function resolvedParentOfNewFile(p) {
	try {
		return path.join(fs.realpathSync(path.dirname(p)), path.basename(p));
	} catch {
		return p;
	}
}

function symlinkTarget(p) {
	try {
		return fs.realpathSync(p);
	} catch {
		return resolvedParentOfNewFile(p);
	}
}
const symlinkTargetPath = symlinkTarget(filePath).replace(/\\/g, "/");
const isDesignSystemFile = symlinkTargetPath.includes("/systems/design/");
if (isDesignSystemFile) allow();

const normalized = filePath.replace(/\\/g, "/");
const IS_APP_UI_SOURCE = /\/Sources\//.test(normalized);
if (!IS_APP_UI_SOURCE) allow();

function newContent() {
	if (toolName === "Write") return toolInput.content || "";
	if (toolName === "Edit") return toolInput.new_string || "";
	if (toolName === "MultiEdit" && Array.isArray(toolInput.edits)) {
		return toolInput.edits.map((e) => e.new_string || "").join("\n");
	}
	return "";
}
const content = newContent();
if (!content.trim()) allow();

const TOKEN_DOCS =
	"See systems/design/tokens/swiftui/Tokens.swift and systems/design/components/ " +
	"for the token to use instead. No new tokens: if the design system truly lacks " +
	"what you need, add it to systems/design/ first (see AGENTS.md), don't hand-roll it here.";

const findings = [];

function check(regex, label) {
	const m = content.match(regex);
	if (m) findings.push(`${label} (found: "${m[0].trim().slice(0, 60)}")`);
}

check(/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b/, "raw hex color literal");
check(/\b(rgba?|hsla?)\s*\(/i, "raw rgb()/hsl() color literal");
if (ext === ".swift") {
	check(/Color\(\s*red:/, "hand-rolled SwiftUI Color(red:...) — use RTColor.*");
}
if (ext === ".kt") {
	check(/\bColor\(0x[0-9a-fA-F]{6,8}\)/, "hand-rolled Compose Color(0x...) — use RTColorLight/RTColorDark");
}

if (ext === ".svelte" || ext === ".css") {
	const fontDecls = content.match(/font-family\s*:\s*[^;]+;/g) || [];
	for (const decl of fontDecls) {
		if (!decl.includes("var(--rt-font-family)")) {
			findings.push(`font-family not using var(--rt-font-family) (found: "${decl.trim()}")`);
		}
	}
}
if (ext === ".swift") {
	check(/Font\.custom\(/, "hand-rolled Font.custom(...) — use RTFont.display/title/body/meta");
	check(/Font\.system\(/, "hand-rolled Font.system(...) — use RTFont.display/title/body/meta");
}
if (ext === ".kt") {
	check(/FontFamily\(\s*Font\(/, "hand-rolled custom FontFamily(Font(...)) — use RTType.* / RTFontFamily");
	check(
		/FontFamily\.(Serif|SansSerif|Monospace|Cursive)\b/,
		"hand-rolled FontFamily.* other than Default — use RTType.* text styles"
	);
}

if (ext === ".svelte" || ext === ".css") {
	const shadowDecls = content.match(/box-shadow\s*:\s*[^;]+;/g) || [];
	for (const decl of shadowDecls) {
		if (!/var\(--rt-shadow-(lift|raise)\)/.test(decl)) {
			findings.push(`box-shadow not using var(--rt-shadow-lift)/var(--rt-shadow-raise) (found: "${decl.trim()}")`);
		}
	}
}
if (ext === ".swift") {
	check(/\.shadow\(\s*radius:\s*[0-9]/, "hand-rolled .shadow(radius: <literal>) — use RTShadow.lift/RTShadow.raise");
}
if (ext === ".kt") {
	check(/\.shadow\(\s*[0-9][0-9.]*\.dp/, "hand-rolled .shadow(<literal>.dp) — use RTElevation.lift/RTElevation.raise");
}

if (ext === ".svelte" || ext === ".css") {
	const radiusDecls = content.match(/border-radius\s*:\s*[^;]+;/g) || [];
	for (const decl of radiusDecls) {
		if (!/var\(--rt-radius-(squircle-24|squircle-40|pill)\)/.test(decl) && !/\b50%/.test(decl)) {
			findings.push(`border-radius not using var(--rt-radius-*) (found: "${decl.trim()}")`);
		}
	}
}
if (ext === ".swift") {
	const calls = content.match(/RoundedRectangle\(\s*cornerRadius:[^)]*\)/g) || [];
	for (const call of calls) {
		if (!call.includes("RTRadius")) {
			findings.push(`RoundedRectangle(cornerRadius:) not using RTRadius.* (found: "${call.trim()}")`);
		}
	}
}
if (ext === ".kt") {
	const calls = content.match(/RoundedCornerShape\([^)]*\)/g) || [];
	for (const call of calls) {
		if (!call.includes("RTRadius")) {
			findings.push(`RoundedCornerShape(...) not using RTRadius.* (found: "${call.trim()}")`);
		}
	}
}

if (findings.length === 0) allow();

deny(
	`Blocked: ${path.basename(filePath)} hand-rolls a design value instead of a systems/design/ ` +
		`token.\n\n- ${findings.join("\n- ")}\n\n${TOKEN_DOCS}`
);
