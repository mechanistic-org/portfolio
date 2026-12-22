import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { videoResponse } from "../../lib/video-response.mjs";

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
	const key = params.path?.replace(/^r2\//, "");
	if (!key) return new Response("Not Found", { status: 404 });
	if (!env.PROJECTS) return new Response("Missing R2 binding", { status: 500 });

	if (/\.mp4$/i.test(key)) return videoResponse(env.PROJECTS, key, request);

	const object = await env.PROJECTS.get(key);
	if (!object) return new Response("Not Found", { status: 404 });

	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set("etag", object.httpEtag);
	return new Response(object.body, { headers });
};
