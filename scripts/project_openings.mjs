import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { source, validateOpenings } from "../src/components/Homepage/openings.mjs";

const [action, reviewFile] = process.argv.slice(2);
const target = resolve("src/data/homepage/openings.json");
const root = process.env.CANON_ROOT;
if (!["--write", "--check", "--review"].includes(action))
	throw Error("Expected --check, --write, or --review <private file>");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const live = validateOpenings(read(target));
if (!root && action !== "--check") throw Error("Set CANON_ROOT to a reviewed canon checkout.");
if (root) {
	const dir = join(root, "entities/projects");
	const published = {},
		proposed = {};
	for (const id of readdirSync(dir).sort()) {
		const file = join(dir, id, "_homepage.json");
		if (!existsSync(file)) continue;
		if (
			!existsSync(join(dir, id, id + ".md")) ||
			!existsSync(join("src/content/projects", id, "index.mdx"))
		)
			throw Error("Missing project " + id);
		const { status, version: _version, ...entry } = source.parse(read(file));
		const group = status === "proposed" ? proposed : published;
		group[id] = entry;
	}
	validateOpenings(published);
	validateOpenings(proposed);
	const write = (file, obj) => writeFileSync(file, JSON.stringify(obj, null, "\t") + "\n");
	if (action === "--write") {
		const removed = Object.keys(live).filter((id) => !Object.hasOwn(published, id));
		if (removed.length)
			throw Error("Previously released openings missing from canon: " + removed.join(", "));
		write(target, published);
	} else if (!isDeepStrictEqual(published, live))
		throw Error("Released openings differ from canon.");
	if (action === "--review") {
		if (
			!reviewFile ||
			resolve(reviewFile)
				.toLowerCase()
				.startsWith(process.cwd().toLowerCase() + sep)
		)
			throw Error("Provide a private output path outside the site.");
		write(reviewFile, proposed);
		console.log(Object.keys(proposed).length, "private proposals");
	}
	console.log(Object.keys(published).length, "release-eligible openings");
} else console.log(Object.keys(live).length, "validated published openings (site only)");
