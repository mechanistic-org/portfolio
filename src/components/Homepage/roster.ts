import type { CollectionEntry } from "astro:content";
import { getEntityColor } from "../../config/color_registry";
import chronology from "../../data/careerChronology.json";
import publishedNotes from "../../data/homepage/note-images.json";
import published from "../../data/homepage/openings.json";
import thumbnails from "../../data/homepage/thumbnails.json";
import { readNoteImages, readOpenings } from "./openings.mjs";
import { getAssetUrl } from "../../utils/assets";
import { careerTimelineRecords } from "../../utils/contextRibbon";
import { careerRecords } from "../../utils/projectRoster";
import { careerIdentityAliases } from "../../config/projectArticleTrial";

export const openings = readOpenings(published);
// Review-only media is served from the private loopback package.
export const galleryAsset = (src: string) =>
	process.env.HOMEPAGE_REVIEW_FILE ? src : getAssetUrl(src);

// Short labels and captions for the gallery. Dates, tiers, employers and heroes
// come from the same records as the project pages.
const employer: Record<string, string> = {
	ep_technologies: "EP Technologies",
	erik_norris: "Independent",
	mechanistic: "Mechanistic",
	frogdesign: "frogdesign",
	digidesign: "Digidesign",
	kaleidescape: "Kaleidescape",
	avegant: "Avegant",
	noon: "NOON",
	hyphen: "Hyphen",
};
const names: Record<string, string> = {
	"kserver-1500": "KSERVER-1500",
	bazooka: "Bazooka",
	"avegant-glyph": "Glyph",
	"room-director": "Room Director",
	"wall-plates": "Wall Plate",
	"webtv-cortez": "WebTV Cortez",
	"webtv-elmer": "Elmer and Zeus",
	"webtv-mercury": "WebTV Mercury",
	"extension-switches": "Extension Switch",
	backsplash: "Backsplash",
	"bay-wheels": "Shared e-bike",
	"usb-box": "USB Box",
	"battery-lock": "Battery Lock",
	"iot-module": "IoT Module",
};
const category: Record<string, string> = {
	medical_device: "Medical equipment",
	home_entertainment: "Home entertainment",
	module_subsystem: "Components and assemblies",
	input_device: "Input devices",
	enterprise_hardware: "Equipment",
	smart_home: "Connected home",
	wearable_ar: "Wearables",
	appliance: "Appliances",
	consumer_electronics: "Consumer electronics",
};
const short: Record<string, string> = {
	"ept-1000": "I went from assembling and troubleshooting EPT-1000 electronics to supervising production at EP Technologies.",
	"frantic-frames": "I raced at Laguna Seca on inline speed skate frames I designed.",
	"sunbeam-toaster":
		"Mechanical design for a Sunbeam toaster, including the thermal, safety and cost constraints.",
	"sunbeam-window-toaster": "A window toaster for Sunbeam’s kitchen appliance line.",
	"acer-aspire": "Mechanical design for frogdesign on Acer’s Aspire project.",
	"kavo-dental-unit-1": "How could we give the hoses more reach and still use the same lower housing?",
	"kavo-dental-unit-2": "How high should the chair sit, and how far should the seat tilt?",
	"vadem-clio": "The Clio’s screen had three positions. Its cable had to work in all three.",
	"pb-convertible": "Packard Bell’s PC in desktop and tower form.",
	"dvdo-player": "Three design teams worked together to make DVDO’s portable DVD player compact.",
	"hp-jornada": "I built the HP Jornada master model in Pro/ENGINEER for Fitch through Mechanistic. The top and bottom of the housing shared the same master.",
	laptv: "A portable television from the early independent consulting years.",
	"netscreen-500": "Why are there three handles on the back of a firewall with two power supplies?",
	"webtv-mercury": "A WebTV platform concept from the early consulting years.",
	node: "A compact enclosure for a HomeNet smart-home endpoint.",
	"usb-box": "A small enclosure for a USB peripheral.",
	mbox: "A portable USB audio interface for Pro Tools.",
	"mbox-2":
		"The Mbox 2 had to supply 48 V phantom power within the 500 mA power budget of USB 1.1.",
	"mbox-2-pro":
		"FireWire power, expanded audio connections and clocking in a fanless desktop chassis.",
	"mbox-2-micro": "A Pro Tools interface in the form of a USB thumb drive.",
	"mbox-2-mini":
		"A compact Pro Tools interface balancing enclosure cost, connections and desk space.",
	"d-show": "I worked on the aluminum extrusions across D-Show and the molded ends that met them.",
	profile: "I worked on Profile, the VENUE console with all 33 faders on one desk.",
	"rack-003":
		"I worked on the Digi 003 console and the Rack in parallel. The Rack’s front bezel needed a decision on the logo before we could prototype it.",
	"disc-cartridges":
		"A molded ABS cartridge magazine for loading 50 discs into a Kaleidescape server.",
	weemote: "A five-button remote for children, with cover art and simple playback controls.",
	"glyph-2":
		"Refining the fit, weight and manufacturability of Avegant’s second-generation personal theater.",
	"bay-wheels": "The bike had a battery on the down tube. A second, smaller battery had to fit inside the rear fender.",
	"battery-lock": "I designed the power and communication cables for a motorized battery lock.",
	"pet-scale": "Technical review of a smart scale’s load cell, firmware and manufacturability.",
	"iot-module":
		"I designed a two-piece enclosure for the electronics in an e-bike’s rear fender.",
};
const photo = new Set([
	"makeline",
	"wall-plates",
	"webtv-elmer",
	"webtv-galaxy",
	"minimerc",
	"xbox",
	"kserver-1500",
	"backsplash",
]);
const documentArt = new Set([
	"kplayer-300",
	"kplayer-6000",
	"morpheus",
	"m700",
	"cinema-one",
	"dv700",
	"sundance",
	"rack-002",
]);

