import { parseFragment } from "parse5";

/** Structure is authored in canon. Closed investigations retain their complete HTML. */
export function collectWorkbenchPieces(pieces, { fail, publicAsset }) {
	const result = [];
	let active = null;
	const ids = new Set(
		pieces.flatMap((p) =>
			p.group
				? [`media-${p.group.id}`]
				: [...(p.html || "").matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
		),
	);
	const append = (piece) => (active ? active.pieces : result).push(piece);
	for (const piece of pieces) {
		if (!piece.html) {
			append(piece);
			continue;
		}
		const marker = /<!--\s*(workbench\s+(\{[^\n]*\})|\/workbench)\s*-->/g;
		let cursor = 0;
		for (const match of piece.html.matchAll(marker)) {
			if (match.index > cursor) append({ html: piece.html.slice(cursor, match.index) });
			if (match[1] === "/workbench") {
				if (!active) fail("Workbench close without an opening");
				if (!active.pieces.some((p) => p.group || p.html?.trim())) fail("Empty workbench");
				active = null;
			} else {
				if (active) fail("Nested workbenches are not supported");
				let definition;
				try {
					definition = JSON.parse(match[2]);
				} catch {
					fail("Invalid workbench JSON");
				}
				const { id, title, summary, poster, alt } = definition;
				if (!/^workbench-[a-z0-9-]+$/.test(id) || ids.has(id))
					fail("Invalid or duplicate workbench ID");
				if ([title, summary, alt].some((v) => typeof v !== "string" || !v.trim()))
					fail("Incomplete workbench");
				ids.add(id);
				active = {
					id,
					title,
					summary,
					alt,
					poster: publicAsset(poster, `${id}.poster`),
					pieces: [],
				};
				result.push({ workbench: active });
			}
			cursor = match.index + match[0].length;
		}
		if (cursor < piece.html.length) append({ html: piece.html.slice(cursor) });
	}
	if (active) fail("Unclosed workbench");
	if (
		JSON.stringify(result).includes("<!-- workbench") ||
		JSON.stringify(result).includes("<!-- /workbench")
	)
		fail("Malformed workbench marker");
	return result;
}

// Read the final HTML, after opening and timeline placement. Keep the renderer’s
// exact IDs and decoded labels, including headings in native disclosures.
function proseHeadings(html, add) {
	const label = (node) => {
		if (node.attrs?.some((a) => a.name === "data-note")) return "";
		if (node.tagName === "br") return " ";
		return node.value ?? (node.childNodes ?? []).map(label).join("");
	};
	const walk = (node) => {
		if (/^h[2-6]$/.test(node.tagName)) {
			const id = node.attrs.find((a) => a.name === "id")?.value;
			const text = label(node).replace(/\s+/g, " ").trim();
			if (id && text) add(id, text, Number(node.tagName[1]));
		} else node.childNodes?.forEach(walk);
	};
	walk(parseFragment(html));
}

/** Chapter, subsection and workbench anchors in reading order, including hidden bodies. */
export function readerOutline(pieces) {
	const chapters = [];
	const ids = new Set();
	const investigations = pieces.some((p) => p.workbench);
	let chapter;
	let depth = 2;
	const add = (id, text, level, workbench = "") => {
		if (ids.has(id)) throw new Error(`Duplicate reader anchor: ${id}`);
		ids.add(id);
		if (level === 2) {
			chapter = { id, text, children: [] };
			chapters.push(chapter);
		} else if (chapter) chapter.children.push({ id, text, depth: level, workbench });
	};
	const visit = (list, parent = "") => {
		for (const piece of list) {
			if (piece.html)
				proseHeadings(piece.html, (id, text, level) => {
					depth = level;
					add(id, text, depth, parent);
				});
			if (piece.workbench) {
				const w = piece.workbench;
				const oldDepth = depth;
				w.headingDepth = Math.min(4, depth + 1);
				add(w.id, w.title, w.headingDepth, w.id);
				depth = w.headingDepth;
				visit(w.pieces, w.id);
				depth = oldDepth;
			}
			// Preserve the investigation renderer’s figure headings. Elsewhere a
			// caption stays a caption, even in a long, media-rich account.
			if (investigations && piece.group?.title) {
				const g = piece.group;
				g.headingDepth = Math.min(5, depth + 1);
				if (!parent) add(`media-${g.id}`, g.title, g.headingDepth);
			}
		}
	};
	visit(pieces);
	const closing = chapters.some(({ id }) => ["on-the-desk", "inside-the-makeline", "patent", "the-finished-model", "the-screen-cover", "in-production", "in-use", "in-the-collections", "design-credits", "design-and-recognition", "installations"].includes(id));
	return closing || chapters.length >= 3 || chapters.some((c) => c.children.length) ? chapters : [];
}

/** Preserve real heading ranks and group a disclosure's contents under its summary,
 * even when the first enclosed heading and the summary share the same rank. */
export function nestSections(sections) {
	const roots = [];
	const stack = [];
	for (const section of sections) {
		const item = { ...section, children: [] };
		while (stack.length) {
			const parent = stack.at(-1);
			if (parent.id === item.workbench) break;
			if (parent.depth < item.depth && (!parent.workbench || parent.workbench === item.workbench))
				break;
			stack.pop();
		}
		(stack.at(-1)?.children ?? roots).push(item);
		stack.push(item);
	}
	return roots;
}
