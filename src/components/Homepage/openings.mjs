import { readFileSync } from "node:fs";
import { z } from "astro/zod";

// A homepage invitation has a different job from a résumé or article synopsis.
// The projection has no place for source notes, file paths or review metadata.
const text = z
	.string()
	.trim()
	.min(1)
	.regex(/^[^<>\r\n]+$/);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const image = z
	.string()
	.regex(/^\/assets\/[a-z0-9_-]+\/(?:[\w-]+\/)*[\w-]+\.(?:webp|png|jpe?g|svg)$/i);
const panel = z.strictObject({ src: image, caption: text });
const opening = z.strictObject({
	hero: z.union([z.literal("project"), image]),
	label: text.optional(),
	fit: z.enum(["product", "photo", "document"]).optional(),
	question: text,
	summary: text,
	action: text,
	anchor: slug,
	figure: z.strictObject({ alt: text, panels: z.array(panel).min(1).max(2) }).optional(),
});
export const source = opening.extend({
	version: z.literal(1),
	status: z.enum(["published", "approved", "proposed"]),
});

// Six custom figures use authored SVG. Further records can supply one or two
// captioned stills without adding a component or shipping markup from canon.
const custom = new Set([
	"avegant-glyph",
	"c24",
	"makeline",
	"dispensers",
	"portion-cup",
	"backsplash",
]);
export function validateOpenings(data) {
	const result = z.record(slug, opening).parse(data);
	for (const [id, entry] of Object.entries(result)) {
		if (entry.figure && custom.has(id)) throw new Error("Duplicate authored preview for " + id);
		if (!entry.figure && !custom.has(id)) throw new Error("Missing evidence preview for " + id);
		for (const src of [entry.hero, ...(entry.figure?.panels.map((panel) => panel.src) ?? [])]) {
			if (src !== "project" && !src.startsWith("/assets/" + id + "/"))
				throw new Error("Image is outside the project: " + id);
		}
	}
	return result;
}

export function readOpenings(released, env = process.env) {
	const review = env.HOMEPAGE_REVIEW_FILE;
	if (!review) return validateOpenings(released);
	if (env.CF_PAGES || env.CI) throw new Error("Private gallery reviews require a local build.");
	const entries = validateOpenings(JSON.parse(readFileSync(review, "utf8")));
	for (const id of Object.keys(entries)) {
		if (Object.hasOwn(released, id))
			throw new Error("Review cannot replace a released opening: " + id);
	}
	return { ...validateOpenings(released), ...entries };
}

// A note can carry an image without a full gallery opening.
const note = z.strictObject({
	src: image,
	fit: z.enum(["photo", "product", "drawing"]),
	alt: text,
});

function validateNoteImages(data) {
	const entries = z.record(slug, note).parse(data);
	for (const [id, entry] of Object.entries(entries)) {
		if (!entry.src.startsWith("/assets/" + id + "/"))
			throw new Error("Image is outside the project: " + id);
	}
	return entries;
}

export function readNoteImages(released, env = process.env) {
	const entries = validateNoteImages(released);
	const file = env.HOMEPAGE_NOTE_REVIEW_FILE;
	if (!file) return entries;
	if (env.CF_PAGES || env.CI) throw new Error("Private note images require a local build.");
	const review = validateNoteImages(JSON.parse(readFileSync(file, "utf8")));
	for (const id of Object.keys(review)) {
		if (Object.hasOwn(entries, id))
			throw new Error("Review cannot replace a released note image: " + id);
	}
	return { ...entries, ...review };
}
