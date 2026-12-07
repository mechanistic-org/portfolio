"""Compile the retained prompt templates into private local custody.

Existing differing prompts are never replaced. Compile into a fresh private
directory to review a new candidate; the separately held master is not generated.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re

from private_research_paths import PORTFOLIO_ROOT, PROMPTS_DIR, private_destination
from career_kb.career_kb_common import CARTRIDGES


def strip_frontmatter(content: str) -> str:
    return re.sub(r"\A\ufeff?---\r?\n.*?\r?\n---(?:\r?\n|$)", "", content,
                  count=1, flags=re.DOTALL).strip()


def compile_pack(source_root: Path = PORTFOLIO_ROOT,
                 output_dir: Path = PROMPTS_DIR, *, check: bool = False) -> list[dict]:
    output_dir = private_destination(output_dir)
    # Resolve every source and conflict before creating any output.
    candidates = []
    for cart in CARTRIDGES:
        source = source_root / "src/content/prompts" / f"notebook-{cart.name}" / "index.mdx"
        prompt = strip_frontmatter(source.read_text(encoding="utf-8"))
        if not prompt:
            raise ValueError(f"Empty required prompt: {source}")
        if cart.kind == "audio":
            protocol = strip_frontmatter((source_root / "src/content/docs/meta/AUDIO_PROTOCOL.md")
                                        .read_text(encoding="utf-8"))
            if not protocol:
                raise ValueError("Empty required audio protocol")
            prompt = protocol + "\n\n\n\n" + prompt  # preserve historical compilation
        target = output_dir / cart.prompt_file
        if target.is_symlink():
            raise ValueError(f"Refusing linked prompt output: {target}")
        private_destination(target)
        exists = target.exists()
        if exists and target.read_text(encoding="utf-8") != prompt:
            raise FileExistsError(f"Preserved differing prompt: {target}; use a fresh private --output-dir")
        candidates.append((cart.name, target, prompt, exists))
    if check and any(not exists for _, _, _, exists in candidates):
        raise FileNotFoundError("Compiled prompts are missing; run compilation first")
    if not check:
        output_dir.mkdir(parents=True, exist_ok=True)
        for _, target, prompt, exists in candidates:
            if not exists:
                with target.open("x", encoding="utf-8", newline="\n") as handle:
                    handle.write(prompt)
    return [{"cartridge": name, "output": str(target),
             "status": "unchanged" if exists else "created"}
            for name, target, _, exists in candidates]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=PROMPTS_DIR)
    parser.add_argument("--check", action="store_true", help="Check parity without writing")
    args = parser.parse_args()
    try:
        rows = compile_pack(output_dir=args.output_dir, check=args.check)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Compilation failed: {error}\n")
    print(json.dumps({"mode": "check" if args.check else "compile", "prompts": rows}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
