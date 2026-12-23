import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { archivePresentation, compareArchive } from "../../src/utils/archivePresentation.ts";
import path from "node:path";
import {
	assertNoPageProblems,
	BASE_URL,
	runBrowserContract,
	VIEWPORTS,
} from "./browser_contract_harness.mjs";

// All projects (/projects/): every portfolio project once, as a plain link, in
// role chapters newest first, with search, project types and a career map on top.
const cacheDirectory = path.join(process.cwd(), "node_modules/.cache/archive-contract");
await mkdir(cacheDirectory, { recursive: true });
const fixture = (id, data) => archivePresentation({ id, data: { title: id, ...data } });
const glyph = fixture("avegant-glyph", { industry: "consumer_electronics" });
assert.equal(glyph.period, "2015–2016");
assert.equal(glyph.basis, "documented-work");
assert.equal(glyph.status, "Status not recorded");
assert.equal(glyph.industry, "Consumer Electronics");
assert.equal(fixture("utc-fixture", { date: "2016-01-01T00:00:00Z" }).period, "2016");
assert.equal(fixture("unknown-fixture", { date: "bad-date" }).period, "Date unresolved");
assert.equal(fixture("status-fixture", { production: "prototype" }).status, "Prototype (Build)");
const samples = [
	fixture("unresolved", {}),
	fixture("zulu", { date: "2015-01-01" }),
	fixture("alpha", { date: "2015-01-01" }),
	fixture("later", { date: "2016-01-01" }),
].map((p) => p.sort);
assert.deepEqual(
	[...samples].sort((a, b) => compareArchive(a, b, "year", "ascending")).map((p) => p.slug),
	["alpha", "zulu", "later", "unresolved"],
);
assert.deepEqual(
	[...samples].sort((a, b) => compareArchive(a, b, "year", "descending")).map((p) => p.slug),
	["later", "alpha", "zulu", "unresolved"],
);

const [desktop, tablet, mobile] = VIEWPORTS;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const motion = [{ name: "prefers-reduced-motion", value: "reduce" }];

async function open(page, search = "", viewport = desktop) {
	await page.goto("about:blank");
	await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
	await page.mouse.move(2, 2);
	await page.emulateMediaFeatures(motion);
	const response = await page.goto(BASE_URL + "/projects/" + search, {
		waitUntil: "domcontentloaded",
	});
	assert.equal(response.status(), 200);
	await page.waitForSelector("#catalogue[data-ready]", { timeout: 10000 });
	await page.evaluate(() => document.fonts.ready);
	await page.addStyleTag({ content: "html, body { scroll-behavior: auto !important }" });
}
async function state(page) {
	return page.evaluate(() => {
		const all = [...document.querySelectorAll("#catalogue .tile")];
		const shown = all.filter((li) => !li.hidden);
		return {
			total: all.length,
			shown: shown.map((li) => li.dataset.id),
			tiers: shown.map((li) => li.dataset.tier),
			chapters: [...document.querySelectorAll("#catalogue .chapter")]
				.filter((chapter) => !chapter.hidden)
				.map((chapter) => chapter.id),
			out: document.querySelectorAll("#catalogue .map-pips a.out").length,
			tally: document.querySelector("#catalogue .find .tally").textContent,
			spoken: document.getElementById("tally").textContent,
			empty: !document.querySelector("#catalogue .empty").hidden,
			pressed: Object.fromEntries(
				[...document.querySelectorAll("#catalogue .tier")].map((button) => [
					button.dataset.tier,
					button.getAttribute("aria-pressed"),
				]),
			),
			search: location.search,
			value: document.getElementById("find").value,
		};
	});
}
const address = (page, search) =>
	page.waitForFunction((search) => location.search === search, { timeout: 5000 }, search);

