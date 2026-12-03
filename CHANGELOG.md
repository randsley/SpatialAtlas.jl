# Changelog

## Unreleased

### Added
- **The weights network on the globe**: the 561 queen links as a deck.gl
  `LineLayer` over MapLibre's globe, on with a button (`l=1` in the URL); a
  selected region's links in white, always. deck.gl's globe view culls back
  faces by default, which hides flat primitives on a MapLibre globe (deck.gl
  issue 10519), so the layer sets `cullMode: 'none'`, and links with an end
  behind the globe are left out by MapLibre's occlusion test. (2026-12-03)

### Changed
- deck.gl 9.3.12 → 9.4.1 on the parish and municipalities maps (9.4.2 is
  under the two-week pinning age). Both retested in Chrome. (2026-12-03)

### Fixed
- The globe's hover and click in 3D: MapLibre 5.24 cannot query a
  fill-extrusion on the globe, so they found nothing. The flat layer now stays
  drawn at opacity 0 in 3D and is queried instead. (2026-12-03)

### Added
- **Europe's regions on a globe**: the 258 NUTS 2 regions of the EU, Norway
  and Switzerland, 1999–2025, from a new layer (`europe_nuts2`) that
  SpatialEconometrics.jl's build writes through `PortugalINE.write_layer`:
  Eurostat's regional series, OpenStreetMap boundaries clipped to land
  (ODbL), the 11 outermost regions drawn where they are, with no links. Drawn
  with MapLibre's own fill, line and fill-extrusion layers on its globe, not
  deck.gl, whose line layers do not draw on the globe in 9.3. The
  municipalities map's legend, tail-split classes and change mode, with
  changes measured from each indicator's first year with nine regions in ten.
- `check_layer` checks credits by source: INE and DGT for Portuguese layers,
  Eurostat, OpenStreetMap and the ODbL for European ones. (2026-12-02)
- **Municipalities, 2015–2024**: all 308 municipalities from PortugalINE.jl's
  layer, the mainland on the base map and the Azores and Madeira in two
  insets on the same state (year, indicator, selection). Rates per resident
  are derived from INE's counts. Classes are tail-split percentiles within
  each year (10th, 25th, 50th, 75th, 90th, 97th), so the skewed tails get
  their own classes; the legend gives each class's range and count, over a
  strip with a tick per municipality. A change mode colours the change in
  percentile rank since 2015 on a diverging blue (fall) and orange (rise)
  scale, checked in simulated colour blindness. On this map the selection
  is a white outline, since orange is the rise. (2026-12-02)
- Municipalities: an optional **3D** view (levels only), raising each
  mainland municipality by a second indicator's percentile rank within the
  year, population by default; the insets stay flat. Zooming redraws only the
  layers. (2026-12-02)

### Changed
- Colours: a single-hue blue lightness ramp instead of viridis. It is
  colour-blind safe because only lightness carries the order. The selected
  parish is orange. (2026-11-27)
- Parishes are ranked within each year by default, so every year uses the
  whole ramp. A toggle ranks them over all years. With pooled breaks, 2023
  put 52% of parishes in the top two income classes. (2026-11-27)

### Fixed
- Switching 3D off and on stopped the colours updating until a reload.
  (2026-11-27)

### Added
- The gallery, and the first map: **Parishes in 3D**, the 2,882 mainland
  parishes over 2018-2023 from PortugalINE.jl's panel. It has extruded parishes,
  a year slider with play, a parish card, the weights network, and a
  shareable URL. (2026-11-27)
- `check_layer` / `check_site`: a committed layer's geometry, values and links
  must agree, and both credits must be present. CI runs them, and Pages deploys
  only after they pass. (2026-11-27)
