// All projects: search, project types and a career map that follows the list.
// Every tile is a plain link, so the page works without any of this.
const fold = (text) =>
	text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.trim();
const typing = (el) =>
	el instanceof HTMLElement &&
	(el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

function mountCatalogue(root) {
	const controller = new AbortController();
	const { signal } = controller;
	const on = (target, type, listener, options = {}) =>
		target.addEventListener(type, listener, { signal, ...options });
	const $ = (selector) => root.querySelector(selector);
	const tiles = [...root.querySelectorAll(".tile")];
	const tileById = new Map(tiles.map((li) => [li.dataset.id, li]));
	const chapters = [...root.querySelectorAll(".chapter")];
	const input = $("#find");
	const tally = $(".find .tally");
	const announce = $("#tally");
	const empty = $(".empty");
	const companyButtons = [...root.querySelectorAll(".companies button")];
	const company = $(".company-select select");
	const skill = $(".skill-select select");
	const [companyView, skillView] = root.querySelectorAll(".catalogue-views a");
	const menu = $(".skill-menu");
	const choices = [...menu.querySelectorAll("a")];
	const results = $(".skill-results");
	const list = $(".skill-list");
	const related = [...results.querySelectorAll(".related-decisions [data-skill]")];
	const examples = [...list.children].map((el) => ({
		el,
		tile: tileById.get(el.dataset.project),
		order: JSON.parse(el.dataset.order),
		terms: fold(el.dataset.terms),
	}));
	const copy = $(".copy-link");
	const preview = $(".map-preview");
	const tierButtons = [...root.querySelectorAll(".tier")];
	const rail = $(".rail");
	const band = $(".band");
	const map = $(".map");
	const layer = $(".map-pips");
	const tics = $(".map-tics");
	const dates = $(".map-dates");
	const range = $(".map-range");
	const tip = $(".map-tip");
	const hud = document.getElementById("universal-hud");
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const total = tiles.length;
	const px = (n) => n + "px";
	const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
	const motion = () => (reduced.matches ? "instant" : "smooth");

	// The map and the sheet are two entrances to the same project. Real links
	// make direct clicks, modified clicks and the browser's context menu agree.
	const startYear = Number(layer.dataset.start);
	const endYear = Number(layer.dataset.end);
	const pips = [...layer.querySelectorAll("a")].map((el, i) => {
		const id = el.dataset.mark;
		const tile = tileById.get(id);
		return {
			i,
			el,
			id,
			tile,
			x: Number(el.dataset.x),
			tint: el.style.getPropertyValue("--tint"),
			deep: el.dataset.tier === "deep",
			label: tile.querySelector(".name").textContent,
			period: tile.querySelector(".meta span").textContent,
			company: tile.closest(".chapter").querySelector("h2").textContent,
		};
	});
	const pipById = new Map(pips.map((d) => [d.id, d]));

	// Filters live in the address, so a search can be shared and survives Back.
	const params = new URLSearchParams(location.search);
	let query = params.get("q") ?? "";
	company.value = params.get("company") ?? "";
	if (company.selectedIndex < 0) company.value = "";
	skill.value = params.get("skill") ?? "";
	if (skill.selectedIndex < 0) skill.value = "";
	const bySkill = Boolean(skill.value);
	root.classList.toggle("by-skill", bySkill);
	if (bySkill) companyView.removeAttribute("aria-current");
	(bySkill ? skillView : companyView).setAttribute("aria-current", "page");
	menu.hidden = results.hidden = !bySkill;
	if (bySkill) {
		list.after(empty);
		empty.querySelector(".no-match").textContent = "No matching examples";
		for (const option of company.options) option.textContent = option.dataset.name;
		for (const button of tierButtons)
			button.lastElementChild.textContent =
				button.dataset.tier === "deep" ? "Deep dives" : "Project notes";
		empty.querySelector("button").textContent = "Clear filters";
		input.placeholder = "Search";
	} else {
		// One source of links. Company searches reveal the same examples inline.
		for (const { el, tile } of examples) {
			if (tile) {
				el.className = "tile-evidence";
				for (const media of el.querySelectorAll("img,svg,.skill-project,.skill-monogram"))
					media.remove();
				tile.append(el);
			} else empty.before(el);
		}
	}
	const only = params.get("show") ?? params.get("type");
	const tiers = { deep: only !== "notes" && only !== "note", note: only !== "deep" };
	input.value = query;

	// A chapter's counts say how much of it the current filter shows.
	function count(span, shown, one, many) {
		if (!span) return;
		const all = Number(span.dataset.total);
		const noun = all === 1 ? one : many;
		span.hidden = shown === 0;
		span.textContent = shown === all ? `${all} ${noun}` : `${shown} of ${all} ${noun}`;
	}

	function resultsSummary(n, projects) {
		return `${n} ${n === 1 ? "example" : "examples"} · ${projects} ${projects === 1 ? "project" : "projects"}`;
	}
	function apply() {
		let shown = 0;
		const words = fold(query).split(/\s+/).filter(Boolean);
		const includesTile = (tile) =>
			tiers[tile.dataset.tier] && (!company.value || tile.dataset.company === company.value);
		const matched = new Set();
		const counts = new Map();
		const active = [];
		// Each word must match this example or its project. Never combine two
		// different pieces of evidence to manufacture a search result.
		for (const item of examples) {
			const { el, tile, terms, order } = item;
			const eligible = tile ? includesTile(tile) : !company.value && tiers.deep && tiers.note;
			const found =
				eligible &&
				words.every((word) => terms.includes(word) || tile?.dataset.terms.includes(word));
			if (found) {
				for (const id of Object.keys(order)) counts.set(id, (counts.get(id) || 0) + 1);
			}
			const relevant = bySkill
				? Object.hasOwn(order, skill.value)
				: words.some(
						(word) =>
							terms.includes(word) &&
							(word.length >= 3 || (tile && !tile.dataset.terms.includes(word))),
					);
			el.hidden = !found || !relevant;
			if (!el.hidden) {
				active.push(item);
				if (tile) matched.add(tile);
			}
		}
		if (bySkill) {
			active.sort((a, b) => a.order[skill.value] - b.order[skill.value]);
			list.append(...active.map((item) => item.el));
			results.querySelector("h2").textContent = skill.selectedOptions[0].textContent;
			results.querySelector("header span").textContent = resultsSummary(
				active.length,
				matched.size,
			);
			for (const choice of choices) {
				const id = choice.dataset.skill;
				choice.querySelector("span").textContent = counts.get(id) || 0;
				if (id === skill.value) choice.setAttribute("aria-current", "location");
				else choice.removeAttribute("aria-current");
			}
			for (const link of related) link.hidden = link.dataset.skill !== skill.value;
		}
		for (const li of tiles) {
			const match =
				matched.has(li) ||
				(!bySkill && includesTile(li) && words.every((word) => li.dataset.terms.includes(word)));
			li.hidden = !match;
			pipById.get(li.dataset.id)?.el.classList.toggle("out", !match);
			if (match) shown++;
		}
		root.classList.toggle("evidence-mode", !bySkill && matched.size > 0);
		for (const chapter of chapters) {
			const open = [...chapter.querySelectorAll(".tile:not([hidden])")];
			const deep = open.filter((li) => li.dataset.tier === "deep").length;
			chapter.hidden = bySkill || !open.length;
			count(chapter.querySelector(".count-deep"), deep, "deep dive", "deep dives");
			count(
				chapter.querySelector(".count-note"),
				open.length - deep,
				"project note",
				"project notes",
			);
		}
		for (const button of tierButtons)
			button.setAttribute("aria-pressed", String(tiers[button.dataset.tier]));
		for (const button of companyButtons)
			button.setAttribute("aria-pressed", String(button.dataset.company === company.value));
		const searching = Boolean(query.trim());
		tally.textContent = searching && !bySkill ? `${shown} of ${total}` : "";
		announce.textContent = bySkill
			? resultsSummary(active.length, matched.size)
			: shown < total
				? `${shown} of ${total} projects shown`
				: `${total} projects`;
		empty.hidden = active.length > 0 || shown > 0;
		empty.querySelector(".empty-query").hidden = !searching;
		empty.querySelector("q").textContent = query.trim();
		const url = new URL(location.href);
		url.searchParams.delete("type");
		url.searchParams.delete("sort");
		if (company.value) url.searchParams.set("company", company.value);
		else url.searchParams.delete("company");
		if (skill.value) url.searchParams.set("skill", skill.value);
		else url.searchParams.delete("skill");
		if (searching) url.searchParams.set("q", query.trim());
		else url.searchParams.delete("q");
		const show = tiers.deep && tiers.note ? "" : tiers.deep ? "deep" : "notes";
		if (show) url.searchParams.set("show", show);
		else url.searchParams.delete("show");
		const viewUrl = new URL(url);
		viewUrl.hash = "";
		viewUrl.searchParams.delete("skill");
		companyView.href = viewUrl.href;
		for (const choice of choices) {
			viewUrl.searchParams.set("skill", choice.dataset.skill);
			choice.href = viewUrl.href;
		}
		const firstChoice = choices.find((choice) => counts.has(choice.dataset.skill)) ?? choices[0];
		skillView.href = bySkill ? url.href : firstChoice.href;
		if (url.href !== location.href) history.replaceState(history.state, "", url);
		clearHover();
	}

	// Keep the first result in view when a search shortens the page.
	function reveal() {
		if (bySkill) {
			if (root.getBoundingClientRect().top < 0)
				root.scrollIntoView({ block: "start", behavior: "instant" });
			return;
		}
		const first = chapters.find((chapter) => !chapter.hidden) ?? empty;
		const line = parseFloat(getComputedStyle(root).getPropertyValue("--stuck")) || 0;
		const top = first.getBoundingClientRect().top;
		if (top < line) window.scrollBy({ top: top - line - 8, behavior: "instant" });
	}

	// Frames on screen slide to their new places; the rest of the page cross-fades.
	let animating = false;
	let filterPointer = null;
	const previewDelay = 150;
	// View transitions send pointer movement to the full-page overlay. Hit-test
	// the last position against the new layout even if the mouse has stopped.
	on(document, "pointermove", (event) => {
		if (!animating) return;
		filterPointer = event.pointerType === "touch" || event.buttons ? null : event;
	});
	on(document, "pointerleave", () => (filterPointer = null));
	on(window, "blur", () => (filterPointer = null));
	function animate(update) {
		if (bySkill || animating || !document.startViewTransition || reduced.matches) return update();
		const named = [];
		for (const li of tiles) {
			if (li.hidden) continue;
			const box = li.getBoundingClientRect();
			if (box.bottom < -160 || box.top > innerHeight + 160) continue;
			li.style.viewTransitionName = "catalogue-" + li.dataset.id;
			named.push(li);
		}
		const html = document.documentElement;
		const finish = () => {
			animating = false;
			for (const li of named) li.style.viewTransitionName = "";
			html.classList.remove("catalogue-filtering");
			if (filterPointer && !signal.aborted) {
				const { clientX, clientY, timeStamp } = filterPointer;
				filterPointer = null;
				const square = pipOf(document.elementFromPoint(clientX, clientY));
				inspect(square, performance.now() - timeStamp >= previewDelay);
			}
		};
		animating = true;
		html.classList.add("catalogue-filtering");
		try {
			document.startViewTransition(update).finished.then(finish, finish);
		} catch {
			finish();
			update();
		}
	}

	let typingTimer = 0;
	on(input, "input", () => {
		query = input.value;
		clearTimeout(typingTimer);
		typingTimer = setTimeout(
			() =>
				animate(() => {
					apply();
					reveal();
				}),
			130,
		);
	});
	on(input, "keydown", (event) => {
		if (event.key === "Escape") {
			if (!input.value) return input.blur();
			event.preventDefault();
			input.value = query = "";
			clearTimeout(typingTimer);
			animate(apply);
		} else if (event.key === "Enter") {
			// Enter moves from the search to the first result.
			clearTimeout(typingTimer);
			query = input.value;
			apply();
			const first = bySkill
				? $(".skill-list a:not([hidden])")
				: (tiles.find((li) => !li.hidden)?.querySelector("a") ?? $(".skill-example:not([hidden])"));
			if (!first) return;
			event.preventDefault();
			first.focus({ preventScroll: true });
			first.scrollIntoView({ block: "center", behavior: motion() });
		}
	});
	on(document, "keydown", (event) => {
		if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
		if (typing(event.target)) return;
		event.preventDefault();
		input.focus();
		input.select();
	});
	for (const button of tierButtons)
		on(button, "click", () => {
			const tier = button.dataset.tier;
			const other = tier === "deep" ? "note" : "deep";
			// Never show nothing: switching off the only visible type shows the other.
			if (tiers[tier] && !tiers[other]) {
				tiers[tier] = false;
				tiers[other] = true;
			} else tiers[tier] = !tiers[tier];
			animate(apply);
		});
	const filterSelection = () =>
		animate(() => {
			apply();
			reveal();
		});
	on(company, "change", filterSelection);
	on(skill, "change", filterSelection);
	for (const choice of choices)
		on(choice, "click", (event) => {
			if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
			event.preventDefault();
			skill.value = choice.dataset.skill;
			filterSelection();
		});
	for (const button of companyButtons)
		on(button, "click", () => {
			company.value = button.dataset.company === company.value ? "" : button.dataset.company;
			filterSelection();
		});
	let copiedTimer = 0;
	on(copy, "click", async () => {
		const label = copy.querySelector("span");
		clearTimeout(typingTimer);
		apply();
		clearTimeout(copiedTimer);
		try {
			await navigator.clipboard.writeText(location.href);
			label.textContent = "Link copied";
		} catch {
			label.textContent = "Copy the address bar";
		}
		copiedTimer = setTimeout(() => (label.textContent = "Copy link"), 2200);
	});
	on(empty.querySelector("button"), "click", () => {
		company.value = "";
		input.value = query = "";
		tiers.deep = tiers.note = true;
		animate(apply);
		input.focus();
	});

	// The map: the homepage's career layout, compressed into the rail.
	let geom = [];
	let size = 7;
	let width = 0;
	function layout() {
		const keyboardPreview = !preview.hidden && layer.contains(document.activeElement);
		clearHover();
		width = map.clientWidth;
		const height = map.clientHeight;
		if (!width || !height) return;
		const lines = width < 600 ? 5 : width < 900 ? 4 : 3;
		const delta = height / lines;
		size = Math.max(4, Math.min(delta - 3, 9));
		const gap = size + 3;
		const area = (fraction) => 6 + (width - 12) * fraction;
		const forward = pips.map((d) => area(d.x));
		const backward = forward.slice();
		const N = pips.length;
		// Balanced passes spread simultaneous starts around their true dates.
		for (let i = lines; i < N; i++)
			forward[i] = Math.max(forward[i], forward[i - lines] + gap, forward[i - 1]);
		for (let i = N - lines - 1; i >= 0; i--)
			backward[i] = Math.min(backward[i], backward[i + lines] - gap, backward[i + 1]);
		geom = pips.map((d, i) => {
			const x = Math.round((forward[i] + backward[i]) / 2);
			const y = Math.round(((i % lines) + 0.5) * delta);
			d.el.style.setProperty("--x", px(x));
			d.el.style.setProperty("--y", px(y));
			return { x, y };
		});
		layer.style.setProperty("--size", px(size));
		tics.replaceChildren();
		dates.replaceChildren();
		const years = [startYear];
		for (let year = Math.ceil((startYear + 3) / 5) * 5; year <= endYear - 4; year += 5)
			years.push(year);
		years.push(endYear);
		for (const year of years) {
			const x = area((year - startYear) / (endYear - startYear));
			const tic = document.createElement("i");
			tic.style.left = px(x);
			tics.appendChild(tic);
			const edge = year === startYear || year === endYear;
			if (!edge && ((width < 600 && year % 10) || x < 44 || x > width - 66)) continue;
			const label = document.createElement("span");
			label.textContent = year === endYear ? "Present" : String(year);
			label.style.left = px(year === startYear ? 0 : year === endYear ? width : x);
			dates.appendChild(label);
		}
		measure();
		frame();
		if (keyboardPreview) inspect(pipOf(document.activeElement), true);
	}

	// The frame on the map spans the projects currently on screen.
	const visible = new Set();
	let observer = null;
	let stuckAt = -1;
	function measure() {
		const nav = hud?.offsetHeight || 69;
		const contents = getComputedStyle(rail).display === "contents";
		const stuck = nav + (contents ? band.offsetHeight : rail.offsetHeight);
		root.style.setProperty("--nav", px(nav));
		root.style.setProperty("--stuck", px(stuck));
		if (stuck === stuckAt) return;
		stuckAt = stuck;
		observer?.disconnect();
		visible.clear();
		observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) visible.add(entry.target.dataset.id);
					else visible.delete(entry.target.dataset.id);
				}
				frame();
			},
			{ rootMargin: `-${stuck}px 0px 0px 0px` },
		);
		for (const li of tiles) observer.observe(li);
	}
	function frame() {
		if (!geom.length) return;
		let lo = Infinity;
		let hi = -Infinity;
		for (const id of visible) {
			const d = pipById.get(id);
			if (!d || d.tile.hidden) continue;
			lo = Math.min(lo, geom[d.i].x);
			hi = Math.max(hi, geom[d.i].x);
		}
		if (lo === Infinity) return range.classList.remove("live");
		const pad = size / 2 + 3;
		range.style.left = px(lo - pad);
		range.style.width = px(hi - lo + pad * 2);
		range.classList.add("live");
	}

	// Pointing at a frame marks its pip; pointing at the map marks the frame.
	let lit = null;
	let dwell = 0;
	function clearHover() {
		clearTimeout(dwell);
		preview.hidden = true;
		if (!lit) return;
		lit.pip.el.classList.remove("on");
		lit.tile?.classList.remove("lit");
		tip.hidden = true;
		lit = null;
	}
	function hover(d, tile = null) {
		if (lit?.pip === d && lit.tile === tile) return;
		clearHover();
		if (!d || !geom.length) return;
		lit = { pip: d, tile };
		d.el.classList.add("on");
		tile?.classList.add("lit");
		tip.dataset.tier = d.deep ? "deep" : "note";
		tip.style.setProperty("--pip", d.tint);
		const name = document.createElement("span");
		name.textContent = d.label + " · " + d.period;
		const kind = document.createElement("small");
		kind.textContent = d.deep ? "Deep dive" : "Project note";
		tip.replaceChildren(name, kind);
		tip.hidden = false;
		const half = tip.offsetWidth / 2;
		tip.style.left = px(clamp(geom[d.i].x, half, width - half));
	}
	const tileOf = (event) => event.target.closest?.(".tile");
	on(root, "pointerover", (event) => {
		const li = event.pointerType === "touch" ? null : tileOf(event);
		if (li) hover(pipById.get(li.dataset.id));
	});
	on(root, "pointerout", (event) => {
		const li = tileOf(event);
		if (li && !li.contains(event.relatedTarget) && lit?.pip.id === li.dataset.id) clearHover();
	});
	on(root, "focusin", (event) => {
		const li = tileOf(event);
		if (li) hover(pipById.get(li.dataset.id));
	});
	on(root, "focusout", (event) => {
		if (tileOf(event)) clearHover();
	});
	// The small label tracks the pointer immediately. Only a deliberate pause
	// requests the photograph and opens the larger preview, even outside a filter.
	function showPreview(d) {
		const image = d.tile.querySelector(".frame img");
		const media = preview.querySelector(".preview-media");
		media.replaceChildren();
		media.hidden = !image;
		if (image) {
			const thumbnail = image.cloneNode();
			thumbnail.removeAttribute("srcset");
			thumbnail.loading = "eager";
			media.dataset.type = image.parentElement.dataset.type;
			media.appendChild(thumbnail);
		}
		preview.style.setProperty("--pip", d.tint);
		preview.querySelector("strong").textContent = d.label;
		preview.querySelector(".preview-meta").textContent = [
			d.company,
			d.period,
			d.deep ? "Deep dive" : "Project note",
		].join(" · ");
		preview.querySelector("p").textContent =
			d.tile.querySelector(".tile-evidence:not([hidden]) strong")?.textContent ||
			d.tile.querySelector(".hook, .gist span")?.textContent ||
			"";
		tip.hidden = true;
		preview.hidden = false;
		const half = preview.offsetWidth / 2;
		preview.style.left = px(clamp(geom[d.i].x, half, width - half));
	}
	function inspect(d, immediate) {
		if (!d || (lit?.tile === d.tile && !immediate)) return;
		hover(d, d.tile);
		clearTimeout(dwell);
		if (immediate) showPreview(d);
		else dwell = setTimeout(() => showPreview(d), previewDelay);
	}
	const pipOf = (el) => pipById.get(el?.closest?.("[data-mark]")?.dataset.mark);
	function inspectPointer(event) {
		if (event.pointerType === "touch" || event.buttons) return;
		const d = pipOf(event.target);
		if (d) inspect(d, false);
		else clearHover();
	}
	on(layer, "pointerover", inspectPointer);
	on(layer, "pointermove", inspectPointer);
	on(layer, "pointerleave", () => {
		const focused = pipOf(document.activeElement);
		if (focused?.el.matches(":focus-visible")) inspect(focused, true);
		else clearHover();
	});
	on(layer, "focusin", (event) => {
		const d = pipOf(event.target);
		layer.querySelector('[tabindex="0"]').tabIndex = -1;
		d.el.tabIndex = 0;
		if (d.el.matches(":focus-visible")) inspect(d, true);
	});
	on(layer, "focusout", clearHover);
	on(layer, "keydown", (event) => {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === "Escape") return clearHover();
		const { i } = pipOf(event.target);
		const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: pips.length - 1 }[event.key];
		if (next === undefined) return;
		event.preventDefault();
		const destination = pips[next];
		if (destination?.el === document.activeElement) inspect(destination, true);
		else destination?.el.focus({ preventScroll: true });
	});

	// A chapter's card picks out its projects on the map.
	for (const chapter of chapters) {
		const card = chapter.querySelector(".chapter-card");
		const own = [...chapter.querySelectorAll(".tile")].map((li) => pipById.get(li.dataset.id));
		const mark = (state) => {
			layer.classList.toggle("focus", state);
			for (const d of own) d?.el.classList.toggle("lit", state);
		};
		on(card, "pointerenter", () => mark(true));
		on(card, "pointerleave", () => mark(false));
	}

	// A missing derivative falls back to the hero; a missing hero to the same
	// descriptive frame used for projects with no artwork.
	function broken(img) {
		const mark = img.closest(".company-mark");
		if (mark) {
			// Keep the filter usable even when the artwork is unavailable.
			if (img === mark.firstElementChild) mark.hidden = true;
			else img.remove();
			return;
		}
		if (img.dataset.fallback) {
			const hero = img.dataset.fallback;
			delete img.dataset.fallback;
			img.removeAttribute("srcset");
			img.src = hero;
			return;
		}
		const frame = img.closest(".frame");
		if (img.closest(".skill-example,.tile-evidence")) {
			img.hidden = true;
			return;
		}
		if (!frame) {
			img.parentElement.hidden = true;
			img.remove();
			return;
		}
		const plate = document.createElement("span");
		plate.className = "plate";
		plate.appendChild(document.createElement("strong")).textContent = frame.dataset.caption;
		frame.dataset.type = "type";
		img.replaceWith(plate);
	}
	on(
		root,
		"error",
		(event) => {
			if (event.target instanceof HTMLImageElement) broken(event.target);
		},
		{ capture: true },
	);
	for (const img of root.querySelectorAll(".frame img, .company-mark img"))
		if (img.complete && !img.naturalWidth) broken(img);

	apply();
	layout();
	const resize = new ResizeObserver(layout);
	resize.observe(map);
	on(window, "resize", measure);
	document.fonts?.ready.then(() => {
		if (!signal.aborted) layout();
	});
	root.dataset.ready = "";
	document.addEventListener(
		"astro:before-swap",
		() => {
			controller.abort();
			resize.disconnect();
			observer?.disconnect();
			clearTimeout(typingTimer);
			clearTimeout(dwell);
			clearTimeout(copiedTimer);
			document.documentElement.classList.remove("catalogue-filtering");
		},
		{ once: true },
	);
}

// Astro's router keeps this module alive between visits; mount each new page once.
function boot() {
	const root = document.querySelector("#catalogue.catalogue:not([data-ready])");
	if (root) mountCatalogue(root);
}
document.addEventListener("astro:page-load", boot);
boot();
