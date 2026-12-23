import assert from "node:assert/strict";
import test from "node:test";
import { projectLead } from "../../src/utils/projectLead.mjs";

const intro = [
	'See <a href="/projects/related/">the assembly</a> &amp; its limits.',
	"I tested it.",
];
const leadHtml = intro.map((text) => `<p>${text}</p>`).join("\n");
const account = '<h2 id="first">First test</h2>\n<p>Result.</p>';
const figure = { group: { id: "photo", items: [{ src: "/hero.jpg" }] } };
const page = (pieces) => ({
	public: true,
	frontmatter: {},
	image: "/hero.jpg",
	headings: [{ depth: 2, slug: "first" }],
	pieces,
});

test("moves the whole unheaded lead, keeping links, evidence, heading and body exactly once", () => {
	const source = page([{ html: `${leadHtml}\n${account}` }, figure]);
	const before = structuredClone(source);
	const lead = projectLead(source);
	assert.deepEqual(source, before);
	assert.deepEqual(lead.blocks, intro);
	assert.equal(lead.image, source.image);
	assert.deepEqual(lead.pieces, [{ html: account }, figure]);
	assert.equal(lead.pieces[1], figure);
});

test("keeps the selected hero and preserves its adjacent captioned figure", () => {
	const source = page([{ html: leadHtml }, figure, { html: account }]);
	const lead = projectLead(source);
	assert.deepEqual(lead.blocks, intro);
	assert.equal(lead.image, source.image);
	assert.deepEqual(lead.pieces, source.pieces.slice(1));
	assert.equal(lead.pieces[0], figure);
	assert.equal(projectLead({ ...source, image: "/other.jpg" }).image, "/other.jpg");
	assert.equal(projectLead({ ...source, image: undefined }).image, undefined);
});

test("does not select a section, a partial lead, an identity anchor or interactive material", () => {
	for (const prefix of [
		"",
		"<p> </p>",
		'<p id="intro">Linked paragraph.</p>',
		"<p data-project-body-title>Alias</p>",
		"<p><button>Press</button></p>",
		"<p>Open paragraph",
		`${leadHtml}<figure>Caption</figure>`,
		`${leadHtml}<details><summary>Further work</summary></details>`,
	]) {
		assert.equal(projectLead(page([{ html: prefix + account }])), null, prefix);
	}
	assert.equal(projectLead(page([{ html: leadHtml }, figure, { html: leadHtml + account }])), null);
	assert.equal(projectLead(page([{ html: leadHtml + account.replace("first", "other") }])), null);
});

test("never replaces a synopsis, selects from metadata, or moves a draft", () => {
	const source = page([{ html: leadHtml + account }]);
	assert.equal(projectLead({ ...source, public: false }), null);
	assert.equal(projectLead({ ...source, frontmatter: { synopsis: {} } }), null);
	assert.equal(projectLead({ ...source, pieces: [], description: "Search only" }), null);
	assert.equal(projectLead({ ...source, image: undefined }).image, undefined);
});
