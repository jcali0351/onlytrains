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
| Data (`data/world/*.json`, `data/railcams.json`) | this repo, refreshed daily/monthly by Actions on `main` | read by the pages from raw.githubusercontent.com |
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

Do not re-run `tools/cms_i18n.js` on the de/ja homepages without checking the block numbers under `index` in `content/i18n.json` (they follow the older layout); `cms_world_identity.js` only corrects the numbers there.
