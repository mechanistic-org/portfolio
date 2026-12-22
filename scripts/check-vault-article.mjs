// Run after the static build with node scripts/check-vault-article.mjs.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const read = (file) => readFileSync(join(dist, file), "utf8");
const oldId = "320-slot-optical-carousel";
const retired = "/projects/" + oldId;
const slug = "/articles/320-slot-carousel/";
const products = new Map([
	["m700", "transfer"],
	["dv700", "check"],
]);
const base = "https://eriknorris.com";
const pages = new Map();
const source = read("../src/features/vault-carousel/story.html").replaceAll("\r\n", "\n");
const media = (markup) =>
	new Set([...markup.matchAll(/(?:src|poster|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));
const assets = media(source);
assert.equal(assets.size, 29, "Unexpected number of article assets");
assert.equal([...assets].filter((url) => url.startsWith("/assets/vault-carousel/")).length, 27);
if (process.env.CANON_ROOT) {
	const record = join(process.env.CANON_ROOT, "entities/projects", oldId, "_vault_article.html");
	assert(
		readFileSync(record, "utf8").replaceAll("\r\n", "\n") === source,
		"Article differs from canon",
	);
}

function* elements(node) {
	if (node.tagName) yield node;
	for (const child of node.childNodes ?? []) yield* elements(child);
	if (node.content) yield* elements(node.content);
}

function* files(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) yield* files(path);
		else if (entry.name.endsWith(".html")) yield path;
	}
}

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;
assert(!existsSync(join(dist, retired)), "Retired route was emitted");
assert(!read("_redirects").includes(oldId), "Unwanted redirect");
const work = JSON.parse(read("api/projects.json"));
const projects = new Set(work.projects.map((record) => record.id));
assert(!projects.has(oldId) && !projects.has("320-slot-carousel"));
assert.equal(work.meta.project_count, projects.size);
const xml = readdirSync(dist)
	.filter((f) => /^sitemap-\d+\.xml$/.test(f))
	.map(read)
	.join("");
assert.equal(xml.split(base + slug + "</loc>").length - 1, 1, "Expected one article");
assert(!xml.includes(retired));
for (const path of [
	"assembly/index.html",
	"api/debug/assembly.json",
	"api/projects.json",
	"projects/index.html",
	"about/index.html",
	"index.html",
]) {
	assert(!read(path).includes(oldId), "Retired project still in " + path);
}
let linksChecked = 0;
for (const path of files(dist)) {
	const file = relative(dist, path).replaceAll("\\", "/");
	const route = "/" + file.replace(/index\.html$/, "");
	const html = read(file);
	const links = [];
	const ids = new Set();
	const tags = [];
	let canonical;
	for (const node of elements(parse(html))) {
		const id = attr(node, "id");
		if (id) {
			if (route === slug) assert(!ids.has(id), "Duplicate article id " + id);
			ids.add(id);
		}
		tags.push(node.tagName);
		const href = attr(node, "href");
		if (!href) continue;
		const url = new URL(href, base + route);
		if (url.origin !== base) continue;
		linksChecked++;
		assert(![retired, retired + "/"].includes(url.pathname), "Obsolete link on " + route);
		if (attr(node, "rel") === "canonical") canonical = url.pathname;
		if (node.tagName === "a") links.push(url.pathname + url.hash);
	}
	pages.set(route, { canonical, links, ids, tags });
}
const article = pages.get(slug);
assert.equal(article.canonical, slug);
assert.equal(article.tags.filter((tag) => tag === "video").length, 4);
for (const name of [
	"slot",
	"maps",
	"blade",
	"march",
	"widths",
	"clearance",
	"second",
	"check",
	"people",
]) {
	assert(article.ids.has(name), "Missing engineering figure or section " + name);
}
const copy = read("articles/320-slot-carousel/index.html");
const body = copy.match(/<article\b[^>]*data-shared-article="m700 dv700"[\s\S]*?<\/article>/g);
assert.equal(body?.length, 1, "Expected exactly one shared article");
assert.deepEqual(media(body[0]), assets, "Built article media differs from the reviewed markup");
assert.equal((body[0].match(/<img\b/g) ?? []).length, 20);
assert.equal((body[0].match(/poster="/g) ?? []).length, 4);
for (const [key, count] of Object.entries({
	"width-choice": 5,
	"cut-case": 4,
	version: 3,
	flip: 2,
	steel: 2,
	turn: 2,
})) {
	const controls = [...body[0].matchAll(/<button\b[^>]*>/g)].filter((m) =>
		m[0].includes("data-" + key + "="),
	);
	assert.equal(controls.length, count, "Missing controls for " + key);
}
assert(
	!/localhost|file:\/\/|[a-z]:\\|data-raw=|data-crop=|<script\b/i.test(body[0]),
	"Unexpected private or executable content",
);

assert(!existsSync(join(dist, "articles/320-slot-carousel/measurements.json")));
for (const link of article.links.filter((l) => l.startsWith(slug + "#")))
	assert(article.ids.has(link.split("#")[1]), "Dead article link " + link);
for (const [id, target] of products) {
	const path = "/projects/" + id + "/";
	const product = pages.get(path);
	assert(projects.has(id) && pages.get("/projects/").links.includes(path));
	assert(product.links.includes(slug) && product.links.includes(slug + "#" + target));
	assert(article.ids.has(target) && product.ids.has("shared-mechanism"));
	assert(article.links.includes(path + "#shared-mechanism"));
	const page = read("projects/" + id + "/index.html");
	const card = page.match(/<aside\b[^>]*id="shared-mechanism"[\s\S]*?<\/aside>/g);
	assert.equal(card?.length, 1, "Expected one article card on " + id);
	const images = media(card[0]);
	assert.equal(images.size, 1);
	assert(assets.has([...images][0]), "Parent card does not reuse an article asset");
	assert(
		product.links.filter((link) => link === slug).length >= 2,
		"Missing opening link on " + id,
	);
}
const fallback = pages.get("/404.html");
assert(fallback.links.includes("/") && fallback.links.includes("/projects/"));
console.log(
	JSON.stringify({
		projects: projects.size,
		pages: pages.size,
		linksChecked,
		assets: assets.size,
		article: slug,
		retired,
	}),
);
