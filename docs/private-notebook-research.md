# Private NotebookLM prompt toolkit

The current portfolio-canon deep-dive, NotebookLM migration and curation SOPs
govern source selection, review and intake. Choose a cartridge for a real
question; the nine retained templates are options, not nine required stages.
Generated answers remain private proposals until primary-source review and
the existing owner's curation decision.

`scripts/compile_hack_pack.py` and `scripts/career_kb/career_kb_extract.py` share
`scripts/private_research_paths.py`. Git's common directory resolves the primary
checkout from an isolated worktree. Retained prompts live under that checkout's
`var/private/prompts`; compilation reads templates from the executing checkout.
Importing the compiler writes nothing. All required sources are checked before
any output. Existing identical prompts are unchanged; differing prompts cause
a nonzero exit. The separately retained `NLM_PROMPTS_MASTER.txt` is never generated
or overwritten. There is no force-overwrite switch.

```powershell
python -B scripts/compile_hack_pack.py --check
# Review changed templates in a new private candidate directory:
python -B scripts/compile_hack_pack.py --output-dir var/private/prompts-candidate
python -B scripts/career_kb/career_kb_extract.py --slug sc48 --cartridges bom
```

Use the configured Python runtime. Dry runs need no NotebookLM login. Live
queries require a runtime with `notebooklm-py` and its own valid saved login;
a connected MCP login does not establish Python-client authentication.
The diagnostic runtime report identifies the available interpreter without
installing packages or changing accounts.

For a live query, explicitly select the exact notebook and safe source IDs,
cartridge, question file and a fresh private output directory:

```powershell
python -B scripts/career_kb/career_kb_extract.py --slug sc48 --cartridges bom `
  --notebook-id <uuid> --source-id <permitted-uuid> `
  --question-file var/private/question.md `
  --output-dir var/private/research/sc48-example --live
```

Repeat `--source-id` for each admitted source. A source UUID whitelist does not
enforce page or subsection restrictions: never select a whole mixed/held source
when only a window is permitted. Use separately held, permitted local material
in that case. This tool neither grants source permission nor proves a claim.

Only query cartridges run here; audio/Studio generation stays in its separate
reviewed workflow. `--all-queued` is planning only. The live runner reserves a
new directory and saves the exact request before contacting NotebookLM, then
saves answer text, conversation identity and references. Existing run directories
are refused, including interrupted ones. Inspect saved responses and provider
state before explicitly starting a new run; never blindly retry an uncertain
submission. Errors return nonzero and retain a local recovery record.

Compiler and consumer destinations must resolve under `var/private` or the
sibling `portfolio-evidence` store. Site source, public and build directories
are rejected. Relative overrides resolve from the caller's working directory.
Retained primary private storage survives disposable worktree cleanup. Private
research outputs never feed the retired sidecar/hydration workflow automatically.

Regression checks: `python -B -m unittest discover -s tests -p test_private_prompts.py`.
