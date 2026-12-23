import { parseFragment } from "parse5";

const meaningful = (node) => node.nodeName !== "#text" || node.value.trim();
const inline = new Set(["a", "em", "strong", "i", "b", "sup", "sub", "code", "span"]);
const isProse = (node) =>
	node.nodeName === "#text" || (inline.has(node.tagName) && node.childNodes.every(isProse));

/**
 * Reuse the complete unheaded introduction of a rendered account. Never select
 * an excerpt from a section, a gallery, a description or a private draft.
 * Keep the original inline HTML, including links, and all subsequent pieces.
 */
export function projectLead(page) {
	const heading = page.headings?.[0];
	const [first, ...rest] = page.pieces;
	if (page.public !== true || page.frontmatter?.synopsis || heading?.depth !== 2 || !first?.html)
		return null;

	const { html } = first;
	const nodes = parseFragment(html, { sourceCodeLocationInfo: true }).childNodes.filter(meaningful);
	const index = nodes.findIndex((node) => node.tagName === "h2");
	// The adapter can insert a figure between the complete introduction and H2.
	const figure = index < 0 && rest[0]?.group;
	const section = figure
		? parseFragment(rest[1]?.html ?? "").childNodes.find(meaningful)
		: nodes[index];
	if (
		section?.tagName !== "h2" ||
		!section.attrs.some((a) => a.name === "id" && a.value === heading.slug)
	)
		return null;
	const paragraphs = figure ? nodes : nodes.slice(0, index);
	if (
		!paragraphs.length ||
		paragraphs.some(
			(node) =>
				node.tagName !== "p" ||
				node.attrs.length ||
				!node.sourceCodeLocation?.endTag ||
				!node.childNodes.some(meaningful) ||
				!node.childNodes.every(isProse),
		)
	)
		return null;

	const blocks = paragraphs.map(({ sourceCodeLocation: loc }) =>
		html.slice(loc.startTag.endOffset, loc.endTag.startOffset),
	);
	return {
		blocks,
		image: page.image,
		pieces: figure
			? rest
			: [{ ...first, html: html.slice(nodes[index].sourceCodeLocation.startOffset) }, ...rest],
	};
}
