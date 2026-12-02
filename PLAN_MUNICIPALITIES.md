# Plan: the municipalities map (2026-11-30, revised 2026-12-02)

The next map in the gallery, after **Parishes in 3D**. It is the only planned
map that is not blocked: the NUTS 2 globe waits for dataeuropa to write a
layer, and the spillover pulse is blocked (README, "Planned"). Cross-repo plan:
`D:/Nigel/GitHub/DATA_REPOS_PLAN.md`, section 4.

## Goal

**Portugal's 308 municipalities over 2015-2024, the mainland on the main map
and the Azores and Madeira as insets.** It is the first layer not at parish
level, so it tests `PortugalINE.write_webmap` on a municipal panel and on the
islands.

## Facts checked on 2026-12-02 (re-check before relying on them)

**Island boundaries** (open question 1 of the first plan, now answered):

- DGT's OGC API (`ogcapi.dgterritorio.gov.pt/collections`) is **mainland
  only**: every CAOP2025 collection (`municipios`, `freguesias`, `nuts1-3`,
  ...) has the extent -9.51 36.96 -6.19 42.15.
- The islands are in the CAOP downloads,
  `https://geo2.dgterritorio.gov.pt/caop/CAOP_RAA_2024-gpkg.zip` (15.3 MB) and
  `.../CAOP_RAM_2024-gpkg.zip` (14.9 MB); 2025 editions exist too. Three
  GeoPackages, three coordinate systems, all PTRA08 (GRS80) UTM:

  | file | municipal layer | units | CRS |
  |---|---|---|---|
  | `ArqAcores_GCentral_GOriental_CAOP2024.gpkg` | `raa_cen_ori_municipios` | 16 | EPSG:5015, UTM 26N |
  | `ArqAcores_GOcidental_CAOP2024.gpkg` | `raa_oci_municipios` | 3 | EPSG:5014, UTM 25N |
  | `ArqMadeira_CAOP2024.gpkg` | `ram_municipios` | 11 | EPSG:5016, UTM 28N |

  16 + 3 + 11 = 30, every island municipality. PortugalINE's
  `caop_gpkg_to_geojson.py` converts them unchanged (it keeps the CRS).
- UTM is the transverse Mercator `ptm06_to_wgs84` already inverts, with other
  constants (scale 0.9996, false easting 500,000 m, central meridians -33,
  -27, -15). PTRA08 and WGS84 differ by well under a metre. PROJ (pyproj
  3.8.0, PROJ 9.8.1) is installed locally for reference points.

**Island links** (open question 3, now answered): the islands are not
"without neighbours". Queen contiguity within each file: 14 links in the
central and eastern Azores, 1 in the western group, 17 in Madeira (32 in
all). Five municipalities are alone on their island: Vila do Porto (4101,
Santa Maria), Santa Cruz da Graciosa (4401), Horta (4701, Faial), Corvo
(4901) and Porto Santo (3201). `contiguity` matches vertices exactly, so it
is computed per file, in that file's metres. PortugalINE's `contiguity` error
text ("Island municipalities share no land border") is wrong for 25 of the
30 and is to be corrected.

**`check_layer`** requires one centroid per unit and links `0 <= i < j <
units`. It does **not** require every unit to have a link, so the five
island isolates pass as they are.

**Indicators** (open question 2, answered by SpatialEconometrics notebooks
23-25): `PortugalINE/scripts/build_municipal_poverty_panel_2024.jl` builds
2015-2024 for the 278 mainland municipalities: RSI recipients (count),
unemployment-benefit recipients, median income, Gini, P80/P20, population by
age, area, each INE series joined to its NUTS 2024 successor by
`splice_indicators` (checked; see its provenance file). INE's data cover the
30 island municipalities too; they are dropped today only because the
boundaries lack them. Income, Gini and P80/P20 are suppressed for about 10 of
the 308 in some years.

## The colour design (decided 2026-12-02, except item 5)

Measured on all 308 municipalities, 2015 and 2024:

- **RSI per 1,000 residents is very skewed**: the maximum is 7-8 times the
  median (skewness about 3). With 7 equal-count classes, the top class of
  2024 holds 44 municipalities from 34 to 121, while the middle classes are
  3-4 apart (15.2 | 19.1 | 24.5).
