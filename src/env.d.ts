/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

declare module "cloudflare:workers" {
	// Use the web-platform stream and header types shared with the Astro endpoint.
	interface AssetMetadata {
		size: number;
		etag: string;
		httpEtag: string;
		writeHttpMetadata(headers: Headers): void;
	}
	interface AssetObject extends AssetMetadata {
		body: ReadableStream<Uint8Array>;
	}
	interface AssetBucket {
		head(key: string): Promise<AssetMetadata | null>;
		get(key: string): Promise<AssetObject | null>;
		get(
			key: string,
			options: {
				range: { offset: number; length: number };
				onlyIf: { etagMatches: string };
			},
		): Promise<AssetObject | AssetMetadata | null>;
	}
	export const env: { PROJECTS: AssetBucket };
}

interface ImportMetaEnv {
	readonly SITE_VARIANT: "main" | "mech" | "play";
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
