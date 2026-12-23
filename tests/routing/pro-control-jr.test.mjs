import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
	hasCareerListing,
	hasProjectListing,
	isDirectoryRecord,
	isWithdrawnProject,
} from "../../src/utils/projectListings.mjs";

const source = (path) => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const destination = "/projects/d-command/#inside-the-eight-fader-main-unit";

test("both Pro Control Jr addresses point temporarily to the D-Command explanation", () => {
	const rules = source("public/_redirects")
		.split(/\r?\n/)
		.filter((line) => line.startsWith("/projects/pro-control-jr"))
		.map((line) => line.trim().split(/\s+/));
	assert.deepEqual(rules, [
		["/projects/pro-control-jr", destination, "302"],
		["/projects/pro-control-jr/", destination, "302"],
	]);
	const article = source("src/content/projects/d-command/index.mdx");
	assert.match(article, /We called it Pro Control Jr, or PC Jr for short\. We also called it Danko\./);
});

test("Pro Control Jr has one active account in D-Command", () => {
	const { projects } = JSON.parse(source("src/data/careerChronology.json"));
	for (const id of ["pro-control-jr", "d-command"]) {
		const active = id === "d-command";
		assert.equal(isWithdrawnProject(id), !active);
		assert.equal(hasProjectListing(id), active);
		assert.equal(hasCareerListing(id), active);
		assert.equal(isDirectoryRecord(id), active);
		assert.equal(Object.hasOwn(projects, id), active);
	}
});
