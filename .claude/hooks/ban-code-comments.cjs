#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");

const allow = () => {
	process.stdout.write(JSON.stringify({ continue: true }));
	process.exit(0);
};

const deny = (reason) => {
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
};

const SLASH = new Set([".js", ".cjs", ".mjs", ".ts", ".tsx", ".jsx", ".mts", ".cts", ".go", ".swift", ".kt", ".kts", ".java", ".rs", ".c", ".h", ".m", ".cpp", ".scss", ".less"]);
const BLOCK_ONLY = new Set([".css"]);
const HASH = new Set([".py", ".sh", ".bash", ".zsh", ".rb"]);
const SQL = new Set([".sql"]);
const MARKUP = new Set([".svelte", ".vue", ".html"]);

const SKIP_SEGMENTS = ["/node_modules/", "/.svelte-kit/", "/.build/", "/.gradle/", "/build/", "/dist/", "/.git/", "/DerivedData/", "/Pods/", "/vendor/", "/generated/"];

const DIRECTIVE = new RegExp(
	[
		"^!",
		"^\\s*swift-tools-version",
		"^go:[a-z]+",
		"^\\s*\\+build\\b",
		"^\\s*nolint\\b",
		"^\\s*@ts-(ignore|expect-error|nocheck|check)\\b",
		"^\\s*eslint(-disable|-enable|-env)?\\b",
		"^\\s*global\\s",
		"^\\s*prettier-ignore\\b",
		"^\\s*svelte-ignore\\b",
		"^\\s*biome-ignore\\b",
		"^\\s*(istanbul|c8|v8)\\s+ignore\\b",
		"^\\s*@vite-ignore\\b",
		"^\\s*webpackChunkName",
		"^\\s*#__(PURE|NO_SIDE_EFFECTS)__",
		"^\\s*@__PURE__",
		"^\\s*@(vitest|jest)-environment\\b",
		"^\\s*<reference\\s",
		"^\\s*swiftlint:",
		"^\\s*sourceMappingURL=",
		"^\\s*\\+goose\\b",
		"^\\s*noqa\\b",
		"^\\s*type:\\s*ignore\\b",
		"^\\s*pyright:",
		"^\\s*shellcheck\\s",
		"^\\s*-\\*-.*-\\*-\\s*$",
		"^\\s*(frozen_string_literal|encoding):"
	].join("|")
);

const JSDOC_TYPE_TAG = /^@(type|param|arg|argument|returns?|typedef|property|prop|template|satisfies|import|callback|enum|this|extends|augments|implements|overload|ts-ignore|ts-expect-error|ts-nocheck)\b/;

const isAllowed = (c) => {
	const body = c.text;
	if (c.kind === "block" && body.startsWith("*")) {
		const lines = body
			.slice(1)
			.split("\n")
			.map((l) => l.replace(/^\s*\*?\s?/, "").trim())
			.filter(Boolean);
		if (lines.length && lines.every((l) => JSDOC_TYPE_TAG.test(l) || DIRECTIVE.test(l))) return true;
	}
	const flat = body.replace(/^[*\s]+/, "").replace(/\s*\*?\s*$/, "");
	return DIRECTIVE.test(body) || DIRECTIVE.test(flat);
};

const scan = (src, mode) => {
	const out = [];
	let line = 1;
	let i = 0;
	const n = src.length;
	const push = (kind, text, at) => out.push({ kind, text, line: at });
	const lineComment = mode === "slash" || mode === "markup-script";
	const hash = mode === "hash";
	const dash = mode === "sql";
	const markup = mode === "markup";
	while (i < n) {
		const ch = src[i];
		const nx = src[i + 1];
		if (ch === "\n") {
			line++;
			i++;
			continue;
		}
		if (markup && src.startsWith("<!--", i)) {
			const end = src.indexOf("-->", i + 4);
			const stop = end < 0 ? n : end;
			const text = src.slice(i + 4, stop).trim();
			push("html", text, line);
			for (let k = i; k < stop; k++) if (src[k] === "\n") line++;
			i = stop + 3;
			continue;
		}
		if (markup) {
			i++;
			continue;
		}
		if (ch === '"' || ch === "'" || ch === "`") {
			if (dash && ch === "`") {
				i++;
				continue;
			}
			const q = ch;
			const triple = q === '"' && src.startsWith('"""', i);
			i += triple ? 3 : 1;
			while (i < n) {
				if (src[i] === "\\" && !(dash && q === "'")) {
					if (src[i + 1] === "\n") line++;
					i += 2;
					continue;
				}
				if (src[i] === "\n") {
					line++;
					if (q !== "`" && !triple && !dash) {
						i++;
						break;
					}
				}
				if (triple ? src.startsWith('"""', i) : src[i] === q) {
					i += triple ? 3 : 1;
					break;
				}
				i++;
			}
			continue;
		}
		if (ch === "/" && nx === "*" && !hash) {
			const end = src.indexOf("*/", i + 2);
			const stop = end < 0 ? n : end;
			const text = src.slice(i + 2, stop);
			push("block", text, line);
			for (let k = i; k < stop; k++) if (src[k] === "\n") line++;
			i = stop + 2;
			continue;
		}
		if (lineComment && ch === "/" && nx === "/") {
			const prev = src[i - 1];
			if (prev === ":" && /[a-z]$/i.test(src.slice(Math.max(0, i - 8), i - 1))) {
				i += 2;
				continue;
			}
			const end = src.indexOf("\n", i);
			const stop = end < 0 ? n : end;
			push("line", src.slice(i + 2, stop).replace(/^\/+/, ""), line);
			i = stop;
			continue;
		}
		if (hash && ch === "#") {
			const end = src.indexOf("\n", i);
			const stop = end < 0 ? n : end;
			const text = src.slice(i + 1, stop);
			if (!(line === 1 && text.startsWith("!"))) push("line", text, line);
			i = stop;
			continue;
		}
		if (dash && ch === "-" && nx === "-") {
			const end = src.indexOf("\n", i);
			const stop = end < 0 ? n : end;
			push("line", src.slice(i + 2, stop), line);
			i = stop;
			continue;
		}
		i++;
	}
	return out;
};

