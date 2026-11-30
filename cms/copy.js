/* Only Trains: the site's page copy, written into the CMS pages (site 59) in place. Only text fields change; every
   block, form, layout and picture stays as it is. Run in a tab signed in to cms.tenshisystems.com:
     eval(await (await fetch("<raw url of cms/copy.js>")).text())
   Facts here are limited to what the records and their sources say. */
(async () => {
  const SID = 59, H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const SAFE = "Railroad tracks, bridges, tunnels and yards are private property, and they are dangerous. Every place on Only Trains is a public one: a station platform, a museum, a park, an official overlook. Nothing on this site is permission to walk the track, enter a yard or stop on a crossing.";

  const COPY = {
    "index": {
      seo_description: "Watch Amtrak, Brightline and commuter trains move across a live map, and explore America's preserved locomotives, great stations, heritage railways, museums and rail-trails, every record with its sources.",
      blocks: {
        hero: { kicker: "The open database of American railways", heading: "Only Trains",
          text: "All aboard. Every track, every era: from the steam giants that hauled freight over the Rockies to the electric trains that race up the Northeast Corridor, Only Trains maps the railways of the United States and the trains running on them right now. Explore preserved locomotives, grand union stations, heritage lines, museums and rail-trails, then watch America's passenger trains move across the map in real time.",
          button_text: "Open the live train map" },
        train_map: { heading: "Trains moving right now",
          intro: "Every dot on this map is a passenger train reporting its position through its railroad's public feed: Amtrak's long-distance and corridor trains, Brightline in Florida, VIA Rail across the border, and the commuter fleets of Boston and New York. The positions refresh every 30 to 60 seconds. Click any train to see its route, speed, next stop and whether it is running on time, or open the full live map to search for a train by name or number." },
        "text#0": { heading: "What's in the record", body:
          "<p>Only Trains brings together the parts of American railroading that are usually scattered across museum sites, encyclopedias, photo archives and government maps. Every record says where its facts come from, so you can follow the trail back to the source.</p>" +
          "<ul><li><a href=\"locomotives.html\"><strong>Locomotives</strong></a>: steam, diesel and electric engines by builder, class and year, and where the survivors can be seen today.</li>" +
          "<li><a href=\"heritage-railways.html\"><strong>Heritage railways</strong></a>: tourist and narrow-gauge lines that still carry passengers behind historic equipment.</li>" +
          "<li><a href=\"stations.html\"><strong>Stations</strong></a>: the great union stations and the depots of small towns, with the trains that still call there.</li>" +
          "<li><a href=\"museums.html\"><strong>Museums</strong></a>: railroad museums, roundhouses and historic sites open to the public.</li>" +
          "<li><a href=\"rail-trails.html\"><strong>Rail-trails</strong></a>: former railroad grades that are now official public trails for walking and cycling.</li>" +
          "<li><a href=\"spotting.html\"><strong>Spotting locations</strong></a>: legal, public places to watch trains go by.</li>" +
          "<li><a href=\"lines.html\"><strong>Lines</strong></a> and <a href=\"histories.html\"><strong>histories</strong></a>: the routes, companies and moments that shaped the network.</li></ul>" },
        "collection#0": { heading: "Locomotives", intro: "Union Pacific's Big Boy, Southern Pacific's Daylight and the Pennsylvania Railroad's GG1: famous engines with their builders, classes and the places they live today." },
        "collection#1": { heading: "Heritage railways", intro: "Lines where you can still ride behind steam: through Lancaster County farmland, up the Animas River canyon and over Cumbres Pass." },
        cta: { heading: "Know something that belongs here?", button_text: "Submit a record",
          text: "Volunteers at a museum, crew on a heritage railroad, historians and railfans know details no encyclopedia has. Send us a locomotive, a station's history or a legal public place to watch trains, with a source if you have one, and an editor will review it for the record." },
        "text#1": { heading: "Watch from public ground", body: `<p>${SAFE}</p><p>Trains are quieter and faster than they look, and a freight train can need a mile or more to stop. Stay behind the platform edge, cross only at marked crossings when the gates are up, and read <a href="safety.html">Safety and access</a> before you head out with a camera.</p>` },
      },
    },
    "live-map": {
      seo_description: "A live map of Amtrak, Brightline, VIA Rail, MBTA Commuter Rail, Long Island Rail Road and Metro-North trains, with each train's route, speed, next stop and delay.",
      blocks: { train_map: { heading: "", intro: "" } },
      append: [{ type: "text", data: { heading: "How the live map works", body:
        "<p>The map asks each railroad's public data feed where its trains are, straight from your browser, and redraws them every 30 to 60 seconds. Amtrak, Brightline and VIA Rail come through the open-source Amtraker service; MBTA Commuter Rail comes from the MBTA's own API; the Long Island Rail Road and Metro-North come from the MTA's realtime feeds.</p>" +
        "<ul><li><strong>Colors</strong> show the railroad: Amtrak blue, Brightline yellow, VIA maroon, MBTA purple, LIRR green and Metro-North teal.</li>" +
        "<li><strong>Arrows</strong> point the way a train is heading. A <strong>gray</strong> marker is a train that hasn't reported for a while: it may be standing at a station, out of mobile signal, or finished for the day.</li>" +
        "<li><strong>Delays</strong> compare the railroad's estimate for the next stop with the timetable. They are the railroad's numbers, not ours.</li>" +
        "<li><strong>Rail lines</strong> drawn under the trains come from OpenRailwayMap and show every track in the country, active or not.</li></ul>" +
        "<p><strong>Why no freight trains?</strong> The big freight railroads, BNSF, Union Pacific, CSX, Norfolk Southern and the rest, do not publish where their trains are, so only passenger trains can appear. Positions can be a few minutes old: for tickets, connections and service alerts, always check the railroad itself.</p>" } }],
    },
    "locomotives": { blocks: { "text#0": { heading: "Locomotives", body:
      "<p>The locomotives that built the American railroad came from a handful of great builders, Baldwin in Philadelphia, the American Locomotive Company in Schenectady, Lima in Ohio, General Electric and General Motors' Electro-Motive Division, and a few hundred of their machines survive. Some still run excursions; most rest in museums, parks and roundhouses.</p>" +
      "<p>Each record gives the builder, class, wheel arrangement and year built, where the engine can be seen today and who looks after it. Where a machine lives can change, so check with its owner before you travel to see it.</p>" } } },
    "heritage-railways": { blocks: { "text#0": { heading: "Heritage railways", body:
      "<p>Heritage and tourist railways keep historic trains running for the public: steam locomotives in season, vintage coaches, narrow-gauge lines that climb through mountain country. Many follow routes laid in the 1800s, and riding them is the closest thing to traveling the way earlier generations did.</p>" +
      "<p>Records describe each railway's route, length, gauge and motive power. Timetables, fares and special events belong to the railways themselves: always check a railway's own website before you plan a trip.</p>" } } },
    "stations": { blocks: { "text#0": { heading: "Stations", body:
      "<p>From the marble halls of the great union stations to brick depots in prairie towns, stations are where the railroad meets the city. Some still bustle with long-distance and commuter trains; others have found new lives as museums, restaurants and offices.</p>" +
      "<p>Each record covers who designed the building and when it opened, its architectural style, the railroads that serve it today and its Amtrak station code. Services change, so check the operators for current schedules and accessibility.</p>" } } },
    "museums": { blocks: { "text#0": { heading: "Museums", body:
      "<p>Railroad museums preserve what the working railroad left behind: locomotives and cars, roundhouses and shops, tools, timetables and photographs. Some are state museums with collections of national importance; others are run by volunteers who restore equipment one bolt at a time.</p>" +
      "<p>Records list each museum's collection highlights, who runs it and when it was founded, with a link to its official site. Opening hours and exhibits change, so check before you visit.</p>" } } },
    "rail-trails": { blocks: { "text#0": { heading: "Rail-trails", body:
      "<p>When a railroad line closes, its gentle grades and long, straight runs can become some of the best walking and cycling paths in the country. Rail-trails follow old rights-of-way across farmland, along rivers and through tunnels and cuts, often past the depots and bridges the railroad left behind.</p>" +
      "<p>Only Trains lists only official, open public trails, with their length, surface, the railroad that once ran there and the agency that manages them today. An abandoned grade that isn't an official trail is private property, and it is never listed here as a walking route.</p>" } } },
    "spotting": { blocks: { "text#0": { heading: "Spotting locations", body:
      "<p>Some places are made for watching trains: a famous curve with a park in the middle, a platform where expresses thunder past, a bridge with a public sidewalk overlooking a busy main line. These records point to those places and describe what you can expect to see.</p>" +
      `<p>Every spotting location must be a public road or sidewalk, a public park, a platform open to the public or an official overlook, and an editor checks it before it is published. ${SAFE}</p>` } } },
    "lines": { blocks: { "text#0": { heading: "Lines", body:
      "<p>The United States has well over a hundred thousand miles of railroad, from transcontinental main lines to short branches that serve a single grain elevator. Line records describe the routes that matter most to travelers and historians: who owns and operates them, how long they are, how they are powered and where they run.</p>" +
      "<p>Lengths and ownership come from the sources listed on each record. Only Trains is not a timetable or a track chart: for train times, check the operator.</p>" } } },
    "histories": { blocks: { "text#0": { heading: "Histories", body:
      "<p>The railroad made the modern United States: it set the country's clocks, drew its cities and carried its people and its harvests. History records tell the stories of the companies and moments behind that, from the meeting of the rails at Promontory Summit in 1869 to the great railroad companies that rose and merged in the century that followed.</p>" +
      "<p>Every history summarizes its sources, which are linked on the record. If you know more, or know better, send a correction with a source.</p>" } } },
    "safety": { blocks: { "text#0": { heading: "Watch from public ground", body:
      `<p><strong>${SAFE}</strong></p>` +
      "<h3>Why it matters</h3><ul><li><strong>Tracks are private property.</strong> Being on railroad tracks, bridges, tunnels or in a yard without permission is illegal, and it is how most rail injuries happen.</li>" +
      "<li><strong>Trains can't stop or swerve.</strong> A freight train at speed can need a mile or more to stop, and a modern passenger train can be almost silent until it is upon you.</li>" +
      "<li><strong>Any time is train time.</strong> Trains run on any track, in either direction, at any hour, and not always on schedule.</li>" +
      "<li><strong>Cross only at marked crossings,</strong> and only when the gates are up and the lights have stopped flashing. Never stop a vehicle on the tracks.</li>" +
      "<li><strong>On a platform,</strong> stay behind the marked line until your train has stopped.</li></ul>" +
      "<h3>How spotting locations are checked</h3><p>Every spotting location on Only Trains must be a public road or sidewalk, a public park, a platform open to the public, or an official overlook or visitor center. An editor checks each one before it is published, and any record that suggests crossing tracks, climbing on equipment or entering a yard is rejected.</p>" +
      "<h3>The live map is for watching, not chasing</h3><p>Train positions can be several minutes old. Never drive while watching the map, and never use it to time a dash across the tracks.</p>" +
      "<h3>Official safety information</h3><ul><li><a href=\"https://oli.org/\">Operation Lifesaver</a>, the national rail safety nonprofit: “See Tracks? Think Train!”</li><li><a href=\"https://railroads.dot.gov/\">Federal Railroad Administration</a>: trespass prevention and highway-rail crossing safety.</li></ul>" +
      "<p>In an emergency, call 911. To report a stalled vehicle or a broken gate at a crossing, call the number on the blue and white Emergency Notification System sign posted there.</p>" } } },
    "about": { blocks: { "text#0": { heading: "About Only Trains", body:
      "<p>Only Trains is a free, open database of the railways of the United States, and a live map of the passenger trains running on them. It began with a simple idea: the facts about America's locomotives, stations, heritage lines and museums are scattered across hundreds of websites, books and archives, and they deserve one place where anyone can find them, check where they came from and reuse them.</p>" +
      "<p>It is a public project from Tenshi Systems. It is not a railroad, a ticket office or a substitute for official maps, schedules or safety information, and it takes no payments.</p>" +
      "<h3>Where the information comes from</h3><ul>" +
      "<li><strong>Live trains:</strong> Amtrak, Brightline and VIA Rail through the open <a href=\"https://amtraker.com/\">Amtraker</a> API; <a href=\"https://www.mbta.com/developers/v3-api\">MBTA</a> Commuter Rail; the Long Island Rail Road and Metro-North through the <a href=\"https://api.mta.info/\">MTA</a>'s realtime feeds. Your browser asks those feeds directly, and nothing about you is sent to us.</li>" +
      "<li><strong>Maps:</strong> <a href=\"https://openfreemap.org/\">OpenFreeMap</a> with <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> data, and every railroad line from <a href=\"https://www.openrailwaymap.org/\">OpenRailwayMap</a>.</li>" +
      "<li><strong>Records:</strong> written from public sources, which are listed on every record. Many facts come from <a href=\"https://www.wikidata.org/\">Wikidata</a>, the free knowledge base, alongside official sites of museums, railways and agencies.</li>" +
      "<li><strong>Photographs:</strong> public domain and openly licensed pictures from <a href=\"https://commons.wikimedia.org/\">Wikimedia Commons</a>, each credited to its photographer with its license.</li></ul>" +
      "<h3>Open data</h3><p>The records are open data under the <a href=\"https://opendatacommons.org/licenses/odbl/1-0/\">Open Database License</a>, and the text is under CC BY 4.0. Download them from the <a href=\"https://github.com/jcali0351/onlytrains\">project repository</a>, and please credit Only Trains when you use them.</p>" +
      "<h3>Help build it</h3><p>Corrections and new records are welcome from anyone. <a href=\"submit.html\">Submit a record</a>, or <a href=\"contact.html\">get in touch</a> if you run a museum or railway and would like to publish your collection.</p>" } } },
    "submit": { blocks: {
      "text#0": { heading: "Submit a record", body:
        "<p>Do you volunteer at a museum, work on a heritage railroad, or know the history of your town's depot? Only Trains grows with the knowledge of people like you. Tell us about a locomotive, a station, a railway, a museum, a rail-trail or a legal place to watch trains, and include a source if you have one: a museum page, a book, an official website.</p>" +
        "<p>An editor reads every submission before anything is published, and every spotting location gets a safety check. We never publish directions that leave public property, photos taken from the track or through a fence, or the location of a private home.</p>" },
      contact_form: { heading: "Your record", intro: "Fill in what you know. Facts with a source are published fastest.", button_text: "Send for review",
        success_message: "Thank you. Your record is in the review queue, and we'll write back if we have questions." } } },
    "contact": { blocks: {
      "text#0": { heading: "Contact", body:
        "<p>Questions about a record, corrections with a source, ideas for the live map, or a museum or railway that would like to publish its collection: a person reads every message.</p>" +
        "<p><strong>Train late or cancelled?</strong> Only Trains is not a railroad, so contact the railroad directly about tickets, refunds and service. <strong>Someone on the tracks or a vehicle stuck on a crossing?</strong> Call 911.</p>" },
      contact_form: { heading: "Send a message", intro: "Tell us what it's about, and include the record's name if it concerns one.", button_text: "Send message",
        success_message: "Thank you. Your message is on its way, and we'll reply by email." } } },
  };

  const html = await (await fetch("/sites/" + SID + "/pages")).text();
  const rows = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("#page-list li")].map((li) => ({ id: li.dataset.id, slug: (li.querySelector("small").textContent.split(" ·")[0].trim().replace(/^\//, "").replace(/\.html$/, "")) || "index" }));
  const out = {};
  for (const r of rows) {
    const c = COPY[r.slug];
    if (!c) continue;
    const bd = JSON.parse(new DOMParser().parseFromString(await (await fetch("/sites/" + SID + "/builder/" + r.id)).text(), "text/html").querySelector("#builder-data").textContent);
    const blocks = bd.blocks, seen = {};
    for (const b of blocks) {
      const n = seen[b.type] = (seen[b.type] ?? -1) + 1;
      const patch = c.blocks[b.type + "#" + n] || (n === 0 ? c.blocks[b.type] : null);
      if (patch) Object.assign(b.data, patch);
    }
    for (const a of c.append || []) if (!blocks.some((b) => b.type === a.type && b.data.heading === a.data.heading)) blocks.push({ id: Math.random().toString(16).slice(2, 10), ...a });
    const body = { blocks };
    if (c.seo_description) body.seo_description = c.seo_description;
    const res = await fetch("/api/pages/" + r.id, { method: "PATCH", headers: H, body: JSON.stringify(body) });
    out[r.slug] = res.status === 200 ? "ok" : res.status + " " + (await res.text()).slice(0, 160);
  }
  // footer and business data
  const ch = await (await fetch("/api/sites/" + SID + "/chrome")).json();
  ch.footer.about = "Only Trains is a free, open database of American railways, with a live map of the passenger trains running right now. A public project from Tenshi Systems: not a railroad, and never permission to enter railroad property.";
  out.footer = (await fetch("/api/sites/" + SID + "/chrome", { method: "PUT", headers: H, body: JSON.stringify(ch) })).status;
  const d = await (await fetch("/api/sites/" + SID + "/deploy", { method: "POST", headers: H, body: JSON.stringify({ note: "Rewrote the site's copy" }) })).json();
  out.deploy = d.build && d.build.status;
  return out;
})();
