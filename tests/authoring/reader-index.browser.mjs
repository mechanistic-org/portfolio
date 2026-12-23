/** Run with BROWSER_CONTRACT_URL set to a private static build, optionally
 * READER_CHECKS_DIR for screenshots. Never request remote assets. */
import assert from "node:assert/strict";
import path from "node:path";
import puppeteer from "puppeteer";

const url = new URL(process.env.BROWSER_CONTRACT_URL);
assert.equal(url.protocol, "http:");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname), "Loopback preview required");
const { origin } = url;
const browser = await puppeteer.launch({ headless: true, protocolTimeout: 30000 });
const errors = [];
try {
	for (const [width, height, reduced] of [
		[1440, 900, false],
		[390, 844, true],
	]) {
		const page = await browser.newPage();
		const phone = width < 1000;
		page.setDefaultTimeout(10000);
		await page.setViewport({ width, height, hasTouch: phone, isMobile: phone });
		await page.emulateMediaFeatures([
			{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" },
		]);
		page.on("pageerror", (error) => errors.push([page.url(), error.message]));
		await page.setRequestInterception(true);
		page.on("request", (request) => {
			const target = new URL(request.url());
			if (target.origin === origin || ["data:", "blob:"].includes(target.protocol))
				return request.continue();
			if (target.origin === "https://assets.eriknorris.com")
				return request.continue({ url: `${origin}/assets${target.pathname}${target.search}` });
			return request.abort();
		});
		let scripted = true;
		const settle = async () => {
			if (!scripted) return;
			await page.evaluate(async () => {
				await document.fonts.ready;
				await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			});
		};
		const screenshot = async (name) => {
			const folder = process.env.READER_CHECKS_DIR;
			if (folder) await page.screenshot({ path: path.join(folder, `${name}-${width}.png`) });
		};
		const visit = async (slug, hash = "") => {
			const response = await page.goto(`${origin}/projects/${slug}/${hash}`, { waitUntil: "load" });
			if (response) assert.equal(response.status(), 200);
			await settle();
			assert.ok(
				await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
				`${slug} overflows at ${width}`,
			);
		};
		const onTarget = async (id, focus = false) => {
			await settle();
			const result = await page.evaluate((id) => {
				const target = document.getElementById(id);
				const top = target.getBoundingClientRect().top;
				const bar = document.querySelector(".reader-location");
				const hud = document.querySelector("#universal-hud");
				const limit = Math.max(
					hud?.getBoundingClientRect().bottom || 0,
					bar?.getBoundingClientRect().bottom || 0,
				);
				return {
					hash: decodeURIComponent(location.hash),
					focus: document.activeElement.id,
					current: [
						...document.querySelectorAll('[data-reader-index] a[aria-current="location"]'),
					].map((a) => decodeURIComponent(a.hash)),
					visible: top >= limit - 1 && top < innerHeight,
					top,
					limit,
				};
			}, id);
			assert.equal(result.hash, `#${id}`);
			assert.deepEqual(result.current, [`#${id}`], JSON.stringify(result));
			if (focus) assert.equal(result.focus, id);
			assert.ok(result.visible, JSON.stringify(result));
		};
		const press = async (selector, key = "Enter") => {
			await page.focus(selector);
			await page.keyboard.press(key);
			await settle();
		};
		const showMenu = async () => {
			if (!phone) return;
			await press(".reader-location");
			await page.waitForSelector(".reader-panel", { visible: true });
		};
		const inBench = "keeping-the-optical-geometry";
		await visit("avegant-glyph", `#${inBench}`);
		await onTarget(inBench);
		assert.ok(await page.$("#workbench-optics[open]"));
		assert.ok(
			await page.$(
				`[data-reader-index] li:has(> a[href="#workbench-optics"]) > ol a[href="#${inBench}"]`,
			),
		);
		assert.ok(
			await page.evaluate(() =>
				[".timeline-shortcut", "[data-browse-media]", "project-record summary"].every(
					(s) => document.querySelector(s)?.getClientRects().length,
				),
			),
		);
		if (reduced) {
			assert.equal(
				await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior),
				"auto",
			);
			assert.equal(await page.$(".is-sticky-sequence"), null);
		}
		await screenshot("glyph-disclosure");
		await press("#workbench-optics [data-workbench-close]");
		assert.ok(await page.$("#workbench-optics:not([open]) > summary:focus"));
		await showMenu();
		await press(`[data-reader-index] a[href="#${inBench}"]`);
		await onTarget(inBench, true);
		assert.ok(await page.$("#workbench-optics[open]"));
		console.log(`${width} Glyph direct hash, disclosure return and same-link re-entry`);

		await visit("c24");
		await page.$eval(".reader-index", (node) => node.scrollIntoView({ block: "center" }));
		await settle();
		if (phone) {
			await showMenu();
			await page.keyboard.press("Tab");
			assert.ok(await page.$(".reader-outline a:focus"));
			await page.keyboard.press("Escape");
			assert.ok(await page.$('.reader-location:focus[aria-expanded="false"]'));
		}
		await showMenu();
		const toggle = '[data-index-chapter="iii-design-and-production"] [data-index-toggle]';
		if (await page.$(`${toggle}[aria-expanded="false"]`)) await press(toggle, "Space");
		else await page.focus(toggle);
		await page.keyboard.press("Tab");
		const first = "1-paint-curing-and-side-cap-fit";
		assert.ok(await page.$(`.reader-outline a:focus[href="#${first}"]`));
		await screenshot("c24-index");
		await page.keyboard.press("Enter");
		await onTarget(first, true);
		if (phone) assert.ok(await page.$('.reader-location[aria-expanded="false"]'));
		await screenshot("c24-subsection");
		// Simulate a delayed figure taking its final height above the chosen link.
		// The first jump stays in place. Subsequent reader input releases it.
		const growAbove = (px) =>
			page.$eval("#i-project-summary", (el, n) => (el.style.paddingBottom = n + "px"), px);
		await page.evaluate(() => (document.documentElement.style.overflowAnchor = "none"));
		await growAbove(229);
		await settle();
		await onTarget(first);
		await page.keyboard.press("Shift");
		const other = "4-a-field-replaceable-headphone-jack";
		await page.evaluate(
			(id) => document.getElementById(id).scrollIntoView({ block: "start" }),
			other,
		);
		await settle();
		assert.ok(await page.$(`a[aria-current="location"][href="#${other}"]`));
		assert.equal(
			await page.$eval("[data-reader-location]", (el) => el.textContent),
			"4. A Field-Replaceable Headphone Jack",
		);
		await growAbove(240);
		await settle();
		assert.ok(
			await page.$eval(
				`[id="${other}"]`,
				(el) => Math.abs(el.getBoundingClientRect().top - 155) < 35,
			),
		);
		console.log(
			`${width} C24 keyboard expansion, focus transfer, scroll tracking and mobile label`,
		);

		await visit("cinema-one", "#the-light-isolation-solution");
		await onTarget("the-light-isolation-solution");
		await visit("dispensers", "#one-motor-or-two");
		await onTarget("one-motor-or-two");
		await visit("mercury-lc", "#air-under-the-board");
		await onTarget("air-under-the-board");
		assert.ok(await page.$('[data-reader-structure="flat"]'));
		assert.equal(await page.$("[data-index-toggle]"), null);
		await showMenu();
		await screenshot("mercury-index");
		await press('[data-reader-index] a[href="#two-holes-did-double-duty"]');
		await onTarget("two-holes-did-double-duty", true);
		await page.goBack();
		await onTarget("air-under-the-board");
		await visit("k-remote", "#two-blues-and-a-yellow");
		assert.equal(await page.$("[data-reader-index]"), null);
		assert.ok(await page.$(".article-composition h2:target"));
		console.log(`${width} second authored and adapted subsections, flat lite, Back and short lite`);

		scripted = false;
		await page.setJavaScriptEnabled(false);
		await visit("avegant-glyph");
		assert.ok(
			await page.evaluate(() =>
				[...document.querySelectorAll("[data-reader-index] a")].every(
					(a) =>
						a.getClientRects().length &&
						document.getElementById(decodeURIComponent(a.hash.slice(1))),
				),
			),
		);
		assert.ok(await page.$(".reader-location[hidden]"));
		await press(`[data-reader-index] a[href="#${inBench}"]`);
		assert.ok(await page.$("#workbench-optics[open]"));
		assert.equal(new URL(page.url()).hash, `#${inBench}`);
		await visit("c24");
		assert.equal(
			await page.$$eval(
				".index-children a",
				(nodes) => nodes.filter((a) => a.getClientRects().length).length,
			),
			7,
		);
		await press(`[data-reader-index] a[href="#${first}"]`);
		assert.equal(new URL(page.url()).hash, `#${first}`);
		await screenshot("c24-static");
		console.log(`${width} no-script links, ordinary fragments and native disclosure access`);
		await page.close();
	}
	assert.deepEqual(errors, []);
	console.log("Reader navigation checks passed.");
} finally {
	await browser.close();
}
