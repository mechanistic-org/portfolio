import { initializeEvidenceSequences } from "./evidence-sequence";

export function initializeReaderNavigation(article: HTMLElement) {
	const index = article.querySelector<HTMLElement>("[data-reader-index]");
	if (!index || index.dataset.ready) return;
	index.dataset.ready = "true";
	const lifecycle = new AbortController();
	const { signal } = lifecycle;
	const rows = [...index.querySelectorAll<HTMLElement>("[data-index-chapter]")];
	const links = [...index.querySelectorAll<HTMLAnchorElement>("nav a")];
	const workbenches = [...article.querySelectorAll<HTMLDetailsElement>("[data-workbench]")];
	const mobile = index.querySelector<HTMLButtonElement>(".reader-location")!;
	const outline = index.querySelector<HTMLElement>(".reader-outline")!;
	const rail = index.closest<HTMLElement>(".article-contents") ?? outline;
	const key = `${article.dataset.authoringProject}-workbenches`;
	// A lazy gallery immediately above a destination can grow just after a jump.
	// Correct one such shift only while the reader is still at the native landing.
	let jump: { target: HTMLElement; scroll: number; expires: number } | undefined;
	const releaseJump = () => {
		jump = undefined;
	};
	for (const type of ["pointerdown", "wheel", "keydown", "touchstart"])
		window.addEventListener(type, releaseJump, { capture: true, passive: true, signal });
	let hovering = false;
	let frame = 0;
	const setExpanded = (row: HTMLElement, expanded: boolean) => {
		const children = row.querySelector<HTMLElement>(".index-children");
		const toggle = row.querySelector<HTMLButtonElement>("[data-index-toggle]");
		if (!children || !toggle) return;
		children.hidden = !expanded;
		toggle.setAttribute("aria-expanded", String(expanded));
	};
	for (const row of rows) {
		const toggle = row.querySelector<HTMLButtonElement>("[data-index-toggle]");
		if (!toggle) continue;
		toggle.hidden = false;
		toggle.addEventListener(
			"click",
			() => setExpanded(row, toggle.getAttribute("aria-expanded") !== "true"),
			{ signal },
		);
	}
	try {
		const saved = JSON.parse(sessionStorage.getItem(key) || "[]");
		workbenches.forEach((w) => (w.open = Array.isArray(saved) && saved.includes(w.id)));
	} catch {
		/* Storage is optional. */
	}
	const fragment = (hash: string) => {
		try {
			const target = document.getElementById(decodeURIComponent(hash.slice(1)));
			return target && article.contains(target) ? target : null;
		} catch {
			return null;
		}
	};
	const reveal = (target: HTMLElement | null) => {
		for (let p = target; p && p !== article; p = p.parentElement) {
			if (p instanceof HTMLDetailsElement) p.open = true;
		}
	};
	reveal(fragment(location.hash));
	const anchors = links.flatMap((link) => {
		const target = fragment(link.hash);
		return target ? [{ link, target }] : [];
	});
	const composition = article.querySelector<HTMLElement>(".article-composition");
	const locationLabel = index.querySelector<HTMLElement>("[data-reader-location]")!;
	const update = () => {
		frame = 0;
		// Read just below the fixed bar and the mobile outline button. Use the same
		// inset as native fragment jumps, including when the base font is scaled.
		const inset = anchors[0] ? parseFloat(getComputedStyle(anchors[0].target).scrollMarginTop) : 0;
		const readingLine = Math.max(155, inset + 4);
		const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
		const targets = anchors.filter(
			({ target }) =>
				target.getClientRects().length &&
				!target.closest("[data-workbench]:not([open]) .workbench-body"),
		);
		const current = atEnd
			? targets.at(-1)
			: (targets.findLast(({ target }) => target.getBoundingClientRect().top <= readingLine) ??
				targets[0]);
		const currentRow = current?.link.closest<HTMLElement>("[data-index-chapter]") || rows[0];
		const applyEvidence = prepareEvidence(readingLine);
		const bodies = workbenches
			.filter((w) => w.open)
			.map((w) => w.querySelector<HTMLElement>(".workbench-body")!.getBoundingClientRect());
		const storyY = (y: number) =>
			y - bodies.reduce((n, r) => n + Math.min(Math.max(0, y - r.top - scrollY), r.height), 0);
		const rowProgress = rows.map((row, i) => {
			const start = document.getElementById(row.dataset.indexChapter!)!;
			const end = rows[i + 1]
				? document.getElementById(rows[i + 1].dataset.indexChapter!)
				: composition;
			const top = storyY(start.getBoundingClientRect().top + scrollY);
			const bottom = end
				? storyY(end.getBoundingClientRect()[rows[i + 1] ? "top" : "bottom"] + scrollY)
				: top + 1;
			return Math.max(
				0,
				Math.min(1, (storyY(scrollY + readingLine) - top) / Math.max(1, bottom - top)),
			);
		});
		applyEvidence();
		const exploring =
			hovering ||
			(rail.contains(document.activeElement) && document.activeElement !== mobile) ||
			index.classList.contains("mobile-open");
		links.forEach((link) => {
			const selected = link === current?.link;
			link.classList.toggle("is-current", selected);
			if (selected) link.setAttribute("aria-current", "location");
			else link.removeAttribute("aria-current");
		});
		rows.forEach((row, i) => {
			row.classList.toggle("is-active", row === currentRow);
			row.style.setProperty("--chapter-progress", `${rowProgress[i] * 100}%`);
			if (!exploring) setExpanded(row, row === currentRow);
		});
		const label = current?.link.textContent?.replace(/^\s*↳/, "").trim() ?? "";
		if (locationLabel.textContent !== label) locationLabel.textContent = label;
		if (!exploring && current && rail.offsetHeight) {
			const rect = current.link.getBoundingClientRect(),
				box = rail.getBoundingClientRect();
			if (rect.top < box.top + 12) rail.scrollTop -= box.top + 12 - rect.top;
			else if (rect.bottom > box.bottom - 12) rail.scrollTop += rect.bottom - box.bottom + 12;
		}
	};
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};
	const prepareEvidence = initializeEvidenceSequences(article, schedule, signal);
	rail.addEventListener(
		"pointerenter",
		(event) => {
			hovering = event.pointerType === "mouse";
		},
		{ signal },
	);
	rail.addEventListener(
		"pointerleave",
		() => {
			hovering = false;
			schedule();
		},
		{ signal },
	);
	const setMobileOpen = (open: boolean) => {
		mobile.setAttribute("aria-expanded", String(open));
		index.classList.toggle("mobile-open", open);
		if (open) {
			// Opening from the end of the introduction should leave enough room
			// to expand a long chapter without losing the button off-screen.
			const offset = mobile.getBoundingClientRect().top - parseFloat(getComputedStyle(index).top);
			if (offset > 1) window.scrollBy({ top: offset, behavior: "instant" });
			// Start at the active section, even if the menu was closed while reading.
			const link = outline.querySelector<HTMLElement>('[aria-current="location"]');
			if (link)
				outline.scrollTop +=
					link.getBoundingClientRect().top - outline.getBoundingClientRect().top - 36;
		}
	};
	mobile.hidden = false;
	mobile.addEventListener(
		"click",
		() => setMobileOpen(mobile.getAttribute("aria-expanded") !== "true"),
		{ signal },
	);
	index.addEventListener(
		"keydown",
		(event) => {
			if (event.key !== "Escape" || !index.classList.contains("mobile-open")) return;
			event.preventDefault();
			setMobileOpen(false);
			mobile.focus({ preventScroll: true });
		},
		{ signal },
	);
	index.addEventListener(
		"focusout",
		(event) => {
			// activeElement can still be the document body while Tab is moving.
			if (event.relatedTarget instanceof Node && !index.contains(event.relatedTarget))
				setMobileOpen(false);
			schedule();
		},
		{ signal },
	);
	document.addEventListener(
		"pointerdown",
		(event) => {
			if (!index.contains(event.target as Node)) setMobileOpen(false);
		},
		{ signal },
	);
	article.addEventListener(
		"click",
		(event) => {
			const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
			if (
				!link ||
				event.defaultPrevented ||
				(event instanceof MouseEvent &&
					(event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey))
			)
				return;
			const target = fragment(link.hash);
			if (!target) return;
			reveal(target);
			if (index.contains(link)) {
				const selectedRow = link.closest<HTMLElement>("[data-index-chapter]");
				rows.forEach((row) => setExpanded(row, row === selectedRow));
				setMobileOpen(false);
				const margin = parseFloat(getComputedStyle(target).scrollMarginTop);
				jump = {
					target,
					scroll: scrollY + target.getBoundingClientRect().top - margin,
					expires: performance.now() + 1500,
				};
				// Preserve ordinary URL/history behavior. Move keyboard focus out of
				// the collapsed menu to the heading or its native disclosure control.
				const destination =
					target instanceof HTMLDetailsElement
						? (target.querySelector("summary") ?? target)
						: target;
				if (destination.tabIndex < 0 && !destination.hasAttribute("tabindex")) {
					destination.tabIndex = -1;
					destination.addEventListener("blur", () => destination.removeAttribute("tabindex"), {
						once: true,
					});
				}
				requestAnimationFrame(() => {
					if (!signal.aborted && fragment(location.hash) === target)
						destination.focus({ preventScroll: true });
				});
			}
			schedule();
		},
		{ signal },
	);
	workbenches.forEach((w) => {
		const close = w.querySelector<HTMLButtonElement>("[data-workbench-close]")!;
		close.hidden = false;
		close.addEventListener(
			"click",
			() => {
				w.open = false;
				w.querySelector("summary")!.focus({ preventScroll: true });
				w.scrollIntoView({ block: "start", behavior: "instant" });
			},
			{ signal },
		);
		w.addEventListener(
			"toggle",
			() => {
				if (!w.open) w.querySelectorAll("video").forEach((v) => v.pause());
				try {
					sessionStorage.setItem(
						key,
						JSON.stringify(workbenches.filter((x) => x.open).map((x) => x.id)),
					);
				} catch {
					/* Optional. */
				}
				schedule();
			},
			{ signal },
		);
	});
	window.addEventListener("scroll", schedule, { passive: true, signal });
	window.addEventListener("resize", schedule, { signal });
	window.addEventListener(
		"hashchange",
		() => {
			reveal(fragment(location.hash));
			schedule();
		},
		{ signal },
	);
	const resize = new ResizeObserver(() => {
		if (jump) {
			const { target, scroll, expires } = jump;
			if (
				performance.now() > expires ||
				Math.abs(scrollY - scroll) > 1 ||
				fragment(location.hash) !== target
			) {
				releaseJump();
			} else if (
				Math.abs(
					target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop),
				) > 1
			) {
				releaseJump();
				target.scrollIntoView({ block: "start", behavior: "instant" });
			}
		}
		schedule();
	});
	resize.observe(article);
	document.addEventListener(
		"astro:before-swap",
		() => {
			lifecycle.abort();
			resize.disconnect();
			cancelAnimationFrame(frame);
		},
		{ once: true },
	);
	update();
}
