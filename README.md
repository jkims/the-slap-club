# The Slap Club

A monochrome Egyptian Rat Slap recognition trainer. Built with semantic HTML, CSS, native ES modules, and original SVG card artwork; no build step or external dependencies.

## Run locally

From this directory, run `npm run dev` and open `http://127.0.0.1:4173`. Node.js 22 or newer is recommended. Run `npm test` for rule-engine tests and `npm run check` for JavaScript syntax checks.

## Practice

- Choose Leisure (1.8 seconds), Club (1.1 seconds), Expert (0.65 seconds), or a custom interval from 0.4–3 seconds.
- Enable any combination of the six rules and pick Sovereign, Noir, or Atelier cards.
- Begin a session and press Space or the slap button when an enabled pattern appears. Each session is a fresh shuffled standard 52-card deck.
- A successful slap clears the pile. A missed opportunity or false slap leaves the pile intact. Each dealt card accepts one attempt. Multiple matching rules count as one opportunity.
- Press P or use the pause control. Leaving the tab or opening a dialog pauses play. Resume manually when ready.
- Accuracy is correct / (correct + missed + false) attempts. Reaction time excludes paused time. Settings are saved locally when browser storage is available.

## Explicit house rules

Doubles: adjacent equal ranks. Sandwich: equal ranks separated by one card of any rank. Top & bottom: latest rank matches the first rank in the current pile, with at least two cards. Sum of 10: adjacent numeric cards total 10, ace = 1, face cards excluded. Marriage: adjacent king and queen, either order. Divorce: king and queen separated by exactly one card, either order. Suits never affect matches.

This is a solo pattern-recognition exercise, without multiplayer face-card challenges or penalty cards. ERS variants differ; the built-in rulebook documents this trainer's conventions.

## Source

`index.html` contains the page, `app.mjs` manages sessions, `engine.mjs` implements rules and shuffling, and `cards.mjs` draws every card.

Reference definitions: [Bicycle](https://bicyclecards.com/how-to-play/egyptian-rat-screw/) and [Copag](https://www.copagusa.com/blogs/card-games/two-person-card-games-that-dont-suck). Sandwich, tens, and divorce variants are explicitly chosen house rules.

## GitHub Pages

In repository Settings → Pages, choose Deploy from a branch, select main and /(root), then Save. The .nojekyll file serves the plain static site directly. Updates to main publish automatically.
