// The two retained addresses point to the accounts that describe the work.
export const relatedAccounts = {
	"webtv-mercury": {
		text: "How much of Mercury could we use?",
		href: "/projects/webtv-elmer/#how-much-of-mercury-could-we-use",
	},
	"webtv-titan": {
		text: "Moving the card slot",
		href: "/projects/media-nodes/#moving-the-card-slot",
	},
};

const projectTitles = new Map([
	["webtv-mercury", "WebTV Mercury"],
	["webtv-titan", "WebTV Titan"],
]);

export function titleOnly(id) {
	return projectTitles.get(id);
}

export function catalogueIdentity(id, data) {
	const title = titleOnly(id);
	if (!title) return data;
	return {
		title,
		date: data.date,
		endDate: data.endDate,
		employer: data.employer,
		tier: data.tier,
		theme: data.theme,
		description: title,
		tags: [],
		tools: [],
		client: [],
		cyberspace: {
			enable: true,
			layout: "linear",
			stickies: [{ id: "intro", title, align: "center", text: "", type: "media", data: null }],
		},
	};
}
