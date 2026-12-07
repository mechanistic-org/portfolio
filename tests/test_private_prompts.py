"""Regression checks for private prompt custody and scoped extraction."""
import asyncio
from dataclasses import dataclass, field
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path[:0] = [str(SCRIPTS), str(SCRIPTS / 'career_kb')]
import private_research_paths as paths
import compile_hack_pack as compiler
import career_kb_common as common
import career_kb_extract as runner


class PrivatePromptTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / 'portfolio'
        self.root.mkdir()
        self.private = self.root / 'var/private'
        for name, value in {'PORTFOLIO_ROOT': self.root, 'PRIMARY_ROOT': self.root,
                            'PRIVATE_ROOT': self.private,
                            'EVIDENCE_ROOT': self.root.parent / 'portfolio-evidence'}.items():
            p = patch.object(paths, name, value); p.start(); self.addCleanup(p.stop)
        for cart in common.CARTRIDGES:
            source = self.root / 'src/content/prompts' / f'notebook-{cart.name}/index.mdx'
            source.parent.mkdir(parents=True)
            source.write_text('---\ntitle: test\n---\n' + cart.name, encoding='utf-8')
        protocol = self.root / 'src/content/docs/meta/AUDIO_PROTOCOL.md'
        protocol.parent.mkdir(parents=True)
        protocol.write_text('---\ntitle: audio\n---\nPHONETICS', encoding='utf-8')
        self.prompts = self.private / 'prompts'

    def compile(self):
        return compiler.compile_pack(self.root, self.prompts)

    def test_all_nine_and_audio_only_protocol(self):
        rows = self.compile()
        self.assertEqual(len(rows), 9)
        for c in common.CARTRIDGES:
            value = (self.prompts / c.prompt_file).read_text()
            self.assertEqual('PHONETICS' in value, c.kind == 'audio')
            self.assertNotIn('title:', value)
        self.assertTrue(all(r['status'] == 'unchanged' for r in self.compile()))

    def test_missing_source_leaves_no_partial_pack(self):
        (self.root / 'src/content/prompts/notebook-podcast/index.mdx').unlink()
        with self.assertRaises(FileNotFoundError): self.compile()
        self.assertFalse(self.prompts.exists())

    def test_existing_variant_and_master_survive(self):
        self.prompts.mkdir(parents=True)
        variant = self.prompts / common.CARTRIDGES[0].prompt_file
        variant.write_text('manual revision')
        master = self.prompts / 'NLM_PROMPTS_MASTER.txt'
        master.write_bytes(b'master\r\nuntouched')
        with self.assertRaises(FileExistsError): self.compile()
        self.assertEqual(variant.read_text(), 'manual revision')
        self.assertEqual(master.read_bytes(), b'master\r\nuntouched')
        self.assertEqual(len(list(self.prompts.iterdir())), 2)

    def test_check_missing_does_not_write(self):
        with self.assertRaises(FileNotFoundError):
            compiler.compile_pack(self.root, self.prompts, check=True)
        self.assertFalse(self.prompts.exists())

    def test_site_destinations_are_rejected(self):
        for name in ['public/assets/prompts', 'src/content/_raw_nlm', 'dist', 'var/private/../../public']:
            with self.subTest(name=name), self.assertRaises(ValueError):
                compiler.compile_pack(self.root, self.root / name)

    def test_resolved_private_link_cannot_target_public(self):
        public = self.root / 'public'; public.mkdir()
        self.private.parent.mkdir(parents=True)
        # Resolve equivalence exercises the same guard without requiring symlink privileges.
        with patch.object(paths, 'PRIVATE_ROOT', public):
            with self.assertRaises(ValueError): paths.private_destination(public / 'prompts')

    def test_import_has_no_filesystem_writes(self):
        code = f"import sys; sys.path.insert(0,{str(SCRIPTS)!r}); import compile_hack_pack"
        result = subprocess.run([sys.executable, '-B', '-c', code], cwd=self.temp.name,
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse((Path(self.temp.name) / 'public').exists())

    def test_real_linked_worktree_resolution(self):
        primary = Path(self.temp.name) / 'git-main'
        linked = Path(self.temp.name) / 'anywhere' / 'linked'
        for args in [['init', str(primary)], ['-C', str(primary), '-c', 'user.name=Test',
                     '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'fixture'],
                     ['-C', str(primary), 'worktree', 'add', '--detach', str(linked)]]:
            subprocess.run(['git', *args], check=True, capture_output=True)
        self.assertEqual(paths.primary_checkout(linked), primary.resolve())

    def test_consumer_plan_reads_compiler_outputs(self):
        self.compile()
        with patch.object(common, 'load_approved_mappings', return_value={'Notebook': 'test'}):
            plan = runner._plan_for_slug('test', list(common.CARTRIDGES), self.prompts, self.private / 'run')
        self.assertTrue(all(p['prompt_exists'] for p in plan['steps']))
        self.assertTrue(all('public' not in p['output_file'] for p in plan['steps']))

    def test_duplicate_or_empty_selection_cannot_submit_twice(self):
        for value in ('bom,bom', ',,'):
            with self.assertRaises(SystemExit):
                runner._selected_cartridges(SimpleNamespace(cartridges=value))

    def test_live_missing_source_scope_fails_before_auth(self):
        result = subprocess.run([sys.executable, '-B', str(SCRIPTS / 'career_kb/career_kb_extract.py'),
            '--slug', 'sc48', '--cartridges', 'bom', '--live'], capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Live research requires', result.stderr)

    def test_frontmatter_crlf_bom_and_body(self):
        self.assertEqual(compiler.strip_frontmatter('\ufeff---\r\ntitle: test\r\n---\r\nBody\n---\nend'), 'Body\n---\nend')

    def test_scoped_answer_and_references_are_saved(self):
        self.compile()
        calls = []
        @dataclass
        class Answer:
            answer: str = 'Evidence-bounded answer'
            conversation_id: str = 'conversation-test'
            references: list = field(default_factory=lambda: [{'source_id': 'source-test', 'cited_text': 'passage'}])
        class Client:
            chat = None
            def __init__(self): self.chat = self
            @classmethod
            async def from_storage(cls): return cls()
            async def __aenter__(self): return self
            async def __aexit__(self, *args): pass
            async def ask(self, notebook_id, prompt, *, source_ids):
                calls.append((notebook_id, prompt, source_ids)); return Answer()
        run = self.private / 'run'
        with patch.dict(sys.modules, {'notebooklm': SimpleNamespace(NotebookLMClient=Client)}):
            asyncio.run(runner._extract_slug('test', [common.CARTRIDGE_BY_NAME['bom']],
                prompts_dir=self.prompts, output_dir=run, notebook_id='notebook-test',
                source_ids=['source-test'], question='Which configuration is supported?'))
            with self.assertRaises(FileExistsError):
                asyncio.run(runner._extract_slug('test', [common.CARTRIDGE_BY_NAME['bom']],
                    prompts_dir=self.prompts, output_dir=run, notebook_id='notebook-test', source_ids=['source-test']))
        self.assertEqual(len(calls), 1)
        self.assertEqual(calls[0][2], ['source-test'])
        self.assertIn('Which configuration is supported?', calls[0][1])
        self.assertIn('Answer only the question', calls[0][1])
        self.assertEqual((run / 'test_parts.md').read_text(), 'Evidence-bounded answer')
        receipt = json.loads((run / 'test-bom.response.json').read_text())
        self.assertEqual(receipt['response']['conversation_id'], 'conversation-test')
        self.assertEqual(receipt['response']['references'][0]['source_id'], 'source-test')

    def test_auth_error_retains_request_and_blocks_same_run(self):
        self.compile()
        class Client:
            @classmethod
            async def from_storage(cls): raise RuntimeError('auth unavailable')
        run = self.private / 'failed-run'
        with patch.dict(sys.modules, {'notebooklm': SimpleNamespace(NotebookLMClient=Client)}):
            with self.assertRaisesRegex(RuntimeError, 'auth unavailable'):
                asyncio.run(runner._extract_slug('test', [common.CARTRIDGE_BY_NAME['bom']],
                    prompts_dir=self.prompts, output_dir=run, notebook_id='notebook-test', source_ids=['source-test']))
        self.assertTrue((run / 'request.json').exists())
        self.assertEqual(json.loads((run / 'error.json').read_text())['error'], 'auth unavailable')


if __name__ == '__main__':
    unittest.main()
