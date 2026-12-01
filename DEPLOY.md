# How Only Trains is edited and deployed

**The live site (https://onlytrains.tenshisystems.com) is not deployed from this repository.** Its pages, menus, footer, template files
(`site.js`, `style.css`) and photos live in the Tenshi CMS (https://cms.tenshisystems.com, site 59, template `only-trains`) and are served
by the CMS from the folder of its newest **Publish** (Caddy on the Hostinger VPS in front, port 8000 behind). Pushing here changes nothing live.
This repository holds the record data (`data/`), the source of the template code (`cms/`) and the installers (`tools/cms_*.js`) that copy it into the CMS.
The Actions workflows only rebuild the old static copy and refresh data files on `main`.

| What | Where it comes from | How it reaches the live site |
|---|---|---|
| Page text, SEO titles, footer, menu | the CMS (page builder) | edited in the CMS, then **Publish**; the installers below do the same through the CMS API |
| Template code (`cms/features.js`, `cms/features.css`, `cms/menu.*`) | this repo | `tools/cms_world_identity.js` (or `tools/cms_features.js`) writes it between the `OT-FEATURES` markers of the template's `site.js` / `style.css` |
| German and Japanese pages | `content/i18n.json` | `tools/cms_i18n.js` (numbers like `{{pics}}` are filled from the data files) |
| Data (`data/world/*.json`, `data/railcams.json`) | this repo, refreshed daily/monthly by Actions on `main` | phase 2: copied into the template under `data/` (`tools/cms_phase2.js`, list in `data/site-files.json`), so the site serves it; the pages fall back to raw.githubusercontent.com. Daily files (railcams, news) are read from GitHub first |
| Img Bot's photos (`content/photos/`, resized JPEGs only, never the originals) | this repo | `tools/cms_phase2.js` uploads them to the CMS media library (which makes the WebP sizes) and places them; AVIF copies are made at Publish when the server's Pillow supports AVIF |
| Pages for more world records | `data/world/batch/` (`tools/world_batch.py`) | `tools/cms_phase2.js`: the "World records" collection (address `world`, at most 2,000 entries) |
| How published files are served: version stamps, cache headers, smaller picture copies | CMS platform code, `platform/cms/assets.py` + `app.py` in jcali0351/tenshisystemsengineering, branch **tenshi-cms** (the VPS pulls it about every 5 minutes) | active after the deploy, for every site's **next Publish** |
| HTTPS redirect, HSTS, nosniff, Referrer-Policy | Caddy on the VPS | `tools/server/caddy-onlytrains-hardening.sh`, run by John as root |

## Phase 1 runbook (John)

1. Wait for the CMS code to deploy (it is on the `tenshi-cms` branch; the VPS picks it up on its own).
2. In a browser tab signed in to https://cms.tenshisystems.com, open the console and run (replace `<commit>` with the commit shown in the report):
   ```js
   window.OTP1 = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
   eval(await (await fetch(OTP1.raw + "tools/cms_world_identity.js")).text())
   ```
   Watch `OTP1_LOG`; `OTP1_DONE` turns `true` at the end. It is safe to run twice. `deploy: true` publishes the site.
3. On the VPS, as root: `bash caddy-onlytrains-hardening.sh --dry-run`, then `bash caddy-onlytrains-hardening.sh` (add `--long-cache` if wanted). Undo with `--rollback`.

## Phase 2 runbook (John): one installer, runs phase 1 too

1. Wait for the CMS code to deploy (`tenshi-cms` branch; phase 2 adds: canonical/Open Graph/hreflang tags, one h1 per page, media copied by reference, AVIF, new commuter feeds).
2. In a browser tab signed in to https://cms.tenshisystems.com, console:
   ```js
   window.OTP2 = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
   eval(await (await fetch(OTP2.raw + "tools/cms_phase2.js")).text())
   ```
   Watch `OTP2_LOG`; `OTP2_DONE` turns `true` at the end (the first run uploads about 49 MB of data and 1,500 record pages: allow 10 to 20 minutes;
   a second run takes about a minute and changes nothing). `OTP2_REPORT` has the counts. It runs phase 1 first, so phase 1 doesn't need to be run separately.
3. Review the two DRAFT pages (Pages: "Privacy (DRAFT)", "Terms of use (DRAFT)"); they are scheduled for 2099 and are not published until their date is cleared.
4. On the VPS, as root: `bash caddy-onlytrains-hardening.sh --dry-run --csp-report-only`, then without `--dry-run` (add `--long-cache` if wanted). Undo with `--rollback`.

The de/ja homepages are now filled by English heading (`h:…`) and block type (`type:…`) in `content/i18n.json`, so `tools/cms_i18n.js` is safe on the current layout.
