# Homepage presentations in project review

Review the gallery entry, article opening and target evidence together during a project's next pass under #229. Keep a single current editorial decision with that project. #463 owns the shared workflow. #341 covers the project-page opening and index.

1. Start with one problem someone can recognize in the product. Show the actual hardware. The opening can be a question or a short observation.
2. Name the work the engineer or team actually did. Check the attribution against the current project record. A design target, a measured result and a later revision are different claims.
3. Pick a figure, test or explanation the visitor can reach directly. Use a short action that describes what they will see. Follow the link on desktop and phone. Check the fixed header, the exact revision and Back.
4. Compare the gallery text with the first paragraph. The article should add context. Keep search descriptions, career copy and article text independent.
5. Record the exact candidate with the existing owner. A weak invitation may expose a missing piece of the article. Carry that question back to the same review. Leave the shorter default in place when the evidence is insufficient.

The target is a distinct presentation for each of the 30 deep dives. For project notes, prioritize a recognizable hero and a concise account. Continue using the dated fallback until real imagery is available.

## Generate and check

Canon owns optional `entities/projects/<slug>/_homepage.json` records. Use the same opening and evidence for one review decision, with the selected article edition available on the review server. A separate image can be selected with a project asset path. An explicit `project` value follows the article hero. An optional captioned one- or two-image figure supplies the hover preview. The original six use custom SVGs.

Run from the site checkout with `CANON_ROOT` set to the selected canon worktree.

```powershell
node scripts/project_openings.mjs --check
node scripts/project_openings.mjs --review $privateFile
$env:HOMEPAGE_REVIEW_FILE = $privateFile
npm run astro -- build
npx --no-install pagefind --site dist
```

Keep the private JSON outside the site. Serve the static output on loopback with its staged image paths and any private article candidates mounted at their original routes. The article owner supplies the frozen edition. Preserve its assets and interactive controls. Set `BROWSER_CONTRACT_URL` to that origin in the same shell. Run `node scripts/probes/homepage_contract.mjs` and `node --test tests/homepage/*.test.mjs`. Check any proposed gallery link against its actual destination. Remove the review environment variables before a normal build. CI and Worker builds reject the review input.

After approval, project only release-eligible records with `node scripts/project_openings.mjs --write`. Compare the generated JSON and check again. Neither the generator nor the review grants publication approval.

## Thumbnails

Run `node scripts/gallery_thumbnails.mjs <mirror> <staging> [supplement]` when a deep-dive hero changes. The optional supplement is a second local asset root for missing originals. This produces a content-addressed thumbnail index and staged WebP derivatives under `homepage/thumbs/`. Only the index belongs in the site repository. Verify that the selected source matches the project and stage the derivatives with the asset release. A stale or missing derivative falls back to the hero. Recheck the gallery after upload as part of a separately authorized release.
