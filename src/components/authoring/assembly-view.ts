/** A native range also works with the keyboard. Only load the sequence once it is in use. */
export function initializeAssemblyView(root: HTMLElement) {
	const cover = root.hasAttribute("data-cover");
	const turn = root.hasAttribute("data-turn");
	const cycle = root.hasAttribute("data-cycle");
	const reduce = matchMedia("(prefers-reduced-motion: reduce)");
	const range = root.querySelector<HTMLInputElement>("input")!;
	const stage = root.querySelector<HTMLElement>(".assembly-stage")!;
	const image = stage.querySelector("img")!;
	const play = root.querySelector<HTMLButtonElement>("[data-animate]")!;
	const label = play.querySelector("span")!;
	const icon = play.querySelector("path")!;
	const end = Number(range.max);
	const first = image.src;
	let current = 1;
	let animation = 0;
	let resumeTarget: number | undefined;
	let pointer: { id: number; start: number; frame: number } | undefined;
	const frames = new Map<number, HTMLImageElement>();
	if (cover) {
		image.addEventListener("load", () => {
			root.toggleAttribute("data-interior", current === end && image.src === frames.get(end)?.src);
		});
	}
	function frame(n: number) {
		const saved = frames.get(n);
		if (saved) return saved;
		const next = new Image();
		frames.set(n, next);
		next.onload = () => {
			if (current === n) image.src = next.src;
		};
		next.onerror = () => {
			frames.delete(n);
			if (current === n && n !== 1) {
				stop();
				show(1);
				root.querySelector<HTMLElement>(".slider-tip")!.textContent = "Try again";
			}
		};
		next.src = first.replace(/-01\.webp(?=$|[?#])/, "-" + String(n).padStart(2, "0") + ".webp");
		return next;
	}
	function controls() {
		label.textContent = animation
			? "Pause"
			: resumeTarget !== undefined
				? "Resume"
				: current === end
					? cycle
						? reduce.matches
							? "Reset"
							: "Replay"
						: cover ? "Close cover" : turn ? "Turn back" : "Reassemble"
					: cycle
						? "Run cycle"
						: cover ? "Look inside" : turn ? "Turn over" : "Explode";
		icon.setAttribute("d", animation ? "M3 2H7V14H3ZM9 2H13V14H9Z" : "M3 1.6V14.4L14 8Z");
	}
	function show(value: number) {
		current = Math.min(end, Math.max(1, Math.round(value)));
		if (cover && current !== end) root.removeAttribute("data-interior");
		const next = frame(current);
		if (next.complete && next.naturalWidth) image.src = next.src;
		const percent = Math.round((100 * (current - 1)) / (end - 1));
		range.value = String(current);
		range.style.setProperty("--progress", percent + "%");
		range.setAttribute("aria-valuetext", cover
			? (current === 1 ? "Cover on" : current === end ? "Inside view" : percent + "% of reveal")
			: turn ? (current === 1 ? "Front" : current === end ? "Back" : Math.round(180 * (current - 1) / (end - 1)) + " degrees") : percent + (cycle ? "% of cycle" : "% apart"));
		root.toggleAttribute("data-moved", current !== 1);
		controls();
	}
	function stop(paused = false) {
		if (!paused) resumeTarget = undefined;
		cancelAnimationFrame(animation);
		animation = 0;
		controls();
	}
	function preload() {
		for (let i = 2; i <= end; i++) frame(i);
	}
	play.addEventListener("click", () => {
		if (animation) return stop(true);
		if (cycle && current === end && !resumeTarget && !reduce.matches) show(1);
		const start = current;
		const target = resumeTarget ?? (start === end ? 1 : end);
		resumeTarget = target;
		if (reduce.matches) {
			stop();
			return show(target);
		}
		const duration = Math.max(260, ((cycle ? 2950 : 2050) * Math.abs(target - start)) / (end - 1));
		const time = performance.now();
		preload();
		function tick(now: number) {
			const t = Math.max(0, Math.min((now - time) / duration, 1));
			const fraction = cycle ? t : t * t * (3 - 2 * t);
			show(start + (target - start) * fraction);
			if (t < 1) animation = requestAnimationFrame(tick);
			else stop();
		}
		animation = requestAnimationFrame(tick);
		controls();
	});
	range.addEventListener("input", () => {
		stop();
		show(Number(range.value));
	});
	range.addEventListener("pointerdown", () => {
		stop();
		preload();
	});
	stage.addEventListener("pointerdown", (e) => {
		if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
		stop();
		preload();
		pointer = { id: e.pointerId, start: e.clientX, frame: current };
		stage.setPointerCapture(e.pointerId);
	});
	stage.addEventListener("pointermove", (e) => {
		if (pointer?.id !== e.pointerId) return;
		show(pointer.frame + ((e.clientX - pointer.start) / stage.clientWidth) * (end - 1) * 1.65);
	});
	stage.addEventListener("lostpointercapture", () => {
		pointer = undefined;
	});
	root.querySelector<HTMLElement>(".assembly-controls")!.hidden = false;
	root.querySelector<HTMLButtonElement>("[data-assembly-expand]")!.hidden = false;
	root.setAttribute("data-ready", "");
	range.value = "1";
	range.setAttribute("aria-valuetext", cover ? "Cover on" : turn ? "Front" : cycle ? "0% of cycle" : "0% apart");
	return () => {
		stop();
		return image.currentSrc || image.src;
	};
}
