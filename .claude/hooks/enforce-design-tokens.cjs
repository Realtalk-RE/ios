#!/usr/bin/env node
/**
 * RealTalk design-token enforcement hook (PreToolUse: Write|Edit|MultiEdit).
 *
 * Blocks writes to apps/web, apps/IOS, apps/android UI source that hand-roll a color, font,
 * shadow, or radius instead of importing the systems/design/ token. The design system itself
 * (systems/design/, and any symlink that resolves there — RealTalkDesign, the :design Gradle
 * module) is exempt: it already has its own enforcement via the impeccable skill's hook.
 *
 * See systems/design/README.md and systems/design/tokens/*.md for the actual token values.
 * See /CLAUDE.md for the human-readable rule this mechanizes.
 */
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
	allow(); // malformed input: fail open, never block on a parsing problem
}

const toolName = input.tool_name || "";
if (!/^(Write|Edit|MultiEdit)$/.test(toolName)) allow();

const toolInput = input.tool_input || {};
const filePath = toolInput.file_path || "";
if (!filePath) allow();

const ext = path.extname(filePath).toLowerCase();
if (![".svelte", ".css", ".ts", ".swift", ".kt"].includes(ext)) allow();

// --- Exemption 1: build/output dirs, never app source. ---
const EXEMPT_DIR_SEGMENTS = [
	"/node_modules/",
	"/.svelte-kit/",
	"/.build/",
	"/.gradle/",
	"/build/",
	"/dist/",
	"/.git/"
];
if (EXEMPT_DIR_SEGMENTS.some((seg) => filePath.includes(seg))) allow();

// --- Exemption 2: the design system itself, resolved through symlinks. A file addressed via
// apps/IOS/Sources/RealTalkDesign/Button.swift or apps/android/.../design/components/Button.kt
// is a symlink that physically resolves under systems/design/ — catching that by realpath
// means new design-system components never need a hardcoded path exception here. ---
function resolvedPath(p) {
	try {
		return fs.realpathSync(p);
	} catch {
		// File doesn't exist yet (a Write creating a new file) — resolve the parent dir instead.
		try {
			return path.join(fs.realpathSync(path.dirname(p)), path.basename(p));
		} catch {
			return p;
		}
	}
}
const real = resolvedPath(filePath).replace(/\\/g, "/");
if (real.includes("/systems/design/")) allow();

// --- Scope: only apps/web/src, apps/IOS/Sources, apps/android/**/src are in enforcement scope.
// (apps/server is backend, no UI tokens to enforce.) ---
const normalized = filePath.replace(/\\/g, "/");
const IN_SCOPE = /\/Sources\//.test(normalized);
if (!IN_SCOPE) allow();

// --- Gather the new content being written. ---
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
	"See systems/design/tokens/colors.md, typography.md, shape-elevation.md, and README.md " +
	"for the token to use instead. Rule 05: no new tokens — if the design system truly lacks " +
	"what you need, add it to systems/design/ first (see /CLAUDE.md), don't hand-roll it here.";

const findings = [];

function check(regex, label) {
	const m = content.match(regex);
	if (m) findings.push(`${label} (found: "${m[0].trim().slice(0, 60)}")`);
}

// 1. Raw color literals — every platform.
check(/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b/, "raw hex color literal");
check(/\b(rgba?|hsla?)\s*\(/i, "raw rgb()/hsl() color literal");
if (ext === ".swift") {
	check(/Color\(\s*red:/, "hand-rolled SwiftUI Color(red:...) — use RTColor.*");
}
if (ext === ".kt") {
	check(/\bColor\(0x[0-9a-fA-F]{6,8}\)/, "hand-rolled Compose Color(0x...) — use RTColorLight/RTColorDark");
}

// 2. Font — CSS/Svelte checks the font-family property value; Swift/Kotlin check for the
//    hand-rolled escape hatches around RTFont/RTType.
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

// 3. Shadow — CSS box-shadow property value; Swift/Kotlin hand-rolled shadow calls.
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

// 4. Radius — CSS border-radius property value; Swift/Kotlin hand-rolled shape construction.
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
