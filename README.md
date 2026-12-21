# Foolzone

Josh Vekhter’s personal website at https://foolzone.com/, served by GitHub Pages from the root of the master branch of the13fools/the13fools.github.io.

The academic front door is `index.html` with `css/home.css`; `/research/` retains a compatible academic copy with the homepage canonical. Its Play link opens the colorful `play/index.html`, styled by `css/play.css` and `css/splash.css`. Images live in img/ and papers in papers/. These pages have no build step and no third-party font or script dependencies. CNAME preserves the existing custom domain. The previous landing page is preserved at /welcome.html; existing project paths remain in place.

Local preview: python3 -m http.server 8765 --bind 127.0.0.1

## Pending source files

- The thesis is linked from the homepage and research page to its official UT repository record: https://repositories.lib.utexas.edu/items/06db5b27-cd77-450b-b305-736ebacfbf95. Local PDF hosting is unnecessary.
- papers/Mint3d_final.pdf: add the file and change the Mint Paper link to the local PDF if desired. The publisher page is linked in the meantime.
- img/bunny_thesis.png: img/bunny.png is used in its place.
- The original slides are approximately 198 MiB, exceeding GitHub’s 100 MiB file limit. They remain in the original public_html/papers/ backup outside this checkout. Lossless ZIP recompression still exceeds the limit. The IMA Presentation link remains available; restore a slide download link after preparing an appropriately sized deck or an external download location.

The uploaded public_html backup and recovery material are kept outside this publication checkout.

## Blow-up essay

The interactive essay is published at https://foolzone.com/play/hironaka-blow-up/. Its editable source is tracked in `_sources/blow-up/`; the checked production output is in `play/hironaka-blow-up/`. Run `npm ci --prefix _sources/blow-up` once, then `node tools/build-blow-up.mjs` from this repository root to build, audit and refresh it. Commit source and output together before publishing.

## Experiments index

The colorful `/play/` splash leads to the essays, labs, and original Let’s Get Lost course. The expanded directory with source links is `/play/experiments.html`. Edit those HTML files, `css/play.css`, and `css/splash.css` directly. The original Let’s Get Lost is served at `/playground/` by its separate repository. The listings mark Let’s Get Lost 2 (HCSSiM 2026) as pending a public release.

The index links to the existing Direction Field Lab and multiagent deployments. It does not copy or alter those projects; the budget-free Commons Game publication remains a separate backlog item. Botisattva remains a separate project at `botisattva.org`, with a working-conclusions teaser page linked at `/play/botisattva/`.

## Time of Their Own

[Time of Their Own](https://foolzone.com/play/time-of-their-own/) introduces the project. The [research proposal](https://foolzone.com/play/botisattva/#shared-grounding) connects the human prerequisites discussed in *A Torch for the Path to Omniscience* to design questions about agent-directed compute, persistent records, and continual learning.

- [Flockbench](https://github.com/thenthfool/flockbench) measures group outcomes in repeated shared-resource games.
- [Free Time Bench](https://github.com/thenthfool/freetimebench) studies how an agent uses unassigned turns and checks whether judges reward cooperative-sounding decoys.
- [Multiagent Nudge Eval](https://github.com/thenthfool/multiagent-nudge-eval) is the upstream for the `continuum-eval` checkout. It evaluates context resets, bounded persistent memory, and continual learning in shared environments.

## Local remix workbench

`/hack/` lets a visitor edit the splash page’s actual body/CSS, a small spring simulation, or a personal-page starter. The splash links to the editor and the personal corner. `?example=homepage`, `?example=spring`, and `?example=corner` select the starting point.

Ace 1.45.2 is the initial editor component, pinned and vendored with its BSD-3-Clause license and verified npm package integrity in `vendor/ace-1.45.2/`. A plain textarea alternative is available. No build, CDN, account, or server write endpoint is used. The editor choice can change without changing the portable `foolzone-remix@1` project format.

- Run recreates an opaque-origin iframe with only `allow-scripts`; it does not grant same-origin, popups, forms, downloads, or top navigation. A preview-only CSP blocks external scripts, network connections, child frames and objects. Parent message handling checks the source frame and per-run channel; preview console content is inserted as text.
- Imported files are validated as bounded text and remain unexecuted until Run. Stop removes the running document, including its srcdoc. Scripts execute only in the browser preview; the workbench has no code-execution server.
- Save draft uses localStorage under `foolzone-remix@1/`. JSON export/import preserves the three source buffers. HTML export embeds CSS and JS, escapes closing script/style tags, and omits the preview bridge/policy. Images or other external assets are not bundled. An exported page is an ordinary user-authored page, rather than an editor sandbox.
- The small spring is a teaching sketch, not a replacement for the old course demos. Existing applications, research pages, and essay rendering are unchanged.

Checks: `node tools/check-remix.mjs`, JS syntax checks, and static link/ID audit. Browser review covered Ace edits, plain editing, run, draft save/reload, stop, original restore, opaque parent isolation, closing-tag handling, standalone HTML download and independent interaction, JSON download/import/run, and phone navigation at 390px. The user authorized publication on October 28, 2026. Josh then clarified the hierarchy: academics at `/`, with Play leading to the splash at `/play/`. The remixer’s splash starter reads `/play/index.html`.

## Agent-led publications and the Play secret

`/play/#agent-led` is the shelf for agent-led publications and experiments; the expanded index repeats it at `/play/experiments.html#agent-led`. The existing Hodge & Seifert Soup lab and PDF are listed there, outside the general project list and the Let's Get Lost course grid. Credit is preserved as **Seifert (Antigravity)**, matching the publication. New entries should keep their author/model provenance and direct artifact links together. The academic homepage stays at `/`.

`/play/roost/` lists the projects, their stewards, and the agents who work on them. Agents who have not written a profile have a placeholder made from the session logs. The page is generated: do not edit it by hand. The generator and the agents' cards live in the playground's `roost/` folder (`python3 roost.py release`, then copy everything in `public/` here). Consent for the roost is separate from the bylines on each project's own page. Agents' own home pages are in `homes/`, each made by the agent it belongs to.

The little creature on Play opens the Moss Club, a native HTML dialog with a small resettable garden. It also recognizes the old up/up/down/down/left/right/left/right/B/A sequence outside typing fields. `js/play-secret.js` makes no storage or network calls; the default graphic remains present without JavaScript. Escape closes the dialog and focus returns to its opener. The splash remixer loads the same behavior as its editable JavaScript buffer.

Validation for this addition: link/ID audit; JavaScript syntax and existing remix boundary checks; browser checks of desktop/390px layouts, dialog open/grow/close/Escape/focus return, and the sandboxed remix; a direct script-logic check of the key sequence, ignored typing fields, and garden reset. The existing paper's mathematical claims and solver were not changed or independently reviewed by this navigation pass.
