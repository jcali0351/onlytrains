"""Write the first published records (well-documented public places and preserved locomotives).

Every fact here is conservative and carries a source. Run once: python tools/seed_records.py
(It overwrites data/records/ot-*.json with these definitions; photos are attached by tools/attach_photos.py.)
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "records")
WP = "https://en.wikipedia.org/wiki/"
DATE = "2026-11-30"

R = [
  # ---- rolling stock ----
  dict(id="ot-stock-0001", slug="union-pacific-4014-big-boy", category="stock", type="Steam locomotive",
       title="Union Pacific 4014 “Big Boy”", locality="Cheyenne", state="WY", lat=41.13, lng=-104.81, precision="approximate",
       summary="One of the 25 Big Boy 4-8-8-4 articulated steam locomotives built for Union Pacific, and the only one restored to running order.",
       description="Built by the American Locomotive Company in 1941 to haul freight over the Wasatch Range, No. 4014 was retired in 1961 and displayed at the RailGiants Train Museum in Pomona, California. Union Pacific reacquired it in 2013 and returned it to service in May 2019, in time for the 150th anniversary of the first transcontinental railroad.\n\nIt is based at Union Pacific's steam shop in Cheyenne, a working railroad facility that is not open to the public; the point on the map is the city. Union Pacific announces public displays and excursions on its own steam program pages.",
       attributes=dict(builder="American Locomotive Company (ALCO)", **{"class": "4000 (Big Boy)"}, road_number="4014", wheel_arrangement="4-8-8-4", year=1941, status="Operational (excursion)", home="Union Pacific Steam Shop, Cheyenne, Wyoming", owner="Union Pacific Railroad"),
       sources=[("Wikipedia: Union Pacific 4014", WP + "Union_Pacific_4014"), ("Union Pacific: Steam program", "https://www.up.com/heritage/steam")]),
  dict(id="ot-stock-0002", slug="southern-pacific-4449", category="stock", type="Steam locomotive",
       title="Southern Pacific 4449", locality="Portland", state="OR", lat=45.51, lng=-122.66, precision="public_site",
       summary="A Southern Pacific GS-4 “Daylight” 4-8-4 built by Lima in 1941, kept in running order in Portland, Oregon.",
       description="No. 4449 pulled Southern Pacific's streamlined Daylight trains along the California coast. Retired in 1957 and displayed in a Portland park, it was restored to pull the American Freedom Train in 1975–76.\n\nIt is owned by the City of Portland and housed at the Oregon Rail Heritage Center, which is open to the public.",
       attributes=dict(builder="Lima Locomotive Works", **{"class": "GS-4"}, road_number="4449", wheel_arrangement="4-8-4", year=1941, status="Operational (excursion)", home="Oregon Rail Heritage Center, Portland, Oregon", owner="City of Portland"),
       sources=[("Wikipedia: Southern Pacific 4449", WP + "Southern_Pacific_4449"), ("Oregon Rail Heritage Center", "https://orhf.org/")]),
  dict(id="ot-stock-0003", slug="pennsylvania-railroad-gg1-4800", category="stock", type="Electric locomotive",
       title="Pennsylvania Railroad GG1 4800 “Old Rivets”", locality="Strasburg", state="PA", lat=40.05, lng=-76.15, precision="public_site",
       summary="The first of the Pennsylvania Railroad's GG1 electric locomotives, built in 1934 and preserved at the Railroad Museum of Pennsylvania.",
       description="The GG1s ran on the Pennsylvania Railroad's electrified lines between New York, Philadelphia and Washington for almost fifty years. No. 4800 was the prototype, and its riveted body (later units were welded) earned it the nickname “Old Rivets.”\n\nIt is on display at the Railroad Museum of Pennsylvania in Strasburg.",
       attributes=dict(builder="General Electric", **{"class": "GG1"}, road_number="4800", wheel_arrangement="2-C+C-2", year=1934, status="Preserved (static)", home="Railroad Museum of Pennsylvania, Strasburg, Pennsylvania"),
       sources=[("Wikipedia: PRR GG1", WP + "PRR_GG1"), ("Railroad Museum of Pennsylvania", "https://www.rrmuseumpa.org/")]),

  # ---- heritage ----
  dict(id="ot-heritage-0001", slug="strasburg-rail-road", category="heritage", type="Heritage railway",
       title="Strasburg Rail Road", locality="Strasburg", state="PA", lat=40.05, lng=-76.16, precision="public_site",
       summary="A steam railroad through Lancaster County farmland, chartered in 1832 and still carrying passengers between Strasburg and Leaman Place.",
       description="The Strasburg Rail Road describes itself as the oldest continuously operating standard-gauge railroad in the United States. It runs steam-hauled passenger trains about 4.5 miles from its station east of Strasburg to a junction with Amtrak's Keystone line at Leaman Place, and its shops restore steam locomotives for other railways.\n\nThe Railroad Museum of Pennsylvania is across the road.",
       attributes=dict(route="Strasburg to Leaman Place Junction", length_miles=4.5, gauge="Standard (4 ft 8½ in)", motive_power="Steam", opened=1832, website="https://www.strasburgrailroad.com/"),
       sources=[("Wikipedia: Strasburg Rail Road", WP + "Strasburg_Rail_Road"), ("Strasburg Rail Road", "https://www.strasburgrailroad.com/")]),
  dict(id="ot-heritage-0002", slug="durango-and-silverton-narrow-gauge-railroad", category="heritage", type="Narrow-gauge railway",
       title="Durango & Silverton Narrow Gauge Railroad", locality="Durango", state="CO", lat=37.27, lng=-107.88, precision="public_site",
       summary="A 45-mile, three-foot-gauge line through the San Juan Mountains, opened by the Denver & Rio Grande in 1882 and still steam-hauled.",
       description="The line was built to carry silver and gold ore out of the mining camp at Silverton. It follows the Animas River canyon and has run continuously since 1882; today it carries visitors between Durango and Silverton.",
       attributes=dict(route="Durango to Silverton, Colorado", length_miles=45, gauge="Narrow (3 ft)", motive_power="Steam and diesel", opened=1882, website="https://www.durangotrain.com/"),
       sources=[("Wikipedia: Durango and Silverton Narrow Gauge Railroad", WP + "Durango_and_Silverton_Narrow_Gauge_Railroad"), ("Durango & Silverton", "https://www.durangotrain.com/")]),
  dict(id="ot-heritage-0003", slug="cumbres-and-toltec-scenic-railroad", category="heritage", type="Narrow-gauge railway",
       title="Cumbres & Toltec Scenic Railroad", locality="Chama", state="NM", lat=36.90, lng=-106.58, precision="public_site",
       summary="A 64-mile steam railroad between Chama, New Mexico, and Antonito, Colorado, over Cumbres Pass, owned jointly by the two states.",
       description="Built by the Denver & Rio Grande in 1880 as part of its San Juan Extension, the line crosses the Colorado–New Mexico border repeatedly. The states of Colorado and New Mexico bought it in 1970 to keep it running as a heritage railroad.",
       attributes=dict(route="Chama, NM to Antonito, CO", length_miles=64, gauge="Narrow (3 ft)", motive_power="Steam", opened=1880, website="https://cumbrestoltec.com/"),
       sources=[("Wikipedia: Cumbres and Toltec Scenic Railroad", WP + "Cumbres_and_Toltec_Scenic_Railroad"), ("Cumbres & Toltec", "https://cumbrestoltec.com/")]),

  # ---- museums ----
  dict(id="ot-museum-0001", slug="california-state-railroad-museum", category="museums", type="Railroad museum",
       title="California State Railroad Museum", locality="Sacramento", state="CA", lat=38.58, lng=-121.50, precision="public_site",
       summary="A state park museum in Old Sacramento, near where the Central Pacific began building east in 1863.",
       description="Run by California State Parks, the museum holds restored locomotives and cars, among them Central Pacific No. 1, the “Gov. Stanford.” It also runs the Sacramento Southern excursion trains along the river in season.",
       attributes=dict(collection="Central Pacific No. 1 “Gov. Stanford”; restored locomotives and cars", operated_by="California State Parks", founded=1976, website="https://www.californiarailroad.museum/"),
       sources=[("Wikipedia: California State Railroad Museum", WP + "California_State_Railroad_Museum"), ("California State Railroad Museum", "https://www.californiarailroad.museum/")]),
  dict(id="ot-museum-0002", slug="b-and-o-railroad-museum", category="museums", type="Railroad museum",
       title="B&O Railroad Museum", locality="Baltimore", state="MD", lat=39.28, lng=-76.63, precision="public_site",
       summary="A museum at the Baltimore & Ohio's Mount Clare shops, where the first mile of the B&O began, with its 1884 roundhouse.",
       description="The B&O was chartered in 1827, and Mount Clare was its first station and shop. The museum's collection fills the roundhouse and the yards around it.",
       attributes=dict(collection="The 1884 passenger car roundhouse and an extensive collection of locomotives and cars", operated_by="B&O Railroad Museum", founded=1953, website="https://www.borail.org/"),
       sources=[("Wikipedia: B&O Railroad Museum", WP + "B%26O_Railroad_Museum"), ("B&O Railroad Museum", "https://www.borail.org/")]),
  dict(id="ot-museum-0003", slug="railroad-museum-of-pennsylvania", category="museums", type="Railroad museum",
       title="Railroad Museum of Pennsylvania", locality="Strasburg", state="PA", lat=40.05, lng=-76.15, precision="public_site",
       summary="A state museum in Lancaster County holding one of the largest collections of historic locomotives and cars in the country.",
       description="Operated by the Pennsylvania Historical and Museum Commission, the museum's collection includes the GG1 prototype No. 4800. It sits across the road from the Strasburg Rail Road.",
       attributes=dict(collection="Pennsylvania Railroad locomotives and cars, including GG1 No. 4800", operated_by="Pennsylvania Historical and Museum Commission", founded=1975, website="https://www.rrmuseumpa.org/"),
       sources=[("Wikipedia: Railroad Museum of Pennsylvania", WP + "Railroad_Museum_of_Pennsylvania"), ("Railroad Museum of Pennsylvania", "https://www.rrmuseumpa.org/")]),

  # ---- trails ----
  dict(id="ot-trail-0001", slug="katy-trail-state-park", category="trails", type="State park trail",
       title="Katy Trail State Park", locality="Rocheport", state="MO", lat=38.98, lng=-92.56, precision="approximate",
       summary="About 240 miles of trail across Missouri on the former Missouri–Kansas–Texas Railroad, much of it along the Missouri River.",
       description="The Katy stopped running on this line in 1986, and Missouri State Parks opened the trail in stages from 1990. It runs between Clinton and Machens; the map point is Rocheport, near the trail's tunnel on the river bluffs.",
       attributes=dict(length_miles=240, former_railroad="Missouri–Kansas–Texas Railroad (the Katy)", surface="Crushed limestone", managed_by="Missouri State Parks", endpoints="Clinton to Machens, Missouri", website="https://mostateparks.com/park/katy-trail-state-park"),
       sources=[("Wikipedia: Katy Trail State Park", WP + "Katy_Trail_State_Park"), ("Missouri State Parks", "https://mostateparks.com/park/katy-trail-state-park")]),

  # ---- spotting ----
  dict(id="ot-spot-0001", slug="horseshoe-curve-national-historic-landmark", category="spotting", type="Official overlook",
       title="Horseshoe Curve National Historic Landmark", locality="Altoona", state="PA", lat=40.50, lng=-78.48, precision="public_site",
       summary="The Pennsylvania Railroad's 1854 curve around a mountain valley west of Altoona, watched from an official visitor center and park.",
       description="The curve lets the main line climb toward the summit of the Allegheny Mountains. It is still a busy freight route, now Norfolk Southern's Pittsburgh Line, and Amtrak's Pennsylvanian passes daily.\n\nVisitors watch from the landmark's park in the middle of the curve, reached from the visitor center. Stay in the park and on its paths: the tracks themselves are private property.",
       attributes=dict(access_class="Official public site", what_you_see="Norfolk Southern freight trains and Amtrak's Pennsylvanian rounding the curve", line="Norfolk Southern Pittsburgh Line (former Pennsylvania Railroad main line)", facilities="Visitor center, funicular, park", managed_by="Railroaders Memorial Museum"),
       sources=[("Wikipedia: Horseshoe Curve", WP + "Horseshoe_Curve_(Pennsylvania)"), ("Railroaders Memorial Museum", "https://www.railroadcity.org/")]),

  # ---- stations ----
  dict(id="ot-station-0001", slug="chicago-union-station", category="stations", type="Union station",
       title="Chicago Union Station", locality="Chicago", state="IL", lat=41.88, lng=-87.64, precision="public_site",
       summary="Amtrak's busiest station outside the Northeast and the hub of its long-distance network, opened in 1925, with a Beaux-Arts Great Hall.",
       description="Designed by Graham, Anderson, Probst & White after plans begun by Daniel Burnham, the station serves Amtrak's long-distance and Midwest trains and Metra commuter lines.",
       attributes=dict(station_code="CHI", services="Amtrak, Metra", opened=1925, architect="Graham, Anderson, Probst & White", style="Beaux-Arts", status="In use"),
       sources=[("Wikipedia: Chicago Union Station", WP + "Chicago_Union_Station"), ("Amtrak: Chicago Union Station", "https://www.amtrak.com/stations/chi")]),
  dict(id="ot-station-0002", slug="washington-union-station", category="stations", type="Union station",
       title="Washington Union Station", locality="Washington", state="DC", lat=38.90, lng=-77.01, precision="public_site",
       summary="Daniel Burnham's 1907 Beaux-Arts station near the Capitol, the southern end of the Northeast Corridor.",
       description="Amtrak's headquarters is here, and the station serves Amtrak, MARC and VRE trains and the Metro Red Line.",
       attributes=dict(station_code="WAS", services="Amtrak, MARC, VRE", opened=1907, architect="Daniel Burnham", style="Beaux-Arts", status="In use"),
       sources=[("Wikipedia: Washington Union Station", WP + "Washington_Union_Station"), ("Amtrak: Washington Union Station", "https://www.amtrak.com/stations/was")]),
  dict(id="ot-station-0003", slug="los-angeles-union-station", category="stations", type="Union station",
       title="Los Angeles Union Station", locality="Los Angeles", state="CA", lat=34.06, lng=-118.24, precision="public_site",
       summary="Opened in 1939, the last of the great American union stations, blending Mission Revival, Spanish Colonial and Art Deco.",
       description="Designed by John and Donald Parkinson, the station serves Amtrak, Metrolink commuter trains and Los Angeles Metro.",
       attributes=dict(station_code="LAX", services="Amtrak, Metrolink, Metro", opened=1939, architect="John and Donald Parkinson", style="Mission Revival, Art Deco and Streamline Moderne", status="In use"),
       sources=[("Wikipedia: Los Angeles Union Station", WP + "Los_Angeles_Union_Station"), ("Amtrak: Los Angeles Union Station", "https://www.amtrak.com/stations/lax")]),

  # ---- lines ----
  dict(id="ot-line-0001", slug="northeast-corridor", category="lines", type="Electrified corridor",
       title="Northeast Corridor", locality="Washington to Boston", state="NY", lat=40.75, lng=-73.99, precision="approximate",
       summary="The electrified main line between Washington, Philadelphia, New York and Boston: about 457 miles and the busiest passenger railroad in the country.",
       description="Amtrak owns most of the corridor and runs Acela and Northeast Regional trains over it; commuter railroads including MARC, SEPTA, NJ Transit, Metro-North, Shore Line East and the MBTA share parts of it, along with freight. The map point is New York Penn Station, near the middle.",
       attributes=dict(status="Active", operator="Amtrak and commuter railroads", owner="Mostly Amtrak; some sections owned by states and agencies", length_miles=457, endpoints="Washington, DC to Boston, MA", gauge="Standard", electrification="Overhead catenary, various systems"),
       sources=[("Wikipedia: Northeast Corridor", WP + "Northeast_Corridor"), ("Northeast Corridor Commission", "https://nec.amtrak.com/")]),

  # ---- histories ----
  dict(id="ot-history-0001", slug="first-transcontinental-railroad", category="histories", type="Historic event",
       title="The first transcontinental railroad", locality="Promontory Summit", state="UT", lat=41.62, lng=-112.55, precision="public_site",
       summary="On May 10, 1869, the Central Pacific and the Union Pacific met at Promontory Summit, Utah, joining the railroad networks of the East and the West.",
       description="The Central Pacific built east from Sacramento, much of it by Chinese workers, and the Union Pacific built west from Council Bluffs. The meeting place is preserved as Golden Spike National Historical Park, run by the National Park Service, where replica locomotives re-enact the ceremony.",
       attributes=dict(years="1863–1869", site="Golden Spike National Historical Park (National Park Service)"),
       sources=[("Wikipedia: First transcontinental railroad", WP + "First_transcontinental_railroad"), ("National Park Service: Golden Spike", "https://www.nps.gov/gosp/")]),
  dict(id="ot-history-0002", slug="pennsylvania-railroad", category="histories", type="Railroad company",
       title="Pennsylvania Railroad", locality="Philadelphia", state="PA", lat=39.95, lng=-75.17, precision="approximate",
       summary="Founded in 1846 and for decades the largest railroad in the United States by traffic and revenue, the “Standard Railroad of the World.”",
       description="The PRR built the Horseshoe Curve, electrified the line between New York and Washington, and ran the GG1. It merged with the New York Central in 1968 to form Penn Central, whose bankruptcy in 1970 led to the creation of Conrail and, for passengers, Amtrak.",
       attributes=dict(years="1846–1968", successor="Penn Central (1968), later Conrail", headquarters="Philadelphia, Pennsylvania"),
       sources=[("Wikipedia: Pennsylvania Railroad", WP + "Pennsylvania_Railroad")]),
]

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.startswith("ot-") and f.endswith(".json"):
        os.remove(os.path.join(OUT, f))
for r in R:
    rec = {
        "id": r["id"], "slug": r["slug"], "category": r["category"], "type": r["type"], "title": r["title"],
        "summary": r["summary"], "description": r["description"], "locality": r["locality"], "state": r["state"],
        "location_public": {"lat": r["lat"], "lng": r["lng"]}, "location_precision": r["precision"],
        "attributes": r["attributes"], "sources": [{"title": t, "url": u} for t, u in r["sources"]],
        "photos": [], "contributor": "Only Trains editors", "source": "editorial",
        "license": "ODbL-1.0 (record); CC BY 4.0 (text)", "published_at": DATE,
    }
    json.dump(rec, open(os.path.join(OUT, r["id"] + ".json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    open(os.path.join(OUT, r["id"] + ".json"), "a", encoding="utf-8").write("\n")
print("wrote", len(R))