const scanMarkup = (src) => {
	const found = scan(src, "markup");
	const blockRe = /<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi;
	let m;
	while ((m = blockRe.exec(src))) {
		const offset = src.slice(0, m.index + m[0].indexOf(">") + 1).split("\n").length - 1;
		const inner = scan(m[2], m[1].toLowerCase() === "style" ? "block" : "markup-script");
		for (const c of inner) found.push({ ...c, line: c.line + offset });
	}
	const htmlInsideBlocks = new Set();
	blockRe.lastIndex = 0;
	while ((m = blockRe.exec(src))) {
		const start = src.slice(0, m.index).split("\n").length;
		const end = start + m[0].split("\n").length - 1;
		for (const c of found) if (c.kind === "html" && c.line >= start && c.line <= end) htmlInsideBlocks.add(c);
	}
	return found.filter((c) => !htmlInsideBlocks.has(c));
};

let input;
try {
	input = JSON.parse(fs.readFileSync(0, "utf8"));
} catch {
	allow();
}

const toolName = input.tool_name || "";
if (!/^(Write|Edit|MultiEdit)$/.test(toolName)) allow();

const toolInput = input.tool_input || {};
const filePath = (toolInput.file_path || "").replace(/\\/g, "/");
if (!filePath) allow();

const repoRoot = path.resolve(__dirname, "..", "..").replace(/\\/g, "/") + "/";
if (!filePath.startsWith(repoRoot)) allow();
const rel = filePath.slice(repoRoot.length);
if (rel.startsWith(".claude/") || rel.startsWith("systems/design/")) allow();
if (SKIP_SEGMENTS.some((s) => ("/" + rel).includes(s))) allow();

const ext = path.extname(filePath).toLowerCase();
let mode = null;
if (SLASH.has(ext)) mode = "slash";
else if (BLOCK_ONLY.has(ext)) mode = "block";
else if (HASH.has(ext)) mode = "hash";
else if (SQL.has(ext)) mode = "sql";
else if (MARKUP.has(ext)) mode = "markup";
if (!mode) allow();

const pieces =
	toolName === "Write"
		? [toolInput.content || ""]
		: toolName === "Edit"
			? [toolInput.new_string || ""]
			: (toolInput.edits || []).map((e) => e.new_string || "");

const findings = [];
for (const piece of pieces) {
	if (!piece.trim()) continue;
	const comments = mode === "markup" ? scanMarkup(piece) : scan(piece, mode);
	for (const c of comments) {
		if (isAllowed(c)) continue;
		const snippet = c.text.replace(/\s+/g, " ").trim().slice(0, 70);
		findings.push(`line ${c.line}: "${snippet || "(empty comment)"}"`);
	}
}

if (!findings.length) allow();

const shown = findings.slice(0, 8);
const more = findings.length > shown.length ? `\n- …and ${findings.length - shown.length} more` : "";
deny(
	`Blocked: ${path.basename(filePath)} contains code comments, which this repo bans (see /CLAUDE.md, "No code comments").\n\n- ${shown.join("\n- ")}${more}\n\n` +
		"Remove them. Say it in code instead: a clearer name, a smaller named function, a named constant, a type, or a test. " +
		"Context that truly belongs outside the code goes in the commit message, PR description, or a README/AGENTS.md. " +
		"Only machine-read directives are allowed (shebang, //go:embed, -- +goose, @ts-expect-error, eslint-disable, svelte-ignore, JSDoc @type/@param type tags, swift-tools-version). " +
		"If an Edit spans existing comments, remove them in the same edit."
);
