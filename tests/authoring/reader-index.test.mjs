import assert from "node:assert/strict";
import test from "node:test";
import { readerOutline, nestSections } from "../../src/utils/readerStructure.mjs";

const chapter = (id) => ({ html: `<h2 id="${id}">${id}</h2>` });

test("short flat accounts without a closing section omit the index", () => {
	const photos = { group: { id: "view", title: "A photograph" } };
	assert.deepEqual(readerOutline([]), []);
	assert.deepEqual(readerOutline([chapter("one"), photos]), []);
	assert.deepEqual(readerOutline([chapter("one"), photos, chapter("two")]), []);
	assert.deepEqual(photos.group, { id: "view", title: "A photograph" });
	const flat = readerOutline([chapter("one"), photos, chapter("two"), chapter("three")]);
	assert.deepEqual(
		flat.map((c) => c.id),
		["one", "two", "three"],
	);
	assert.ok(flat.every((c) => !c.children.length));
});

test("a closing section keeps the full index on short, flat pages", () => {
	for (const ids of [["design-credits"], ["overview", "installations"]]) {
		const chapters = readerOutline(ids.map(chapter));
		assert.deepEqual(chapters.map((entry) => entry.id), ids);
		assert.ok(chapters.every((entry) => entry.children.length === 0));
	}
	assert.deepEqual(readerOutline([{ html: '<h2 id="overview">Installations</h2>' }]), []);
});

test("real subsection links retain rendered IDs, labels and depth even with no media", () => {
	const html = `<h2 class="title" id="first">A &amp; B</h2>
		<h3 id='part-1' data-other="value">1. <em>First</em> &#39;test&#39;<sup><a data-note="a" href="#note-a">↗</a></sup></h3>
		<details><summary>More</summary><h4 id="nested">Second</h4></details>
		<h3 id="part-2">Third</h3>
		<h3>Unlinked</h3>
		<!-- <h3 id="gone">Gone</h3> -->`;
	const [root] = readerOutline([{ html }]);
	assert.equal(root.text, "A & B");
	assert.deepEqual(
		root.children.map(({ id, text, depth }) => [id, text, depth]),
		[
			["part-1", "1. First 'test'", 3],
			["nested", "Second", 4],
			["part-2", "Third", 3],
		],
	);
	const tree = nestSections(root.children);
	assert.deepEqual(
		tree.map((s) => s.id),
		["part-1", "part-2"],
	);
	assert.deepEqual(
		tree[0].children.map((s) => s.id),
		["nested"],
	);
	assert.equal(root.children.length, 3);
});

test("investigations keep their anchors and gallery hierarchy without listing internal figures twice", () => {
	const gallery = { group: { id: "view", title: "View" } };
	const bench = {
		id: "workbench-test",
		title: "Inspection",
		pieces: [{ html: '<h4 id="in-bench">Test result</h4>' }, gallery],
	};
	const figure = { group: { id: "product", title: "Product" } };
	const [chapterOne] = readerOutline([chapter("product"), { workbench: bench }, figure]);
	assert.deepEqual(
		chapterOne.children.map((s) => [s.id, s.depth, s.workbench]),
		[
			["workbench-test", 3, "workbench-test"],
			["in-bench", 4, "workbench-test"],
			["media-product", 3, ""],
		],
	);
	assert.equal(gallery.group.headingDepth, 5);
	assert.equal(figure.group.headingDepth, 3);
	assert.equal(nestSections(chapterOne.children)[0].children[0].id, "in-bench");
});

test("an ambiguous anchor cannot produce a misleading index", () => {
	assert.throws(() => readerOutline([chapter("same"), chapter("same")]), /duplicate.*same/i);
});
