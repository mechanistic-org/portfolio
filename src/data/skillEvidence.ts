import { claimFor } from "../config/claim-presentations";

// One published section per example. A project can answer several different questions.
export interface Example {
	project: string;
	company: string;
	href: `/projects/${string}/#${string}` | `/colophon/${string}/#${string}`;
	image: string;
	finding: string;
	detail: string;
	keywords: string;
}

// Keep the reviewed cross-project statements and their evidence anchors together.
function reviewed(id: string) {
	const claim = claimFor("method:" + id);
	return { href: claim.href as `/projects/${string}/#${string}`, detail: claim.text as string };
}

export const examples = {
	pans: {
		project: "D-Control",
		company: "Digidesign",
		href: "/projects/d-control/#straightening-the-first-fader-pans",
		image: "/assets/r2/d-control/edition-20261217/screws.webp",
		finding: "Salvaging bowed fader pans",
		detail:
			"Pressing in threaded hardware bowed the steel. I showed how to straighten the pans over a table edge while the supplier changed the insertion sequence.",
		keywords: "sheet metal fabrication forming press fit fasteners supplier quality NPI",
	},
	lid: {
		project: "Mini System",
		company: "Kaleidescape",
		href: "/projects/ksystem-120/#the-lid-would-not-close",
		image: "/assets/r2/ksystem-120/edition-20261217/fan-tray.webp",
		finding: "One screw, two hole heights",
		detail:
			"I compared the base and fan tray drawings. The holes missed by 0.130 inch even with both parts built to print. The revised drawings brought that down to 0.005.",
		keywords: "tolerance stackup stack-up sheet metal fan bracket mechanical integration",
	},
	standIn: {
		project: "Mini System",
		company: "Kaleidescape",
		href: "/projects/ksystem-120/#i-needed-the-boards-before-they-worked",
		image: "/assets/r2/ksystem-120/edition-20261217/bench-5.webp",
		finding: "Checking clearances with a rejected board",
		detail:
			"I could put the connectors and the tallest components on a rejected board to check the fit. That left the working boards available for electrical tests.",
		keywords:
			"PCB electronics packaging mechanical integration fit prototype test schedule assembly",
	},
	kitchen: {
		project: "Makeline",
		company: "Hyphen",
		href: "/projects/makeline/#define-the-interfaces-before-the-build",
		image: "/assets/r2/makeline/full-pass-265/module-cross-sections.jpg",
		finding: "Fitting a kitchen inside a prep counter",
		detail:
			"I laid out the machine around the path of a bowl. The electrical team got a 96 × 35 mm motor board outline, mounting locations and a list of holes to leave out.",
		keywords:
			"system design integration PCB electronics packaging automation robotics food service",
	},
	pilot: {
		project: "Cinema One",
		company: "Kaleidescape",
		href: "/projects/cinema-one/#building-the-first-units-myself",
		image: "/assets/r2/cinema-one/authoring-20260925/img-0227-display.webp",
		finding: "Building the pilot run by hand",
		detail:
			"I built the first batch and wrote the assembly procedure as I went. The line got instructions for preparing the surfaces, rolling the tape and clamping the joint.",
		keywords:
			"NPI pilot build ramp contract manufacturer work instructions adhesive bonding DFA assembly",
	},
	roller: {
		project: "M700",
		company: "Kaleidescape",
		href: "/projects/m700/#more-grip-changed-the-alignment-problem",
		image: "/assets/r2/m700/full-pass-260/roller-support-design.jpg",
		finding: "Tracing a scratch to a disc guide",
		detail:
			"More roller pressure improved grip but bent the shafts. I developed a support for the driven shaft. Nathan reported that the prototype stopped the scratching on the returned machine.",
		keywords: "field return root cause reliability mechanism rollers optical drive prototype",
	},
	jack: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("serviceability"),
		image: "/assets/r2/c24/05-paper-trail/eco-12993-xl.webp",
		finding: "A jack a technician could replace",
		keywords:
			"repair maintenance field service replacement ECO engineering change order audio connector DFA",
	},
	cavities: {
		project: "Extension Switch",
		company: "NOON",
		href: "/projects/extension-switches/#eight-cavities-for-one-key",
		image: "/assets/r2/extension-switches/edition-20261216/cavity-1.png",
		finding: "Inspecting eight cavities for one key",
		detail:
			"I marked stress lines in all eight cavities, uneven polish in five and dents in two others. The toolmaker could see what needed fixing in each one.",
		keywords: "toolmaker supplier quality inspection dimmer cosmetic defects",
	},
	receiver: {
		project: "Satellite receiver",
		company: "News Corp",
		href: "/projects/newscorp-stb/#one-opening-in-the-metal",
		image: "/assets/r2/newscorp-stb/edition-20261216/layers-slot.webp",
		finding: "Two receivers, one chassis",
		detail:
			"I laid out both versions in CAD. Raising the display 8.5 mm cleared the smart card. Both versions kept the same sheet metal, with the unused slot hidden behind the front panel.",
		keywords: "variants cost reduction common parts industrial design packaging CAD sheet metal",
	},
	boards: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("tolerance-integration"),
		image: "/assets/r2/c24/bubbles/05_paper_trail/DCD_9150-55200-00_REV_12_Page_1_REV-block.png",
		finding: "Locating the boards and connectors",
		keywords:
			"electromechanical integration PCB PCBA data control drawings DCD EE ECAD MCAD revision",
	},
	coating: {
		project: "D-Command",
		company: "Digidesign",
		href: "/projects/d-command/#conductive-paint-and-sticky-buttons",
		image: "/assets/r2/d-command/edition-20261217/masking.webp",
		finding: "Conductive paint without sticky buttons",
		detail:
			"I tested the revised coating on all three panels. Resistance was under four ohms corner to corner and the buttons moved freely. I released the tools for texturing.",
		keywords: "EMI shielding conductive coating injection molding paint ABS NPI production release",
	},
	snaps: {
		project: "Wall Plate",
		company: "NOON",
		href: "/projects/wall-plates/#the-cover-could-enter-and-still-come-loose",
		image: "/assets/r2/wall-plates/full-pass-251/y-engagement.webp",
		finding: "How far could the cover move?",
		detail:
			"I used Colin Davis’s tolerance analysis to check allowable travel. A centered snap had 0.30 mm of overlap, but at one end of travel it could miss by 0.13 mm.",
		keywords: "tolerance analysis stackup stack-up snap fit plastic mounting clearance",
	},
	testing: {
		project: "Barbecue",
		company: "Fissler",
		href: "/projects/fissler-bbq/#the-first-four-runs",
		image: "/assets/r2/fissler-bbq/edition-20261215/run-2-chart.png",
		finding: "Logging temperatures in LabVIEW",
		detail:
			"I programmed the controller and thermocouple logging in LabVIEW. Before cooking any food I checked how hot the hinge, housing and mounting screw got.",
		keywords:
			"data acquisition DAQ instrumentation test automation controller thermocouple thermal analysis",
	},
	access: {
		project: "Mini System",
		company: "Kaleidescape",
		href: "/projects/ksystem-120/#getting-the-board-out-again",
		image: "/assets/r2/ksystem-120/edition-20261217/bench-3.webp",
		finding: "Getting the board back out",
		detail:
			"Riveting the drive cages together could trap the board at the back. I asked for both assembly and service sequences while we could still change the layout.",
		keywords: "DFA design for assembly repair maintenance board cage sheet metal",
	},
	dispensing: {
		project: "Dispensers",
		company: "Hyphen",
		href: "/projects/dispensers/#move-the-food-then-control-the-release",
		image: "/assets/r2/dispensers/full-pass-264/mechanism-alternatives.jpg",
		finding: "Getting food to move and letting it go",
		detail:
			"I drew augers, lead screws and paddles for the food dispensers. The prototypes let us look separately at moving the food and releasing it into the bowl.",
		keywords: "food service automation robotics prototyping drive",
	},
	software: {
		project: "EN-OS",
		company: "Portfolio",
		href: "/colophon/en-os/#build",
		image: "",
		finding: "Checking the portfolio build",
		detail:
			"I separated the source material, the reviewed accounts and the generated pages. The build can now stop on unfinished copy or a mismatched evidence file.",
		keywords: "EN-OS ENOS data integrity continuous integration CI build tools",
	},
	weights: {
		project: "Cinema One",
		company: "Kaleidescape",
		href: "/projects/cinema-one/#building-the-first-units-myself",
		image: "/assets/r2/cinema-one/authoring-20260925/img-0444-display.webp",
		finding: "A 190-pound overnight load",
		detail:
			"I put 190 pounds of weight plates on the cover to see what might happen if an installer stood on it. After about ten hours I couldn’t see a bend.",
		keywords: "load test structural sheet metal validation installer",
	},
	ears: {
		project: "Glyph headset",
		company: "Avegant",
		href: "/projects/avegant-glyph/#developing-the-earpads",
		image: "https://assets.eriknorris.com/avegant-glyph/release-2026-10-02/earpad-1600.webp",
		finding: "Grip on acrylic or comfort on ears?",
		detail:
			"The silicone netting held more weight in one bench test. I asked colleagues to try the pads. Nearly everyone preferred the raised dots and soft foam we chose.",
		keywords: "human factors ergonomics wearables user testing comfort",
	},
	xbox: {
		project: "Xbox",
		company: "Microsoft",
		href: "/projects/xbox/#under-the-hard-drive",
		image: "/assets/r2/xbox/edition-20261216/bracket-01.webp",
		finding: "Clearing a dead spot over the power supply",
		detail:
			"I opened up the hard drive bracket so air could reach the power supply underneath. The revised bracket went into production and cleared the dead spot.",
		keywords: "airflow cooling convection hard disk bracket",
	},
	zeus: {
		project: "Zeus server",
		company: "WebTV",
		href: "/projects/webtv-elmer/#where-to-leave-metal",
		image: "/assets/r2/webtv-elmer/full-pass-254/perforation-review.webp",
		finding: "Keeping metal under a heat spreader",
		detail:
			"Mark Carbone spotted holes under the heat spreader in my drawing. We needed contact with the chassis for conduction. Leslie Leland asked me to shift the holes toward the supply.",
		keywords: "heat transfer cooling conduction thermal interface perforation vents",
	},
	paint: {
		project: "C|24 mixing console",
		company: "Digidesign",
		...reviewed("doe"),
		image: "/assets/r2/c24/bubbles/02_side_cap_crisis/step-03-method-a-fix-sm.webp",
		finding: "Keeping side panels straight in the oven",
		keywords: "fixturing fixture tooling paint finishing deformation plastic supplier",
	},
	headband: {
		project: "Glyph headset",
		company: "Avegant",
		href: "/projects/avegant-glyph/#the-outer-headband-tool",
		image: "/assets/r2/avegant-glyph/authoring-2026-09-23-r1/3867d180fa97a0e20f1a-1600.webp",
		finding: "Avoiding a cooling fixture",
		detail:
			"I worked through a hot-runner conversion and tuned the molding process by part weight. The bands held their shape. I used a fixture to check them after cooling.",
		keywords: "plastics injection molding hot runner tool headband DFM NPI tooling process control",
	},
	cover: {
		project: "D-Command",
		company: "Digidesign",
		href: "/projects/d-command/#a-new-board-layout-saved-a-mold",
		image: "/assets/r2/d-command/edition-20261217/stage1.webp",
		finding: "Eliminating a cover and its mold",
		detail:
			"I redrew the board interface for assembly from underneath. The layout changed, the circuit stayed the same and we could leave out the plastic cover and its mold.",
		keywords: "design for assembly DFA cost reduction PCB tooling",
	},
	button: {
		project: "Switch base",
		company: "NOON",
		href: "/projects/bazooka/#why-we-put-the-test-button-back",
		image: "/assets/r2/bazooka/edition-20261216/base-01.webp",
		finding: "Putting the test button back",
		detail:
			"The team dropped the TEST button to clean up the switch face. I showed where the UL specification required it. We had to retool to put it back.",
		keywords: "compliance certification requirements regulatory UL tooling",
	},
	fans: {
		project: "SC48 console",
		company: "Digidesign",
		href: "/projects/sc48/#put-the-side-cover-back-on",
		image: "/assets/r2/sc48/edition-20261216/shell-01.webp",
		finding: "Testing with the cover and filter on",
		detail:
			"Four fans blowing across the chassis worked on the open bench. With the cover and filter on, they fell short. Three fans blowing front to back worked in the 4U chassis.",
		keywords: "airflow cooling fan ventilation chassis packaging thermal analysis testing",
	},
	screw: {
		project: "DV700 Disc Vault",
		company: "Kaleidescape",
		href: "/projects/dv700/#make-the-test-earn-its-conclusion",
		image: "/assets/r2/dv700/full-pass-261/dv700-operation.jpg",
		finding: "The cover got the blame",
		detail:
			"I thought the cover was binding the rollers. A screw I’d installed was pushing the drive out of alignment. With the right screw, discs went in and out again.",
		keywords: "failure analysis root cause troubleshooting alignment disc roller",
	},
	heater: {
		project: "Barbecue",
		company: "Fissler",
		href: "/projects/fissler-bbq/#what-i-recommended-to-frog",
		image: "/assets/r2/fissler-bbq/selected-general/fissler-context-01-xl.webp",
		finding: "Which heater was worth another round?",
		detail:
			"I compared induction with Calrod after food charred near the glass. I recommended another round with Calrod because it was easier to source and I expected it to cost less.",
		keywords: "heating element thermal prototype sourcing cost experiments",
	},
	cup: {
		project: "Portion Cup",
		company: "Hyphen",
		href: "/projects/portion-cup/#where-we-stopped",
		image: "/assets/r2/portion-cup/edition-20261215/cup-01.webp",
		finding: "Stopping a working prototype",
		detail:
			"I designed three synchronized helices to separate cups and tested the transfer into a bowl. We couldn’t control where the cup landed. With customers willing to fill cups by hand, we shelved it.",
		keywords: "automation robotics prototyping feasibility testing screw mechanisms",
	},
	shrinkage: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("process-forensics"),
		image: "/assets/r2/c24/bubbles/02_side_cap_crisis/step-04-validation-report.png",
		finding: "How much did the plastic shrink in paint?",
		keywords: "failure analysis dimensional inspection paint plastics process control",
	},
	supply: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("thermal-architecture"),
		image: "/assets/r2/c24/bubbles/01_origin_story/c24-render-02.png",
		finding: "Keeping a fan out of the mix position",
		keywords: "quiet fanless acoustics external power supply thermal design packaging",
	},
	welding: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("dfa"),
		image: "/assets/r2/c24/bubbles/03_manufacturing_wins/metal-bends.png",
		finding: "Making room to weld the top panel",
		keywords: "sheet metal welding DFA design for assembly fabrication supplier cosmetic finish",
	},
	deviation: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("evidence"),
		image:
			"/assets/r2/c24/bubbles/03_manufacturing_wins/06_23_07_gill_dim_Jetcrown inspection report.png",
		finding: "Which dimensions actually mattered?",
		keywords:
			"inspection tolerance production acceptance change control deviation supplier quality",
	},
	wheel: {
		project: "C|24",
		company: "Digidesign",
		...reviewed("haptics"),
		image: "/assets/r2/c24/bubbles/04_structural_components/bournsem14page3.png",
		finding: "Fitting a jog wheel around an encoder",
		keywords: "control integration kinematics encoder tooling interface haptics",
	},
	strap: {
		project: "Glyph",
		company: "Avegant",
		...reviewed("human-factors"),
		image: "https://assets.eriknorris.com/avegant-glyph/release-2026-10-02/glyph-hero-1600.webp",
		finding: "Taking the weight off the nose",
		keywords: "ergonomics human factors headstrap wearable comfort prototype",
	},
	life: {
		project: "Glyph",
		company: "Avegant",
		...reviewed("life-test"),
		image:
			"https://assets.eriknorris.com/avegant-glyph/page-annotations-2026-10-05/qualification-1-poster.jpg",
		finding: "Which arms failed at 250 cycles?",
		keywords: "accelerated life test reliability lifecycle durability qualification",
	},
	cable: {
		project: "Glyph",
		company: "Avegant",
		...reviewed("mechanism-actuation"),
		image: "/assets/r2/avegant-glyph/authoring-2026-09-23-r1/42b809b4d1f98944e0ef-1600.webp",
		finding: "Protecting a cable in a moving assembly",
		keywords: "cable routing clearance electromechanical lifecycle drop test abrasion",
	},
	emi: {
		project: "SC48",
		company: "Digidesign",
		...reviewed("regulatory"),
		image: "/assets/r2/sc48/hero/sc48-hero-01-xl.webp",
		finding: "Getting the console through EMI testing",
		keywords: "regulatory compliance certification EMI shielding release NPI",
	},
	flatness: {
		project: "M700 Disc Vault",
		company: "Kaleidescape",
		href: "/projects/m700/#a-carousel-that-had-to-fill-release-and-stay-flat",
		image: "/assets/r2/m700/full-pass-260/carousel-inspection.jpg",
		finding: "Rejecting a warped disc carousel",
		detail:
			"The inspection procedure called for quarantine above 2 mm of deflection. I told Sanmina to scrap the failed carousels. The supplier acknowledged the instruction.",
		keywords: "flatness molded disc carousel inspection quarantine supplier quality disposition",
	},
	finish: {
		project: "Cinema One",
		company: "Kaleidescape",
		href: "/projects/cinema-one/#what-counted-as-an-acceptable-finish",
		image: "/assets/r2/cinema-one/edition-20261216/cinema-one-detail-02-xl.webp",
		finding: "Giving the factory a visual standard",
		detail:
			"I cut up ten covers and photographed the bends so we could vote on the finish. I sorted the photographs into a guide that Mark McKenzie approved for Sanmina.",
		keywords: "cosmetic inspection visual quality supplier manufacturing appearance standards",
	},
	glass: {
		project: "Room Director",
		company: "NOON",
		href: "/projects/room-director/#how-to-inspect-curved-glass",
		image: "/assets/r2/room-director/full-pass-250/glass-appearance.webp",
		finding: "Specifying how to measure curved glass",
		detail:
			"I specified which checks needed the glass held in place and which needed it free. The drawing also distinguished first article checks from incoming inspection.",
		keywords: "inspection metrology drawing tolerance fit FAI incoming quality glass",
	},
	drops: {
		project: "Room Director",
		company: "NOON",
		href: "/projects/room-director/#ten-ways-to-land",
		image: "/assets/r2/room-director/edition-20261216/display-27.jpg",
		finding: "Tracking the units behind a drop test",
		detail:
			"All six switches rattled in the first July report. Two different units passed six days later. Those reports alone couldn’t tell us which change worked.",
		keywords: "reliability testing samples drop failure analysis rattle validation",
	},
	click: {
		project: "Extension Switch",
		company: "NOON",
		href: "/projects/extension-switches/#one-report-and-two-answers",
		image: "/assets/r2/extension-switches/full-pass-263/switch-test-rig.webp",
		finding: "Checking the limit behind a passing result",
		detail:
			"I proposed a 7% threshold for the click after cycling. All six keys cleared it on the earlier readings. The later summary said PASS, but the plan still carried the old limits.",
		keywords: "validation force cycling switch reliability qualification criteria test methods",
	},
	optics: {
		project: "Glyph headset",
		company: "Avegant",
		href: "/projects/avegant-glyph/#dust-after-assembly",
		image: "/assets/r2/avegant-glyph/authoring-2026-09-23-r1/5cfe208d3ef724d823e4-1600.webp",
		finding: "Moving the optical check to the end",
		detail:
			"Moving the headset arms pumped air through gaps and could carry dust into the optics. I put the final optical check after the physical tests.",
		keywords: "optical inspection contamination cleanroom production functional test reliability",
	},
	keypad: {
		project: "Room Director",
		company: "NOON",
		href: "/projects/room-director/#the-handoff-and-the-gong",
		image: "/assets/r2/room-director/edition-20261216/face.png",
		finding: "Testing the keypad before the jig closed",
		detail:
			"The jig covered a button we needed to press. Our factory test list called for checking the keypad before loading the switch.",
		keywords: "assembly fixture DFT test sequence keypad functional test production",
	},
	firstArticle: {
		project: "Mini System",
		company: "Kaleidescape",
		href: "/projects/ksystem-120/#what-i-wanted-to-see-on-a-first-article",
		image: "/assets/r2/ksystem-120/edition-20261217/bench-0.webp",
		finding: "Writing the first article procedure",
		detail:
			"I specified two checks. Measure the part against its drawing, then assemble it with the mating parts. That helped separate a supplier correction from a drawing change.",
		keywords:
			"FAI first article inspection tolerance fit process manufacturing NPI supplier quality",
	},
} as const satisfies Record<string, Example>;

