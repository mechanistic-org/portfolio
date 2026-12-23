// Use the same loopback static preview as reader-index.browser.mjs.
import assert from "node:assert/strict";
import puppeteer from "puppeteer";

const url = new URL(process.env.BROWSER_CONTRACT_URL);
assert.equal(url.protocol, "http:");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
const browser = await puppeteer.launch({ headless: true });
try {
	const page = await browser.newPage();
	await page.setRequestInterception(true);
	page.on("request", (request) => {
		const target = new URL(request.url());
		if (target.origin === url.origin || ["data:", "blob:"].includes(target.protocol))
			return request.continue();
		if (target.origin === "https://assets.eriknorris.com")
			return request.continue({ url: url.origin + "/assets" + target.pathname + target.search });
		return request.abort();
	});
	const response = await page.goto(url.origin + "/projects/dispensers/", { waitUntil: "load" });
	assert.equal(response.status(), 200);
	await page.evaluate(async () => {
		await document.fonts.ready;
		await document.querySelector(".article-masthead .opening-visual img").decode();
	});

	// Catch both breakpoint transitions and the line wraps that exposed the overlap.
	for (const width of [390, 928, 929, 960, 1024, 1140, 1174, 1189, 1280, 1439, 1440, 1920]) {
		await page.setViewport({ width, height: 940 });
		const result = await page.evaluate(() => {
			const head = document.querySelector(".article-masthead");
			const img = head.querySelector(".opening-visual img");
			const style = getComputedStyle(img);
			const box = img.getBoundingClientRect();
			// Measure the centered, contained photo. Its element also includes empty space.
			const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
			const w = img.naturalWidth * scale;
			const h = img.naturalHeight * scale;
			const x = box.left + (box.width - w) / 2;
			const y = box.top + (box.height - h) / 2;
			const lines = [...head.querySelectorAll("h1, p")].flatMap((node) => {
				const range = document.createRange();
				range.selectNodeContents(node);
				return [...range.getClientRects()];
			});
			return {
				centered: style.objectFit === "contain" && style.objectPosition === "50% 50%",
				visible: w > 0 && h > 0 && style.visibility === "visible" && lines.length > 0,
				overflow: document.documentElement.scrollWidth > innerWidth + 1,
				overlap: lines.some(
					(line) => line.right > x && line.left < x + w && line.bottom > y && line.top < y + h,
				),
			};
		});
		assert.deepEqual(
			result,
			{ centered: true, visible: true, overflow: false, overlap: false },
			"Ingredient Dispensers opening at " + width + "px",
		);
	}
	console.log("Ingredient Dispensers opening passed at 12 widths.");
} finally {
	await browser.close();
}
