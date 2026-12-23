import type { CollectionEntry } from "astro:content";
import { CLIENTS } from "@config/taxonomy";
import chronology from "../../data/careerChronology.json";
import { careerIdentityAliases } from "../../config/projectArticleTrial";
import { careerTimelineRecords } from "../../utils/contextRibbon";
import { careerRecords } from "../../utils/projectRoster";
import { homeRoster } from "../Homepage/roster";

// The catalogue shows the homepage's projects (same labels, heroes, tints and
// openings) grouped into the roles of the career chronology, newest first.

// Compact captions for the small frames without artwork. These are drawn from
// the gallery summaries. The expanded preview keeps the full description.
const captions: Record<string, string> = {
	"ept-1000": "Electronics assembly and production supervision",
	"frantic-frames": "Inline speed skate frames",
	"sunbeam-toaster": "Heat, safety and cost in a toaster",
	"sunbeam-window-toaster": "Sunbeam’s window toaster design",
	"kavo-dental-unit-2": "Height and tilt on the X-Unit dental chair",
	"dvdo-player": "A compact enclosure for a portable DVD player",
	"netscreen-500": "Sheet metal for the NetScreen-500",
	laptv: "A portable television",
	"webtv-mercury": "WebTV platform concept",
	node: "Enclosure for a HomeNet device",
	"usb-box": "USB peripheral enclosure",
	mbox: "Portable USB audio for Pro Tools",
	"venue-live-sound": "VENUE Live Sound",
	profile: "A live mixing console for VENUE",
	"mbox-2-mini": "Pro Tools on a smaller desk",
	"rack-003": "Digi 003 Rack",
	"mbox-2-micro": "Thumb-sized USB audio interface",
	"disc-cartridges": "A magazine for 50 discs",
	weemote: "A five-button remote for children",
	"kvault-10": "A 100-disc USB vault",
	"glyph-2": "Fit and weight in a wearable theater",
	"bay-wheels": "Two batteries on a shared e-bike",
	"iot-module": "E-bike electronics enclosure",
	"battery-lock": "A lock for removable bike batteries",
	"pet-scale": "Load cell and firmware review",
	"acer-aspire": "Acer Aspire",
	"hp-jornada": "A fax, two edges and a master model",
	"kavo-dental-unit-1": "Two instrument tables for KaVo",
	"pb-convertible": "Packard Bell’s PC in desktop and tower form.",
	"vadem-clio": "Three positions for the Clio display",
};

// Match stable employer keys, never whichever employer was active that year.
const employerKey: Record<string, string> = {
	MECHANISTIC: "mechanistic",
	HYPHEN: "hyphen",
	"NOON HOME": "noon",
	AVEGANT: "avegant",
	KALEIDESCAPE: "kaleidescape",
	"DIGIDESIGN (AVID)": "digidesign",
	FROGDESIGN: "frogdesign",
	"EP Technologies": "ep_technologies",
};

export function catalogue(projects: CollectionEntry<"projects">[]) {
	const home = homeRoster(projects, "catalogue");
	const records = new Map(
		careerTimelineRecords(careerRecords(projects, careerIdentityAliases)).map((r) => [r.slug, r]),
	);
	const byId = new Map(projects.map(({ id, data }) => [id, data]));
	const roles = chronology.roles
		.filter((role) => role.period.start !== null)
		.map((role) => ({
			id: role.id,
			employer: employerKey[role.company],
			title: role.canonicalTitle,
			location: role.location,
			start: Number(role.period.start),
			end: role.period.end === null ? Infinity : Number(role.period.end),
			period: `${role.period.start}–${role.period.end ?? "present"}`,
		}));

	// Role and project dates have year precision. Allow the adjacent year for
	// rounded boundaries. A gap in the same company's roles is its own entry,
	// with the project date and no borrowed job title or location.
	function chapterFor(employer: string, year: number) {
		const distance = (role: (typeof roles)[number]) =>
			Math.max(0, role.start - year, year - role.end);
		return roles
			.filter((r) => r.employer === employer && distance(r) <= 1)
			.sort((a, b) => distance(a) - distance(b) || b.start - a.start)[0];
	}

	const rows = home.rows.map((row) => {
		const record = records.get(row.id);
		if (!record) throw new Error("Missing career record for " + row.id);
		const year = new Date(record.start).getUTCFullYear();
		const employer = record.employer;
		const role = chapterFor(employer, year);
		const data = byId.get(row.id)!;
		const clients = data.client?.map(
			(key) => CLIENTS.find((client) => client.value === key)?.label ?? key,
		);
		const caption = captions[row.id] || row.category;
		const end = new Date(record.end ?? record.start).getUTCFullYear();
		const years = Array.from({ length: end - year + 1 }, (_, i) => year + i);
		const terms = [
			row.label,
			data.title,
			...(clients ?? []),
			caption,
			...years,
			row.company,
			role?.title.split(" - ")[0],
			record.period,
			row.category,
			row.question,
			row.text,
			row.id,
			...(row.id === "d-command" ? ["Pro Control Jr", "pro-control-jr", "ProControl Jr", "PC Jr", "Danko"] : []),
		]
			.filter(Boolean)
			.join(" ")
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase();
		return {
			...row,
			period: record.period,
			year,
			start: record.start,
			employer,
			caption,
			terms,
			hook: row.deep ? row.question || row.text : undefined,
			chapter: role ?? {
				id: `${employer}-projects-${year}`,
				employer,
				start: year,
				end: year,
				period: employer === "erik_norris" ? record.period : String(year),
				title: "",
				location: "",
			},
		};
	});

	const newest = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
		b.start - a.start || a.label.localeCompare(b.label);
	const chapters = [...Map.groupBy(rows, (row) => row.chapter.id).values()]
		.map((items) => {
			const deep = items.filter((row) => row.deep).sort(newest);
			const notes = items.filter((row) => !row.deep).sort(newest);
			const { chapter, company } = items[0];
			return {
				...chapter,
				company,
				rows: [...deep, ...notes],
				deep: deep.length,
				notes: notes.length,
			};
		})
		.sort((a, b) => b.end - a.end || b.start - a.start);

	const companies = [...Map.groupBy([...rows].sort(newest), (row) => row.employer)].map(
		([key, items]) => ({ key, name: items[0].company, tint: items[0].tint, count: items.length }),
	);
	return {
		chapters,
		companies,
		total: rows.length,
		deep: rows.filter((row) => row.deep).length,
		startYear: home.startYear,
		endYear: home.endYear,
		// Same chronological positions as the homepage. Reuse the tiles for previews.
		pips: rows,
	};
}
