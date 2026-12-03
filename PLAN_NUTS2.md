# Plan: Europe's NUTS 2 regions on a globe (2026-12-02)

The third map: Europe's NUTS 2 regions, 2000 onwards, on MapLibre's globe,
with the colour design of the municipalities map.

## Decided (by the user, 2026-12-02)

- **Where the layer is built**: `notebooks/data/build/build_europe.jl` in
  SpatialEconometrics.jl, which already builds the NUTS 2 data (Eurostat) and
  their OpenStreetMap geometry. It writes the layer as one more output,
  through a generic entry point added to PortugalINE.jl's layer writer. Not
  dataeuropa: it is a data.europa.eu portal client kept identical in three
  languages, and the data do not come through the portal. No package
  depends on another; the build script uses both.
- **Geometry: OpenStreetMap, ODbL.** GISCO's NUTS boundaries are licensed for
  non-commercial use only, which is why the notebooks avoid them. A web map
  publishes the polygons, so the layer files are a database derived from
  OSM: they are offered under the ODbL, and "© OpenStreetMap contributors"
  is shown on the map and in the provenance.
- **Coverage: all NUTS 2 regions with Eurostat data, the outermost included**
  (Canarias, Açores, Madeira, the five French overseas regions, Ceuta,
  Melilla, Svalbard og Jan Mayen), drawn where they are, with no contiguity
  links. The notebooks' 247-region files do not change.
- **No deck.gl line layers on the globe** (option 1). Lines did not draw on
  the globe with deck.gl 9.3.12, and both attempts to fix that froze Chrome
  (below). Selection is shown by colour; the weights are not drawn as a
  network.

## Facts checked on 2026-12-02

- **The OSM data are in hand.** `build/cache/osm_nuts2_<CC>.json` (Overpass,
  gitignored) holds all 258 NUTS 2 relations, the 11 outermost ones with
  every member way (Canarias 1,241 ways, Açores 770, Madeira 580, Mayotte 1).
- **Coasts need clipping.** 115 of the 258 relations have maritime or
  coastline ways. Where a boundary is tagged `maritime=yes` it runs about
  12 nautical miles out (NL32, HR03, SE32 and others); where it follows
  `natural=coastline` it is the shore (DK02, ES51). Drawn as is, half the
  coastal regions would bulge into the sea. Clip each region to OSM's land
  polygons (osmdata.openstreetmap.de, ODbL, the simplified set is enough for
  display); the contiguity stays the existing land-way topology.
- **Portugal-specific code to generalise.** PortugalINE's `_write`,
  `_topojson`, `_links` and `centroids` take `MunicipalBoundaries` (levels
  `:municipality` and `:parish` only) and its provenance names CAOP; they use
  only the codes and rings. SpatialAtlas's `check_layer` requires INE's and
  DGT's credits on every layer.
- **The globe works with the pinned versions, without lines.** deck.gl's
  What's New for 9.1: `MapboxOverlay` works with the MapLibre v5 globe in all
  three integration modes. Tested with maplibre-gl 5.24.1 and deck.gl 9.3.12,
  non-interleaved: extruded polygons draw in place and stay there as the
  globe turns (a test square drew in South America); drag works; no errors.
  A `LineLayer` did not draw. deck.gl 9.4's notes say lines "no longer" need
  `cullMode: 'none'`, so 9.3 does.
- **Chrome froze three times on 2026-12-02**: the municipalities map's first
  3D load (a `LineLayer` and `PathLayer` with `depthCompare: "always"`), the
  globe in interleaved mode, and the globe with `cullMode: "none"` on a
  `LineLayer`. After each, every WebGL page hung until Chrome was restarted.
  Filled and extruded polygons alone never froze it. Cause not established.

## Steps

### In PortugalINE.jl

1. **A generic layer writer.** Done 2026-12-02 (uncommitted): `write_layer(dir, name; codes, names, rings,
   adjacency, level, key, periods, columns, credits, provenance, crs,
   tolerance)`: the same four files from any units in longitude and latitude
   (or another supported CRS), with the caller's credits and provenance.
   `write_webmap` keeps its behaviour and calls the same code; the existing
   layers rebuild byte for byte. Tests on a non-Portuguese fixture.

