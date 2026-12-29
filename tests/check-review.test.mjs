import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

function review(t) {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "review-"));
	t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
	const file = path.join(dir, "assignment.json");
	const current = path.join(dir, "current.css");
	const old = path.join(dir, "old");
	const restored = path.join(dir, "restore");
	fs.writeFileSync(current, "abc");
	for (const copy of [old, restored]) {
		fs.mkdirSync(path.join(copy, "example"), { recursive: true });
		fs.writeFileSync(path.join(copy, "example", "index.html"), "<h1>Review</h1>");
		fs.writeFileSync(path.join(copy, "style.css"), "abc");
	}
	const recipe = {
		revision: "a".repeat(40), toolchain: "Node 24, npm 11", route: "/example/",
		restart: "npm run dev", current, comparisons: [], rollback: [],
		inputs: { [current]: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" },
		rebuild: { path: restored, exitCode: 0 },
	};
	const resources = [];
	function check(repositories = []) {
		fs.writeFileSync(file, JSON.stringify({ recipe, resources, repositories }));
		return spawnSync(process.execPath, ["scripts/check-review.mjs", file, old], { encoding: "utf8" });
	}
	return { recipe, resources, check, old, restored, current };
}

test("an independently reproduced review passes without removing either copy", (t) => {
	const { check, old, restored } = review(t);
	const result = check();
	assert.equal(result.status, 0, result.stderr);
	for (const dir of [old, restored]) assert.ok(fs.existsSync(path.join(dir, "example/index.html")));
});

test("a failed rebuild cannot reuse stale identical files or a partial result", (t) => {
	const { recipe, check, restored } = review(t);
	recipe.rebuild.exitCode = 1;
	assert.match(check().stderr, /failed rebuild/);
	recipe.rebuild.exitCode = 0;
	fs.writeFileSync(path.join(restored, "style.css"), "def");
	assert.match(check().stderr, /Output mismatch/);
	fs.unlinkSync(path.join(restored, "style.css"));
	assert.match(check().stderr, /Output mismatch/);
});

test("a missing or changed private input blocks retirement even with matching output", (t) => {
	const { recipe, current, old, check } = review(t);
	fs.writeFileSync(current, "def");
	assert.match(check().stderr, /Changed input/);
	fs.unlinkSync(current);
	assert.notEqual(check().status, 0);
	recipe.inputs = {};
	assert.notEqual(check().status, 0);
	assert.ok(fs.existsSync(old));
});

test("current, comparison, rollback and held dependencies must move before the copy can go", (t) => {
	const { recipe, resources, check, old, current } = review(t);
	const nested = path.join(old, "style.css");
	for (const key of ["current", "comparisons", "rollback"]) {
		const prior = recipe[key];
		recipe[key] = key === "current" ? old : [nested];
		assert.match(check().stderr, /Still referenced/);
		recipe[key] = prior;
	}
	resources.push({ kind: "build", action: "hold", path: current, dependencies: [nested] });
	assert.match(check().stderr, /Still referenced/);
	resources[0].dependencies = [current];
	assert.equal(check().status, 0);
	delete recipe.rollback;
	assert.notEqual(check().status, 0);
});

test("a reused folder, linked copy or aliased dependency is not independent", (t) => {
	const { recipe, check, old, restored } = review(t);
	recipe.rebuild.path = old;
	assert.notEqual(check().status, 0);
	const link = old + "-link";
	fs.symlinkSync(old, link, "junction");
	recipe.rebuild.path = link;
	assert.notEqual(check().status, 0);
	recipe.rebuild.path = restored;
	recipe.comparisons = [path.join(link, "style.css")];
	assert.notEqual(check().status, 0);
	recipe.comparisons = [];
	fs.unlinkSync(path.join(restored, "style.css"));
	fs.linkSync(path.join(old, "style.css"), path.join(restored, "style.css"));
	assert.notEqual(check().status, 0);
});

test("empty or incomplete recovery records cannot qualify unrelated identical trees", (t) => {
	const { recipe, check } = review(t);
	for (const key of ["revision", "toolchain", "route", "restart"]) {
		const saved = recipe[key];
		delete recipe[key];
		assert.notEqual(check().status, 0);
		recipe[key] = saved;
	}
	recipe.route = "/another-page/";
	assert.notEqual(check().status, 0);
	recipe.route = "/../example/";
	assert.notEqual(check().status, 0);
});

test("the existing assignment's held checkout and any live dependency also protect the copy", (t) => {
	const { resources, check, old, current } = review(t);
	const repositories = [];
	repositories.push({ action: "hold", path: current, dependencies: [old] });
	assert.match(check(repositories).stderr, /Still referenced/);
	repositories.length = 0;
	resources.push({ action: "gone", path: old });
	assert.notEqual(check().status, 0);
});
