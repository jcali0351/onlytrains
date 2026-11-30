# Only Trains

The open database of American railways, with a live map of passenger trains.

The public site is built in the Tenshi CMS (cms.tenshisystems.com) at https://onlytrains.tenshisystems.com/ using its
Live train map block. This repository holds the original static build, the record data and the photos it uses.

- `data/records/*.json`: the published records (each with sources); `data/categories.json`: categories and fields.
- `data/photos.json`: every photo's photographer, license and source (all Wikimedia Commons).
- `js/live.js`: the live train map (Amtrak, Brightline and VIA via Amtraker; MBTA; LIRR and Metro-North via MTA GTFS-realtime).
- Build the static copy: `node tools/build.mjs` (Node 20+, no packages).
