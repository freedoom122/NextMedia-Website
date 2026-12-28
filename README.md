# NEXT MEDIA Website

Bilingual Romanian/English website for the Next Media volunteer initiative of AS-TV Bistrița. The supplied logo is preserved, typography is self-hosted, and the static frontend uses semantic HTML, CSS and small vanilla JavaScript modules. No production tracking or fake stories.

## Preview

```sh
python3 build.py
python3 -m http.server 8765
```

Open http://localhost:8765. GitHub Pages can serve the repository root with `.nojekyll`; all links are relative. Do not enable public Pages until the site and logo have been approved for publication.

## Editorial backend

Phase 1: complete static bilingual public experience with honest empty work/team slots and an official AS-TV announcement link.

Phase 2: integrated editorial client and Postgres RLS schema. `backend-config.json` deliberately disables authentication/publishing until an isolated Supabase project has been configured. Apply `database/schema.sql` once to the **dedicated** project, disable public signup, create authorized users through the Auth dashboard, and insert their confirmed UUIDs into `nm_editors` as a trusted DB administrator. Use only a Supabase publishable key in browser configuration, never a service-role or secret key. Auth tokens are held in memory; reload signs out. There is no client-side role bypass. Entries use plain text and approved HTTPS links. Drafts are never public; publishing requires explicit confirmation. Archive rather than delete. Member portrait upload will follow approved assets and storage policies.

Before activation, test actual database RLS for anonymous, authenticated noneditor and editor accounts; verify draft→publication→archive through the UI and a fresh guest browser. The mock tests do not establish live database security.

## Verification

Run the static build and local server, then `node tests/smoke.cjs` with Playwright available. Install a supported Chromium through Playwright or provide CHROMIUM_PATH. Tests cover RO/EN at desktop, tablet and narrow mobile widths, mobile navigation, search, filters, language persistence, reduced motion and error-free network/page load. The editorial mock suite exercises UI behavior without connecting real accounts.

## Design references

- [Taste Skill](https://github.com/Leonxlnx/taste-skill): design from actual visual content and inspect desktop/mobile captures.
- [Anthropic frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design): distinct art direction, no repeated generic cards.
- [Official GSAP skills](https://github.com/greensock/gsap-skills): timing, coordinated scroll motion, responsive/reduced-motion patterns. This phase implements those motion principles with lightweight native CSS/JS; GSAP is not a dependency.
- [Official AS-TV introduction](https://astv.ro/as-tv-bistrita-recruteaza-tineri-pasionati-de-media/) and [contact](https://astv.ro/contact/).

Fonts: Barlow Condensed and DM Sans, OFL license notices in assets. Brand logo supplied by the requester; no implied open-source license for it.

Run `node tests/a11y.cjs` with axe-core installed or AXE_PATH set for the automated WCAG 2 A/AA and 2.1 A/AA scan. Run `node tests/visual.cjs` for normal-motion screenshot checks. Automated checks supplement rather than replace human accessibility review.

### Photography
“Bistrița de sus” by [Adrianflamind](https://commons.wikimedia.org/wiki/File:Bistri%C8%9Ba_de_sus.jpg), February 23, 2020. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The local WebP is a resized/compressed reproduction of the Wikimedia Commons image, distributed under the same license. Photo credit is shown adjacent to the photo; no claim it is NextMedia footage. Lora is self-hosted under the OFL (assets/Lora-OFL.txt).
