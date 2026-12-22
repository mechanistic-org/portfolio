export const articlePath = "/articles/320-slot-carousel/";
const entries = {
	m700: {
		afterGallery: "full_pass_260_m260-f02",
		section: "transfer",
		image: "/assets/vault-carousel/intake-rollers-f8380e831d09.webp",
		alt: "The edge of a disc between the white pinch rollers.",
		width: 1112,
		height: 936,
		heading: "How does a disc get out of its slot?",
		description:
			"A lever rolls the disc up into the rollers. On the way back, gravity has to finish the job.",
		action: "Watch the handoff",
	},
	dv700: {
		afterGallery: "full_pass_261_dv261-f04",
		section: "check",
		image: "/assets/vault-carousel/seating-test-20667aa12e82.webp",
		alt: "One inspection disc sits higher than the others.",
		width: 1920,
		height: 904,
		heading: "How do you check all 320 slots?",
		description: "Three discs, 960 placements. A push from the inspector could hide the fault.",
		action: "See the seating test",
	},
} as const;

export type VaultEntry = (typeof entries)[keyof typeof entries];
export function vaultArticle(id: string): VaultEntry | undefined {
	return id === "m700" || id === "dv700" ? entries[id] : undefined;
}
