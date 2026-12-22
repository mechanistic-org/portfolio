function mount(root, signal) {
	const find = (s) => root.querySelector(s);
	const all = (s) => Array.from(root.querySelectorAll(s));
	const viewer = find("#viewer"),
		canvas = find("#canvas"),
		detail = find("#detail"),
		zoom = find("#zoom");
	function magnify(rx = 0.5, ry = 0.5) {
		const bigger = canvas.classList.toggle("enlarged");
		zoom.textContent = bigger ? "Fit" : "Enlarge";
		if (bigger) {
			canvas.style.setProperty(
				"--full",
				Math.max(canvas.clientWidth * 1.75, detail.naturalWidth) + "px",
			);
			canvas.scrollLeft = rx * canvas.scrollWidth - canvas.clientWidth / 2;
			canvas.scrollTop = ry * canvas.scrollHeight - canvas.clientHeight / 2;
			canvas.focus({ preventScroll: true });
		} else canvas.scrollTo(0, 0);
	}
	for (const link of all(".view")) {
		link.addEventListener("click", (e) => {
			if (!viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
			e.preventDefault();
			find("#viewer-title").textContent = link.dataset.label;
			canvas.classList.remove("enlarged");
			zoom.textContent = "Enlarge";
			detail.alt = link.querySelector("img")?.alt || link.dataset.label;
			detail.dataset.focus = link.dataset.focus || "0.5 0.5";
			detail.src = link.href;
			viewer.showModal();
			canvas.scrollTo(0, 0);
		});
	}
	find("#close").onclick = () => viewer.close();
	zoom.onclick = () => magnify(...detail.dataset.focus.split(" ").map(Number));
	detail.onclick = (e) => {
		const r = detail.getBoundingClientRect();
		const scale = Math.min(r.width / detail.naturalWidth, r.height / detail.naturalHeight);
		magnify(
			0.5 + (e.clientX - r.x - r.width / 2) / (detail.naturalWidth * scale),
			0.5 + (e.clientY - r.y - r.height / 2) / (detail.naturalHeight * scale),
		);
	};
	viewer.addEventListener("click", (e) => {
		if (e.target === viewer) viewer.close();
	});
	viewer.addEventListener("close", () => detail.removeAttribute("src"));
	const vids = all("video");
	for (const v of vids) {
		v.addEventListener("play", () =>
			vids.forEach((w) => {
				if (v !== w && !w.paused) w.pause();
			}),
		);
	}
	const notes = {
		1200: "The earlier gauge had 0.17 mm to spare here. It could pass an opening that caught the edge of the pilot disc.",
		1300: "The nominal body leaves 0.07 mm across both sides. The thicker edge has to get through first.",
		1370: "The edge matched the opening to the precision of the readings.",
		1380: "At its thickest, the edge was about 0.01 mm wider than this opening. The reading varied around the disc.",
		1400: "The revised gauge is 0.03 mm wider than the pilot opening. It would catch a gap the old gauge could miss.",
	};
	root.addEventListener(
		"click",
		(event) => {
			const button = event.target.closest("[data-width-choice]");
			const group = button?.closest(".fit-proof");
			if (!group) return;
			const width = +button.dataset.widthChoice;
			if (!(width in notes)) return;
			group
				.querySelectorAll("[data-width-choice]")
				.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
			group
				.querySelectorAll("[data-profile]")
				.forEach((layer) => (layer.hidden = +layer.dataset.profile !== width));
			const value = group.querySelector("#fit-value");
			const microns = 1370 - width;
			value.textContent =
				(width === 1380 ? "≈ " : "") +
				(microns > 0 ? "+" : microns < 0 ? "−" : "") +
				(Math.abs(microns) / 1000).toFixed(2) +
				" mm";
			value.style.color = microns > 0 ? "#94e0cd" : microns < 0 ? "#ff9a83" : "#ffcf88";
			group.querySelector("#fit-explain").textContent = notes[width];
		},
		{ signal },
	);
	root.addEventListener(
		"click",
		(event) => {
			const control = event.target.closest("[data-cut-case]");
			if (!control) return;
			const el = control.closest("#section-205");
			const key = control.dataset.cutCase;
			el.querySelectorAll("[data-cut-case]").forEach((b) =>
				b.setAttribute("aria-pressed", String(b === control)),
			);
			el.querySelectorAll("[data-cut-view]").forEach(
				(g) => (g.style.display = g.dataset.cutView === key ? "" : "none"),
			);
			el.querySelectorAll("[data-cc-note]").forEach((p) => (p.hidden = p.dataset.ccNote !== key));
		},
		{ signal },
	);
	const toc = find(".article-contents .toc");
	if (toc) {
		const tabs = all(".toc nav a"),
			nodes = tabs.map((x) => find(x.hash));
		const compact = matchMedia("(max-width:58rem)");
		const arrange = () => {
			toc.open = !compact.matches;
		};
		arrange();
		compact.addEventListener("change", arrange, { signal });
		for (const a of tabs)
			a.addEventListener("click", () => {
				if (compact.matches) toc.open = false;
			});
		function mark() {
			const current = Math.max(
				0,
				nodes.findLastIndex((x) => x.getBoundingClientRect().top < 135),
			);
			tabs.forEach((a, i) => {
				a.classList.toggle("is-current", current === i);
				if (current === i) a.setAttribute("aria-current", "location");
				else a.removeAttribute("aria-current");
			});
		}
		window.addEventListener("scroll", mark, { passive: true, signal });
		window.addEventListener("load", mark, { signal });
		mark();
	}

	(() => {
		const controls = {
			seat: [
				"Rev 13 · No washers",
				"Show the raised seat",
				"With no washers the earlier block leaves 0.2 millimeters above the rim.",
			],
			steel: [
				"Mold open",
				"Lower the steel ↓",
				"Each insert leaves one opening. Two neighboring inserts form the divider between openings.",
			],
		};
		for (const button of root.querySelectorAll("[data-flip]")) {
			const group = button.closest(".engineering-plot");
			const state = group.querySelector("[data-state]");
			const original = [
				state.textContent,
				button.textContent,
				group.querySelector("svg").getAttribute("aria-label"),
			];
			const update = controls[button.dataset.flip];
			const note = document.createElement("span");
			note.className = "sr-only";
			note.setAttribute("aria-live", "polite");
			button.after(note);
			button.addEventListener("click", () => {
				const active = group.classList.toggle("changed");
				const [label, action, explanation] = active ? update : original;
				button.setAttribute("aria-pressed", String(active));
				state.textContent = label;
				button.textContent = action;
				note.textContent = explanation;
			});
		}
	})();

	for (const [panel, key, state] of [
		["#maps", "version", "version"],
		["#blade", "steel", "repair"],
		["#widths", "turn", "shifted"],
	]) {
		const container = find(panel);
		const buttons = Array.from(container.querySelectorAll("button[data-" + key + "]"));
		for (const button of buttons)
			button.addEventListener("click", () => {
				container.dataset[state] = button.dataset[key];
				for (const choice of buttons)
					choice.setAttribute("aria-pressed", String(choice === button));
			});
	}
	function showRecord() {
		const target = document.getElementById(location.hash.slice(1));
		if (!target || !root.contains(target)) return;
		const parent = target.closest("details");
		if (parent && !parent.open) {
			parent.open = true;
			requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
		}
	}
	showRecord();
	window.addEventListener("hashchange", showRecord, { signal });
	root.addEventListener(
		"click",
		(event) => {
			const link = event.target.closest('a[href^="#"]');
			if (
				!link ||
				event.defaultPrevented ||
				event.ctrlKey ||
				event.metaKey ||
				event.altKey ||
				event.shiftKey
			)
				return;
			const next = document.getElementById(link.hash.slice(1));
			if (next && root.contains(next) && next.closest("details"))
				next.closest("details").open = true;
		},
		{ signal },
	);
}

function initialize() {
	const root = document.querySelector("[data-vault-article]");
	if (!root || root.dataset.ready) return;
	const controller = new AbortController();
	mount(root, controller.signal);
	root.dataset.ready = "true";
	document.addEventListener("astro:before-swap", () => controller.abort(), { once: true });
}
document.addEventListener("astro:page-load", initialize);
initialize();
