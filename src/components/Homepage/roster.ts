import type { CollectionEntry } from "astro:content";
import { getEntityColor } from "../../config/color_registry";
import chronology from "../../data/careerChronology.json";
import published from "../../data/homepage/openings.json";
import thumbnails from "../../data/homepage/thumbnails.json";
import { readOpenings } from "./openings.mjs";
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
	"webtv-titan": "WebTV Titan",
	"extension-switches": "Extension Switch",
	backsplash: "Backsplash",
	"bay-wheels": "Bay Wheels",
	"usb-box": "USB Box",
	"battery-lock": "Battery Lock",
	"iot-module": "IoT Module",
	"webtv-pluto": "WebTV Pluto",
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
	"ept-1000": "Production engineering for RF ablation catheters at EP Technologies.",
	"frantic-frames": "An independent build from the years before the consultancy.",
	"sunbeam-toaster":
		"Mechanical design for a Sunbeam toaster, including the thermal, safety and cost constraints.",
	"sunbeam-window-toaster": "A window toaster for Sunbeam’s kitchen appliance line.",
	"acer-aspire": "Mechanical design for Acer’s Aspire consumer desktop enclosures at Frog Design.",
	"acer-subwoofer":
		"Production mechanical design of the subwoofer enclosure for the Acer Aspire system.",
	"kavo-dental-unit-1": "Mechanical design and packaging for a KaVo dental unit at Frog Design.",
	"kavo-dental-unit-2":
		"Production mechanical design for a second KaVo dental unit at Frog Design.",
	"vadem-clio": "A swing-arm hinge turned a Windows CE laptop into a pen tablet.",
	"pb-convertible": "Mechanical design for a convertible portable computer.",
	"dvdo-player": "Mechanical design of the enclosure for a DVDO DVD player at Frog Design.",
	"hp-jornada": "Packaging the color screen and battery in an HP Jornada handheld at Frog Design.",
	laptv: "A portable television from the early independent consulting years.",
	"netscreen-500":
		"Mechanical design for a 19-inch firewall chassis, with attention to cooling and service access.",
	"webtv-mercury": "A WebTV platform concept from the early consulting years.",
	"webtv-titan": "A set-top box concept for WebTV.",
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
	"pro-control-jr": "Mechanical engineering for modular Pro Tools mixing hardware.",
	"d-show": "Mechanical engineering for the D-Show live sound console at front of house.",
	profile: "A live sound mixing console in Digidesign’s modular VENUE system.",
	"rack-003":
		"A rack-mounted Pro Tools audio interface designed for quiet operation and service access.",
	"kplayer-5000":
		"A DVD player for custom installations, with 1080p upscaling in a rack-mounted chassis.",
	"kplayer-2500": "Drive integration in a 1U DVD player with 480p to 1080p upscaling.",
	"speed-reader": "A bulk disc loader for importing large DVD libraries.",
	jewel: "A movie player with a machined aluminum faceplate in Kaleidescape’s Arc design language.",
	"k-remote":
		"A cinema remote with motion-activated backlighting and a custom dome array for a quiet click.",
	"disc-cartridges":
		"A molded ABS cartridge magazine for loading 50 discs into a Kaleidescape server.",
	weemote: "A five-button remote for children, with cover art and simple playback controls.",
	strato: "A movie player designed for 4K HDR playback.",
	"glyph-2":
		"Refining the fit, weight and manufacturability of Avegant’s second-generation personal theater.",
	"bay-wheels":
		"Battery integration, outdoor durability and tamper-resistant fasteners for Lyft’s shared e-bike.",
	"battery-lock":
		"An electromechanical lock that secures an e-bike battery and lets the service team swap the pack.",
	"pet-scale": "Technical review of a smart scale’s load cell, firmware and manufacturability.",
	"iot-module":
		"Cellular, GPS and computing hardware packaged inside the fender of a shared e-bike.",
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

export function homeRoster(projects: CollectionEntry<"projects">[]) {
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
	const rows = dated.map((record) => {
		const id = record.slug;
		const data = byId.get(id)!;
		const opening = Object.hasOwn(openings, id) ? openings[id] : undefined;
		const hero = opening && opening.hero !== "project" ? opening.hero : data.heroImage;
		const pic = hero === data.heroImage ? getAssetUrl(hero) : galleryAsset(hero!);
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
			company: employer[record.employer] || record.employer,
			category: category[data.category ?? ""] || "Product design",
			period: [record.period, record.context?.replace("HYPHEN period", "Employer period")]
				.filter(Boolean)
				.join(" · "),
			x: (record.start - first) / span,
			deep: data.tier === "deep_dive",
			pic,
			thumb,
			tint: tint[color] || color,
			type: !pic
				? "type"
				: (opening?.fit ??
					(photo.has(id) ? "photo" : documentArt.has(id) ? "document" : "product")),
			question: opening?.question || synopsis?.subtitle,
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
