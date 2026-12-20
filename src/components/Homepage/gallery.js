// The active selection owns the URL, strip position and slider value.
// A dwell changes only the reading panel and highlights until release.
function mountGallery(main) {
	const controller = new AbortController();
	const { signal } = controller;
	const listen = (target, event, listener) => target.addEventListener(event, listener, { signal });
	const el = (id) => main.querySelector("#" + id);
	const { rows, aliases, startYear, endYear } = JSON.parse(el("portfolio-data").textContent);
	const N = rows.length,
		film = el("film"),
		reel = el("reel"),
		scale = el("scale"),
		plot = el("plot"),
		range = el("range"),
		needle = el("needle"),
		marks = el("marks"),
		labels = el("signposts"),
		popover = el("rollover"),
		play = el("slideshow"),
		elapsed = el("elapsed"),
		object = el("object"),
		frame = el("object-frame"),
		notes = main.querySelector(".notes"),
		evidence = el("evidence"),
		stage = el("project"),
		reduced = matchMedia("(prefers-reduced-motion: reduce)"),
		clamp = (x, min, max) => Math.max(min, Math.min(max, x)),
		round = (x) => Math.round(x),
		px = (n) => n + "px",
		fmt = (n) => String(n).padStart(2, "0");
	const maker = el("maker");
	const brands = maker.querySelectorAll(".company-mark");
	for (const mark of brands) {
		for (const img of mark.querySelectorAll("img")) {
			const fallback = () => (img === mark.firstElementChild ? mark : img).remove();
			listen(img, "error", fallback);
			if (img.complete && !img.naturalWidth) fallback();
		}
	}
	const gallery = rows.flatMap((d, i) => (d.deep ? [i] : [])),
		M = gallery.length;
	function insertion(i) {
		const p = gallery.findIndex((j) => j >= i);
		return p < 0 ? M : p;
	}
	function position(i) {
		return insertion(i) - (rows[i]?.deep ? 0 : 0.5);
	}
	function reelStart(i) {
		return clamp(round(position(i)) - Math.floor(slots / 2), 0, M - slots);
	}
	function relative(base, move, wrap = false) {
		if (!move) return base;
		const k = insertion(base) + move - (!rows[base].deep && move > 0 ? 1 : 0);
		return gallery[wrap ? (k + M) % M : clamp(k, 0, M - 1)];
	}
	function make(tag, cls, txt) {
		const a = document.createElement(tag);
		if (cls) a.className = cls;
		if (txt) a.textContent = txt;
		return a;
	}
	const node = (base, tag, c, t) => base.appendChild(make(tag, c, t));
	const human = (d) =>
		d.label + " · " + d.period + " · " + d.company + (d.deep ? " · Deep dive" : " · Project note");
	const index = (id) => rows.findIndex((d) => d.id === id);
	// Only the visible run of thumbnails (plus one neighbor) needs to be fetched.
	const thumbnails = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				const image = entry.target;
				image.src = image.dataset.src;
				thumbnails.unobserve(image);
			}
		},
		{ root: film, rootMargin: "0px 12%" },
	);

	function fillMedia(box, d, small = false) {
		box.replaceChildren();
		box.dataset.type = d.type;
		box.dataset.id = d.id;
		box.style.setProperty("--tint", d.tint);
		const plate = () => {
			box.replaceChildren();
			const card = node(box, "span", "plate");
			if (!small) node(card, "small", "", d.company);
			node(card, "strong", "", d.period.match(/\d{4}/)?.[0] || d.period);
			if (!small) node(card, "small", "", d.category);
		};
		if (!d.pic) {
			plate();
			return;
		}
		const a = make("img");
		a.alt = small ? "" : d.artAlt || d.label;
		a.draggable = false;
		a.decoding = "async";
		a.onerror = () => {
			if (!a.isConnected) return;
			// A missing derivative should not hide a working project image.
			if (small && d.thumb && a.getAttribute("src") === d.thumb) {
				a.src = d.pic;
				return;
			}
			plate();
		};
		box.appendChild(a);
		if (small) {
			a.dataset.src = d.thumb || d.pic;
			thumbnails.observe(a);
		} else {
			a.fetchPriority = "high";
			a.src = d.pic;
		}
	}
	rows.forEach((d, i) => {
		if (d.deep) {
			const slide = node(reel, "div", "slide");
			slide.id = "slide-" + d.id;
			slide.dataset.i = i;
			slide.setAttribute("role", "option");
			slide.setAttribute("aria-selected", "false");
			slide.setAttribute("aria-label", human(d));
			const thumb = node(slide, "span", "thumbnail");
			fillMedia(thumb, d, true);
			node(slide, "span", "caption", d.label);
			d.slide = slide;
		}
		const mark = node(marks, "i");
		mark.dataset.i = i;
		mark.dataset.project = d.id;
		mark.style.setProperty("--tint", d.tint);
		mark.dataset.tier = d.deep ? "deep" : "note";
		d.pip = mark;
	});
	const urlIndex = () => {
		const hash = new URLSearchParams(location.hash.slice(1)),
			id = hash.get("project") || hash.get("pin");
		return index(aliases?.[id] || id);
	};
	// Old pins, aliases and retired lenses retain the same canonical URL on entry
	// and on Back/Forward. Leave unrelated document anchors alone.
	function restoreIndex() {
		const i = urlIndex();
		const params = new URLSearchParams(location.hash.slice(1));
		if (["project", "pin", "tour", "lens"].some((key) => params.has(key))) {
			const hash = i < 0 ? "" : "#project=" + rows[i].id;
			if (location.hash !== hash)
				history.replaceState(history.state, "", location.pathname + location.search + hash);
		}
		return i;
	}
	const start = index("avegant-glyph");
	let cur = -1,
		slots = 9,
		step = 0,
		offset = 0,
		maxOffset = 0,
		geom = [],
		w,
		h,
		drag = null,
		highlighted = -1;
	let playing = !reduced.matches,
		timer = 0,
		last = 0;
	el("total").textContent = M;
	el("map-count").textContent = N + " projects";
	el("lite-total").textContent = N - M + " project notes";
	el("deep-total").textContent = M + " deep dives";
	scale.setAttribute("aria-valuemax", N);
	function fit() {
		notes.removeAttribute("data-fit");
		const limit =
			getComputedStyle(stage).display === "block"
				? parseFloat(getComputedStyle(notes).minHeight)
				: object.offsetHeight;
		if (notes.offsetHeight > limit) {
			notes.dataset.fit = "tight";
			if (notes.offsetHeight > limit) notes.dataset.fit = "compact";
		}
	}
	// Each figure is a static Astro template. Keep the hero visible until
	// all photos in the comparison are available, including on a slow connection.
	const figure = el("evidence-view");
	function clearEvidence() {
		figure.replaceChildren();
		figure.removeAttribute("data-loaded");
	}
	function showEvidence() {
		const template = el("detail-" + frame.dataset.id);
		if (!template || figure.childElementCount) return;
		figure.appendChild(template.content.cloneNode(true));
		const svg = figure.firstElementChild;
		const photos = svg.querySelectorAll("image");
		if (!photos.length) {
			figure.toggleAttribute("data-loaded", true);
			return;
		}
		let remaining = photos.length;
		for (const photo of photos) {
			photo.addEventListener(
				"load",
				() => {
					if (--remaining === 0 && svg.isConnected) figure.toggleAttribute("data-loaded", true);
				},
				{ once: true },
			);
			photo.addEventListener(
				"error",
				() => {
					if (svg.isConnected) clearEvidence();
				},
				{ once: true },
			);
		}
	}
	evidence.addEventListener("pointerenter", showEvidence);
	evidence.addEventListener("focus", showEvidence);
	function present(d) {
		const detail = d.evidence;
		object.href = el("project-link").href = el("read-project").href = d.href;
		object.setAttribute("aria-label", "Open " + d.label + " project");
		fillMedia(frame, d);
		if (maker.dataset.employer !== d.employer) {
			maker.dataset.employer = d.employer;
			maker.href = "/projects/?company=" + d.employer;
			maker.title = "All " + d.company + " projects";
			maker.setAttribute("aria-label", maker.title);
			el("maker-name").textContent = d.company;
			for (const mark of brands) mark.hidden = mark.dataset.brand !== d.employer;
		}
		el("period").textContent = d.period;
		el("period").dataset.context = String(d.period.includes("period"));
		el("kind").classList.toggle("note", !d.deep);
		el("kind").textContent = d.deep ? "Deep dive" : "Project note";
		el("project-link").textContent = d.label;
		notes.dataset.length = d.label.length > 20 ? "long" : d.label.length > 11 ? "mid" : "short";
		const question = d.question || "";
		el("question").hidden = !question;
		el("question").textContent = question;
		el("summary").textContent = d.text;
		evidence.hidden = !detail;
		if (detail) {
			evidence.href = detail.href;
			evidence.querySelector("span").textContent = detail.txt;
		}
		clearEvidence();
		fit();
	}
	function timeline() {
		w = plot.clientWidth;
		h = plot.clientHeight;
		const narrow = w < 590,
			lines = narrow ? 8 : w < 895 ? 6 : 4,
			delta = h / lines,
			gap = Math.min(narrow ? 8.9 : 14, delta * 0.99),
			size = Math.max(4, Math.min(delta - 3, narrow ? 6 : 10.5));
		const area = (fraction) => 9 + (w - 18) * fraction;
		// Balance forward and backward collision passes so simultaneous starts
		// spread around their true date while retaining chronological order.
		const xs = rows.map((d) => area(d.x)),
			f = xs.slice(),
			b = xs.slice();
		for (let i = lines; i < N; i++) f[i] = Math.max(f[i], f[i - lines] + gap, f[i - 1]);
		for (let i = N - lines - 1; i >= 0; i--) b[i] = Math.min(b[i], b[i + lines] - gap, b[i + 1]);
		geom = rows.map((d, i) => {
			const x = round((f[i] + b[i]) / 2),
				y = round(((i % lines) + 0.5) * delta);
			d.pip.style.setProperty("--x", px(x));
			d.pip.style.setProperty("--y", px(y));
			return { x, y };
		});
		marks.style.setProperty("--size", px(size));
		const dates = el("dates"),
			tics = el("tics");
		dates.replaceChildren();
		tics.replaceChildren();
		const years = [startYear];
		for (let yr = Math.ceil((startYear + 3) / 5) * 5; yr <= endYear - 4; yr += 5) years.push(yr);
		years.push(endYear);
		for (const year of years) {
			const x = area((year - startYear) / (endYear - startYear));
			node(tics, "i").style.left = px(x);
			if (narrow && year !== startYear && year !== endYear && year % 10 !== 5) continue;
			node(dates, "span", "", year === endYear ? "Present" : String(year)).style.left = px(
				year === startYear ? 0 : year === endYear ? w : x,
			);
		}
		plot.style.setProperty("--now", px(geom.at(-1).x + size));
	}
	function labeled() {
		if (cur < 0 || !geom.length) return;
		const sx = geom[cur].x;
		needle.style.left = px(sx);
		const a = clamp(round(offset / step), 0, M - slots);
		const first = gallery[a],
			end = gallery[a + slots - 1];
		reel.classList.toggle("between", !rows[cur].deep);
		if (!rows[cur].deep) {
			const gap = step - rows[gallery[0]].slide.getBoundingClientRect().width;
			reel.style.setProperty(
				"--insert",
				px(clamp(insertion(cur) * step - gap / 2, 1, maxOffset + film.clientWidth - 1)),
			);
		}
		const left = Math.max(0, geom[first].x - 10);
		range.style.left = px(left);
		range.style.width = px(Math.max(22, geom[end].x + 10 - left));
		labels.replaceChildren();
		const used = [];
		const landmark = {
			"ept-1000": "EPT-1000",
			"fissler-bbq": "Fissler",
			xbox: "Xbox",
			c24: "C|24",
			"cinema-one": "Cinema One",
			"avegant-glyph": "Glyph",
			"room-director": "NOON",
			makeline: "Makeline",
		};
		for (const i of [
			cur,
			...[
				"c24",
				"avegant-glyph",
				"makeline",
				"xbox",
				"fissler-bbq",
				"ept-1000",
				"cinema-one",
				"room-director",
			].map(index),
		]) {
			if (i < 0) continue;
			const d = rows[i],
				x = geom[i].x,
				now = i === cur && used.length === 0;
			const tag = node(labels, "span", now ? "is-now" : "", now ? d.label : landmark[d.id]);
			const radius = tag.offsetWidth / 2,
				center = clamp(x, radius, w - radius),
				padding = w > 650 ? 22 : 14;
			if (used.some(([a, b]) => center + radius + padding > a && center - radius - padding < b)) {
				tag.remove();
				continue;
			}
			used.push([center - radius, center + radius]);
			tag.style.left = px(center);
			tag.style.setProperty("--bias", px(x - center));
			tag.dataset.i = i;
		}
	}
	function scrollReel(x, smooth = true) {
		offset = clamp(x, 0, maxOffset);
		reel.style.transition =
			smooth && !reduced.matches ? "transform .42s cubic-bezier(.24,.8,.25,1)" : "none";
		reel.style.setProperty("--shift", px(-offset));
	}
	function layout() {
		hideTip();
		if (cur >= 0) fit();
		slots = Math.min(M, parseInt(getComputedStyle(main).getPropertyValue("--count")));
		step =
			rows[gallery[1]].slide.getBoundingClientRect().x -
			rows[gallery[0]].slide.getBoundingClientRect().x;
		maxOffset = (M - slots) * step;
		timeline();
		scrollReel(reelStart(cur) * step, false);
		labeled();
	}
	const dwell = 200,
		interval = 5000,
		grace = 12000;
	const action = el("peek-action"),
		ring = elapsed.querySelector("circle");
	let preview = -1,
		aim = -1,
		hoverTimer = 0,
		reading = false,
		overFilm = false,
		heldKey = false,
		background = document.hidden,
		remains = interval,
		cycle = interval;
	let phase = "",
		gapTimer = 0;
	// Mirror the preview without scrolling the strip, changing focus or selecting an option.
	function mirrorPreview() {
		if (preview < 0 || preview !== highlighted) return;
		const tile = rows[preview].slide;
		if (!tile) return;
		const strip = film.getBoundingClientRect(),
			card = tile.getBoundingClientRect();
		const visible = card.width > 0 && card.left >= strip.left - 1 && card.right <= strip.right + 1;
		tile.classList.toggle("seen", visible);
	}
	// A previous click or slideshow advance may still be settling when the pointer arrives.
	reel.addEventListener("transitionend", (e) => {
		if (e.target === reel && e.propertyName === "transform") mirrorPreview();
	});
	function paint(i, transient = false, blend = false) {
		const existing = frame.dataset.id === rows[i].id;
		if (!existing) present(rows[i]);
		preview = transient ? i : -1;
		stage.toggleAttribute("data-preview", transient);
		action.hidden = !transient;
		if (transient) {
			mirrorPreview();
			stage.setAttribute("aria-label", "Preview of " + rows[i].label);
			action.lastElementChild.textContent =
				drag?.kind === "pip" ? "Release to select" : "Click to select";
		} else stage.setAttribute("aria-label", "Selected project");
		if (!existing && !reduced.matches) {
			for (const part of [frame, notes]) {
				part.getAnimations().forEach((a) => a.cancel());
				if (blend)
					part.animate([{ opacity: transient ? 0.72 : 0.52 }, { opacity: 1 }], {
						duration: transient ? 130 : 230,
						easing: "ease-out",
					});
			}
		}
	}
	function unpeek() {
		if (preview !== -1 && cur >= 0) paint(cur);
	}
	function select(i, why = "manual", smooth = true) {
		clearHover();
		i = (i + N) % N;
		if (why !== "drag") scrollReel(reelStart(i) * step, smooth);
		if (cur >= 0) {
			rows[cur].slide?.setAttribute("aria-selected", "false");
			rows[cur].pip.classList.remove("on");
		}
		const d = rows[i];
		cur = i;
		paint(i, false, smooth && why !== "drag" && why !== "initial");
		d.pip.classList.add("on");
		if (d.deep) {
			d.slide.setAttribute("aria-selected", "true");
			film.setAttribute("aria-activedescendant", d.slide.id);
		} else film.removeAttribute("aria-activedescendant");
		scale.setAttribute("aria-valuenow", i + 1);
		scale.setAttribute("aria-valuetext", human(d));
		el("step-position").hidden = !d.deep;
		el("number").textContent = d.deep ? fmt(insertion(i) + 1) : "";
		if (why !== "initial" && why !== "auto" && why !== "drag") {
			history.replaceState(history.state, "", "#project=" + encodeURIComponent(d.id));
			el("spoken").textContent = human(d);
		}
		if (why === "auto" && urlIndex() >= 0)
			history.replaceState(history.state, "", location.pathname + location.search);
		labeled();
	}
	function hold() {
		return !!(
			reading ||
			overFilm ||
			drag ||
			aim >= 0 ||
			preview >= 0 ||
			background ||
			document.hidden ||
			heldKey ||
			document.querySelector("dialog[open],#mobile-nav__burger[aria-expanded=true]")
		);
	}
	function playbackUI() {
		const state = !playing ? "paused" : hold() ? "holding" : cycle === grace ? "waiting" : "auto";
		if (state === phase) return;
		phase = state;
		play.dataset.phase = phase;
		play.dataset.playing = String(playing);
		const cmd = playing ? "Pause slideshow" : "Play slideshow";
		el("play-command").textContent = cmd;
		play.setAttribute("aria-label", cmd);
		play.title =
			cmd +
			(state === "holding"
				? " · Waiting while you explore"
				: state === "waiting"
					? " · Resumes after 12 seconds idle"
					: " · Deep dives every 5 seconds");
	}
	function restart(ms = grace) {
		last = 0;
		remains = cycle = ms;
		ring.style.strokeDashoffset = "100";
		playbackUI();
	}
	function tick(time) {
		if (!playing) return;
		playbackUI();
		if (phase === "holding") last = 0;
		else {
			if (last && time >= last) remains -= Math.min(150, time - last);
			last = time;
			if (remains <= 0) {
				select(gallery.find((x) => x > cur) ?? gallery[0], "auto");
				restart(interval);
			}
			ring.style.strokeDashoffset = String((100 * remains) / cycle);
		}
		timer = requestAnimationFrame(tick);
	}
	function setPlaying(v, initial = false) {
		cancelAnimationFrame(timer);
		playing = v;
		if (!initial) {
			hideTip();
			overFilm = reading = heldKey = false;
		}
		restart(initial && urlIndex() >= 0 ? grace : interval);
		if (playing) timer = requestAnimationFrame(tick);
	}
	function pauseAuto() {
		if (playing) setPlaying(false);
	}
	function userSelect(i, smooth = true) {
		reading = overFilm = false;
		select(i, "manual", smooth);
		restart();
	}
	function clearHover() {
		clearTimeout(gapTimer);
		clearTimeout(hoverTimer);
		aim = -1;
		if (highlighted >= 0) {
			rows[highlighted].pip.classList.remove("seen");
			rows[highlighted].slide?.classList.remove("seen");
		}
		highlighted = -1;
		popover.hidden = true;
		labelRoom();
	}
	function hideTip() {
		clearHover();
		unpeek();
	}
	function tip(i, fromFilm = false, label = false) {
		clearHover();
		if (i < 0) return;
		const d = rows[i];
		highlighted = i;
		d.pip.classList.add("seen");
		if (fromFilm) d.slide?.classList.add("seen");
		if (label) return;
		popover.dataset.tier = d.deep ? "deep" : "note";
		popover.style.setProperty("--pip-color", d.tint);
		popover.replaceChildren(
			make("span", "", d.label + " · " + d.period),
			make("small", "", d.deep ? "Deep dive" : "Project note"),
		);
		popover.hidden = false;
		const width = popover.offsetWidth;
		popover.style.left = px(clamp(geom[i].x, width / 2, w - width / 2));
		labelRoom();
	}
	function quietPreview(i, label = false, fromFilm = false) {
		clearTimeout(gapTimer);
		if (i === aim) return;
		if (i < 0) {
			hideTip();
			return;
		}
		tip(i, fromFilm, label);
		aim = i;
		if (i === cur) {
			unpeek();
			return;
		}
		hoverTimer = setTimeout(() => {
			if (aim === i && !drag && !document.hidden) paint(i, true, true);
		}, dwell);
	}
	function labelRoom() {
		const collision = popover.hidden ? null : popover.getBoundingClientRect();
		for (const tag of labels.children) {
			const r = tag.getBoundingClientRect();
			tag.style.opacity =
				collision && r.right > collision.left - 12 && r.left < collision.right + 12 ? "0" : "";
		}
	}
	film.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse" || drag || e.buttons) return;
		const tile = e.target.closest(".slide");
		overFilm = true;
		if (tile) quietPreview(+tile.dataset.i, false, true);
		else if (aim >= 0 || preview >= 0) {
			// Bridge narrow gaps between cards without flashing back to the selection.
			clearTimeout(hoverTimer);
			clearTimeout(gapTimer);
			aim = -1;
			gapTimer = setTimeout(hideTip, 75);
		}
	});
	film.addEventListener("pointerleave", () => {
		hideTip();
		if (overFilm) {
			overFilm = false;
			restart();
		}
	});

	function nearest(ev, exact = true) {
		const hit = ev.target.closest("[data-i]");
		if (exact && hit) return +hit.dataset.i;
		const box = plot.getBoundingClientRect(),
			x = ev.clientX - box.left,
			y = ev.clientY - box.top;
		let best = Infinity,
			at = 0;
		geom.forEach((pos, i) => {
			const d = (x - pos.x) ** 2 + (y >= 0 && y <= h ? (y - pos.y) ** 2 * 0.64 : 0);
			if (d < best) {
				best = d;
				at = i;
			}
		});
		return at;
	}
	function scrub(i) {
		if (!drag || drag.kind !== "pip" || drag.choice === i) return;
		drag.choice = i;
		tip(i);
		paint(i, i !== cur);
	}
	scale.addEventListener("pointermove", (e) => {
		if (drag?.kind === "pip" && e.pointerId === drag.id) {
			if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
			drag.moved = true;
			scrub(nearest(e, false));
		} else if (e.pointerType === "mouse" && !drag) {
			const r = plot.getBoundingClientRect(),
				target = e.target.closest("[data-i]");
			if (target) {
				quietPreview(+target.dataset.i, labels.contains(target));
				return;
			}
			const i = nearest(e, false),
				dist = Math.hypot(geom[i].x - e.clientX + r.left, geom[i].y - e.clientY + r.top);
			if (dist <= 11) quietPreview(i);
			else if (aim >= 0 || preview >= 0) {
				hideTip();
				restart();
			}
		}
	});
	scale.addEventListener("pointerleave", () => {
		if (drag?.kind === "pip") return;
		if (aim >= 0 || preview >= 0) {
			hideTip();
			restart();
		}
	});
	scale.addEventListener("pointerdown", (e) => {
		if (e.button !== 0 || !e.isPrimary || drag) return;
		const i = nearest(e);
		drag = { kind: "pip", id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, base: cur };
		scale.classList.add("dragging");
		scale.setPointerCapture(e.pointerId);
		scrub(i);
		restart();
	});
	scale.addEventListener("click", (e) => {
		if (e.detail === 0 && e.target.closest("[data-i]"))
			userSelect(+e.target.closest("[data-i]").dataset.i);
	});
	function swipeStart(e) {
		if (e.button !== 0 || !e.isPrimary || e.target.closest(".notes") || drag) return;
		const gallery = e.currentTarget === film;
		drag = {
			kind: gallery ? "reel" : "hero",
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY,
			base: cur,
			moved: false,
		};
		if (gallery) {
			// Keep an already visible preview in place until the click can commit it.
			clearTimeout(hoverTimer);
			clearTimeout(gapTimer);
			restart();
			film.focus({ preventScroll: true });
		}
	}
	// A drag can synthesize a click on release. Only suppress that gesture.
	let suppressClick = false;
	function swipeMove(e) {
		if (!drag || e.pointerId !== drag.id || drag.kind === "pip") return;
		const dx = drag.x - e.clientX;
		if (!drag.moved && Math.abs(dx) < 7) return;
		if (!drag.moved && Math.abs(drag.y - e.clientY) > Math.abs(dx)) {
			drag = null;
			return;
		}
		if (!drag.moved) {
			hideTip();
			drag.moved = true;
			restart();
			e.currentTarget.setPointerCapture(e.pointerId);
			film.classList.add("dragging");
		}
		const mult = drag.kind === "hero" ? Math.max(1, object.clientWidth / (step * 2)) : 1;
		const d = dx / (step * mult);
		drag.delta = d;
		const i = relative(drag.base, round(d));
		scrollReel((round(position(drag.base)) - Math.floor(slots / 2) + d) * step, false);
		if (i !== cur) select(i, "drag", false);
	}
	function endDrag(e) {
		if (!drag || drag.id !== e.pointerId) return;
		// Touch implicitly captures the original child. Transferring capture
		// to the drag surface fires lostpointercapture on that child first.
		if (
			e.type === "lostpointercapture" &&
			[stage, film, scale].some((surface) => surface.hasPointerCapture(e.pointerId))
		)
			return;
		const d = drag;
		drag = null;
		film.classList.remove("dragging");
		restart();
		if (d.kind === "pip") {
			scale.classList.remove("dragging");
			if (e.type === "pointerup") userSelect(d.choice);
			else {
				hideTip();
				restart();
			}
			return;
		}
		if (d.kind === "reel" && !d.moved && e.type !== "pointerup") {
			hideTip();
			overFilm = false;
			restart();
		}
		if (d.moved) {
			suppressClick = true;
			let amount = round(d.delta);
			if (!amount && Math.abs(e.clientX - d.x) > 24) amount = Math.sign(d.delta);
			userSelect(relative(d.base, amount));
		}
	}
	for (const t of [film, stage]) {
		t.addEventListener("pointerdown", swipeStart);
		t.addEventListener("pointermove", swipeMove);
		t.addEventListener("dragstart", (e) => {
			if (!e.target.closest(".notes")) e.preventDefault();
		});
		t.addEventListener("click", (e) => {
			if (e.detail !== 0 && suppressClick) {
				e.preventDefault();
				return;
			}
			const hit = e.target.closest("[data-i]");
			if (hit) userSelect(+hit.dataset.i);
		});
	}
	for (const a of ["pointerup", "pointercancel", "lostpointercapture"]) listen(window, a, endDrag);
	let travelled = 0,
		t0 = 0;
	film.addEventListener(
		"wheel",
		(e) => {
			if ((!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) || e.ctrlKey) return;
			const change = e.deltaX || e.deltaY;
			if (!change) return;
			e.preventDefault();
			restart();
			if (performance.now() - t0 > 240) travelled = 0;
			t0 = performance.now();
			travelled += change * (e.deltaMode === 1 ? 16 : 1);
			if (Math.abs(travelled) > Math.min(72, step * 0.58)) {
				const jump = Math.sign(travelled) * clamp(round(Math.abs(travelled) / step), 1, 3);
				travelled = 0;
				userSelect(relative(cur, jump));
			}
		},
		{ passive: false },
	);
	function disengage() {
		if (drag?.kind === "pip") scale.classList.remove("dragging");
		if (drag?.moved && drag.kind !== "pip") scrollReel(reelStart(cur) * step, false);
		film.classList.remove("dragging");
		drag = null;
		hideTip();
		reading = overFilm = false;
	}
	play.addEventListener("click", () => {
		disengage();
		setPlaying(!playing);
	});
	el("previous").addEventListener("click", () => userSelect(relative(cur, -1, true)));
	el("next").addEventListener("click", () => userSelect(relative(cur, 1, true)));
	listen(document, "keydown", (e) => {
		if (
			e.defaultPrevented ||
			e.ctrlKey ||
			e.metaKey ||
			e.altKey ||
			e.shiftKey ||
			e.target.closest("input,select,textarea,dialog,[contenteditable=true]") ||
			document.querySelector("dialog[open]")
		)
			return;
		const here = e.target === film || e.target === scale;
		if (e.key === "Escape") {
			disengage();
			pauseAuto();
			return;
		}
		if (
			e.key === "ArrowLeft" ||
			e.key === "ArrowRight" ||
			(here && (e.key === "Home" || e.key === "End" || e.key === "Enter"))
		) {
			if (drag) disengage();
			e.preventDefault();
			hideTip();
			if (here && e.key === "Enter") {
				el("read-project").click();
				return;
			}
			if (e.key === "Home" || e.key === "End") {
				userSelect(
					e.target === scale
						? e.key === "Home"
							? 0
							: N - 1
						: e.key === "Home"
							? gallery[0]
							: gallery.at(-1),
				);
			} else {
				const move = e.key === "ArrowRight" ? 1 : -1;
				userSelect(e.target === scale ? clamp(cur + move, 0, N - 1) : relative(cur, move, true));
			}
		}
	});
	stage.addEventListener("pointermove", (e) => {
		if (e.pointerType === "mouse" && !drag && !reading) {
			reading = true;
			restart();
		}
	});
	stage.addEventListener("pointerleave", () => {
		if (reading) {
			reading = false;
			restart();
		}
	});
	main.addEventListener("focusin", (e) => {
		// Focusing the strip on pointerdown must not cancel its pending click or drag.
		if (!drag && e.target !== play && e.target.matches(":focus-visible")) {
			disengage();
			heldKey = true;
			restart();
		}
	});
	main.addEventListener("focusout", () => {
		if (heldKey) {
			heldKey = false;
			restart();
		}
	});
	main.addEventListener(
		"pointerdown",
		(e) => {
			if (e.isPrimary) {
				heldKey = false;
				suppressClick = false;
			}
		},
		true,
	);
	listen(reduced, "change", (e) => {
		if (e.matches) pauseAuto();
	});
	listen(window, "blur", () => {
		disengage();
		background = true;
		last = 0;
	});
	listen(window, "focus", () => {
		background = document.hidden;
		last = 0;
	});
	listen(document, "visibilitychange", () => {
		background = document.hidden;
		last = 0;
		if (background) disengage();
	});
	listen(window, "hashchange", () => {
		disengage();
		const i = restoreIndex();
		select(i < 0 ? start : i, "initial");
		restart();
	});

	const initial = restoreIndex();
	const image = frame.querySelector("img");
	if (image) {
		const fallback = () => {
			if (frame.contains(image)) fillMedia(frame, rows[start]);
		};
		image.addEventListener("error", fallback, { once: true });
		if (image.complete && !image.naturalWidth) fallback();
	}
	layout();
	select(initial < 0 ? start : initial, "initial", false);
	setPlaying(playing, true);
	main.dataset.ready = "";
	const resize = new ResizeObserver(layout);
	resize.observe(plot);
	document.fonts.ready.then(() => {
		if (!signal.aborted) layout();
	});
	document.addEventListener(
		"astro:before-swap",
		() => {
			controller.abort();
			cancelAnimationFrame(timer);
			clearTimeout(hoverTimer);
			clearTimeout(gapTimer);
			resize.disconnect();
			thumbnails.disconnect();
		},
		{ once: true },
	);
}

// Astro's router keeps the module alive when navigating to an article and back.
function boot() {
	const main = document.querySelector("#work.chronicle:not([data-ready])");
	if (main) mountGallery(main);
}
document.addEventListener("astro:page-load", boot);
boot();
