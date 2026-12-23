import { initializeAssemblyView } from "./assembly-view";
import { initializeDeferredVideos } from "./deferred-video";
import { mediaUrl, type AuthoringMediaItem } from "./media-url";

type Item = AuthoringMediaItem & { captionHtml: string };
type Group = {
	id: string;
	title: string;
	chapter: string;
	items: Item[];
	element: HTMLElement;
	index: number;
};
export function initializeAuthoringPage() {
	const article = document.querySelector<HTMLElement>(
		"[data-authoring-project], [data-project-media]",
	);
	if (!article || article.dataset.initialized) return;
	const dialog = document.querySelector<HTMLDialogElement>(".image-viewer");
	const browser = document.querySelector<HTMLDialogElement>(".media-browser");
	if (!dialog || !browser) return;
	const viewer = dialog;
	const linkedCredits = ["mbox", "rack-003", "venue-live-sound"].includes(article.dataset.authoringProject ?? "");
	article.dataset.initialized = "true";
	const deferVideoPoster = initializeDeferredVideos(article);
	const groups: Group[] = [];
	let active: Group | undefined;
	let activeIndex = 0;
	let opener: HTMLElement | null = null;
	const viewerImage = viewer.querySelector<HTMLImageElement>(".viewer-image img")!;
	const zoomButton = viewer.querySelector<HTMLButtonElement>("[data-zoom]")!;
	const strip = (html: string) => {
		const d = document.createElement("div");
		d.innerHTML = html;
		return d.textContent || "";
	};
	function setImage(img: HTMLImageElement, src: string, alt: string) {
		const container = img.parentElement!;
		let status = container.querySelector<HTMLElement>(".image-load-status");
		if (!status) {
			status = document.createElement("span");
			status.className = "image-load-status";
			status.setAttribute("role", "status");
			container.append(status);
		}
		const message = status;
		img.classList.add("is-loading");
		container.setAttribute("aria-busy", "true");
		message.hidden = false;
		message.textContent = "Loading photograph…";
		img.onload = () => {
			img.classList.remove("is-loading");
			container.removeAttribute("aria-busy");
			message.hidden = true;
		};
		img.onerror = () => {
			container.removeAttribute("aria-busy");
			message.textContent = "Photograph could not load. Try opening the full-size image.";
		};
		img.src = src;
		img.alt = alt;
		if (img.complete && img.naturalWidth) {
			img.classList.remove("is-loading");
			container.removeAttribute("aria-busy");
			message.hidden = true;
		}
	}
	function renderViewer() {
		if (!active) return;
		const item = active.items[activeIndex];
		viewer.querySelector("h2")!.textContent = active.title;
		setImage(viewerImage, mediaUrl(item, "zoom"), item.alt);
		viewer.querySelector(".viewer-caption")!.innerHTML = item.captionHtml;
		viewer.querySelector(".viewer-count")!.textContent =
			`${activeIndex + 1} / ${active.items.length}`;
		viewer.querySelector<HTMLAnchorElement>(".viewer-original")!.href = mediaUrl(item, "original");
		viewer.classList.remove("is-zoomed");
		zoomButton.textContent = "Zoom in";
		zoomButton.setAttribute("aria-pressed", "false");
	}
	function open(group: Group, index: number, from: HTMLElement) {
		active = group;
		activeIndex = index;
		opener = from;
		renderViewer();
		viewer.showModal();
	}
	function stepImage(direction: number) {
		if (!active) return;
		const indices = active.items.flatMap((item, index) => (item.kind === "image" ? [index] : []));
		activeIndex =
			indices[(indices.indexOf(activeIndex) + direction + indices.length) % indices.length];
		renderViewer();
	}
	viewer.querySelector("[data-close-viewer]")!.addEventListener("click", () => viewer.close());
	viewer.addEventListener("close", () => opener?.focus({ preventScroll: true }));
	viewer.querySelectorAll<HTMLButtonElement>("[data-viewer-step]").forEach((button) =>
		button.addEventListener("click", () => {
			if (!active) return;
			stepImage(Number(button.dataset.viewerStep));
		}),
	);
	viewer.addEventListener("keydown", (event) => {
		if (!active || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
		event.preventDefault();
		stepImage(event.key === "ArrowRight" ? 1 : -1);
	});
	zoomButton.addEventListener("click", () => {
		const zoom = viewer.classList.toggle("is-zoomed");
		zoomButton.setAttribute("aria-pressed", String(zoom));
		zoomButton.textContent = zoom ? "Fit image" : "Zoom in";
	});
	let chapter = "Photographs from the work";
	article.querySelectorAll<HTMLElement>("h2[id], [data-gallery]").forEach((element) => {
		if (element.tagName === "H2") {
			chapter = element.textContent || chapter;
			return;
		}
		const group: Group = {
			id: element.dataset.gallery!,
			title: element.dataset.title!,
			chapter,
			items: JSON.parse(element.dataset.items!),
			element,
			index: 0,
		};
		groups.push(group);
		if (element.hasAttribute("data-interactive-gallery") || element.hasAttribute("data-webtv-study")) return;
		const assembly = element.querySelector<HTMLElement>("[data-assembly-frames]");
		if (assembly) {
			const view = initializeAssemblyView(assembly);
			const expand = assembly.querySelector<HTMLButtonElement>("[data-assembly-expand]")!;
			expand.addEventListener("click", () => {
				const src = view();
				const current = { ...group.items[0], src, zoomSrc: src, originalSrc: src };
				open({ ...group, items: [current] }, 0, expand);
			});
			return;
		}
		if (group.items.every((item) => item.kind === "video")) return;
		const grid = element.querySelector<HTMLElement>(".gallery-grid")!;
		const stage = element.querySelector<HTMLElement>(".gallery-stage")!;
		const stageButton = stage.querySelector<HTMLButtonElement>("[data-open-image]")!;
		const controls = element.querySelector<HTMLElement>(".gallery-controls")!;
		const thumbs = element.querySelector<HTMLElement>(".gallery-thumbs")!;
		const comparison = element.querySelector<HTMLElement>(".comparison")!;
		const choices: number[] = JSON.parse(element.dataset.compare!);
		const multiple = group.items.length > 1;
		const video = stage.querySelector<HTMLVideoElement>(".stage-video");
		stage.hidden = false;
		grid.hidden = true;
		controls.hidden = !multiple;
		thumbs.hidden = !multiple;
		stageButton.addEventListener("click", () => open(group, group.index, stageButton));
		function select(index: number) {
			group.index = (index + group.items.length) % group.items.length;
			const item = group.items[group.index];
			const img = stage.querySelector("img")!;
			video?.pause();
			stageButton.hidden = item.kind === "video";
			if (video) video.hidden = item.kind !== "video";
			if (item.kind === "video" && video) {
				video.src = item.src;
				deferVideoPoster(video, item.poster);
				video.loop = item.loop === true;
				video.setAttribute("aria-label", item.alt);
			} else {
				setImage(img, mediaUrl(item, "display"), item.alt);
			}
			stage.querySelector("[data-image-counter]")!.textContent =
				`${String(group.index + 1).padStart(2, "0")} / ${String(group.items.length).padStart(2, "0")}`;
			stage.querySelector("[data-image-caption]")!.innerHTML = item.captionHtml;
			controls.querySelector(".current-label")!.textContent =
				`View ${group.index + 1} of ${group.items.length}`;
			stageButton.setAttribute("aria-label", "Enlarge: " + item.alt);
			thumbs
				.querySelectorAll<HTMLButtonElement>("button")
				.forEach((button, i) => button.setAttribute("aria-pressed", String(i === group.index)));
		}
		function compare() {
			choices.forEach((index, side) => {
				const item = group.items[index];
				const column = comparison.querySelectorAll<HTMLElement>(".comparison-side")[side];
				const img = column.querySelector("img")!;
				setImage(img, mediaUrl(item, "display", 1000), item.alt);
				const caption = column.querySelector("p")!;
				// Keep linked credits available in the side-by-side view.
				if (linkedCredits) {
					caption.innerHTML = item.captionHtml;
				} else {
					caption.textContent = strip(item.captionHtml);
				}
				column.querySelector("select")!.value = String(index);
			});
		}
		controls
			.querySelectorAll<HTMLButtonElement>("[data-step]")
			.forEach((button) =>
				button.addEventListener("click", () => select(group.index + Number(button.dataset.step))),
			);
		thumbs
			.querySelectorAll<HTMLButtonElement>("[data-select]")
			.forEach((button) =>
				button.addEventListener("click", () => select(Number(button.dataset.select))),
			);
		element.querySelectorAll<HTMLAnchorElement>("[data-grid-open]").forEach((link) =>
			link.addEventListener("click", (event) => {
				event.preventDefault();
				open(group, Number(link.dataset.gridOpen), link);
			}),
		);
		const startTogether = element.hasAttribute("data-overview");
		const allButton = controls.querySelector<HTMLButtonElement>('[data-mode="all"]')!;
		const compareButton = controls.querySelector<HTMLButtonElement>('[data-mode="compare"]')!;
		const paging = controls.querySelector<HTMLElement>(".gallery-paging")!;
		function showOverview(visible: boolean) {
			grid.hidden = !visible;
			allButton.setAttribute("aria-expanded", String(visible));
			allButton.textContent = visible
				? (startTogether ? "Single view" : "Hide overview")
				: "View all " + group.items.length;
			if (!startTogether) return;
			// A short visual sequence occupies the same space as the viewer.
			comparison.hidden = true;
			compareButton.textContent = "Compare two";
			paging.hidden = thumbs.hidden = stage.hidden = visible;
		}
		allButton.addEventListener("click", () => showOverview(grid.hidden));
		if (startTogether) {
			stage.before(controls);
			showOverview(true);
		}
		compareButton.addEventListener("click", () => {
			video?.pause();
			if (startTogether && !grid.hidden) showOverview(false);
			comparison.hidden = !comparison.hidden;
			paging.hidden = thumbs.hidden = stage.hidden = !comparison.hidden;
			compareButton.textContent = comparison.hidden ? "Compare two" : "Single view";
			if (!comparison.hidden) compare();
		});
		comparison.querySelectorAll<HTMLSelectElement>("select").forEach((select) =>
			select.addEventListener("change", () => {
				choices[Number(select.dataset.compareSide)] = Number(select.value);
				compare();
			}),
		);
		comparison
			.querySelectorAll<HTMLButtonElement>("[data-compare-open]")
			.forEach((button) =>
				button.addEventListener("click", () =>
					open(group, choices[Number(button.dataset.compareOpen)], button),
				),
			);
		select(0);
	});
	const browserGroups = browser.querySelector(".media-browser-groups")!;
	const chapterGrids = new Map<string, HTMLElement>();
	groups
		.filter((group) => group.items.some((item) => item.kind === "image"))
		.forEach((group) => {
			let grid = chapterGrids.get(group.chapter);
			if (!grid) {
				const section = document.createElement("section");
				const heading = document.createElement("h3");
				heading.textContent = group.chapter;
				section.append(heading);
				grid = document.createElement("div");
				grid.className = "browser-grid";
				section.append(grid);
				browserGroups.append(section);
				chapterGrids.set(group.chapter, grid);
			}
			group.items.forEach((item, index) => {
				if (item.kind !== "image") return;
				const button = document.createElement("button");
				button.type = "button";
				button.setAttribute("aria-label", item.alt);
				const img = document.createElement("img");
				img.src = mediaUrl(item, "thumbnail", 360);
				img.alt = "";
				img.loading = "lazy";
				const label = document.createElement("span");
				label.textContent = strip(item.captionHtml);
				button.append(img, label);
				button.addEventListener("click", () => open(group, index, button));
				grid.append(button);
			});
		});
	let browserOpener: HTMLElement | null = null;
	document.querySelectorAll("[data-browse-media]").forEach((button) =>
		button.addEventListener("click", (event) => {
			if (
				event instanceof MouseEvent &&
				(event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			)
				return;
			event.preventDefault();
			browserOpener = button as HTMLElement;
			browser.showModal();
		}),
	);
	browser.querySelector("[data-close-browser]")!.addEventListener("click", () => browser.close());
	browser.addEventListener("close", () => browserOpener?.focus({ preventScroll: true }));
	document.querySelectorAll<HTMLAnchorElement>("a[data-note]").forEach((link) =>
		link.addEventListener("click", () => {
			const notes = document.querySelector<HTMLDetailsElement>("#source-notes");
			if (notes) notes.open = true;
		}),
	);
	// ReaderIndex owns its listeners, including on articles without galleries.
	const toc = article.querySelectorAll<HTMLAnchorElement>('.project-contents nav a[href^="#"]');
	const sections = [...toc]
		.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
		.filter((section): section is HTMLElement => !!section);
	let frame = 0;
	const updateLocation = () => {
		frame = 0;
		const current =
			sections.filter((section) => section.getBoundingClientRect().top <= 150).at(-1) ??
			sections[0];
		toc.forEach((link) => {
			const selected = link.hash === `#${current?.id}`;
			link.classList.toggle("is-current", selected);
			if (selected) link.setAttribute("aria-current", "location");
			else link.removeAttribute("aria-current");
		});
	};
	const scheduleLocation = () => {
		if (!frame) frame = requestAnimationFrame(updateLocation);
	};
	const resizeObserver = new ResizeObserver(scheduleLocation);
	if (toc.length) {
		window.addEventListener("scroll", scheduleLocation, { passive: true });
		window.addEventListener("resize", scheduleLocation);
		window.addEventListener("hashchange", scheduleLocation);
		resizeObserver.observe(article);
		scheduleLocation();
	}
	// Native fragments may land before the progressively enhanced galleries shrink.
	// Align once after layout/fonts settle, unless the reader has already taken over.
	let readerMoved = false;
	const markReaderMoved = () => {
		readerMoved = true;
	};
	const readerEvents = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
	readerEvents.forEach((type) => window.addEventListener(type, markReaderMoved, { passive: true }));
	const restoreFragment = async () => {
		await document.fonts.ready;
		requestAnimationFrame(() => {
			if (!readerMoved && location.hash) {
				const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
				if (target && !target.closest("dialog"))
					target.scrollIntoView({ block: "start", behavior: "instant" });
			}
			readerEvents.forEach((type) => window.removeEventListener(type, markReaderMoved));
		});
	};
	if (document.readyState === "complete") void restoreFragment();
	else window.addEventListener("load", restoreFragment, { once: true });
	document.addEventListener(
		"astro:before-swap",
		() => {
			window.removeEventListener("scroll", scheduleLocation);
			window.removeEventListener("resize", scheduleLocation);
			window.removeEventListener("hashchange", scheduleLocation);
			resizeObserver.disconnect();
			readerMoved = true;
			window.removeEventListener("load", restoreFragment);
			readerEvents.forEach((type) => window.removeEventListener(type, markReaderMoved));
			cancelAnimationFrame(frame);
		},
		{ once: true },
	);
	const positionKey = `${article.dataset.authoringProject || article.dataset.projectMedia}-authoring-scroll`;
	window.addEventListener(
		"pagehide",
		() => sessionStorage.setItem(positionKey, String(window.scrollY)),
		{ once: true },
	);
	if (
		!location.hash &&
		performance.getEntriesByType("navigation").some((entry: any) => entry.type === "reload")
	) {
		const y = Number(sessionStorage.getItem(positionKey));
		if (y) window.requestAnimationFrame(() => window.scrollTo(0, y));
	}
}
