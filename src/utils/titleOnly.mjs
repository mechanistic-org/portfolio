// Mercury points to the section of the Elmer account that describes the work.
export const relatedAccounts = {
	"webtv-mercury": {
		text: "How much of Mercury could we use?",
		href: "/projects/webtv-elmer/#how-much-of-mercury-could-we-use",
	},
};

const projectTitles = new Map([
	["webtv-mercury", "WebTV Mercury"],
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
