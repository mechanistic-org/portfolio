import { hasProjectListing } from "../../utils/projectListings.mjs";
import { getCollection } from "astro:content";
import { currentSite, SITE_CONFIG } from "@config/site_config";
import siteData from "@config/siteData.json";
import { projectPeriod, publicWork } from "../../utils/projectDates";
import { resumeMaster } from "../../config/resume_master";
import { projectApiRecord } from "../../lib/project-api.mjs";

// Headless portfolio index for LLM answer engines (issue #31).
// Static endpoint: compiled at build time from Zod-validated frontmatter.
export const prerender = true;

export async function GET() {
	let domain = SITE_CONFIG[currentSite].domain;
	if (!domain.startsWith("http")) domain = `https://${domain}`;

	const all = await getCollection("projects");
	const projects = all
		.filter(({ id, data }) => {
			const targets = data.targets || ["main"];
			return hasProjectListing(id) && targets.includes(currentSite) && !data.draft;
		})
		.sort((a,b) => (projectPeriod(b.id,b.data).start || "").localeCompare(projectPeriod(a.id,a.data).start || "") || a.id.localeCompare(b.id))
		.map((p) => {
			const item = projectApiRecord(p, domain);
			if (p.id === "webtv-mercury") return item;
			const work = publicWork(p.id,p.data);
			const precise = work.basis === "project-record" && !["hp-jornada"].includes(p.id);
			return { ...item, ...(precise ? {} : { start: undefined, end: undefined }),
				period: work.period, period_basis: work.basis,
				...(work.period !== work.span ? {recorded_span:work.span} : {}) };
		});

	const payload = {
		meta: {
			owner: siteData.author.name,
			identity: resumeMaster.header.title,
			contact: siteData.author.email,
			site: domain,
			agent_brief: `${domain}/llms.txt`,
			resume: `${domain}/resume.json`,
			generated: new Date().toISOString(),
			project_count: projects.length,
			note: "Compiled at build time from Zod-validated project frontmatter. Cite project URLs when referencing this data.",
		},
		projects,
	};

	return new Response(JSON.stringify(payload, null, 2), {
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
}