- **The islands are part of the national distribution**: the median Azorean
  municipality was at the 93rd percentile of RSI in 2015 and the 71st in
  2024; four São Miguel municipalities were in the 2015 top five. Madeira sits
  at the 35th-37th.
- **Years cannot share one scale.** Every municipality's 2024 median income is
  above 2015's top-class cut; 77% of 2024's unemployment-benefit rates are
  below 2015's bottom-class cut.
- **Gini's differences are small in absolute terms** (most between 35 and 43).

So:

1. **Tail-split classes.** Breaks at the 10th, 25th, 50th, 75th, 90th and 97th
   percentiles: 7 classes of about 31, 46, 77, 77, 46, 21, 10 municipalities.
   In 2024 the top RSI class is the 10 above 55 per 1,000, the next the 21
   from 39 to 55. The same breaks for every variable.
2. **Palette unchanged**: ColorBrewer Blues, 7 steps, high = light on the dark
   base map, no data grey.
3. **Ranked within each year over all 308** by default (islands included).
4. **The legend states values**: each class's range and count, and a strip
   marking where the 308 values fall, so Gini's 7 shades are seen to cover a
   few points.
5. **Change mode** (decided by the user 2026-12-02: a second hue): change in
   percentile rank since 2015, on a diverging scale, blue for a fall and a
   second hue for a rise, neutral at no change. The one-hue rule is relaxed
   to allow multi-hue scales where the data call for them (CLAUDE.md
   updated). Orange is the selection colour, so the rise hue must not be
   orange, or selection moves to an outline; settle which when the page is
   built, and check the diverging pair for colour-blind safety.

## Steps

### In PortugalINE.jl (the data)

1. **Island coordinate systems.** Generalise the transverse Mercator inverse
   behind `ptm06_to_wgs84` to EPSG:5014, 5015 and 5016, accept them in
   `write_webmap`, and pin tests against points computed by PROJ (recorded as
   fixtures, not hand-written). Correct the `contiguity` error text. Update
   `docs/src/web.md` and the INE/DGT behaviour notes.
2. **One 308-unit layer.** Read the four files (mainland and three island
   files), compute contiguity per file in its own metres, convert each to
   longitude and latitude, and combine: 308 units, 739 + 32 links. This needs
   a way to combine boundaries in different CRSs (to design: convert to
   EPSG:4326 first, or a layer writer that takes several boundary sets).
3. **The build**: extend `build_municipal_poverty_panel_2024.jl` (or a sibling
   script) to write the panel layer with `write_webmap`, the islands
   included, with provenance (INE codes, periods, extraction date, both
   credits). Commit there; the layer reaches the atlas as files.

### In SpatialAtlas.jl (the map)

4. Commit the layer under `site/data/portugal_municipalities/`; `check_layer`
   must pass.
5. `site/maps/municipalities/index.html` + `main.js`, keeping every convention
   in CLAUDE.md (pinned versions, one deck.gl layer id per mode, state in the
   URL hash, `main.js?v=N`, credits in `customAttribution`), with the colour
   design above.
6. **Insets**: two small MapLibre maps (Azores, Madeira) on the same state
   (year, columns, selection); clicking an island municipality opens the same
   card as on the mainland.
7. Gallery card in `site/index.html`, README "Maps" row, CHANGELOG entry;
   remove "Municipalities" from "Planned".
8. `Pkg.test()`, `node --check` via CI, then a local look
   (`python -m http.server 8765 --directory site`) before pushing, since a
   push deploys Pages.

## Done when

- `check_site` passes on both layers, and CI and Pages are green.
- All 308 municipalities are drawn, the islands in their insets, with their
  real contiguity links. Values match INE for a few spot-checked
  municipalities and years.
- The provenance file names each indicator's code, filter, periods,
  extraction date and both credits.

## Out of scope

- **The spillover pulse.** Still blocked. SpatialEconometrics notebooks 24-25
  are the first evidence towards a lag (the LR test prefers the SDM over the
  SEM with ten years; ρ survives modelled persistence), but the verdicts
  depend on W, and no model with both a lag and correlated errors was fitted.
- **The NUTS 2 globe.** It waits for a dataeuropa layer.
- **Releasing or registering SpatialAtlas.jl.** It is a website.
