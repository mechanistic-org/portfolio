"""Private research custody shared by the prompt compiler and consumers."""
from pathlib import Path
import subprocess


def primary_checkout(root: Path) -> Path:
    """Resolve linked worktrees through Git, independent of cwd/tree naming."""
    root = root.resolve()
    if not (root / ".git").exists():
        return root  # source archives and hermetic fixtures
    result = subprocess.run(
        ["git", "-C", str(root), "rev-parse", "--path-format=absolute", "--git-common-dir"],
        capture_output=True, text=True, check=True,
    )
    common = Path(result.stdout.strip()).resolve()
    if common.name != ".git":
        raise ValueError(f"Cannot establish primary checkout from {common}")
    return common.parent


PORTFOLIO_ROOT = Path(__file__).resolve().parents[1]
PRIMARY_ROOT = primary_checkout(PORTFOLIO_ROOT)
GITHUB_ROOT = PRIMARY_ROOT.parent
PRIVATE_ROOT = PRIMARY_ROOT / "var" / "private"
PROMPTS_DIR = PRIVATE_ROOT / "prompts"
RESEARCH_DIR = PRIVATE_ROOT / "research"
EVIDENCE_ROOT = GITHUB_ROOT / "portfolio-evidence"


def private_destination(path: Path) -> Path:
    """Allow retained private custody only; resolve links before checking."""
    resolved = path.resolve()
    roots = (PRIVATE_ROOT, PORTFOLIO_ROOT / "var" / "private", EVIDENCE_ROOT)
    if not any(resolved.is_relative_to(root.resolve()) for root in roots):
        raise ValueError(
            f"Research destination must be below var/private or portfolio-evidence: {path}"
        )
    # A linked private directory must not point into either checkout's site tree.
    for checkout in (PORTFOLIO_ROOT, PRIMARY_ROOT):
        for name in ("public", "src", "dist", ".astro"):
            if resolved.is_relative_to((checkout / name).resolve()):
                raise ValueError(f"Research destination is a site path: {path}")
    return resolved
