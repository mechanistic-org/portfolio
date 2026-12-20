import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
	assertNoPageProblems,
	BASE_URL,
	runBrowserContract,
	VIEWPORTS,
} from "./browser_contract_harness.mjs";

import { readOpenings } from "../../src/components/Homepage/openings.mjs";

const cacheDirectory = path.join(process.cwd(), "node_modules/.cache/homepage-contract");
const artifacts = path.join(cacheDirectory, "artifacts");
await mkdir(artifacts, { recursive: true });
const published = JSON.parse(
	await readFile(new URL("../../src/data/homepage/openings.json", import.meta.url), "utf8"),
);
const openings = readOpenings(published);
const desktop = VIEWPORTS[0];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pip = (id) => '#marks [data-project="' + id + '"]';
const thumb = (id) => "#slide-" + id;
const glyph = "avegant-glyph";
const motion = (reduce) => [
	{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" },
];

async function open(page, hash = "", viewport = desktop, reduce = true) {
	await page.goto("about:blank");
	await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
	await page.mouse.move(2, 2);
	await page.emulateMediaFeatures(motion(reduce));
	const response = await page.goto(BASE_URL + "/" + hash, { waitUntil: "domcontentloaded" });
	assert.equal(response.status(), 200);
	await page.waitForSelector("#work[data-ready]", { timeout: 10000 });
	await page.evaluate(() => document.fonts.ready);
}
async function state(page) {
	return page.evaluate(() => {
		const get = (s) => document.querySelector(s);
		return {
			selected: get("#marks i.on")?.dataset.project,
			shown: get("#object-frame")?.dataset.id,
			tile: get(".slide[aria-selected=true]")?.id,
			preview: get("#marks .seen")?.dataset.project,
			highlighted: get(".slide.seen")?.id,
			shift: get("#reel").style.getPropertyValue("--shift"),
			hash: location.hash,
			phase: get("#slideshow").dataset.phase,
		};
	});
}
async function selected(page, id) {
	await page.waitForFunction(
		(id) =>
			document.querySelector("#marks .on")?.dataset.project === id &&
			document.querySelector("#object-frame")?.dataset.id === id,
		{ timeout: 5000 },
		id,
	);
}
async function center(page, selector) {
	return page.$eval(selector, (el) => {
		const r = el.getBoundingClientRect();
		return [r.left + r.width / 2, r.top + r.height / 2];
	});
}
async function settle(page) {
	await page.$eval("#reel", (el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}
const specs = [
	[
		"One employer logo links to the corresponding catalogue filter and follows previews",
		async (page) => {
			await open(page);
			const current = async (key) => {
				const mark = "#maker .company-mark:not([hidden])";
				await page.waitForFunction(
					(s, key) => document.querySelector(s)?.dataset.brand === key,
					{ timeout: 3000 },
					mark,
					key,
				);
				assert.equal(await page.$$eval(mark, (nodes) => nodes.length), 1);
				await page.$eval(mark + " img", (img) => img.decode());
				assert.equal(
					await page.$eval("#maker", (a) => a.getAttribute("href")),
					"/projects/?company=" + key,
				);
				assert.equal(await page.$eval("#maker-name", (n) => n.offsetWidth), 0);
			};
			await current("avegant");
			await page.hover(pip("c24"));
			await current("digidesign");
			await page.mouse.move(2, 2);
			await current("avegant");
			await page.click(pip("pet-scale"));
			await selected(page, "pet-scale");
			await page.mouse.move(2, 2);
			await current("mechanistic");
			await page.$eval("#maker .company-mark:not([hidden]) img", (img) =>
				img.dispatchEvent(new Event("error")),
			);
			assert.equal(
				await page.$eval("#maker", (a) => a.innerText.trim().toLowerCase()),
				"mechanistic",
			);
			await page.focus("#maker");
			await page.keyboard.press("Enter");
			await page.waitForSelector("#catalogue[data-ready]");
			assert.equal(
				await page.evaluate(() => location.pathname + location.search),
				"/projects/?company=mechanistic",
			);
			assert.equal(
				await page.$eval(".company-select select", (select) => select.value),
				"mechanistic",
			);
			return "A single linked mark follows hover, restore and selection. Text and keyboard routing survive missing art.";
		},
	],
	[
		"Roster, deep-dive ordering and deferred image requests",
		async (page) => {
			await open(page);
			const { all, deep, links, slides, photos, loaded, figures } = await page.evaluate(() => {
				const ids = (sel) => Array.from(document.querySelectorAll(sel), (e) => e.dataset.project);
				return {
					all: ids("#marks i"),
					deep: ids("#marks [data-tier=deep]"),
					links: Array.from(
						document.querySelectorAll(".static-projects li a"),
						(a) => a.pathname.split("/")[2],
					),
					slides: Array.from(document.querySelectorAll(".slide"), (s) => s.id.slice(6)),
					photos: document.querySelectorAll(".thumbnail img").length,
					loaded: document.querySelectorAll(".thumbnail img[src]").length,
					figures: document.querySelectorAll("#evidence-view image").length,
				};
			});
			assert.deepEqual(all, links);
			assert.equal(all.length, new Set(all).size);
			assert.deepEqual(deep, slides);
			assert.ok(deep.length > 9 && all.length > deep.length && loaded < photos && figures === 0);
			assert.equal((await state(page)).selected, glyph);
			assert.equal(await page.$(".node-group, #record-band,[data-tour-control]"), null);
			for (const id of ["sc48", "pet-scale"]) {
				const res = await page.goto(BASE_URL + "/projects/" + id + "/", {
					waitUntil: "domcontentloaded",
				});
				assert.equal(res.status(), 200);
				await page.waitForSelector('[data-context-ribbon][data-current="' + id + '"]');
				const links = await page.$$eval(
					"[data-career-overview] a[data-project], .career-undated a",
					(els) => els.map((el) => el.dataset.project),
				);
				assert.deepEqual(links.sort(), [...all].sort());
				await page.click(".career-neighborhood > summary");
				const next = ".career-tracks a:not([aria-current])";
				const href = await page.$eval(next, (el) => el.getAttribute("href"));
				await page.click(next);
				await page.waitForFunction((href) => location.pathname === href, {}, href);
			}
			return all.length + " projects, " + deep.length + " deep dives";
		},
	],
	[
		"Dwell and exit mirror only visible tiles. Clicking recenters a visible selection",
		async (page) => {
			await open(page, "", desktop, false);
			await page.click("#slideshow");
			const before = await state(page);
			assert.equal(before.phase, "paused");
			const next = "room-director";
			for (const target of [thumb(next), pip(next), pip("c24")]) {
				const id = target === pip("c24") ? "c24" : next;
				await page.hover(target);
				assert.equal((await state(page)).shown, glyph);
				await page.waitForSelector("#project[data-preview]", { timeout: 3000 });
				const shown = await state(page);
				assert.equal(shown.preview, id);
				assert.equal(shown.shown, id);
				assert.equal(shown.highlighted, id === next ? "slide-" + next : undefined);
				assert.equal(shown.selected, glyph);
				assert.equal(shown.shift, before.shift);
				assert.equal(shown.hash, before.hash);
				await page.mouse.move(2, 2);
				assert.deepEqual(await state(page), before);
			}
			await page.click(pip(next));
			await settle(page);
			const after = await state(page);
			assert.equal(after.selected, next);
			assert.equal(after.hash, "#project=" + next);
			assert.notEqual(after.shift, before.shift);
			assert.ok(
				Math.abs((await center(page, thumb(next)))[0] - (await center(page, "#film"))[0]) < 2,
			);
			await page.click(thumb(glyph));
			await selected(page, glyph);
		},
	],
	[
		"Project notes with and without photography stay out of the filmstrip",
		async (page) => {
			await open(page);
			for (const [id, media] of [
				["mbox-2", "img"],
				["strato", "img"],
				["pet-scale", 'img[src*="/pet-scale/note-"]'],
				["battery-lock", 'img[src*="/battery-lock/note-"][alt*="Exploded view"]'],
				["bay-wheels", 'img[src*="/bay-wheels/note-"]'],
				["iot-module", 'img[src*="/iot-module/note-"]'],
				["kvault-10", ".plate"],
			]) {
				await page.click(pip(id));
				await selected(page, id);
				await page.waitForSelector("#object-frame " + media, { timeout: 5000 });
				assert.equal(await page.$(thumb(id)), null);
				assert.equal(await page.$(".slide[aria-selected=true]"), null);
				assert.equal(await page.$eval("#read-project", (e) => e.pathname), "/projects/" + id + "/");
				await page.click("#next");
				assert.ok((await state(page)).tile);
			}
		},
	],
	[
		"All reviewed introductions, loaded figures and article destinations",
		async (page) => {
			for (const id of [
				"avegant-glyph",
				"c24",
				"makeline",
				"dispensers",
				"portion-cup",
				"backsplash",
			])
				assert.ok(published[id], id);
			await open(page);
			for (const [id, opening] of Object.entries(openings)) {
				await page.click(pip(id));
				await selected(page, id);
				const path = "/projects/" + id + "/";
				assert.equal(await page.$eval("#question", (e) => e.textContent), opening.question);
				assert.equal(await page.$eval("#summary", (e) => e.textContent), opening.summary);
				for (const a of ["#object", "#project-link", "#read-project"])
					assert.equal(await page.$eval(a, (e) => e.pathname), path);
				await page.waitForFunction(
					() => document.querySelector("#object-frame img")?.naturalWidth > 0,
					{ timeout: 10000 },
				);
				await page.hover("#evidence");
				await page.waitForSelector("#evidence-view[data-loaded] svg", { timeout: 10000 });
				const dest = await page.$eval("#evidence", (a) => a.getAttribute("href"));
				assert.equal(dest, path + "#" + opening.anchor);
				assert.equal(await page.$eval("#evidence span", (e) => e.textContent), opening.action);
				assert.equal(await page.$eval("#evidence-view", (e) => getComputedStyle(e).opacity), "1");
				await page.screenshot({ path: artifacts + "/" + id + "-detail.png" });
				const section = await page.evaluate(async (href) => {
					const response = await fetch(href);
					const doc = new DOMParser().parseFromString(await response.text(), "text/html");
					return response.ok && !!doc.getElementById(new URL(href, location.href).hash.slice(1));
				}, dest);
				assert.ok(section, "Missing article evidence section for " + id);
			}
		},
	],
	[
		"Project aliases and retired URLs restore without erasing ordinary anchors",
		async (page) => {
			for (const [hash, id, expected] of [
				["#lens=category&pin=c24&tour=field", "c24", "#project=c24"],
				["#project=switches", "extension-switches", "#project=extension-switches"],
				["#pin=zeus", "webtv-elmer", "#project=webtv-elmer"],
				["#project=missing", glyph, ""],
				["#tour=field", glyph, ""],
				["#career-map", glyph, "#career-map"],
			]) {
				await open(page, hash);
				await selected(page, id);
				assert.equal((await state(page)).hash, expected);
			}
			await open(page, "#project=fissler-bbq");
			assert.match(await page.$eval("#period", (e) => e.textContent), /c\. 1996/);
			await page.evaluate(() => {
				location.hash = "project=makeline";
			});
			await selected(page, "makeline");
			assert.match(
				await page.$eval("#period", (e) => e.textContent),
				/2021–2022.*employer period/i,
			);
			await page.goBack();
			await selected(page, "fissler-bbq");
		},
	],
	[
		"Keyboard, modal search and ClientRouter history keep one active controller",
		async (page) => {
			await open(page, "#project=c24");
			await page.focus("#film");
			await page.keyboard.press("ArrowRight");
			const next = (await state(page)).selected;
			assert.notEqual(next, "c24");
			await page.keyboard.press("ArrowLeft");
			await selected(page, "c24");
			await page.focus("#scale");
			await page.keyboard.press("End");
			const last = await page.$eval("#marks i:last-child", (e) => e.dataset.project);
			await selected(page, last);
			await page.keyboard.press("Home");
			assert.equal(await page.$eval("#scale", (e) => e.getAttribute("aria-valuenow")), "1");
			await page.click(pip("c24"));
			await page.click("#global-search-trigger");
			await page.waitForSelector("#pagefind-search-dialog[open] input");
			await page.type("#pagefind-search-container input", "Glyph");
			await page.waitForSelector('.pagefind-ui__result-link[href*="avegant-glyph"]');
			await page.keyboard.press("ArrowRight");
			await page.keyboard.press("Escape");
			await page.waitForSelector("#pagefind-search-dialog[open]", { hidden: true });
			await selected(page, "c24");
			await page.focus("#film");
			await page.keyboard.press("Enter");
			await page.waitForSelector("[data-context-ribbon][data-current=c24]");
			await page.goBack();
			await page.waitForSelector("#work[data-ready]");
			await selected(page, "c24");
			await page.goForward();
			await page.waitForSelector("[data-context-ribbon][data-current=c24]");
			await page.goBack();
			await selected(page, "c24");
			await page.focus("#film");
			await page.keyboard.press("ArrowRight");
			await selected(page, next);
		},
	],
	[
		"Touch swipes, navigation buttons, thumbnail and pip taps select once",
		async (page) => {
			await open(page, "", { width: 390, height: 844, isMobile: true, hasTouch: true });
			await page.tap("#next");
			await selected(page, "room-director");
			await page.tap("#previous");
			await selected(page, glyph);
			await page.tap(thumb("room-director"));
			await selected(page, "room-director");
			await page.tap(pip("c24"));
			await selected(page, "c24");

			// Use several moves. Touch starts with implicit capture on the image
			// or thumbnail, then the containing surface takes over during a drag.
			for (const [surface, distance, expected] of [
				["#object", -110, "sc48"],
				["#film", 72, "c24"],
			]) {
				const [x, y] = await center(page, surface);
				const touch = await page.touchscreen.touchStart(x, y);
				for (let i = 1; i <= 8; i++) {
					await touch.move(x + (distance * i) / 8, y);
					await wait(20);
				}
				await touch.end();
				await selected(page, expected);
				assert.equal((await state(page)).hash, "#project=" + expected);
			}
		},
	],
	[
		"Desktop dragging and horizontal wheel navigation",
		async (page) => {
			await open(page);
			const [x, y] = await center(page, "#film");
			await page.mouse.move(x, y);
			await page.mouse.down();
			await page.mouse.move(x - 155, y, { steps: 8 });
			await page.mouse.up();
			await selected(page, "room-director");
			await page.mouse.wheel({ deltaX: -110, deltaY: 0 });
			await selected(page, glyph);
		},
	],
	[
		"Five-second play, hover hold, idle resume and explicit pause",
		async (page) => {
			await open(page, "", desktop, false);
			assert.equal((await state(page)).phase, "auto");
			await wait(3200);
			assert.equal((await state(page)).selected, glyph);
			await selected(page, "room-director");
			await page.hover("#object");
			await page.waitForSelector("#slideshow[data-phase=holding]");
			await wait(5200);
			await selected(page, "room-director");
			await page.mouse.move(2, 2);
			assert.equal((await state(page)).phase, "waiting");
			await wait(10100);
			assert.equal((await state(page)).selected, "room-director");
			await selected(page, "wall-plates");
			await page.click("#slideshow");
			assert.equal((await state(page)).phase, "paused");
			await page.click("#next");
			assert.equal((await state(page)).phase, "paused");
			await page.click("#slideshow");
			await page.emulateMediaFeatures(motion(true));
			await page.waitForSelector("#slideshow[data-phase=paused]");
		},
	],
	[
		"Reduced motion, width, alignment and stable gallery height",
		async (page) => {
			for (const viewport of [
				...VIEWPORTS,
				{ name: "laptop", width: 1280, height: 720 },
				{ name: "narrow", width: 320, height: 694 },
			]) {
				await open(page, "", viewport);
				assert.equal((await state(page)).phase, "paused");
				await page.waitForFunction(
					() => document.querySelector("#object-frame img")?.naturalWidth > 0,
				);
				await page.screenshot({ path: artifacts + "/" + viewport.name + ".png" });
				const positions = await page.evaluate(() => {
					const find = (s) => document.querySelector(s);
					return [...document.querySelectorAll("#marks i")].map((el) => {
						el.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
						const notes = find(".notes").getBoundingClientRect();
						return {
							id: el.dataset.project,
							shown: find("#object-frame").dataset.id,
							overflow: document.documentElement.scrollWidth - innerWidth,
							clipped: find(".notes-inner").getBoundingClientRect().bottom - notes.bottom,
							top: find("#film").getBoundingClientRect().top,
							bottom: find("#scale").getBoundingClientRect().bottom,
						};
					});
				});
				for (const row of positions) {
					const why = viewport.name + " " + JSON.stringify(row);
					assert.equal(row.shown, row.id, why);
					assert.ok(row.overflow <= 1 && row.clipped <= 1, why);
					assert.ok(Math.abs(row.top - positions[0].top) <= 2, why);
					if (viewport.width >= 390) assert.ok(row.bottom <= viewport.height + 1, why);
				}
			}
		},
	],
	[
		"Native project links and Glyph remain useful without JavaScript",
		async (page) => {
			const isolated = await page.browser().newPage();
			try {
				await isolated.setJavaScriptEnabled(false);
				await isolated.goto(BASE_URL, { waitUntil: "domcontentloaded" });
				const ids = await isolated.$$eval(".static-projects li a", (links) =>
					links.map((a) => a.pathname),
				);
				assert.ok(ids.includes("/projects/strato/") && ids.includes("/projects/c24/"));
				assert.ok(
					await isolated.$eval(".static-projects", (e) => e.getBoundingClientRect().height > 0),
				);
				assert.equal(
					await isolated.$eval("#read-project", (a) => a.pathname),
					"/projects/avegant-glyph/",
				);
				await Promise.all([
					isolated.waitForNavigation({ waitUntil: "domcontentloaded" }),
					isolated.click('.static-projects a[href="/projects/c24/"]'),
				]);
				assert.equal(new URL(isolated.url()).pathname, "/projects/c24/");
			} finally {
				await isolated.close();
			}
		},
	],
	[
		"Small gallery images load and a failed derivative retries the project hero",
		async (page) => {
			await open(page);
			await page.waitForFunction(
				() => document.querySelector("#slide-avegant-glyph img")?.naturalWidth > 0,
			);
			const small = await page.$eval("#slide-avegant-glyph img", (img) => [
				img.src,
				img.naturalWidth,
			]);
			assert.match(small[0], /\/homepage\/thumbs\//);
			assert.ok(small[1] <= 400);
			const isolated = await page.browser().newPage();
			try {
				await isolated.setCacheEnabled(false);
				await isolated.setRequestInterception(true);
				isolated.on("request", (req) =>
					req.url().includes("/homepage/thumbs/avegant-glyph-") ? req.abort() : req.continue(),
				);
				await open(isolated);
				await isolated.waitForFunction(
					() => {
						const thumb = document.querySelector("#slide-avegant-glyph img");
						return (
							thumb?.naturalWidth > 0 &&
							thumb.src === document.querySelector("#object-frame img")?.src
						);
					},
					{ timeout: 8000 },
				);
			} finally {
				await isolated.close();
			}
		},
	],
	[
		"A failed project image falls back without losing the article",
		async (page) => {
			const isolated = await page.browser().newPage();
			try {
				await isolated.setRequestInterception(true);
				isolated.on("request", (req) =>
					req.resourceType() === "image" && req.url().includes("glyph-hero")
						? req.abort()
						: req.continue(),
				);
				await open(isolated);
				await isolated.waitForSelector("#object-frame .plate", { timeout: 5000 });
				assert.equal(
					await isolated.$eval("#read-project", (a) => a.pathname),
					"/projects/avegant-glyph/",
				);
			} finally {
				await isolated.close();
			}
		},
	],
];
const selectedSpecs = process.env.HOMEPAGE_CONTRACT_FILTER
	? specs.filter(([name]) => name.includes(process.env.HOMEPAGE_CONTRACT_FILTER))
	: specs;
if (!selectedSpecs.length) throw Error("No matching homepage assertions");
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
	title: "Homepage gallery, career map and navigation (#461)",
});
if (!passed) process.exitCode = 1;
