import {
	compareArchive,
	type ArchiveColumn,
	type ArchiveDirection,
	type ArchiveSortValues,
} from "../../utils/archivePresentation";

const normalize = (text: string) =>
	text
		.normalize("NFKD")
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, "");

function mount(root: HTMLElement) {
	const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
		root.querySelector<T>(selector)!;
	const search = find<HTMLInputElement>("input");
	const employer = find<HTMLSelectElement>(".index-employer select");
	const order = find<HTMLSelectElement>(".index-sort select");
	const companies = [...root.querySelectorAll<HTMLButtonElement>("button[data-company]")];
	const types = [...root.querySelectorAll<HTMLButtonElement>("button[data-kind]")];
	const reset = find<HTMLButtonElement>(".index-clear");
	const copy = find<HTMLButtonElement>(".index-copy");
	const total = find("#index-total");
	const list = find(".index-rows");
	const preview = find(".index-preview");
	const strip = find(".index-companies");
	const tip = find(".index-tip");
	const empty = find(".index-empty");
	const wide = matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)");
	const rows = [...list.querySelectorAll<HTMLElement>(".project-row")].map((el) => {
		const sort: ArchiveSortValues = JSON.parse(el.dataset.sort!);
		const link = el.querySelector<HTMLAnchorElement>(".index-link")!;
		const details = el.querySelector("details")!;
		const years = link.querySelector(".index-year")!.textContent.match(/\d{4}/g)?.map(Number) ?? [];
		return {
			el,
			sort,
			link,
			details,
			years,
			mark: find<HTMLAnchorElement>(`[data-mark="${sort.slug}"]`),
			company: link.querySelector<HTMLElement>(".index-company")!,
			text: normalize([sort.slug, link.textContent, details.textContent].join(" ")),
		};
	});
	type Row = (typeof rows)[number];
	let active: Row | undefined;
	let visible = rows;
	let kind = "";
	let pending: number;
	let copied: number;

	function show(row?: Row) {
		clearTimeout(pending);
		preview.hidden = !row;
		if (active === row) return;
		active?.el.removeAttribute("data-preview");
		active?.mark.removeAttribute("data-preview");
		active = row;
		preview.replaceChildren();
		if (!row) return;
		row.el.dataset.preview = "";
		row.mark.dataset.preview = "";
		// The same server-rendered sheet opens inline on touch devices and without JS.
		preview.append(row.details.querySelector("article")!.cloneNode(true));
	}

	// The label follows every square. Wait for a pause before loading its artwork.
	// Even a dimmed project can be inspected without changing the filtered list.
	let inspecting: Row | undefined;
	let previous: Row | undefined;
	function positionTip() {
		if (!inspecting) return;
		const { mark } = inspecting;
		const width = tip.offsetWidth;
		const left = mark.offsetLeft + (mark.offsetWidth - width) / 2;
		tip.style.left = Math.max(0, Math.min(left, strip.clientWidth - width)) + "px";
		tip.style.top = mark.offsetTop + mark.offsetHeight / 2 + 12 + "px";
	}

	function inspect(row: Row, immediate: boolean) {
		if (row === inspecting && !immediate) return;
		if (!inspecting) previous = active;
		inspecting?.mark.removeAttribute("data-inspecting");
		inspecting = row;
		const { mark } = row;
		mark.dataset.inspecting = "";
		tip.textContent = mark.getAttribute("aria-label");
		tip.style.borderLeftColor = row.el.style.getPropertyValue("--ink");
		tip.hidden = false;
		positionTip();
		clearTimeout(pending);
		if (immediate) show(row);
		else pending = window.setTimeout(() => show(row), 150);
	}

	function endInspection() {
		if (!inspecting) return;
		inspecting.mark.removeAttribute("data-inspecting");
		inspecting = undefined;
		tip.hidden = true;
		show(previous);
	}

	function update(changeUrl = true) {
		endInspection();
		const [column, direction] = order.value.split("-") as [ArchiveColumn, ArchiveDirection];
		const words = search.value.split(/\s+/).map(normalize).filter(Boolean);
		const field = column === "industry" || column === "status" ? column : "client";
		const filtered = Boolean(kind || employer.value || search.value);
		for (const button of types)
			button.setAttribute("aria-pressed", String(button.dataset.kind === kind));
		for (const button of companies)
			button.setAttribute("aria-pressed", String(button.dataset.company === employer.value));
		if (list.dataset.order !== order.value) {
			rows.sort((a, b) => compareArchive(a.sort, b.sort, column, direction));
			for (const row of rows) {
				row.company.textContent = row.sort[field] ?? "Not recorded";
				list.append(row.el);
			}
			list.dataset.order = order.value;
		}

		visible = rows.filter(({ el, text, years, mark, details }) => {
			const match =
				(!kind || el.dataset.kind === kind) &&
				(!employer.value || el.dataset.employer === employer.value) &&
				words.every(
					(word) =>
						text.includes(word) ||
						(word.length === 4 && years[0] <= Number(word) && Number(word) <= years[1]),
				);
			el.hidden = !match;
			if (!match) details.open = false;
			mark.classList.toggle("dim", !match);
			return match;
		});
		total.textContent = visible.length + (visible.length === 1 ? " project" : " projects");
		reset.hidden = !filtered;
		empty.hidden = visible.length > 0;
		list.hidden = !visible.length;
		const returning = changeUrl
			? undefined
			: visible.find((row) => row.sort.slug === history.state?.indexProject);
		show(wide.matches ? (returning ?? visible[0]) : undefined);
		if (!wide.matches && returning && history.state?.indexExpanded) returning.details.open = true;

		if (changeUrl) {
			const url = new URL(location.href);
			for (const [key, value] of Object.entries({
				q: search.value.trim(),
				company: employer.value,
				type: kind,
				sort: order.selectedIndex ? order.value : "",
			})) {
				if (value) url.searchParams.set(key, value);
				else url.searchParams.delete(key);
			}
			history.replaceState({ ...history.state, indexProject: null, indexExpanded: false }, "", url);
		}
	}

	// Remember the opened project for Back. A copied URL describes the result set only.
	root.addEventListener("click", (event) => {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		const link = event.target instanceof Element && event.target.closest("a");
		if (!link) return;
		const indexProject =
			link.dataset.mark ??
			link.closest<HTMLElement>(".project-row")?.dataset.projectId ??
			active?.sort.slug;
		history.replaceState(
			{ ...history.state, indexProject, indexExpanded: Boolean(link.closest("details")) },
			"",
		);
	});

	for (const row of rows) {
		const { mark } = row;
		mark.addEventListener("pointermove", (event) => {
			if (wide.matches && event.pointerType !== "touch" && !event.buttons) inspect(row, false);
		});
		mark.addEventListener("pointerleave", (event) => {
			if (event.relatedTarget instanceof Element && event.relatedTarget.closest("[data-mark]"))
				return;
			const focused = document.activeElement?.matches("[data-mark]:focus-visible")
				? rows.find((item) => item.mark === document.activeElement)
				: undefined;
			if (focused) inspect(focused, true);
			else endInspection();
		});
		mark.addEventListener("focus", () => {
			const group = mark.parentElement!;
			group.querySelector<HTMLAnchorElement>('a[tabindex="0"]')!.tabIndex = -1;
			mark.tabIndex = 0;
			if (wide.matches) inspect(row, true);
		});
		mark.addEventListener("blur", (event) => {
			if (event.relatedTarget instanceof Element && event.relatedTarget.matches("[data-mark]"))
				return;
			endInspection();
		});
		mark.addEventListener("keydown", (event) => {
			if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			if (event.key === "Escape") return endInspection();
			const group = mark.parentElement!;
			const target = {
				ArrowLeft: mark.previousElementSibling,
				ArrowRight: mark.nextElementSibling,
				Home: group.firstElementChild,
				End: group.lastElementChild,
			}[event.key];
			if (target === undefined) return;
			event.preventDefault();
			if (target instanceof HTMLAnchorElement) target.focus();
		});

		// Scrolling a focused row into view can fire pointerenter under a stationary cursor.
		row.link.addEventListener("pointermove", (event) => {
			if (!wide.matches || event.pointerType === "touch" || active === row) return;
			clearTimeout(pending);
			pending = window.setTimeout(() => show(row), 100);
		});
		row.link.addEventListener("pointerleave", () => clearTimeout(pending));
		row.link.addEventListener("focus", () => {
			if (wide.matches) show(row);
		});
		row.link.addEventListener("keydown", (event) => {
			if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
			if (wide.matches && event.key === "ArrowRight") {
				show(row);
				preview.querySelector<HTMLAnchorElement>("h2 a")?.focus();
				return;
			}
			if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
			event.preventDefault();
			visible[visible.indexOf(row) + (event.key === "ArrowDown" ? 1 : -1)]?.link.focus();
		});
	}
	preview.addEventListener("keydown", (event) => {
		if (event.key === "Escape" || (event.key === "ArrowLeft" && !event.altKey))
			active?.link.focus();
	});
	for (const button of types)
		button.addEventListener("click", () => {
			kind = button.dataset.kind!;
			update();
		});
	for (const button of companies)
		button.addEventListener("click", () => {
			employer.value = employer.value === button.dataset.company ? "" : button.dataset.company!;
			update();
		});
	employer.addEventListener("change", () => update());
	order.addEventListener("change", () => update());
	search.addEventListener("input", () => update());
	search.addEventListener("keydown", (event) => {
		if (event.key === "Enter") visible[0]?.link.focus();
	});
	reset.addEventListener("click", () => {
		kind = employer.value = search.value = "";
		update();
		types[0].focus();
	});
	copy.addEventListener("click", async () => {
		const label = copy.querySelector("span")!;
		clearTimeout(copied);
		try {
			await navigator.clipboard.writeText(location.href);
			label.textContent = "Link copied";
		} catch {
			label.textContent = "Copy the address bar";
		}
		copied = window.setTimeout(() => (label.textContent = "Copy link"), 2200);
	});
	root.addEventListener(
		"error",
		(event) => {
			if (event.target instanceof HTMLImageElement)
				event.target.closest(".index-image, .index-thumb")?.remove();
		},
		true,
	);

	const params = new URLSearchParams(location.search);
	search.value = params.get("q") ?? "";
	kind = types.find((b) => b.dataset.kind === params.get("type"))?.dataset.kind ?? "";
	for (const [key, select] of [
		["company", employer],
		["sort", order],
	] as const) {
		select.value = params.get(key) ?? "";
		if (select.selectedIndex < 0) select.selectedIndex = 0;
	}
	update(false);
	root.dataset.ready = "";
	const resize = () => {
		endInspection();
		show(wide.matches ? visible[0] : undefined);
		const focused = rows.find((row) => row.mark === document.activeElement);
		if (wide.matches && focused) inspect(focused, true);
	};
	wide.addEventListener("change", resize);
	window.addEventListener("resize", positionTip);
	document.addEventListener(
		"astro:before-swap",
		() => {
			wide.removeEventListener("change", resize);
			window.removeEventListener("resize", positionTip);
			clearTimeout(pending);
			clearTimeout(copied);
		},
		{ once: true },
	);
}

function boot() {
	const root = document.querySelector<HTMLElement>("#project-index:not([data-ready])");
	if (root) mount(root);
}
document.addEventListener("astro:page-load", boot);
boot();
