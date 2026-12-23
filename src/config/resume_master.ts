import careerChronology from "../data/careerChronology.json" with { type: "json" };
export type CareerPeriod =
	| { precision: "year"; start: string; end: string | null }
	| { precision: "unknown"; start: null; end: null };
export interface CareerRole {
	id: string;
	company: string;
	canonicalTitle: string;
	location?: string;
	period: CareerPeriod;
	channels: { resumeTitle: string | null; linkedinTitle: string; linkedinCompany: string };
	evidence: { source: string; review: string; note: string };
}
export interface ResumePresentation {
	displayCompany?: string;
	id: string;
	roleIds: string[];
	group?: { company: string; title: string; location: string; period: CareerPeriod };
	blurb: string;
	bullets: string[];
}

// Portfolio #229. December 22 resume selection, private editor revision 14.
export const resumeMaster = {
	header: {
		name: "Erik Norris",
		title: "Staff Mechanical Engineer | Product Architecture",
		tagline: "",
		contact: {
			location: "Redwood City, CA",
			email: "erik@eriknorris.com",
			linkedin: "linkedin.com/in/eriknorris",
			github: "github.com/eriknorris",
			portfolio: "eriknorris.com",
			resume: "resume.eriknorris.com",
			phone: "650.302.5029",
		},
	},
	summary: {
		executive: "I lead mechanical design from the first layout through production. At Hyphen, I worked out how to fit two prep lines into one restaurant counter. A cook could fill one order on top while the Makeline assembled another underneath. When I joined Avegant in July 2015, Glyph headset deliveries were already overdue. I took responsibility for every mechanical part, roughly 40 tools and the reliability program. By March 2016, Avegant reported about 1,000 units shipped.",
	},
	competencies: {
		engineering: [
			"Product architecture and systems integration",
			"Complex surface modeling",
			"Mechanism design and electronics packaging",
			"Tolerance analysis and GD&T",
			"Thermal design and analysis",
			"DFMEA, test planning and failure analysis",
		],
		manufacturing: [
			"DFM/DFA, tooling and NPI",
			"Injection molding, castings and sheet metal",
			"Supplier coordination and pilot builds",
			"First-article inspection and fixture design",
			"Reliability testing and qualification",
		],
		tools: [
			"Creo / Pro/ENGINEER, Onshape, SolidWorks",
			"Agile, Arena and Windchill",
			"BOM and engineering change control",
			"Engineering software and automation",
			"AI-assisted engineering research",
		],
	},
	experience: [
		{
			id: "mechanistic-2022",
			roleIds: ["mechanistic-2022"],
			blurb: "I run an independent mechanical engineering practice. Hyphen has brought me back three times since I was on staff.",
			bullets: [
				"Prepared two Hyphen dispensers for metal 3D printing. I split one hopper into four pieces for printing, machining and welding. Separate CAD models showed where to leave stock and where to machine it away.",
				"Designed one lid to fit two Hyphen pan layouts. I built a handoff site so the team could review ten design iterations, material choices and the remaining decisions before tooling.",
				"Built EN-OS to trace engineering decisions back to drawings, tests and correspondence.",
			],
			displayCompany: "Mechanistic",
		},
		{
			id: "hyphen-2021",
			roleIds: ["hyphen-2021"],
			blurb: "",
			bullets: [
				"Led mechanical design and systems architecture for the Augmented Makeline. Standard connections between cabinets let us configure the line to suit each kitchen and menu.",
				"Laid out the dispensers, refrigeration and electronics along the bowl’s route. The cook kept the full work surface and could reach the assembly area from the front for cleaning.",
				"Defined interfaces with electrical, controls and manufacturing engineers before we ordered prototype parts. My drawings defined the outlines, mounting points and clearances for the motor and display boards.",
				"Co-inventor of Modular System for Food Assembly, US patent 12,213,629, granted February 2025.",
			],
			displayCompany: "Hyphen",
		},
		{
			id: "mechanistic-2018",
			roleIds: ["mechanistic-2018"],
			blurb: "",
			bullets: [
				"Designed a ruggedized IoT module for Lyft’s Bay Wheels eBike program, from system architecture to the sealed housing, electronics packaging and assembly details for outdoor use.",
				"Developed an electric cargo bike from the first vehicle layout through detailed parts and assemblies for prototyping.",
			],
			displayCompany: "Mechanistic",
		},
		{
			id: "noon-2017",
			roleIds: ["noon-2017"],
			blurb: "",
			bullets: [
				"Led mechanical design and reliability for four connected lighting products through EVT and DVT. The Room Director and Extension Switch plugged into a common base that stayed wired in the wall. The wall plate held the base in place. We launched NOON in October 2017.",
				"The Room Director had to feel like a light switch. We mounted the curved glass, touch sensor and display on a floating flexure so you could feel the click.",
				"Set the drop, humidity, thermal shock and vibration test conditions for the base. I challenged a ten-year life requirement that our validation results and supplier guarantees couldn’t support.",
				"When the TEST button came out of the design, I flagged the UL requirement. We recut the tool to put it back.",
				"Glued Extension Switch caps passed drop and crush tests after the tape joint failed. I worked with the factory on fixtures to hold the cap in alignment for at least five hours while the glue cured.",
			],
			displayCompany: "Noon Home",
		},
		{
			id: "avegant-2015",
			roleIds: ["avegant-2015"],
			blurb: "",
			bullets: [
				"Owned the Glyph mechanical bill of materials through tooling, validation and production ramp. With the contract manufacturer and suppliers, I decided which parts could go into the next build and which tools needed more work.",
				"Proposed and tested a removable headstrap, then brought it into production. It took most of the weight off the wearer’s nose and helped hold the display in place.",
				"Worked with the molder to convert the outer headband tool to a hot runner. I tuned the process by part weight so the band held its shape as it cooled without a fixture.",
				"Designed all the assembly fixtures and wrote the inspection procedures and specifications for gaps between parts.",
				"Added a station to cycle the telescoping arms during assembly and check for cable kinks. After shipping began, I put fixes into lifecycle testing on 20 headsets and drop testing on 10 more.",
			],
			displayCompany: "Avegant",
		},
		{
			id: "kaleidescape-2008",
			roleIds: ["kaleidescape-2008"],
			blurb: "",
			bullets: [
				"As Kaleidescape’s sole mechanical engineer on Cinema One, I designed the layout and every part on the mechanical bill of materials. I used molded plastic over a sheet-metal chassis to get the look of machined aluminum.",
				"Built the pilot batch myself before the contract manufacturer was ready. Wrote the assembly instructions and workmanship standards as I went and set up the checks for the line.",
				"Photographed the bends on ten covers and asked the team to vote on the finish. I turned the votes into a visual guide approved for Sanmina to use when inspecting parts.",
				"Wrote the Mini System first-article inspection procedure. When a lid wouldn’t close, I traced the problem to two drawings. Parts made to those drawings could put the holes for the same screw 0.130 inch apart.",
				"Directed Sanmina to scrap failed 320-disc carousels. The inspection procedure required rejection and quarantine when deflection exceeded 2 mm.",
				"Developed a support for the driven roller shaft on an M700 vault that scratched discs. The prototype stopped the scratching on that machine.",
			],
			displayCompany: "Kaleidescape",
		},
		{
			id: "digidesign-2003",
			roleIds: ["digidesign-2003"],
			blurb: "",
			bullets: [
				"Led mechanical engineering and industrial design for the C|24 recording console from a full-size foamcore mock-up through production release. I packaged 24 motorized faders and 16 preamps and defined the mounting points and clearances for 19 circuit board assembly designs.",
				"Used supplier inspection reports to write a deviation allowing specific molded parts into production without rework. I kept the dimensions that controlled fit and function and relaxed selected tolerances.",
				"Developed the C|24 side panel surfaces. On the 003 console, I did all the surfacing and detailed mechanical design, including a curve that crossed the joint between two molded parts.",
				"Led mechanical engineering and industrial design for SC48. We built the computer, mixing engines and audio I/O into the live sound console. The 4U design passed EMI certification and shipped without a separate rack.",
				"Designed the modular stand in seven configurations for D-Control consoles with up to 80 faders. Took over mechanical engineering for the console early in development.",
				"Pressing in threaded hardware bowed the steel fader pans on D-Control. More than half the first 42 failed inspection. I showed how to straighten them over a table edge. We salvaged parts while the supplier changed the insertion sequence and added a flattening step.",
				"Led mechanical engineering on D-Command. We moved the transport switch board under the panel, kept the circuit and eliminated a molded cover and its tool.",
			],
			displayCompany: "Digidesign Avid",
		},
		{
			id: "earlier-work",
			roleIds: [
				"mechanistic-1998",
				"frogdesign-1997",
				"mechanistic-1993",
				"sgi",
				"ep-technologies-1986",
			],
			group: {
				company: "Earlier engineering and repair work",
				title: "",
				location: "Bay Area, CA",
				period: {
					precision: "year",
					start: "1986",
					end: "2003",
				},
			},
			blurb: "Through Mechanistic, I redesigned the hard drive bracket on the original Xbox to get air to the power supply. The production change eliminated a cooling dead spot.\n\nAt frogdesign, I was a mechanical designer on the Vadem Clio convertible computer. Our team had to route the display cable so the screen could move between notebook, tablet and presentation positions.\n\nAt Silicon Graphics, I ran the Product Design lab for three hardware groups. I set up airflow and temperature tests and used FloTHERM to model workstation cooling.\n\nAt EP Technologies, I traced faults in cardiac ablation equipment down to individual components. I went on to supervise electronics production, hire and train staff and schedule builds.\n\nI ran my own four-lift auto repair shop alongside my design work. I specialized in electrical and drivability problems.",
			bullets: [],
			displayCompany: "Earlier engineering and repair work",
		},
	] as ResumePresentation[],
	education: [
		{
			school: "De Anza College",
			degree: "Completed two-year Automotive Technology program in engine controls and diagnostics.",
			details: "",
		},
	],
	recognition: [],
	pdf: {
		url: "https://assets.eriknorris.com/resume/Erik_Norris_Resume_Current.pdf",
		filename: "Erik_Norris_Resume_Current.pdf",
	},
	career: careerChronology.roles as CareerRole[],
};
