/** Stream one MP4 byte range from R2 without reading the whole film into memory. */
export async function videoResponse(bucket, key, request) {
	const missing = () => new Response("Not Found", { status: 404 });
	const headersFor = (object) => {
		const headers = new Headers();
		object.writeHttpMetadata(headers);
		headers.set("ETag", object.httpEtag);
		headers.set("Accept-Ranges", "bytes");
		headers.set("Content-Length", String(object.size));
		return headers;
	};

	// Ignore multipart or malformed ranges and serve the complete representation.
	const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") ?? "");
	if (request.method === "HEAD" || (range && (range[1] || range[2]))) {
		const meta = await bucket.head(key);
		if (!meta) return missing();
		const headers = headersFor(meta);
		if (request.method === "HEAD") return new Response(null, { headers });

		const validator = request.headers.get("If-Range");
		if (range && (!validator || validator === meta.httpEtag)) {
			const start = range[1] ? Number(range[1]) : Math.max(0, meta.size - Number(range[2]));
			const end = range[1] && range[2] ? Math.min(Number(range[2]), meta.size - 1) : meta.size - 1;
			if (start > end) {
				return new Response(null, {
					status: 416,
					headers: { "Content-Range": "bytes */" + meta.size },
				});
			}

			const length = end - start + 1;
			const part = await bucket.get(key, {
				range: { offset: start, length },
				onlyIf: { etagMatches: meta.etag },
			});
			if (!part) return missing();
			// A failed R2 precondition has no body. Read the replacement in full below.
			if (part.body) {
				headers.set("Content-Range", "bytes " + start + "-" + end + "/" + meta.size);
				headers.set("Content-Length", String(length));
				return new Response(part.body, { status: 206, headers });
			}
		}
	}

	const file = await bucket.get(key);
	return file ? new Response(file.body, { headers: headersFor(file) }) : missing();
}
