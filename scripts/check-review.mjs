// Read-only qualification of one superseded static preview. Never execute a recipe.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

function plain(file) {
	if (!path.isAbsolute(file) || path.relative(path.resolve(file), fs.realpathSync.native(file)) !== "")
		throw Error("Expected an absolute, unlinked path");
	return file;
}

async function hash(file) {
	if (!fs.lstatSync(file).isFile()) throw Error("Expected a regular file");
	const digest = createHash("sha256");
	for await (const chunk of fs.createReadStream(file)) digest.update(chunk);
	return digest.digest("hex");
}

async function inventory(root) {
	const files = [];
	async function visit(relative) {
		const dir = plain(path.join(root, relative));
		for (const name of fs.readdirSync(dir).sort()) {
			const key = path.join(relative, name);
			const file = path.join(root, key);
			const info = fs.lstatSync(file);
			if (info.isDirectory()) await visit(key);
			else if (info.isFile() && info.nlink === 1) files.push([key, await hash(file)]);
			else throw Error("Unexpected link or special file");
		}
	}
	await visit("");
	return files;
}

function contains(dir, file) {
	const rel = path.relative(dir, file);
	return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + path.sep);
}

async function check(plan, copy) {
	const { recipe, resources, repositories = [] } = JSON.parse(fs.readFileSync(plain(plan), "utf8"));
	const { revision, toolchain, route, restart, comparisons, rollback } = recipe;
	if (
		![revision, toolchain, route, restart].every((value) => typeof value === "string" && value.trim()) ||
		!/^[a-f0-9]{40}$/.test(revision) || !/^\/(?:[\w-]+\/)*$/.test(route) ||
		![comparisons, rollback, resources, repositories].every(Array.isArray)
	) throw Error("Incomplete review recipe");
	if (recipe.rebuild.exitCode !== 0) throw Error("Missing or failed rebuild");
	const rebuilt = plain(recipe.rebuild.path);
	plain(copy);
	if (contains(copy, rebuilt) || contains(rebuilt, copy)) throw Error("Expected an independent rebuild");

	// The private assignment owns the references. No second inventory of active work.
	const inputs = Object.entries(recipe.inputs);
	if (!inputs.length) throw Error("Missing inputs");
	for (const [file, expected] of inputs) {
		if (await hash(plain(file)) !== expected) throw Error("Changed input");
	}
	const keep = [plan, recipe.current, ...comparisons, ...rollback, ...Object.keys(recipe.inputs)];
	for (const resource of [...resources, ...repositories.filter((repo) => repo.action !== "retire")]) {
		if (resource.action === "gone" && (!resource.path || !fs.existsSync(resource.path))) continue;
		if (resource.action !== "hold" || (!resource.path && !resource.pid)) throw Error("Missing resource disposition");
		if (resource.path) keep.push(resource.path);
		keep.push(...(resource.dependencies ?? []));
	}
	for (const ref of keep) {
		if (contains(copy, ref) || contains(ref, copy)) throw Error("Still referenced");
		plain(ref);
	}

	const original = await inventory(copy);
	if (!original.some(([name]) => name === path.join(route.slice(1), "index.html")))
		throw Error("Missing review route");
	if (JSON.stringify(original) !== JSON.stringify(await inventory(rebuilt)))
		throw Error("Output mismatch");
	console.log("Verified", original.length, "files. No files removed.");
}

try {
	await check(...process.argv.slice(2));
} catch (error) {
	console.error("Keep preview.", error.message);
	process.exitCode = 1;
}
