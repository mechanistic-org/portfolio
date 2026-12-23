import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const digest = (value) => createHash("sha256").update(value).digest("hex");
const bulletList = (items) => items.map((text) => "- " + text).join("\n");

// Pin the selected 22 December Markdown exactly without adding another copy of the résumé.
export function assertR8(resume) {
	const { basics, work, skills, education } = resume;
	assert.equal(basics.label, "Staff Mechanical Engineer | Product Architecture");
	assert.match(
		basics.summary,
		/^I lead mechanical design from the first layout through production\./,
	);
	assert.equal(work[0].position, "Principal");
	assert.equal(work[1].position, "Staff Mechanical Engineer");
	assert.deepEqual(
		work.map((role) => role.highlights.length),
		[3, 4, 2, 5, 5, 6, 7, 0],
	);
	assert.equal(work[7].name, "Earlier engineering and repair work");
	assert.equal(work[7].summary.split("\n\n").length, 5);
	assert.deepEqual(
		skills.map(({ name }) => name),
		["engineering", "manufacturing", "tools"],
	);
	assert.equal(education.length, 1);

	const withoutProtocol = (url) => url.replace(/^https:\/\//, "");
	const profile = (network) =>
		withoutProtocol(basics.profiles.find((p) => p.network === network).url);
	const lines = [
		"# " + basics.name,
		basics.label,
		"",
		[basics.location.address, basics.email, basics.phone].join(" | "),
		[withoutProtocol(basics.url), profile("linkedin"), profile("github")].join(" | "),
		"",
		"## Profile",
		"",
		basics.summary,
		"",
		"## Experience",
	];
	for (const role of work) {
		const dates = role.startDate + " - " + (role.endDate ?? "Present");
		lines.push("", "### " + role.name, role.position ? role.position + " | " + dates : dates);
		if (role.summary) lines.push("", role.summary);
		if (role.highlights.length) lines.push("", bulletList(role.highlights));
	}
	lines.push("", "## Core competencies");
	const headings = ["Engineering", "Manufacturing", "Tools & systems"];
	skills.forEach(({ keywords }, i) =>
		lines.push("", "### " + headings[i], "", bulletList(keywords)),
	);
	lines.push("", "## Education", "", education[0].institution + " | " + education[0].studyType, "");
	assert.equal(
		digest(lines.join("\n")),
		"738b49efa3e9ea56248a9d38a3ce3c42193fec9f5ee7b84ef0a35d3f8cdb3410",
		"Resume differs from the selected December 22 R8 copy",
	);
}