### In SpatialEconometrics.jl (`notebooks/data/build/`)

2. **Rings for all 258 regions** from the cached relations (`stitch`), land
   ways and sea ways both kept, then clipped to OSM's land polygons
   (a geometry library in the build environment only). Check: every region
   has a ring; areas against Eurostat's land areas within a stated tolerance.
3. **The layer**: `build_europe_layer.jl <dir>` (it includes `build_europe.jl`,
   whose `main()` now runs only as a script) writes `europe_nuts2` with
   the regional columns (GDP per head in PPS, real GDP index, population,
   unemployment rate, employment, GFCF), the queen links of the 247 and none
   for the outermost 11, Eurostat's and OSM's credits, and the ODbL notice.
   The notebooks' files are not rewritten. Its decision rules (R1-R4, in its
   header, fixed before the first run): every region keeps land; clipped area
   over Eurostat's TOTAL area in [0.80, 1.20]; links among the 247 equal the
   committed GAL; the 11 added regions have none.

### In SpatialAtlas.jl

4. **`check_layer` by source**: INE and DGT credits for Portuguese layers,
   Eurostat and OSM (with the ODbL) for European ones. Commit the layer under
   `site/data/europe_nuts2/`.
5. **`site/maps/europe-globe/`**: MapLibre globe, one deck.gl
   `GeoJsonLayer` (no line or path layers), the municipalities map's colour
   design (tail-split classes within each year, the value legend, the change
   mode), optional 3D. Selection by colour, not outline: settle how it reads
   beside the change mode's orange.
6. Gallery card, README row, CHANGELOG; tests; a local look, stopping at the
   first hang; then push.

## Status (2026-12-02)

Steps 1-6 built, not committed. The layer: 258 regions, R1-R4 pass (area
ratio 0.920-1.178, 561 links), deterministic (a rebuild gives the same
bytes). The page uses MapLibre's own fill, line and fill-extrusion layers,
no deck.gl: native layers draw on the globe as the base map does, and
borders are needed for a choropleth. Looked at in Chrome after a restart:
globe, borders, tooltip, selection, card, 3D, change mode and the jump list
work; no hang, no console errors.

## Done 2026-12-03: deck.gl 9.4.1 and the network on the globe

- **Pinned 9.4.1, not 9.4.2**: 9.4.2 (2026-11-24) was nine days old; 9.4.1
  (2026-10-28) passes the two-week rule. The parish and municipalities maps
  work on it in Chrome (flat, 3D, network, playback; no console errors).
- **`@deck.gl/maplibre` has no browser bundle** (ESM and CJS only), so the
  pages keep the UMD `deck.gl` bundle. Its `MapboxOverlay` reads MapLibre's
  globe projection and draws in a `GlobeView`; its projection matched
  MapLibre's to the pixel.
- **The 9.4 notes did not hold for `LineLayer`**: on 9.4.1 it still drew
  nothing on the globe, non-interleaved or interleaved. The cause is deck.gl
  issue 10519: `GlobeView` sets `cullMode: 'back'` by default (since 9.3.3),
  which culls flat primitives on the near side of a MapLibre globe. Its fixes
  (#10750, #10914) cover `TextLayer` and `IconLayer` only. The documented
  workaround, `parameters: { cullMode: 'none' }` on the layer, works on 9.4.1
  without a hang (it froze Chrome on 9.3.12).
- **Culling off shows the far side through the globe**, so links with an end
  behind it are dropped, by MapLibre's `transform.isLocationOccluded` (an
  internal API, guarded: without it every link is drawn). Checked from the
  Pacific (0 of 561 drawn) and with Europe on the horizon.
- **Found on the way**: in 3D the globe's hover and click found nothing,
  since 40ba714. MapLibre 5.24 cannot query a fill-extrusion on the globe
  (checked with deck.gl removed). The flat layer now stays at opacity 0 in 3D
  and is queried.

## To do later

- deck.gl 9.4.2 or later, once past the pinning age; recheck whether
  `LineLayer` still needs `cullMode: 'none'` on the globe.

## Out of scope

- The spillover pulse: still blocked (README).
