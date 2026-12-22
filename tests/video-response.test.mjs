import test from "node:test";
import assert from "node:assert/strict";
import { videoResponse } from "../src/lib/video-response.mjs";

const metadata = {
	etag: "v1",
	httpEtag: '"v1"',
	size: 10,
	writeHttpMetadata: (headers) => headers.set("Content-Type", "video/mp4"),
};

function fixture(changed = false) {
	const reads = [];
	const bucket = {
		head: () => metadata,
		get(_key, options) {
			const { offset, length } = options?.range ?? { offset: 0, length: 10 };
			reads.push([offset, length]);
			if (options) {
				assert.equal(options.onlyIf.etagMatches, "v1");
				if (changed) return metadata;
			}
			return { ...metadata, body: "0123456789".slice(offset, offset + length) };
		},
	};
	const send = (range, extra = {}, method = "GET") =>
		videoResponse(
			bucket,
			"clip.mp4",
			new Request("https://example.org/clip.mp4", {
				method,
				headers: range ? { Range: range, ...extra } : extra,
			}),
		);
	return { send, reads };
}

test("full file and metadata retain the video type, size and ETag", async () => {
	const { send, reads } = fixture();
	const head = await send(undefined, {}, "HEAD");
	assert.equal(head.headers.get("content-length"), "10");
	assert.equal(head.headers.get("accept-ranges"), "bytes");
	assert.equal(head.headers.get("etag"), '"v1"');
	assert.equal(await head.text(), "");
	assert.deepEqual(reads, []);
	const res = await send();
	assert.equal(res.status, 200);
	assert.equal(res.headers.get("content-type"), "video/mp4");
	assert.equal(await res.text(), "0123456789");
});

test("two-byte playback probe, open, clamped and suffix ranges read only the requested bytes", async () => {
	for (const [range, first, last] of [
		["0-1", 0, 1],
		["2-5", 2, 5],
		["6-", 6, 9],
		["7-23", 7, 9],
		["-2", 8, 9],
		["-25", 0, 9],
	]) {
		const { send, reads } = fixture();
		const res = await send("bytes=" + range, { "If-Range": '"v1"' });
		assert.equal(res.status, 206);
		assert.equal(res.headers.get("content-range"), "bytes " + first + "-" + last + "/10");
		assert.equal(res.headers.get("content-length"), String(last - first + 1));
		assert.deepEqual(reads, [[first, last - first + 1]]);
		assert.equal(await res.text(), "0123456789".slice(first, last + 1));
	}
});

test("an unsatisfiable range reports the file size and reads no data", async () => {
	const { send, reads } = fixture();
	for (const range of ["10-", "5-3", "-0"]) {
		const res = await send("bytes=" + range);
		assert.equal(res.status, 416);
		assert.equal(res.headers.get("content-range"), "bytes */10");
	}
	assert.deepEqual(reads, []);
});

test("multipart, changed objects and stale If-Range fall back to a complete file", async () => {
	for (const res of await Promise.all([
		fixture().send("bytes=0-1,8-9"),
		fixture().send("bytes=0-1", { "If-Range": '"v0"' }),
		fixture(true).send("bytes=0-1"),
	])) {
		assert.equal(res.status, 200);
		assert.equal(res.headers.get("content-range"), null);
		assert.equal(await res.text(), "0123456789");
	}
});
