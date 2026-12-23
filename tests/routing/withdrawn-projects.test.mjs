import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
	hasCareerListing,
	hasProjectListing,
	isDirectoryRecord,
	isWithdrawnProject,
} from "../../src/utils/projectListings.mjs";
import { relatedAccounts, titleOnly } from "../../src/utils/titleOnly.mjs";

const { projects } = JSON.parse(
	readFileSync(new URL("../../src/data/careerChronology.json", import.meta.url), "utf8"),
);
const redirects = readFileSync(new URL("../../public/_redirects", import.meta.url), "utf8")
	.split(/\r?\n/)
	.map((line) => line.trim().split(/\s+/)[0]);

test("Sunny and the old Pluto entries follow Node's withdrawal without redirects", () => {
	for (const id of ["node", "acer-subwoofer", "webtv-pluto", "webtv-titan"]) {
		assert.equal(isWithdrawnProject(id), true, id);
		assert.equal(hasProjectListing(id), false, id);
		assert.equal(hasCareerListing(id), false, id);
		assert.equal(isDirectoryRecord(id), false, id);
		assert.equal(Object.hasOwn(projects, id), false, id);
		assert.equal(Object.hasOwn(relatedAccounts, id), false, id);
		assert.equal(titleOnly(id), undefined, id);
		assert.equal(redirects.some((path) => path.split("/")[2] === id), false, id);
	}
});

test("the full Pluto account and unrelated Acer and WebTV projects remain available", () => {
	for (const id of ["media-nodes", "acer-aspire", "webtv-elmer", "webtv-galaxy"]) {
		assert.equal(isWithdrawnProject(id), false, id);
		assert.equal(hasProjectListing(id), true, id);
		assert.equal(hasCareerListing(id), true, id);
		assert.equal(Object.hasOwn(projects, id), true, id);
		assert.equal(titleOnly(id), undefined, id);
	}
	assert.equal(hasProjectListing("webtv-mercury"), true);
	assert.equal(hasCareerListing("webtv-mercury"), false);
	assert.ok(relatedAccounts["webtv-mercury"].href.startsWith("/projects/webtv-elmer/#"));
});
