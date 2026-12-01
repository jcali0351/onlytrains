# Only Trains

The open database of the world's railways, with a live map of passenger trains.

The public site is built in the Tenshi CMS (cms.tenshisystems.com) at https://onlytrains.tenshisystems.com/ using its
Live train map block. This repository holds the original static build, the record data and the photos it uses.

- `data/records/*.json`: the published records (each with sources); `data/categories.json`: categories and fields.
- `data/photos.json`: every photo's photographer, license and source (all Wikimedia Commons).
- `js/live.js`: the live train map (Amtrak, Brightline and VIA via Amtraker; MBTA; LIRR and Metro-North via MTA GTFS-realtime).
- Build the static copy: `node tools/build.mjs` (Node 20+, no packages).

## Features added in the CMS (2026-11-30)

`cms/features.js` and `cms/features.css` sit at the end of the only-trains template's `site.js` and `style.css`
between `OT-FEATURES` markers; `tools/cms_features.js` (run in a signed-in CMS tab, see its header) installs or
refreshes them and the data below without rebuilding the site, so CMS edits stay.

- **Train radio** (`train-radio.html`): a scanner dial of the 91 railroad frequencies (160.215-161.565 MHz, AAR
  channels 07-97, from 47 CFR 90.35), a channel lookup, and each state's live rail feeds on Broadcastify (linked;
  their player and terms; nothing is re-streamed).
- **Light planner** (`light-planner.html`, and on every spotting location with Latitude/Longitude): sun direction and
  height (NOAA solar equations), sunrise, sunset, low light, and front/side/back-lit for the direction you face.
- **Switchyard** (`switchyard.html`): a neon switching puzzle.
- **Locomotive archive**: builder's number, service dates, operators, heritage designation and a dated history, from
  each record's Wikidata item (CC0). **Stations**: era built (filter) and heritage designation; fields for a "then"
  photograph and a then-and-now note, to be filled as photos are found. **Spotting**: coordinates, the direction you
  face, parking, railroad radio, best light.
- **Live map** (platform widget `train_map`): train trails and a night view; the home page map starts in it.
