import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import sharp from "sharp";
import { validateOpenings } from "../src/components/Homepage/openings.mjs";

// An explicit offline asset task. The build uses the index and never downloads
// from the CDN, writes to R2 or requires access to an author's working files.
const [mirror, staging, supplement] = process.argv.slice(2);
if (!mirror || !staging) throw Error("Expected <local asset mirror> <private staging directory>");
const projects = "src/content/projects";
const data = "src/data/homepage";
const openings = validateOpenings(JSON.parse(readFileSync(join(data, "openings.json"), "utf8")));
const thumbnails = {};
const dir = join(staging, "homepage/thumbs");
mkdirSync(dir, { recursive: true });
let original = 0,
	resized = 0;
for (const item of readdirSync(projects, { withFileTypes: true })) {
	if (!item.isDirectory()) continue;
	const id = item.name;
	const project = matter(readFileSync(join(projects, id, "index.mdx"), "utf8")).data;
	if (project.tier !== "deep_dive" || project.draft) continue;
	const choice = openings[id]?.hero;
	const hero = !choice || choice === "project" ? project.heroImage : choice;
	if (!hero) continue;
	const relative = hero.replace(/^https:\/\/assets\.eriknorris\.com\/|^\/assets\/(?:r2\/)?/, "");
	if (
		relative === hero ||
		/[\\:]/.test(relative) ||
		relative.split("/").some((x) => !x || x === ".." || x === ".")
	)
		throw Error("Unexpected asset path for " + id);
	const file = join(mirror, relative);
	const buffer = readFileSync(supplement && !existsSync(file) ? join(supplement, relative) : file);
	const bytes = await sharp(buffer)
		.rotate()
		.resize({ width: 400, height: 320, fit: "inside", withoutEnlargement: true })
		.webp({ quality: 84 })
		.toBuffer();
	const name = id + "-" + createHash("sha256").update(bytes).digest("hex").slice(0, 16) + ".webp";
	writeFileSync(join(dir, name), bytes);
	thumbnails[id] = { hero, src: "/assets/homepage/thumbs/" + name };
	original += buffer.length;
	resized += bytes.length;
}
writeFileSync(join(data, "thumbnails.json"), JSON.stringify(thumbnails, null, "\t") + "\n");
console.log({ count: Object.keys(thumbnails).length, original, resized });