// Order the examples for each skill independently. The same case can make two different points.
interface Skill {
	id: string;
	label: string;
	terms: string;
	examples: readonly Example[];
}

export const skills = [
	{
		id: "architecture",
		label: "Product architecture",
		terms:
			"systems design system architecture hardware architecture systems integration mechanical packaging",
		examples: [
			examples.kitchen,
			examples.receiver,
			examples.boards,
			examples.standIn,
			examples.cover,
		],
	},
	{
		id: "dfm",
		label: "DFM & production",
		terms: "manufacturing design for manufacture manufacturability production engineering DFM DFMA",
		examples: [
			examples.pilot,
			examples.pans,
			examples.cover,
			examples.headband,
			examples.coating,
			examples.welding,
			examples.firstArticle,
			examples.finish,
			examples.glass,
			examples.keypad,
			examples.button,
		],
	},
	{
		id: "tooling",
		label: "Tooling & molding",
		terms: "injection molding moulding plastic tooling molds",
		examples: [
			examples.headband,
			examples.cavities,
			examples.paint,
			examples.coating,
			examples.flatness,
		],
	},
	{
		id: "tolerances",
		label: "Tolerances & fit",
		terms: "tolerance analysis mechanical integration fits clearances",
		examples: [
			examples.lid,
			examples.snaps,
			examples.boards,
			examples.pans,
			examples.deviation,
			examples.flatness,
			examples.glass,
			examples.firstArticle,
		],
	},
	{
		id: "thermal",
		label: "Thermal engineering",
		terms: "thermal analysis heat transfer cooling",
		examples: [examples.xbox, examples.fans, examples.zeus, examples.testing, examples.supply],
	},
	{
		id: "mechanisms",
		label: "Mechanism design",
		terms: "mechanisms motion mechanical design",
		examples: [examples.roller, examples.cup, examples.dispensing, examples.cable, examples.wheel],
	},
	{
		id: "testing",
		label: "Testing & failure analysis",
		terms: "test verification validation failure analysis troubleshooting",
		examples: [
			examples.roller,
			examples.screw,
			examples.weights,
			examples.ears,
			examples.optics,
			examples.keypad,
			examples.drops,
			examples.click,
			examples.coating,
			examples.fans,
			examples.shrinkage,
			examples.life,
		],
	},
	{
		id: "serviceability",
		label: "Serviceability",
		terms: "service repair field replacement maintainability design for service",
		examples: [examples.jack, examples.access],
	},
	{
		id: "development",
		label: "Product development",
		terms: "engineering judgment product design prototype prototyping",
		examples: [
			examples.cup,
			examples.heater,
			examples.standIn,
			examples.ears,
			examples.button,
			examples.strap,
			examples.emi,
		],
	},
	{
		id: "software",
		label: "Software & automation",
		terms: "engineering software automation programming",
		examples: [examples.testing, examples.software],
	},
] as const satisfies readonly Skill[];

export type SkillId = (typeof skills)[number]["id"];

export const projectId = (example: Example) =>
	example.href.startsWith("/projects/") ? example.href.split("/")[2] : undefined;

// Keep every result attached to one section, including when multiple examples
// share a project. The colophon has no tile and stays outside project counts.
export const catalogueEvidence = Object.values(examples).map((example) => {
	const groups: readonly Skill[] = skills.filter((skill: Skill) =>
		skill.examples.includes(example),
	);
	return {
		...example,
		id: projectId(example),
		order: Object.fromEntries(groups.map((group) => [group.id, group.examples.indexOf(example)])),
		terms: [
			example.project,
			example.company,
			example.keywords.replace(/\bNPI\b/g, "NPI new product introduction"),
			example.finding,
			example.detail,
			...groups.map((group) => group.label + " " + group.terms),
		]
			.join(" ")
			.toLowerCase(),
	};
});
