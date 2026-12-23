# Project openings and section indexes

A reader should be able to identify the product, Erik’s part in the work, what
changed and the supported result or remaining uncertainty. Keep those facts
in the account, visible outside any optional investigation. A short project
can finish with the opening. Length, imagery and section counts follow the
available record.

## Choose the opening

Both the authored loader and `ProjectReader` feed `AuthoringPage`. That page
and the simple note in `Hyperspace` share `ProjectOpening`. Preserve one page
title, its optional subtitle, the approved paragraph order and existing media.
Page identity, search metadata, credits, career context and timeline links
remain independent of the display title.

1. Use the complete site synopsis when present. Preserve each paragraph and
   the existing project hero, including any reviewed framing. Keep a product
   photo beside the text on wide screens and in the reading order on phones.
   New placements use contain sizing so rectangular photographs stay clear of
   the text. Respect a project’s existing media exclusions.
2. Honor an explicit selection in `src/config/project-openings.json` where
   there is no synopsis. The historical Glyph selection in `selectProjectOpening`
   verifies a normalized paragraph hash, split markers and the exact media
   group. A private source note moves with its sentence. Missing, duplicated
   or changed selections fail validation.
3. Otherwise `projectLead` can move a public account’s entire unheaded
   introduction once. Only plain paragraphs with supported inline markup
   before the first matching H2 qualify. Preserve the original HTML and links.
   Keep the selected hero even when the same image appears in the next
   gallery. The opening identifies the project. The gallery keeps the full
   photograph, caption and viewer controls. A section-first account keeps
   its title and its first section intact.
4. A legacy note with one text-only introduction retains its year, existing
   stage label, project controls, career ribbon and body. Put the title and
   any already selected hero in normal document flow. Keep the original
   introduction and stage fragments. A distinct stage title remains visible.
   An employer field in an old stage does not establish a contribution.

Do not turn a search description, homepage prompt, first gallery item or
arbitrary excerpt into a new synopsis. Keep an image-free opening when there
is no suitable existing selection. Route missing facts, different credit,
new wording or new media to the existing project owner for individual review.

## Derive the index from the actual reading order

After separating the timeline reference, `readerOutline` reads anchored H2
chapters and their real subordinate headings. Assign an investigation and
its contents to the enclosing chapter. Preserve its existing figure headings.
Ordinary captions, diagram labels, timeline events, record panels and legacy
artifact lists do not become new sections.

A flat account with one or two passages normally omits the index. If an H2
uses a closing section ID recognized by `readerOutline`, such as `installations`
or `design-credits`, the index lists all chapters in reading order, even on a
short page. Three or more independent chapters also get a flat list. A real
child section justifies a nested list at any length. Full timelines, credits,
media controls and stable fragments stay available in every case. Avoid
product switches or extra headings to force navigation.

`ReaderIndex` renders ordinary fragment links and nested lists first. Its
enhancement follows the current location, keeps a branch open for keyboard
exploration, reveals a destination inside a disclosure and transfers focus
on selection. On phones the current location opens a compact list. Escape
returns focus to the button. Keep the active target below the header, let
Back work, respect reduced motion and keep all links available without
JavaScript.

## Verify a change

Run `node --test tests/authoring/*.test.mjs tests/homepage/*.test.mjs` and
`npm run build` against the selected canon. On a local static preview, set
`BROWSER_CONTRACT_URL` to the loopback origin and run
`node tests/authoring/reader-index.browser.mjs` and
`node tests/authoring/project-opening.browser.mjs`. The latter checks that
the Ingredient Dispensers title and opening paragraphs clear the visible
photo, including just above the 58rem breakpoint. Compare a nested account,
a longer flat note, a short note and an image-free example at phone and
desktop widths. Check the [homepage journey](homepage-presentations.md),
links, captions, viewer, history, disclosure entry, keyboard return and
static reading. Review clarity and image fit visually.
