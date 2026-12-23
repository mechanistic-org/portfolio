import { examples, type SkillId } from "./skillEvidence";

// Each answer links to the part of the published account that describes the decision.
interface Decision {
	project: string;
	company: string;
	image: string;
	alt: string;
	framing?:
		"contain" | "dimensions" | "paper" | "portrait" | "rack" | "fixture" | "console" | "cutaway";
	title: string;
	body: string;
	link: string;
	href: `/projects/${string}/#${string}`;
}

interface Comparison {
	id: string;
	topic: string;
	question: string;
	answers: [Decision, Decision];
	skill: SkillId;
	consequence: { title: string; body: string; link?: string; href?: Decision["href"] };
}

export const comparisons: Comparison[] = [
	{
		id: "part-or-drawing",
		topic: "Part or drawing",
		question: "Is the part wrong, or is the drawing wrong?",
		answers: [
			{
				...examples.pans,
				alt: "The row of threaded fasteners pressed into the steel fader pan",
				title: "Straighten the pans.",
				body: "We rejected more than half of the first 42 steel fader pans. Pressing in the threaded hardware bowed the steel. I showed how to straighten a pan over a table edge. We salvaged parts while the supplier changed the insertion order and added a flattening step.",
				link: "See how we salvaged the pans",
			},
			{
				...examples.lid,
				alt: "Base and fan tray drawings showing the screw hole heights measured from the bottom",
				framing: "dimensions",
				title: "Check the drawings.",
				body: "The fan bracket held the lid open. I put the drawings side by side. Both parts could be right to print and the holes for the same screw would still miss by 0.130 inch. On the revised drawings they missed by 0.005. I could live with that.",
				link: "Compare the hole locations",
			},
		],
		skill: "tolerances",
		consequence: {
			title: "Two checks at the factory",
			body: "I wrote the first article inspection procedure for the Mini System. Measure the part against its drawing. Then put it together with the parts it has to fit. If the drawing was wrong, we had to revise it and check the assembly again.",
			link: "Read the inspection procedure",
			href: examples.firstArticle.href,
		},
	},
	{
		id: "boards",
		topic: "Working without boards",
		question: "How far can we get without a working board?",
		answers: [
			{
				...examples.kitchen,
				image: "/assets/r2/makeline/full-pass-265/motor-pcb-interface.jpg",
				framing: "paper",
				alt: "Motor board drawing with the 96 by 35 millimeter outline, mounting holes and a note about the holes to omit",
				title: "Give layout a place to start.",
				body: "Before we ordered parts for the Makeline prototype, I drew the motor board outline. It was 96 by 35 millimeters. I located the mounting holes and marked the half-millimeter holes to leave out.",
				link: "Look at the motor board drawing",
			},
			{
				...examples.standIn,
				alt: "Open Mini System chassis with the drives, boards, power supply and cabling in place",
				title: "Give me a reject.",
				body: "The electrical engineers needed working boards to run the system. I needed to see if I could get one into the chassis. A rejected bare board would do. Put the connectors and the tallest parts on it and I could check the clearances.",
				link: "Look inside the chassis",
			},
		],
		skill: "architecture",
		consequence: {
			title: "Who could keep working",
			body: "At Hyphen the electrical team could lay out the board once we’d agreed on where it had to fit. At Kaleidescape they could keep the good boards on the bench while I checked the fit.",
			link: "See the interface drawings for C|24",
			href: examples.boards.href,
		},
	},
	{
		id: "acceptance",
		topic: "Accept or reject",
		question: "Can we use a part that’s out of spec?",
		answers: [
			{
				...examples.deviation,
				alt: "Jetcrown’s measured dimensions marked on the C|24 gill and side cap drawings",
				framing: "paper",
				title: "Open up a few tolerances.",
				body: "The drawings called out dimensions the molded parts didn’t need to hold. I used Jetcrown’s inspection reports to write a deviation. I dropped some checks and opened up selected tolerances, keeping the ones that controlled fit and function.",
				link: "Read the acceptance decision",
			},
			{
				...examples.flatness,
				alt: "The M700 disc carousel with its disc slots and numbered gates",
				framing: "paper",
				title: "Hold the line at two millimeters.",
				body: "A warped carousel could interfere with a disc on its way in or out. The flatness check called for setting the part on a flat surface and measuring the high spots. Over two millimeters, the part went into quarantine.",
				link: "See the carousel checks",
			},
		],
		skill: "tolerances",
		consequence: {
			title: "What the suppliers could do next",
			body: "The deviation let us use the specified C|24 parts without rework. Sanmina acknowledged my instruction to scrap the rejected carousels. I can’t confirm how many they scrapped.",
		},
	},
	{
		id: "cooling",
		topic: "Where heat goes",
		question: "Would more holes help it cool?",
		answers: [
			{
				...examples.xbox,
				alt: "The orange Xbox hard drive bracket over the blue power supply",
				framing: "cutaway",
				title: "Open up the drive bracket.",
				body: "The hard drive sat right over the power supply. The orange bracket was in the way of the cooling air. I opened up the bracket to get air down into the dead spot underneath.",
				link: "Lift the drive bracket",
			},
			{
				...examples.zeus,
				alt: "Leslie Leland’s markup moves ventilation holes away from the heat spreader",
				framing: "paper",
				title: "Leave metal under the board.",
				body: "Mark Carbone spotted a problem in my drawing. The heat spreader might touch the chassis in only a few places. A hole in the wrong spot could cost us that contact. Leslie Leland asked me to move the holes over toward the power supply.",
				link: "Read the marked-up drawing",
			},
		],
		skill: "thermal",
		consequence: {
			title: "From the drawing to the shop",
			body: "The Xbox bracket went into production and cleared the dead spot. Four days after the first fax to WebTV I sent the shop the files for the base, the cover and a new fan bracket.",
		},
	},
	{
		id: "standards",
		topic: "Inspection standards",
		question: "How do you tell a factory what’s good enough?",
		answers: [
			{
				...examples.finish,
				alt: "The surface of a Cinema One cover beside a scale in the finish review",

				title: "Show them the borderline cases.",
				body: "The finish swirled where the silver cover bent. How much was too much? I cut up ten covers, set each bend parallel to the camera sensor and photographed it straight on. I numbered the pictures and asked people to vote.",
				link: "See the finish samples",
			},
			{
				...examples.glass,
				alt: "The appearance drawing for the curved glass on the Room Director",
				framing: "paper",
				title: "Tell them how to hold the glass.",
				body: "The reading you get on thin, curved glass depends on how you hold it. On my drawing I specified flatness with the glass free. For the other dimensions I wanted the part held in place after surface treatment.",
				link: "Read the glass specification",
			},
		],
		skill: "dfm",
		consequence: {
			title: "What the inspector had in hand",
			body: "I turned our votes into a photo guide that Mark McKenzie approved for Sanmina. On the glass drawing I marked which dimensions to check on the first articles and which ones to check on incoming parts.",
		},
	},
	{
		id: "fixtures",
		topic: "Holding the shape",
		question: "Should we hold the plastic in shape?",
		answers: [
			{
				...examples.paint,
				alt: "Long console side panels hanging upright on the supplier’s paint rack",
				framing: "rack",
				title: "Stand the panels on end.",
				body: "I worked with Jetcrown on how to support the console’s long side panels while the paint baked. Even with three supports underneath, the panels twisted. They came out straighter standing up.",
				link: "See the factory trials",
			},
			{
				...examples.headband,
				alt: "The curved outer headband in the metal fixture I designed for inspection",
				framing: "fixture",
				title: "Let the headband cool on its own.",
				body: "The molder wanted to hold each band in a fixture as it cooled. I tuned the molding process by the weight of the part as it came out of the tool. We got the bands to hold their shape as they cooled.",
				link: "Look inside the mold",
			},
		],
		skill: "tooling",
		consequence: {
			title: "Two different jobs for a fixture",
			body: "At Jetcrown, standing the parts up helped with twist. We still had to check how much length they lost in paint. At Avegant I designed a fixture to check the band after it had cooled.",
			link: "Read the inspection results",
			href: examples.shrinkage.href,
		},
	},
	{
		id: "parts",
		topic: "Taking parts out",
		question: "Can we leave that part out?",
		answers: [
			{
				...examples.cover,
				alt: "Switches and knobs mounted on circuit boards underneath the panels of D-Command",
				title: "One less mold to build.",
				body: "We decided to mount the switch board from underneath. I redid the control drawing and the board needed a new layout. The circuit stayed the same. We could drop a plastic cover and the mold we’d need to make it.",
				link: "See where the board went",
			},
			{
				...examples.button,
				alt: "Small amber TEST button in the base with the wall control removed",
				title: "The button had to go back.",
				body: "The executive team thought the little TEST button spoiled the look of the switch. They decided to take it out. I pointed out where the UL specification required it. We had to retool to put it back.",
				link: "Find the TEST button",
			},
		],
		skill: "dfm",
		consequence: {
			title: "Where the change landed",
			body: "On D-Command we spent the effort on a board layout and avoided a mold. At NOON we had to cut the tool again. We also had to make sure the button sprang back and opened the switch when somebody pulled the control out.",
		},
	},
	{
		id: "service",
		topic: "Service access",
		question: "How much has to come apart to replace it?",
		answers: [
			{
				...examples.access,
				alt: "The board at the back of the Mini System drive cage beside the three fans",
				title: "Show me how the board comes out.",
				body: "Four disk cartridges plugged into a board at the back of the drive cage. We could rivet the inner and outer cages together first. Could we still get the board in? What would it take to get it out again?",
				link: "See the drive cage",
			},
			{
				...examples.jack,
				framing: "paper",
				alt: "The July engineering change order for the C|24 headphone jack mounting",
				title: "Keep the jack replaceable.",
				body: "A headphone plug sticking out of the console could take a hit. I mocked up a recess. Product management turned it down. The molded ends of different plugs made the recess awkward to use.",
				link: "Read the mounting change",
			},
		],
		skill: "serviceability",
		consequence: {
			title: "What the service team needed",
			body: "On the Mini System I asked for both sequences, assembly and service. On C|24, Arndt Hufenbach, Manufacturing and I kept pushing for service access. I designed the field-replaceable jack that shipped.",
		},
	},
	{
		id: "sequence",
		topic: "Test sequence",
		question: "When should we run the check?",
		answers: [
			{
				...examples.keypad,
				alt: "The front of a NOON Room Director with its keypad",
				framing: "contain",
				title: "Before the switch goes in the jig.",
				body: "One of the keypad checks called for pressing a button on the Room Director. As soon as the operator closed the test jig, it covered that button.",
				link: "See the factory handoff",
			},
			{
				...examples.optics,
				alt: "The optical modules and cable path inside a Glyph headset",

				title: "After the arms have moved.",
				body: "Slide the arms on a Glyph in and out and you could feel the air moving. Dust could get into an assembly that had already passed optical inspection. I closed up gaps, but I never got rid of the pumping entirely.",
				link: "Follow the dust path",
			},
		],
		skill: "testing",
		consequence: {
			title: "Where to put the check",
			body: "At NOON we asked the factory to check the keypad first. At Avegant I moved final optical inspection to the end of the clean-area tests. A check at the start would have missed the dust we could introduce ourselves.",
		},
	},
	{
		id: "covers",
		topic: "Checking a diagnosis",
		question: "What changed when the cover went on?",
		answers: [
			{
				...examples.fans,
				alt: "SC48 console housing with its sloping panel, end covers and front bolster",
				framing: "console",
				title: "We had to test it closed.",
				body: "Four fans blowing across the shallower chassis kept the electronics cool until we put the side cover and filter back on. Three fans blowing front to back did the job. We still had to listen to them from the mix engineer’s seat.",
				link: "Follow the cooling tests",
			},
			{
				...examples.screw,
				alt: "A disc entering the front slot of the DV700 vault",
				framing: "paper",
				title: "I’d put in the wrong screw.",
				body: "I thought the cover was making the rear rollers bind. A screw I’d installed was too long and pushed the optical drive out of alignment. With the right screw, discs went in and came out again. I took back my diagnosis.",
				link: "Read the correction",
			},
		],
		skill: "testing",
		consequence: {
			title: "What we carried forward",
			body: "We chose a 4U enclosure for SC48. It passed EMI testing and shipped. On the vault I recorded the correction so my setup error wouldn’t send us looking for a new cover design.",
			link: "See what shipped",
			href: examples.emi.href,
		},
	},
	{
		id: "reports",
		topic: "Reading a PASS",
		question: "The report went from FAIL to PASS. What changed?",
		answers: [
			{
				...examples.drops,
				alt: "The cracked display on Room Director number 27 after its drop test",

				title: "Two different switches.",
				body: "All six Room Directors rattled in the July 4 drop test. Number 27 also cracked its display. All six still worked. Six days later two Room Directors passed in all ten directions. Neither was one of the original six.",
				link: "Compare the two sample sets",
			},
			{
				...examples.click,
				alt: "A row of NOON switches under the actuators on the cycling rig",

				title: "Two different limits.",
				body: "After 54,750 cycles, only one of six keys cleared the 15% click threshold in each direction. The tables already showed a lower limit than the report cover. I proposed using 7%. The same readings put all six above it in both directions.",
				link: "Compare the limits and readings",
			},
		],
		skill: "testing",
		consequence: {
			title: "What the reports could establish",
			body: "I couldn’t credit a design change for the drop result. The click test summary said PASS alongside my proposal. The plan still had the old numbers. I can’t tell from that workbook whether the new limit was approved or anyone reran the test.",
		},
	},
	{
		id: "prototypes",
		topic: "Knowing when to stop",
		question: "The prototype works. Do we keep going?",
		answers: [
			{
				...examples.heater,
				alt: "Round meat cage with one side of the Fissler barbecue open",
				framing: "portrait",
				title: "I recommended another round.",
				body: "The meat cooked through, but it charred near the glass. I thought induction might help with the hot spots. After checking prices and availability, I recommended we keep working with Calrod heaters. They were easier to source and I expected them to cost less.",
				link: "Read my recommendation",
			},
			{
				...examples.cup,
				alt: "Three screws release the orange portion cup while supporting the two cups above it",
				framing: "portrait",
				title: "We took it off the roadmap.",
				body: "I tested the mechanism. It separated one cup, carried it to the ramp and dropped it into a bowl. Where would it land? Maybe right in the guacamole. We were adding a lot of machinery for a result we couldn’t control.",
				link: "See where we stopped",
			},
		],
		skill: "development",
		consequence: {
			title: "Where we left it",
			body: "At Frog I could put a working model and ten test runs in front of the designers. Even cooking was still open when I left. At Hyphen we shelved the mechanism. Our clients were willing to keep filling cups by hand.",
		},
	},
];