const specs = [
	[
		"A stationary pointer previews the square it entered during a company transition",
		async (page) => {
			await open(page);
			await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
			for (const company of ["digidesign", "mechanistic", "noon"]) {
				await page.click(`.companies button[data-company="${company}"]`);
				await address(page, "?company=" + company);
				await page.evaluate(() => document.activeViewTransition?.ready);
				await page.hover('[data-mark="c24"]');
				assert(
					await page.evaluate(() =>
						document.documentElement.classList.contains("catalogue-filtering"),
					),
					"The pointer must arrive before the animation finishes",
				);
				await page.waitForFunction(
					() =>
						!document.documentElement.classList.contains("catalogue-filtering") &&
						document.querySelector(".map-preview:not([hidden]) strong")?.textContent === "C|24",
					{ timeout: 3000 },
				);
			}
			await page.mouse.move(2, 2);
			await page.waitForSelector(".map-preview[hidden]", { timeout: 2000 });
			return "No second movement needed on either active or dimmed squares.";
		},
	],
	[
		"Logo filters keep their names, counts and reduced-motion Digidesign frame",
		async (page) => {
			await open(page);
			const logos = await page.$$eval(".companies button[title]", async (buttons) => {
				await Promise.all(
					buttons.flatMap((b) => [...b.querySelectorAll("img")].map((i) => i.decode())),
				);
				return buttons.map((b) => ({
					label: b.getAttribute("aria-label"),
					company: b.title,
					count: b.querySelector("small").textContent,
					logo: b.querySelector(".company-mark").offsetWidth,
					text: b.querySelector(".company-name").offsetWidth,
				}));
			});
			assert.equal(logos.length, 9);
			for (const mark of logos) {
				assert.ok(mark.label.startsWith(mark.company + ", " + mark.count + " project"));
				assert.ok(mark.logo > 0 && mark.text === 0);
			}
			const frames = '.companies [data-company="digidesign"] img';
			assert.deepEqual(
				await page.$$eval(frames, (imgs) => imgs.map((img) => getComputedStyle(img).opacity)),
				["1", "0", "0", "0", "0", "0"],
			);
			await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
			const colors = await page.$$eval(frames, (imgs) => {
				const animations = imgs.flatMap((img) => img.getAnimations());
				return imgs.map((_, index) => {
					for (const animation of animations) {
						animation.pause();
						animation.currentTime = 500 + index * 2000;
					}
					const active = imgs.findLast((img) => getComputedStyle(img).opacity === "1");
					return active.src.split("digi-").pop().split(".")[0];
				});
			});
			assert.deepEqual(colors, ["blue", "cyan", "green", "orange", "purple", "grey"]);
			const fallback = await page.$eval('.companies [data-company="noon"]', (button) => {
				button.querySelector("img").dispatchEvent(new Event("error"));
				return button.innerText;
			});
			assert.match(fallback, /NOON/);
			return "Nine named filters, the six-color cycle, and a readable missing-logo fallback.";
		},
	],
	[
		"Company filters use the credited employer, preserve the query and copy the exact selection",
		async (page) => {
			await open(page);
			const buttons = await page.$$eval(".companies button", (nodes) =>
				nodes
					.slice(1)
					.map((el) => [el.dataset.company, Number(el.querySelector("small").textContent)]),
			);
			const all = await state(page);
			assert.equal(
				buttons.reduce((count, [, n]) => count + n, 0),
				all.total,
			);
			const seen = [];
			for (const [key, n] of buttons) {
				await page.click(`.companies button[data-company="${key}"]`);
				await address(page, "?company=" + key);
				const result = await state(page);
				assert.equal(result.shown.length, n);
				assert.equal(result.out, all.total - n);
				seen.push(...result.shown);
				assert(
					await page.$$eval(
						".tile:not([hidden])",
						(tiles, k) =>
							tiles.every(
								(el) => el.dataset.company === k && el.closest(".chapter").dataset.employer === k,
							),
						key,
					),
				);
				assert(!result.shown.includes("weemote"));
				assert.equal(result.shown.includes("frantic-frames"), key === "erik_norris");
				if (key === "mechanistic") {
					assert.ok(result.chapters.length > 1);
					await page.screenshot({ path: path.join(cacheDirectory, "catalogue-mechanistic.png") });
				}
				if (key === "erik_norris") {
					const independent = await page.$eval('.tile[data-id="frantic-frames"]', (li) => {
						const section = li.closest(".chapter");
						return [
							section.querySelector("h2").textContent,
							section.querySelector(".chapter-years").textContent.trim(),
							Boolean(section.querySelector(".chapter-role")),
						];
					});
					assert.deepEqual(independent, ["Independent", "1992–1993", false]);
				}
			}
			assert.deepEqual(seen.sort(), all.shown.sort());
			await page.click('[data-company="digidesign"][aria-pressed]');
			await page.click('.tier[data-tier="note"]');
			await page.type("#find", "C24");
			await page.evaluate(() =>
				Object.defineProperty(navigator, "clipboard", {
					value: { writeText: async (url) => (window.copiedUrl = url) },
					configurable: true,
				}),
			);
			await page.click(".copy-link");
			const url = new URL(await page.evaluate(() => window.copiedUrl));
			assert.equal(url.href, page.url());
			assert.deepEqual(Object.fromEntries(url.searchParams), {
				company: "digidesign",
				q: "C24",
				show: "deep",
			});
			await open(page, url.search, mobile);
			assert.equal(await page.$eval(".company-select select", (el) => el.value), "digidesign");
			assert.deepEqual((await state(page)).shown, ["c24"]);
			await page.select(".company-select select", "ep_technologies");
			assert((await state(page)).empty);
			await page.click(".empty button");
			assert.equal((await state(page)).shown.length, all.total);
			await open(page, "?company=unknown&type=deep&q=2006");
			assert((await state(page)).shown.includes("c24"));
			return (
				buttons.length +
				" companies. Frantic Frames has its own Independent entry and shared filters restore on mobile."
			);
		},
	],
	[
		"Map links open projects directly by pointer and keyboard. Back preserves the filtered catalogue",
		async (page) => {
			await open(page, "?company=ep_technologies");
			const before = await state(page);
			const links = await page.$$eval(".map-pips a", (nodes) =>
				nodes.map((a) => ({
					id: a.dataset.mark,
					label: a.getAttribute("aria-label"),
					tab: a.tabIndex,
					href: a.getAttribute("href"),
					expected: document
						.querySelector(`.tile[data-id="${a.dataset.mark}"] a`)
						.getAttribute("href"),
				})),
			);
			assert.equal(links.length, before.total);
			assert.equal(new Set(links.map((a) => a.id)).size, before.total);
			assert(links.every((a) => a.label && a.expected === a.href));
			assert.equal(links.filter((a) => a.tab === 0).length, 1);
			await page.hover('[data-mark="c24"].out');
			await page.waitForSelector(".map-preview:not([hidden])");
			assert.deepEqual((await state(page)).shown, before.shown);
			await page.click('[data-mark="c24"]');
			await page.waitForFunction(
				() => location.pathname === "/projects/c24/" && !document.querySelector("#catalogue"),
			);
			await page.evaluate(() => document.activeViewTransition?.finished);
			await page.goBack({ waitUntil: "domcontentloaded", timeout: 10000 });
			await page.waitForSelector("#catalogue[data-ready]");
			await page.evaluate(() => document.activeViewTransition?.finished);
			const restored = await state(page);
			assert.equal(restored.search, before.search);
			assert.deepEqual(restored.shown, before.shown);
			await page.mouse.move(2, 2);
			await page.focus("#find");
			await page.keyboard.press("Tab");

			for (const [key, index] of [
				["Home", 0],
				["ArrowRight", 1],
				["End", links.length - 1],
				["ArrowLeft", links.length - 2],
			]) {
				await page.keyboard.press(key);
				assert.equal(
					await page.evaluate(() => document.activeElement.dataset.mark),
					links[index].id,
				);
				assert(await page.$(".map-preview:not([hidden])"));
			}
			await page.keyboard.press("Escape");
			assert(await page.$(".map-preview[hidden]"));
			await page.keyboard.press("Home");
			await page.keyboard.press("Enter");
			await page.waitForFunction(
				(href) => location.pathname === href,
				{ timeout: 5000 },
				links[0].href,
			);
			return links.length + " direct links, including dimmed projects";
		},
	],
	[
		"Project descriptions fit and all map squares can be targeted across responsive layouts",
		async (page) => {
			await open(page);
			const issues = [];
			for (const width of [
				320, 375, 390, 440, 480, 600, 768, 960, 961, 1024, 1100, 1200, 1265, 1280, 1440, 1720, 1920,
			]) {
				await page.setViewport({ width, height: width < 600 ? 844 : 900 });
				await page.evaluate(
					() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
				);
				const problems = await page.evaluate(() => {
					const failures = [];
					if (document.documentElement.scrollWidth > innerWidth + 1) failures.push("page overflow");
					for (const a of document.querySelectorAll(".map-pips a")) {
						const box = a.getBoundingClientRect();
						if (
							!a.contains(
								document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
							)
						)
							failures.push(a.dataset.mark + " target");
					}
					for (const el of document.querySelectorAll(".plate strong,.caption,.companies button")) {
						if (!el.getClientRects().length) continue;
						const rect = el.getBoundingClientRect();
						const parent = el.parentElement.getBoundingClientRect();
						let clipped = el.scrollHeight > el.clientHeight + 1;
						if (el.matches(".plate strong") && getComputedStyle(el).overflowY === "visible") {
							// Fractional line heights can put glyphs below the last line box.
							// Check every rendered line against the plate that contains it.
							const text = document.createRange();
							text.selectNodeContents(el);
							const lines = [...text.getClientRects()];
							clipped =
								!lines.length ||
								lines.some(
									(line) =>
										line.top < parent.top - 1 ||
										line.bottom > parent.bottom + 1 ||
										line.left < parent.left - 1 ||
										line.right > parent.right + 1,
								);
						}
						if (
							el.scrollWidth > el.clientWidth + 1 ||
							clipped ||
							rect.top < parent.top - 1 ||
							rect.bottom > parent.bottom + 1
						)
							failures.push((el.closest(".tile")?.dataset.id || el.innerText) + " " + el.className);
					}
					return failures;
				});
				if (problems.length) issues.push([width, problems]);
				if (width === 390 || width === 1440) {
					await page.waitForFunction(() =>
						[...document.querySelectorAll("#hyphen-2021 .tile img")].every(
							(img) => img.naturalWidth,
						),
					);
					await page.screenshot({
						path: path.join(
							cacheDirectory,
							width === 390 ? "archive-phone.png" : "archive-desktop.png",
						),
					});
				}
			}
			assert.deepEqual(issues, []);
		},
	],
	[
		"Every homepage project appears once, as a link, in role chapters newest first",
		async (page) => {
			// A cold dev server may reload the first page once it has optimized dependencies.
			await page.goto(BASE_URL + "/", { waitUntil: "networkidle0", timeout: 60000 });
			await page.waitForSelector("#work[data-ready]", { timeout: 10000 });
			const home = await page.evaluate(() => ({
				links: [...document.querySelectorAll(".static-projects li a")].map((a) =>
					a.getAttribute("href"),
				),
				catalogue: document.querySelectorAll('a[href="/projects/"]').length,
			}));
			assert.ok(home.catalogue > 0, "the homepage links to the catalogue");
			await open(page);
			const model = await page.evaluate(() => {
				const year = (text) => Number(text.match(/\d{4}/)?.[0]);
				return {
					title: document.title,
					lede: document.querySelector(".catalogue-head .lede").textContent,
					counts: Object.fromEntries(
						[...document.querySelectorAll("#catalogue .tier")].map((button) => [
							button.dataset.tier,
							Number(button.querySelector("b").textContent),
						]),
					),
					chapters: [...document.querySelectorAll("#catalogue .chapter")].map((chapter) => ({
						id: chapter.id,
						last: year(
							chapter
								.querySelector(".chapter-years")
								.textContent.split("–")
								.at(-1)
								.replace("present", "9999"),
						),
						labelled: chapter.getAttribute("aria-labelledby") === chapter.querySelector("h2").id,
						deep: Number(chapter.querySelector(".count-deep")?.dataset.total ?? 0),
						notes: Number(chapter.querySelector(".count-note")?.dataset.total ?? 0),
						tiles: [...chapter.querySelectorAll(".tile")].map((li) => ({
							id: li.dataset.id,
							tier: li.dataset.tier,
							year: Number(li.querySelector(".frame").dataset.year),
							href: li.querySelector("a").getAttribute("href"),
							name: li.querySelector(".name").textContent.trim(),
							media: Boolean(li.querySelector(".frame img, .frame .plate")),
							hook: Boolean(li.querySelector(".hook")?.textContent.trim()),
						})),
					})),
				};
			});
			const tiles = model.chapters.flatMap((chapter) => chapter.tiles);
			const ids = tiles.map((tile) => tile.id);
			assert.equal(new Set(ids).size, ids.length, "each project appears once");
			assert.deepEqual(
				tiles.map((tile) => tile.href).sort(),
				[...home.links].sort(),
				"the catalogue lists exactly the homepage's projects",
			);
			assert.match(model.title, /^All projects/);
			assert.match(model.lede, new RegExp("^" + tiles.length + " projects"));
			const deep = tiles.filter((tile) => tile.tier === "deep").length;
			assert.deepEqual(model.counts, { deep, note: tiles.length - deep });
			for (const [i, chapter] of model.chapters.entries()) {
				assert.ok(chapter.tiles.length, chapter.id + " has projects");
				assert.ok(chapter.labelled, chapter.id + " is labelled by its heading");
				if (i)
					assert.ok(
						chapter.last <= model.chapters[i - 1].last,
						chapter.id + " follows a newer role",
					);
				const tiers = chapter.tiles.map((tile) => tile.tier);
				assert.deepEqual(tiers, [...tiers].sort(), chapter.id + " leads with its deep dives");
				for (const tier of ["deep", "note"]) {
					const years = chapter.tiles.filter((t) => t.tier === tier).map((t) => t.year);
					assert.deepEqual(
						years,
						[...years].sort((a, b) => b - a),
						chapter.id + " " + tier + " newest first",
					);
				}
				assert.equal(chapter.deep, tiers.filter((tier) => tier === "deep").length);
				assert.equal(chapter.notes, tiers.filter((tier) => tier === "note").length);
			}
			for (const tile of tiles) {
				assert.ok(tile.name && tile.media, tile.id + " has a name and a picture or plate");
				if (tile.tier === "deep") assert.ok(tile.hook, tile.id + " has an opening line");
			}
			return `${tiles.length} projects (${deep} deep dives) in ${model.chapters.length} role chapters, the same set as the homepage`;
		},
	],
	[
		"Search narrows tiles, chapters, counts and map, lives in the address and clears with Escape",
		async (page) => {
			await open(page);
			const before = await state(page);
			await page.click("#find");
			await page.keyboard.type("mbox");
			await address(page, "?q=mbox");
			const found = await state(page);
			const matches = await page.$$eval("#catalogue .tile", (all) =>
				all.map((li) => [li.dataset.id, li.dataset.terms.includes("mbox"), !li.hidden]),
			);
			for (const [id, match, shown] of matches)
				assert.equal(shown, match, id + " is shown only when it matches");
			assert.ok(found.shown.length > 0 && found.shown.length < before.total);
			assert.equal(found.tally, `${found.shown.length} of ${before.total}`);
			assert.equal(found.spoken, `${found.shown.length} of ${before.total} projects shown`);
			assert.equal(found.out, before.total - found.shown.length, "unmatched pips dim");
			const counts = await page.$$eval(
				"#catalogue .chapter:not([hidden]) .chapter-count span:not([hidden])",
				(spans) => spans.map((span) => span.textContent),
			);
			assert.ok(
				counts.some((text) => / of /.test(text)),
				"a partial chapter says how much it shows",
			);
			// Words narrow together, in any order and case.
			await page.click("#find", { clickCount: 3 });
			await page.keyboard.type("2014 VAULT");
			await address(page, "?q=2014+VAULT");
			const both = await page.$$eval("#catalogue .tile:not([hidden])", (all) =>
				all.map((li) => li.dataset.terms),
			);
			assert.ok(both.length > 0);
			assert.ok(both.every((terms) => terms.includes("2014") && terms.includes("vault")));
			// A shared address opens the same result.
			await open(page, "?q=mbox");
			const shared = await state(page);
			assert.deepEqual(shared.shown, found.shown);
			assert.equal(shared.value, "mbox");
			await page.focus("#find");
			await page.keyboard.press("Escape");
			await address(page, "");
			const cleared = await state(page);
			assert.equal(cleared.shown.length, before.total);
			assert.equal(cleared.out, 0);
			assert.equal(cleared.tally, "");
			assert.equal(cleared.spoken, `${before.total} projects`);
			return `"mbox" shows ${found.shown.length} of ${before.total} in ${found.chapters.length} chapter(s); "2014 vault" shows ${both.length}; the address restores a search; Escape clears it`;
		},
	],
	[
		"How I Work has one consequence and two source links per comparison, with a handoff to All Projects",
		async (page) => {
			await page.setViewport({ ...desktop, deviceScaleFactor: 1 });
			await page.goto(BASE_URL + "/how-i-work/", { waitUntil: "domcontentloaded" });
			await page.waitForSelector("work-decisions:defined");
			assert.equal(await page.$("work-decisions .skill-menu, work-decisions .skill-results"), null);
			const pairs = await page.$$eval(".decisions-pairs section", (sections) =>
				sections.map((section) => ({
					id: section.id,
					sources: [...section.querySelectorAll("article a")].map((a) => a.pathname + a.hash),
					outcome: section.querySelector(".decision-outcome p")?.textContent.trim(),
					next: section.querySelector(".related-skill").href,
				})),
			);
			assert(pairs.length >= 12);
			assert.equal(new Set(pairs.map((pair) => pair.id)).size, pairs.length);
			assert.equal(await page.$$eval(".decisions-index a", (links) => links.length), pairs.length);
			assert.deepEqual(
				pairs[0].sources.map((link) => link.split("#")[0]),
				["/projects/d-control/", "/projects/ksystem-120/"],
			);
			for (const pair of pairs) {
				assert.equal(pair.sources.length, 2);
				assert(pair.outcome && pair.sources.every((url) => /^\/projects\/[^/]+\/#.+/.test(url)));
				assert.match(pair.next, /\/projects\/\?skill=[a-z]+$/);
				await page.click('.decisions-index a[href="#' + pair.id + '"]');
				assert.equal(
					await page.$eval(".decisions-pairs section:not([inert])", (s) => s.id),
					pair.id,
				);
			}
			await page.keyboard.press("ArrowRight");
			assert.equal(
				await page.$eval(".decisions-pairs section:not([inert])", (s) => s.id),
				pairs[0].id,
			);
			await page.click(".decisions-pairs section:not([inert]) .related-skill");
			await page.waitForSelector("#catalogue.by-skill[data-ready]");
			assert.equal(page.url(), pairs[0].next);
			const catalogue = await page.$$eval(".skill-list a", (links) =>
				links.map((a) => ({
					url: a.pathname + a.hash,
					skills: Object.keys(JSON.parse(a.dataset.order)),
				})),
			);
			for (const pair of pairs) {
				const skill = new URL(pair.next).searchParams.get("skill");
				for (const source of pair.sources)
					assert(
						catalogue.some((item) => item.url === source && item.skills.includes(skill)),
						pair.id + " missing " + source + " in " + skill,
					);
			}
			const related = await page.$$eval(".related-decisions [data-skill]", (links) =>
				links.map((a) => [a.hash.slice(1), a.dataset.skill]),
			);
			assert.deepEqual(
				related,
				pairs.map((pair) => [pair.id, new URL(pair.next).searchParams.get("skill")]),
			);
			await page
				.goto(BASE_URL + "/how-i-work/#skill-architecture", { waitUntil: "domcontentloaded" })
				.catch((error) => {
					if (!error.message.includes("net::ERR_ABORTED")) throw error;
				});
			await page.waitForSelector(
				'#catalogue.by-skill[data-ready] .skill-menu [aria-current][data-skill="architecture"]',
			);
			await address(page, "?skill=architecture");
			return pairs.length + " pairs, reciprocal skill links and legacy bookmark";
		},
	],
	[
		"By skill shows each curated section in order, counts distinct projects and keeps the colophon separate",
		async (page) => {
			await open(page);
			await page.click(".catalogue-views a:last-child");
			await page.waitForSelector("#catalogue.by-skill[data-ready]");
			const ids = await page.$$eval(".skill-menu a", (links) => links.map((a) => a.dataset.skill));
			assert.equal(ids.length, 10);
			const inventory = await page.$$eval(".skill-list a", (links) =>
				links.map((a) => ({ url: a.href, order: JSON.parse(a.dataset.order) })),
			);
			assert(inventory.length >= 45);
			assert(inventory.every((item) => Object.keys(item.order).some((id) => ids.includes(id))));
			for (const id of ids) {
				await page.click('.skill-menu a[data-skill="' + id + '"]');
				await address(page, "?skill=" + id);
				const expected = inventory
					.filter((item) => id in item.order)
					.sort((a, b) => a.order[id] - b.order[id])
					.map((item) => item.url);
				const found = await page.$$eval(".skill-list a:not([hidden])", (links) =>
					links.map((a) => a.href),
				);
				assert.deepEqual(found, expected, id);
				assert.equal(
					await page.$eval(".skill-menu a[aria-current] span", (s) => Number(s.textContent)),
					found.length,
				);
				const projects = new Set(
					found.map((url) => new URL(url).pathname).filter((path) => path.startsWith("/projects/")),
				);
				assert.equal((await state(page)).shown.length, projects.size);
				assert.match(
					await page.$eval(".skill-results header span", (s) => s.textContent),
					new RegExp("^" + found.length + " examples? · " + projects.size + " projects?$"),
				);
			}
			await open(page, "?skill=dfm");
			await page.click('.related-decisions a[href="/how-i-work/#standards"]');
			await page.waitForSelector("work-decisions:defined #standards:not([inert])");
			await page.evaluate(() => document.activeViewTransition?.finished);
			await page.waitForFunction(
				() => {
					const heading = document.querySelector("#standards h2").getBoundingClientRect();
					return (
						heading.top >=
							document.getElementById("universal-hud").getBoundingClientRect().bottom &&
						heading.bottom < innerHeight
					);
				},
				{ timeout: 4500 },
			);
			return (
				ids.length +
				" skills, " +
				inventory.length +
				" examples and a visible return to the decision"
			);
		},
	],
	[
		"Skill searches combine with company, project type and reset on a phone",
		async (page) => {
			await open(page, "?skill=dfm&company=kaleidescape&q=NPI", mobile);
			assert.deepEqual((await state(page)).shown.sort(), ["cinema-one", "ksystem-120"]);
			assert.equal(
				await page.$eval(".skill-list a:not([hidden])", (a) => a.hash),
				"#building-the-first-units-myself",
			);
			await page.click('.tier[data-tier="deep"]');
			assert((await state(page)).empty);
			await page.click(".empty button");
			await address(page, "?skill=dfm");
			assert.equal((await state(page)).shown.length, 8);
			await page.select(".skill-select select", "testing");
			await address(page, "?skill=testing");
			assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
			await page.click(".catalogue-views a:first-child");
			await page.waitForSelector("#catalogue:not(.by-skill)[data-ready]");
			await address(page, "");
			const restored = await state(page);
			assert.equal(restored.shown.length, restored.total);
			await page.type("#find", "DFM");
			await address(page, "?q=DFM");
			assert(await page.$('.tile[data-id="d-control"] .tile-evidence:not([hidden])'));
			assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
			return "NPI, DFM, company, project type, shared address and reset";
		},
	],
	[
		"Project types filter the catalogue and never hide everything",
		async (page) => {
			await open(page);
			await page.click('#catalogue .tier[data-tier="note"]');
			await address(page, "?show=deep");
			const deep = await state(page);
			assert.ok(deep.tiers.every((tier) => tier === "deep"));
			assert.deepEqual(deep.pressed, { deep: "true", note: "false" });
			const notesOnly = await page.$$eval("#catalogue .chapter", (all) =>
				all
					.filter((chapter) => !chapter.querySelector('.tile[data-tier="deep"]'))
					.map((chapter) => [chapter.id, chapter.hidden]),
			);
			for (const [id, hidden] of notesOnly) assert.ok(hidden, id + " has no deep dives and hides");
			// Switching off the only type left shows the other one instead.
			await page.click('#catalogue .tier[data-tier="deep"]');
			await address(page, "?show=notes");
			const notes = await state(page);
			assert.ok(notes.shown.length > 0 && notes.tiers.every((tier) => tier === "note"));
			assert.deepEqual(notes.pressed, { deep: "false", note: "true" });
			assert.equal(deep.shown.length + notes.shown.length, deep.total);
			await page.click('#catalogue .tier[data-tier="deep"]');
			await address(page, "");
			assert.equal((await state(page)).shown.length, deep.total);
			await open(page, "?show=notes");
			assert.deepEqual((await state(page)).shown, notes.shown, "the address restores the type");
			return `${deep.shown.length} deep dives or ${notes.shown.length} project notes; both types return`;
		},
	],
	[
		"An empty result names the search and offers a way back",
		async (page) => {
			await open(page, "?show=deep");
			await page.click("#find");
			await page.keyboard.type("zzqxv");
			await page.waitForFunction(() => !document.querySelector("#catalogue .empty").hidden);
			const none = await state(page);
			assert.equal(none.shown.length, 0);
			assert.equal(none.chapters.length, 0);
			assert.equal(await page.$eval("#catalogue .empty q", (q) => q.textContent), "zzqxv");
			await page.click("#catalogue .empty button");
			await address(page, "");
			const back = await state(page);
			assert.equal(back.shown.length, back.total, "the way back clears search and types");
			assert.equal(back.empty, false);
			assert.equal(await page.evaluate(() => document.activeElement?.id), "find");
			return "the message quotes the search; Show all projects restores all " + back.total;
		},
	],
	[
		"Slash focuses the search and Enter moves to the first result",
		async (page) => {
			await open(page);
			await page.keyboard.press("/");
			assert.equal(await page.evaluate(() => document.activeElement?.id), "find");
			await page.keyboard.type("speed reader");
			await page.keyboard.press("Enter");
			const focus = await page.evaluate(() => {
				const link = document.activeElement;
				const tile = link?.closest(".tile");
				const tip = document.querySelector("#catalogue .map-tip");
				return {
					tag: link?.tagName,
					first: tile === document.querySelector("#catalogue .tile:not([hidden])"),
					id: tile?.dataset.id,
					name: tile?.querySelector(".name").textContent.trim(),
					tip: tip.hidden ? "" : tip.textContent,
				};
			});
			assert.equal(focus.tag, "A");
			assert.ok(focus.first, "focus lands on the first result");
			assert.ok(focus.tip.startsWith(focus.name), "a focused project is named on the map");
			return "/ focuses search; Enter focuses " + focus.id;
		},
	],
	[
		"The career map has one pip per project, follows the scroll and connects to the tiles",
		async (page) => {
			await open(page);
			const { pips, total } = await page.evaluate(() => ({
				pips: document.querySelectorAll("#catalogue .map-pips a").length,
				total: document.querySelectorAll("#catalogue .tile").length,
			}));
			assert.equal(pips, total);
			const frame = () =>
				page.$eval("#catalogue .map-range", (el) => ({
					live: el.classList.contains("live"),
					left: el.getBoundingClientRect().left,
				}));
			const top = await frame();
			assert.ok(top.live, "the frame marks the projects on screen");
			const last = await page.$$eval("#catalogue .chapter", (all) => all.at(-1).id);
			await page.evaluate((id) => document.getElementById(id).scrollIntoView(), last);
			await page.waitForFunction(
				(left) =>
					document.querySelector("#catalogue .map-range").getBoundingClientRect().left < left - 100,
				{ timeout: 5000 },
				top.left,
			);
			const rail = await page.evaluate(() => {
				const hud = document.getElementById("universal-hud").getBoundingClientRect().bottom;
				return Math.abs(
					document.querySelector("#catalogue .rail").getBoundingClientRect().top - hud,
				);
			});
			assert.ok(rail <= 2, "the rail stays under the navigation");
			// A chapter's card picks out its own projects on the map.
			const card = await page.$eval(
				"#" + last,
				(chapter) => chapter.querySelectorAll(".tile").length,
			);
			await page.hover("#" + last + " .chapter-card");
			const lit = await page.$$eval("#catalogue .map-pips.focus a.lit", (all) => all.length);
			assert.equal(lit, card);
			// Pointing at a tile names its pip.
			await page.evaluate(() => window.scrollTo(0, 0));
			const first = await page.$eval("#catalogue .tile", (li) => ({
				id: li.dataset.id,
				name: li.querySelector(".name").textContent.trim(),
			}));
			await page.hover(`#catalogue .tile[data-id="${first.id}"] a`);
			await page.waitForFunction(() => !document.querySelector("#catalogue .map-tip").hidden);
			assert.ok(
				(await page.$eval("#catalogue .map-tip", (el) => el.textContent)).startsWith(first.name),
			);
			assert.equal(await page.$$eval("#catalogue .map-pips a.on", (all) => all.length), 1);
			const target = "c24";
			await page.hover('[data-mark="c24"]');
			await page.waitForSelector(".map-preview:not([hidden])", { timeout: 3000 });
			assert(await page.$('.tile[data-id="c24"].lit'));
			assert.equal(await page.$eval(".map-preview strong", (el) => el.textContent), "C|24");
			assert.equal(await page.evaluate(() => scrollY), 0);
			await page.waitForFunction(
				() => document.querySelector(".preview-media img")?.naturalWidth > 0,
			);
			await page.screenshot({ path: path.join(cacheDirectory, "catalogue-preview.png") });
			await page.hover('[data-mark="frantic-frames"]');
			await page.waitForFunction(
				() =>
					!document.querySelector(".map-preview").hidden &&
					document.querySelector(".map-preview strong").textContent === "Frantic Frames",
			);
			assert.match(
				await page.$eval(".map-preview p", (el) => el.textContent),
				/inline speed skate frames/,
			);
			assert.equal(await page.$(".preview-media img"), null);
			await page.mouse.move(2, 2);
			assert(await page.$(".map-preview[hidden]"));
			return `${pips} pips; the frame moves with the scroll; card, tile and pip ${target} connect`;
		},
	],
	[
		"Tablet and phone stack each chapter, keep the map under the navigation and never scroll sideways",
		async (page) => {
			for (const viewport of [tablet, mobile]) {
				await open(page, "", viewport);
				const layout = await page.evaluate(() => {
					const chapter = document.querySelector("#catalogue .chapter");
					const card = chapter.querySelector(".chapter-card").getBoundingClientRect();
					const sheet = chapter.querySelector(".sheet").getBoundingClientRect();
					return {
						overflow: document.documentElement.scrollWidth - innerWidth,
						stacked: sheet.top >= card.bottom - 1,
						find: document.getElementById("find").getBoundingClientRect().width,
					};
				});
				assert.ok(layout.overflow <= 0, viewport.name + " has no sideways scroll");
				assert.ok(layout.stacked, viewport.name + " puts the chapter card above its projects");
				assert.ok(layout.find > 200, viewport.name + " has a usable search field");
				await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
				await wait(250);
				const gap = await page.evaluate(() => {
					const hud = document.getElementById("universal-hud").getBoundingClientRect().bottom;
					return Math.abs(
						document.querySelector("#catalogue .band").getBoundingClientRect().top - hud,
					);
				});
				assert.ok(gap <= 2, viewport.name + " keeps the map under the navigation");
			}
			return "tablet and phone: stacked chapters, sticky map, no sideways scroll";
		},
	],
	[
		"Without scripting every project is a plain link and no dead controls show",
		async (page) => {
			const plain = await page.browser().newPage();
			try {
				await plain.setJavaScriptEnabled(false);
				const seen = [];
				for (const viewport of [desktop, mobile]) {
					await plain.setViewport({ ...viewport, deviceScaleFactor: 1 });
					const response = await plain.goto(BASE_URL + "/projects/", {
						// The mobile fallback is styled by an external stylesheet.
						waitUntil: "load",
					});
					assert.equal(response.status(), 200);
					const view = await plain.evaluate(() => {
						const shown = (el) => Boolean(el?.getClientRects().length);
						const links = [...document.querySelectorAll("#catalogue .tile a[href]")];
						return {
							links: links.length,
							visible: links.filter(shown).length,
							tiles: document.querySelectorAll("#catalogue .tile").length,
							search: shown(document.getElementById("find")),
							types: shown(document.querySelector("#catalogue .tiers")),
						};
					});
					assert.equal(view.links, view.tiles);
					assert.equal(view.visible, view.tiles, viewport.name + " shows every link");
					assert.equal(view.search, false, viewport.name + " hides the search");
					assert.equal(view.types, false, viewport.name + " hides the type buttons");
					seen.push(view.visible);
				}
				const href = await plain.$eval("#catalogue .tile a", (a) => a.getAttribute("href"));
				await Promise.all([
					plain.waitForNavigation({ waitUntil: "domcontentloaded" }),
					plain.click("#catalogue .tile a"),
				]);
				assert.equal(new URL(plain.url()).pathname, href);
				return `${seen.join(" / ")} plain links; ${href} opens`;
			} finally {
				await plain.close();
			}
		},
	],
	[
		"Every frame ends with a loaded picture or a descriptive note",
		async (page) => {
			await open(page);
			const height = await page.evaluate(() => document.documentElement.scrollHeight);
			for (let y = 0; y < height; y += 700) {
				await page.evaluate((y) => window.scrollTo(0, y), y);
				await wait(100);
			}
			await page.waitForFunction(
				() => [...document.querySelectorAll("#catalogue .frame img")].every((img) => img.complete),
				{ timeout: 30000 },
			);
			await wait(500);
			await page.waitForFunction(
				() => [...document.querySelectorAll("#catalogue .frame img")].every((img) => img.complete),
				{ timeout: 15000 },
			);
			const frames = await page.$$eval("#catalogue .frame", (all) =>
				all.map((frame) => {
					const img = frame.querySelector("img");
					const plate = frame.querySelector(".plate strong")?.textContent.trim();
					return {
						id: frame.dataset.id,
						img: Boolean(img),
						ok: img ? img.naturalWidth > 0 : Boolean(plate && /[a-z]/i.test(plate)),
					};
				}),
			);
			assert.deepEqual(
				frames.filter((frame) => !frame.ok).map((frame) => frame.id),
				[],
			);
			const pictures = frames.filter((frame) => frame.img).length;
			return `${pictures} pictures loaded, ${frames.length - pictures} descriptive notes`;
		},
	],
	[
		"A failed thumbnail retries the hero and a failed hero becomes a descriptive note",
		async (page) => {
			await open(page);
			const deep = await page.$eval(
				'#catalogue .tile[data-tier="deep"] .frame img[data-fallback]',
				(img) => ({
					id: img.closest(".tile").dataset.id,
					thumb: img.getAttribute("src"),
					hero: img.dataset.fallback,
				}),
			);
			const note = await page.$eval('#catalogue .tile[data-tier="note"] .frame img', (img) => ({
				id: img.closest(".tile").dataset.id,
				hero: img.getAttribute("src"),
			}));
			const isolated = await page.browser().newPage();
			try {
				await isolated.setCacheEnabled(false);
				await isolated.setRequestInterception(true);
				isolated.on("request", (req) => {
					const url = decodeURI(req.url());
					if (url.endsWith(deep.thumb) || url.endsWith(note.hero)) req.abort();
					else req.continue();
				});
				await open(isolated);
				await isolated.evaluate(
					(id) => document.querySelector(`#catalogue .tile[data-id="${id}"]`).scrollIntoView(),
					note.id,
				);
				await isolated.waitForFunction(
					(deep, note) => {
						const img = document.querySelector(`#catalogue .tile[data-id="${deep.id}"] img`);
						const plate = document.querySelector(
							`#catalogue .tile[data-id="${note.id}"] .frame[data-type="type"] .plate strong`,
						);
						return (
							img?.naturalWidth > 0 && img.getAttribute("src") === deep.hero && plate?.textContent
						);
					},
					{ timeout: 10000 },
					deep,
					note,
				);
			} finally {
				await isolated.close();
			}
			return `${deep.id} fell back to its hero; ${note.id} became a plate`;
		},
	],
];
const selectedSpecs = process.env.CATALOGUE_CONTRACT_FILTER
	? specs.filter(([name]) => name.includes(process.env.CATALOGUE_CONTRACT_FILTER))
	: specs;
if (!selectedSpecs.length) throw Error("No matching catalogue assertions");
const passed = await runBrowserContract({
	assertionSpecs: selectedSpecs.map(([name, test]) => [
		name,
		async (page, problems) => {
			const from = problems.length;
			const details = await test(page);
			assertNoPageProblems(problems.slice(from));
			return details;
		},
	]),
	cacheDirectory,
	expectedAssertions: selectedSpecs.length,
	initialViewport: desktop,
	title: "All projects: chapters, search, types, career map and plain links",
});
if (!passed) process.exitCode = 1;
