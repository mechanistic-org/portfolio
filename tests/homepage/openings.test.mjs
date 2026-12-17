import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { readOpenings, source, validateOpenings } from "../../src/components/Homepage/openings.mjs";

const published = JSON.parse(readFileSync("src/data/homepage/openings.json", "utf8"));
const example = {
	hero: "project",
	question: "What moved?",
	summary: "I checked the mounting holes.",
	action: "See the drawing",
	anchor: "mounting-holes",
	figure: { alt: "Mounting detail", panels: [{ src: "/assets/demo/a.webp", caption: "Detail" }] },
};
test("The released index is the complete default, even with proposals on disk", () => {
	assert.deepEqual(readOpenings(published, {}), published);
	assert.ok(Object.keys(published).length >= 6);
	assert.equal(source.parse({ ...example, status: "proposed", version: 1 }).status, "proposed");
	assert.throws(() => source.parse({ ...example, status: "ready", version: 1 }));
	assert.throws(() =>
		source.parse({ ...example, status: "proposed", version: 1, internal: "comments" }),
	);
});
test("Each figure and destination belongs to its project", () => {
	assert.deepEqual(validateOpenings({ demo: example }), { demo: example });
	for (const patch of [
		{ question: " " },
		{ summary: "<strong>html</strong>" },
		{ anchor: "//elsewhere" },
		{ hero: "/assets/other/image.webp" },
		{ figure: undefined },
		{ figure: { alt: "A", panels: [] } },
		{ figure: { alt: "A", panels: [{ src: "/assets/demo/../draft.png", caption: "No" }] } },
	])
		assert.throws(() => validateOpenings({ demo: { ...example, ...patch } }));
});
test("A review is additive and restricted to a local build", () => {
	const dir = mkdtempSync(path.join(tmpdir(), "gallery-review-"));
	try {
		const file = path.join(dir, "review.json");
		const env = { HOMEPAGE_REVIEW_FILE: file };
		writeFileSync(file, JSON.stringify({ demo: example }));
		assert.deepEqual(readOpenings(published, env), { ...published, demo: example });
		for (const key of ["CF_PAGES", "CI"])
			assert.throws(() => readOpenings(published, { ...env, [key]: "1" }), /local build/);
		writeFileSync(file, JSON.stringify(published));
		assert.throws(() => readOpenings(published, env), /cannot replace/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
test("Thumbnail entries have distinct content addresses", () => {
	const index = JSON.parse(readFileSync("src/data/homepage/thumbnails.json", "utf8"));
	const paths = new Set();
	for (const [id, photo] of Object.entries(index)) {
		assert.ok(photo.src.startsWith("/assets/homepage/thumbs/" + id + "-"));
		assert.match(photo.src, /-[a-f0-9]{16}\.webp$/);
		assert.ok(photo.hero);
		paths.add(photo.src);
	}
	assert.equal(paths.size, Object.keys(index).length);
	assert.ok(index["kserver-1500"]);
});