const tint: Record<string, string> = {
	"#001BE6": "#4667ee",
	"#7224DF": "#9a5cf5",
	"#4B5563": "#96a1b0",
	"#6F727B": "#bdc6d6",
	"#40BA00": "#74c853",
	"#749ABE": "#8caaca",
};

export function homeRoster(projects: CollectionEntry<"projects">[], surface: "home" | "catalogue" = "home") {
	const nodes = careerRecords(projects, careerIdentityAliases);
	const byId = new Map(projects.map((n) => [n.id, n.data]));
	const dated = careerTimelineRecords(nodes).sort(
		(a, b) => a.start - b.start || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0),
	);
	const roles = chronology.roles.filter((role) => role.period.start !== null);
	const startYear = Math.min(
		...roles.map((r) => Number(r.period.start)),
		...dated.map((d) => new Date(d.start).getUTCFullYear()),
	);
	const endYear =
		1 +
		Math.max(
			...roles.map((r) => (r.period.end ? Number(r.period.end) : new Date().getUTCFullYear())),
			...dated.map((d) => new Date(d.end ?? d.start).getUTCFullYear()),
		);
	const first = Date.UTC(startYear, 0, 1);
	const span = Date.UTC(endYear, 0, 1) - first;
	const noteImages = readNoteImages(publishedNotes);
	for (const key of Object.keys(noteImages)) {
		const project = byId.get(key);
		if (!project || project.tier !== "lite" || project.heroImage || Object.hasOwn(openings, key))
			throw new Error("Expected a note without artwork: " + key);
	}
	const rows = dated.map((record) => {
		const id = record.slug;
		const data = byId.get(id)!;
		const opening = Object.hasOwn(openings, id) ? openings[id] : undefined;
		const hero = opening && opening.hero !== "project" ? opening.hero : data.heroImage;
		const note = Object.hasOwn(noteImages, id) ? noteImages[id] : undefined;
		const textOnly = surface === "home" && id === "profile";
		const pic = textOnly ? undefined : note?.src ?? (hero === data.heroImage ? getAssetUrl(hero) : galleryAsset(hero!));
		const image = thumbnails[id as keyof typeof thumbnails];
		const thumb = image && image.hero === hero ? galleryAsset(image.src) : undefined;
		const color = getEntityColor(record.employer, "EMPLOYER").slice(0, 7);
		const href = `/projects/${id}/`;
		const synopsis = data.synopsis as { subtitle?: string } | undefined;
		const description = data.description || "";
		return {
			id,
			href,
			label: opening?.label || names[id] || record.title,
			employer: record.employer,
			company: employer[record.employer] || record.employer,
			category: category[data.category ?? ""] || "Product design",
			period: [record.period, record.context?.replace("HYPHEN period", "Employer period")]
				.filter(Boolean)
				.join(" · "),
			x: (record.start - first) / span,
			deep: data.tier === "deep_dive",
			pic,
			artAlt: note?.alt,
			thumb,
			tint: tint[color] || color,
			type: !pic
				? "type"
				: (note?.fit ??
					opening?.fit ??
					(photo.has(id) ? "photo" : documentArt.has(id) ? "document" : "product")),
			question: textOnly ? undefined : opening?.question || synopsis?.subtitle,
			text:
				opening?.summary ||
				short[id] ||
				(id === "media-nodes"
					? description.split(". ")[0] + "."
					: description
							.replace(/^Product record for Kaleidescape/, "Kaleidescape")
							.replace(/: /, " - ")),
			evidence: opening ? { href: href + "#" + opening.anchor, txt: opening.action } : undefined,
		};
	});
	const missing = nodes.filter((n) => !rows.some((row) => row.id === n.id));
	if (missing.length)
		throw new Error("Missing career map dates for " + missing.map((n) => n.id).join(", "));
	for (const id of Object.keys(openings)) {
		if (!rows.some((d) => d.id === id && d.pic))
			throw new Error("Missing featured project or hero: " + id);
	}
	return { rows, aliases: careerIdentityAliases, startYear, endYear };
}
