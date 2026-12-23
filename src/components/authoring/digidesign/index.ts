// Inline the figures attached to study links in the selected canon articles.
import joint from "./joint.html?raw";
import grip from "./grip.html?raw";
import nose from "./sidecap.html?raw";
import handle from "./lower-edge.html?raw";
import drawing from "./viewing-direction.html?raw";
import mini from "./mini.html?raw";
import pro from "./pro.html?raw";
import faders from "./profile.html?raw";
import treatment from "./treatment.json";

export function presentation(id: string) {
	return treatment[id as keyof typeof treatment] ?? { alt: "", css: "", assets: "" };
}

const studies: Record<string, Record<string, string>> = {
	"mbox-2": { joint, shield: "", handle: grip },
	"d-show": { nose, handle },
	"mbox-2-mini": { "": "" },
	"mbox-2-pro": { "": "" },
	profile: { "": faders },
};

export function inlineFigures(project: string, source: string) {
	if (project === "venue-live-sound") {
		const print = /<a\b[^>]*href="\/assets\/venue-live-sound\/media-1223\/r3\/viewing-direction\.png"[^>]*>[\s\S]*?<\/a>/g;
		if (source.match(print)?.length !== 1) throw Error("Missing VENUE drawing");
		return source.replace(print, () => drawing);
	}
	if (!Object.hasOwn(studies, project)) return source;
	const slots = new Map(Object.entries(studies[project]));
	const content = source.replace(
		/<a\b[^>]*href="\/projects\/([^/]+)\/study\/(?:#([\w-]+))?"[^>]*>[^<]*<\/a>/g,
		(link, owner, id = "") => {
			if (owner !== project) return link;
			const figure = slots.get(id);
			if (!slots.delete(id)) throw Error("Unexpected study link on " + project);
			return figure!;
		},
	);
	if (slots.size) throw Error("Missing study link on " + project + " " + [...slots.keys()]);
	return content;
}

export function galleryPresentation(id: string, project: string) {
	if (project === "mbox-2-mini" && id === "mini-inside") {
		return { assemblyMarkup: mini, viewCount: 7, countLabel: "assembly views" };
	}
	if (project === "mbox-2-pro" && id === "pro-inside") {
		return { assemblyMarkup: pro, viewCount: 7, countLabel: "assembly views" };
	}
	if (project === "netscreen-500" && id === "front-bezel") return { frontBezel: true };
	if (project === "venue-live-sound" && id === "venue-work") return { countLabel: "images" };
	if (project === "rack-003" && id === "rack-front") return { countLabel: "images" };
	if (project === "mbox-2" && id === "mbox-2-shield") return { countLabel: "model views" };
	if (id === "rooms-" + project) {
		if (project === "pb-convertible") return { kicker: "Desktop and tower" };
		if (project === "dvdo-player") return { kicker: "DVD2GO" };
		if (project === "mbox") return { kicker: "In use" };
		if (project === "rack-003") return { kicker: "Installations" };
	}
	return {};
}
