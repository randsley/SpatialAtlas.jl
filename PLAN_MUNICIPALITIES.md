# Plan: the municipalities map (2026-11-30)

The next map in the gallery, after **Parishes in 3D**. It is the only planned
map that is not blocked: the NUTS 2 globe waits for dataeuropa to write a
layer, and the spillover pulse is blocked (README, "Planned"). Cross-repo plan:
`D:/Nigel/GitHub/DATA_REPOS_PLAN.md`, section 4.

## Goal

**Portugal's 308 municipalities over several years, the mainland on the main
map and the Azores and Madeira as insets.** It is the first layer not at
parish level, so it tests `PortugalINE.write_webmap` on a `MunicipalDataset` or
a municipal panel, and on the islands.

## Facts checked on 2026-11-30 (re-check before relying on them)

- `PortugalINE.write_webmap(dir, ds::MunicipalDataset; crs, name =
  "portugal_municipalities")` exists. `join_panel(b::MunicipalBoundaries,
  ...; periods)` builds a panel, so a municipal panel can use the
  `PanelDataset` method with a `name`.
- `write_webmap` accepts only `crs = "EPSG:3763"` (CAOP GeoPackages, mainland)
  and `"EPSG:4326"` (DGT's OGC API).
- DGT's OGC API collection `municipios` is the **mainland only**: 278
  municipalities. PortugalINE's `read_caop_geojson` docstring says the 30
  island municipalities are published separately, have no land neighbours,
  and give zero rows in a contiguity matrix. `knn_contiguity` is the
  documented answer when the islands must be kept. It is not symmetric.
- `SpatialAtlas.check_layer` requires one centroid per unit and links
  `0 <= i < j < units`. Whether it also requires every unit to have a link
  was not checked; read the code before step 4.
- INE has 1,899 annual indicators at municipality level. Their coverage was
  not measured (SpatialEconometrics THEORY.md, "Panel data for the
  lag-or-errors question").

## Open questions, to settle first (in order)

1. **Where do the island boundaries come from, and in which CRS?** The CAOP
   GeoPackages for the Azores and Madeira are believed to use other CRSs than
   EPSG:3763, but this has not been verified. Check DGT's OGC API for island
   collections in EPSG:4326 first. If none exist, `write_webmap` needs the
   island CRSs. That is PortugalINE work, with tests against known points,
   done in a session started in PortugalINE.jl.
2. **Which indicators, and which years?** Pick two (one for height, one for
   colour, as on the parish map). Measure their coverage over the 308
   municipalities and the candidate years, with codes and `lang=PT` records
   (never English text). Candidates to measure, not chosen: IRS income per
   taxpayer 0012748, and one indicator with real change over time. Refuse
   rather than guess if a series is incomplete; say which units are missing.
3. **Which links for the islands?** Contiguity gives them none. Options: no
   links for island units (the network is drawn on the mainland only), or
   k-nearest links (not symmetric). Decide by what the map shows. The weights
   view is about the estimation `W`, and the mainland contiguity `W` is the
   one SpatialEconometrics uses.

## Steps

### In PortugalINE.jl (the data)

1. Answer open question 1. If needed, add the island CRS(s) to `write_webmap`
   with tests, and update `docs/src/web.md`.
2. A build script, like `scripts/build_parish_panel.jl`, that writes the
   municipal layer: boundaries (mainland plus islands), the chosen indicators
   for the chosen years, provenance with INE codes, periods, extraction date
   and both credits (INE, and DGT CAOP CC-BY).
3. Commit there. The layer reaches the atlas as files, one way. There is no
   package dependency.

### In SpatialAtlas.jl (the map)

4. Commit the layer under `site/data/portugal_municipalities/`, and make
   `check_layer` pass. If it refuses units with no links, decide whether that
   is a real rule (fix the layer) or too strict (change the check with a test).
5. `site/maps/municipalities/index.html` + `main.js`, keeping every convention
   in CLAUDE.md:
   - pinned library versions;
   - the single-hue blue ramp, ranked within each year by default;
   - one deck.gl layer id per mode;
   - state in the URL hash;
   - `main.js?v=N`;
   - the credits in `customAttribution`.
6. **Insets:** separate small MapLibre maps for the Azores and Madeira, on the
   same state (year, columns, selection). Clicking an island municipality
   opens the same card as on the mainland.
7. Gallery card in `site/index.html`, README "Maps" table row, CHANGELOG
   entry. Remove "Municipalities" from "Planned".
8. Tests: `Pkg.test()` (the page checks find the new data paths), `node
   --check` via CI. Then look at it locally (`python -m http.server 8765
   --directory site`) before pushing, since a push deploys Pages.

## Done when

- `check_site` passes on both layers, and CI and Pages are green.
- All 308 municipalities are drawn, with the islands in their insets. Values
  match INE for a few spot-checked municipalities and years.
- The provenance file names each indicator's code, filter, periods,
  extraction date and both credits.

## Out of scope

- **The spillover pulse.** It is blocked: `root_rho`'s ρ̂ is spatial
  dependence, not a spillover. See SpatialEconometrics THEORY.md and book
  chapter 9.
- **The NUTS 2 globe.** It waits for a dataeuropa layer.
- **Releasing or registering SpatialAtlas.jl.** It is a website.
