import type { RichTextDoc, RichTextNode } from "./schemas";

/**
 * Converters for the TipTap JSON the editors produce. Only the node types the editors offer
 * (paragraph, heading, lists, blockquote, code, hard break, rule; bold/italic/strike/code marks)
 * are rendered specially; anything unknown falls back to its children.
 */

export const EMPTY_DOC: RichTextDoc = { type: "doc", content: [{ type: "paragraph" }] };

const BLOCKS = new Set([
  "paragraph", "heading", "blockquote", "codeBlock", "listItem", "taskItem", "horizontalRule",
]);

export function docToText(doc: RichTextDoc | RichTextNode | null | undefined): string {
  if (!doc) return "";
  const out: string[] = [];
  const walk = (n: RichTextNode) => {
    if (n.type === "text") out.push(n.text ?? "");
    else if (n.type === "hardBreak") out.push("\n");
    n.content?.forEach(walk);
    if (BLOCKS.has(n.type)) out.push("\n");
  };
  walk(doc as RichTextNode);
  return out.join("").replace(/\n{3,}/g, "\n\n").trim();
}

export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
  return m ? m.length : 0;
}

export function excerpt(text: string, max = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function markHtml(text: string, marks: RichTextNode["marks"]): string {
  let s = esc(text);
  for (const m of marks ?? []) {
    if (m.type === "bold") s = `<strong>${s}</strong>`;
    else if (m.type === "italic") s = `<em>${s}</em>`;
    else if (m.type === "strike") s = `<s>${s}</s>`;
    else if (m.type === "underline") s = `<u>${s}</u>`;
    else if (m.type === "code") s = `<code>${s}</code>`;
  }
  return s;
}

/** `headingOffset` demotes headings, e.g. when entries are nested under a per-entry heading. */
export function docToHtml(node: RichTextDoc | RichTextNode | null | undefined, headingOffset = 0): string {
  if (!node) return "";
  const n = node as RichTextNode;
  const inner = () => (n.content ?? []).map((c) => docToHtml(c, headingOffset)).join("");
  switch (n.type) {
    case "doc": return inner();
    case "text": return markHtml(n.text ?? "", n.marks);
    case "paragraph": return `<p>${inner()}</p>`;
    case "heading": {
      const level = Math.min(6, Math.max(1, Number(n.attrs?.level ?? 2) + headingOffset));
      return `<h${level}>${inner()}</h${level}>`;
    }
    case "bulletList": return `<ul>${inner()}</ul>`;
    case "orderedList": return `<ol>${inner()}</ol>`;
    case "listItem": return `<li>${inner()}</li>`;
    case "blockquote": return `<blockquote>${inner()}</blockquote>`;
    case "codeBlock": return `<pre><code>${esc(docToText(n))}</code></pre>`;
    case "hardBreak": return "<br>";
    case "horizontalRule": return "<hr>";
    default: return inner();
  }
}

function markMd(text: string, marks: RichTextNode["marks"]): string {
  let s = text;
  for (const m of marks ?? []) {
    if (m.type === "bold") s = `**${s}**`;
    else if (m.type === "italic") s = `*${s}*`;
    else if (m.type === "strike") s = `~~${s}~~`;
    else if (m.type === "code") s = `\`${s}\``;
  }
  return s;
}

function inlineMd(n: RichTextNode): string {
  return (n.content ?? [])
    .map((c) => (c.type === "text" ? markMd(c.text ?? "", c.marks) : c.type === "hardBreak" ? "  \n" : inlineMd(c)))
    .join("");
}

function blockMd(n: RichTextNode, indent = "", ho = 0): string[] {
  switch (n.type) {
    case "paragraph": return [indent + inlineMd(n)];
    case "heading": return [`${"#".repeat(Math.min(6, Number(n.attrs?.level ?? 2) + ho))} ${inlineMd(n)}`];
    case "blockquote": return (n.content ?? []).flatMap((c) => blockMd(c, "", ho)).map((l) => `> ${l}`);
    case "codeBlock": return ["```", docToText(n), "```"];
    case "horizontalRule": return ["---"];
    case "bulletList":
    case "orderedList":
      return (n.content ?? []).flatMap((item, i) => {
        const bullet = n.type === "bulletList" ? "- " : `${i + 1}. `;
        const lines = (item.content ?? []).flatMap((c) => blockMd(c, indent + "   ", ho));
        if (lines.length === 0) return [indent + bullet];
        lines[0] = indent + bullet + lines[0].trimStart();
        return lines;
      });
    default: return (n.content ?? []).flatMap((c) => blockMd(c, indent, ho));
  }
}

export function docToMarkdown(doc: RichTextDoc | null | undefined, headingOffset = 0): string {
  if (!doc) return "";
  return (doc.content ?? [])
    .map((b) => blockMd(b, "", headingOffset).join("\n"))
    .join("\n\n")
    .trim();
}

/** Builds a doc from plain text, one paragraph per line (used by seeds and tests). */
export function textToDoc(text: string): RichTextDoc {
  return {
    type: "doc",
    content: text.split("\n").map((line) =>
      line ? { type: "paragraph", content: [{ type: "text", text: line }] } : { type: "paragraph" },
    ),
  };
}
