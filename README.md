# SpatialAtlas.jl

Interactive maps of the data behind
[SpatialEconometrics.jl](https://github.com/randsley/SpatialEconometrics.jl):
Portugal's parishes and municipalities from Statistics Portugal
([PortugalINE.jl](https://github.com/randsley/PortugalINE.jl)), and the spatial
structure the models are estimated on; and Europe's NUTS 2 regions from
Eurostat, on a globe. The maps run in the browser, drawn on the graphics card with
[MapLibre GL](https://maplibre.org) and [deck.gl](https://deck.gl).

**Role.** This repository draws; it does not fetch or compute data. Data
arrives one way, as committed files, the same way SpatialEconometrics.jl
receives its CSV and GAL files: a data repository writes a *layer* and it is
committed under `site/data/<name>/`. Nothing here depends on those packages.

## Maps

| map | what it shows | techniques |
|---|---|---|
| [Parishes in 3D](site/maps/parish-panel/) | the 2,882 mainland parishes, 2018-2023: height and colour from two INE indicators; click a parish for its row of the weights matrix | extrusion, time slider with play, weights network, shareable URL state |
| [Municipalities, 2015–2024](site/maps/municipalities/) | all 308 municipalities, the Azores and Madeira in insets: minimum-income and unemployment-benefit rates, income, Gini, P80/P20, density; by level in the year or by change in percentile rank since 2015 | optional 3D (height from a second indicator), island insets on one state, a legend that states values (a tick per municipality, class ranges and counts), tail-split classes, a diverging change scale |

| [Europe's regions on a globe](site/maps/europe-globe/) | the 258 NUTS 2 regions of the EU, Norway and Switzerland, the outermost ones included, 1999–2025: GDP per head (PPS and euros), real GDP, unemployment, investment share, population | MapLibre's globe with its own layers (no deck.gl: its lines do not draw on the globe in 9.3), optional 3D, the municipalities map's legend and change mode, a jump list to the outermost regions |

Blocked: a **spillover pulse** (a shock to one parish spreading through
(I − ρW)⁻¹). The ρ̂ estimated on the parishes measures spatial dependence, not
a spillover: spatially correlated errors with no spatial lag give the same ρ̂
(SpatialEconometrics.jl, notebook 11, section 8). A map that spreads a shock
by that ρ̂ would show a reading the data do not support. It waits until a lag
can be told apart from correlated errors.

## Layers

A layer is four files, written by `PortugalINE.write_webmap` (Portugal) or
`PortugalINE.write_layer` (any units; Europe's layer is written by
SpatialEconometrics.jl's `notebooks/data/build/build_europe_layer.jl`):

| file | contents |
|---|---|
| `<name>.topo.json` | TopoJSON in longitude and latitude; each shared border is one arc, simplified once, so neighbours stay flush |
| `<name>.values.json` | unit codes and names, the periods, every column as `values[period][unit]` (`null` where INE suppressed it), with indicator and filter |
| `<name>.links.json` | the weights' links as 0-based pairs `i < j`, and each unit's centroid |
| `<name>_WEBMAP.md` | provenance and every credit |

The geometry is for display only: it is simplified (20 m for the Portuguese
layers, 500 m for Europe's, whose coasts are also clipped to OSM's simplified
land polygons). Europe's boundaries are derived from OpenStreetMap and offered
under the ODbL.
The links come from the exact geometry. For the parish layer, the arcs that
TopoJSON shares reproduce the exact rook graph, all 8,283 links, checked with
`topojson-client`.

`check_layer` and `check_site` (the Julia package) refuse a layer whose units,
values and links disagree, or that lacks a credit. CI runs them on every push,
and Pages publishes only after they pass.

## Run it locally

```sh
python -m http.server 8765 --directory site     # then open http://127.0.0.1:8765
julia --project=. -e 'using Pkg; Pkg.test()'    # the layer checks
```

There is no build step. The pages load pinned library versions from unpkg
and jsDelivr (`maplibre-gl@5.24.1`, `deck.gl@9.3.12`, `topojson-client@3.1.0`),
and the base map comes from [OpenFreeMap](https://openfreemap.org).

## Credits

Every map shows, on the map itself, the credits that are conditions of reuse:

- Statistics Portugal (INE): open for reuse under EU Directive 2019/1024, with
  the source cited.
- Informação geográfica cedida pela Direção-Geral do Território (CAOP,
  [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/)).
- Base map: OpenFreeMap, © OpenStreetMap contributors.

The idea of a gallery of interactive maps was prompted by
[Mapped Earth](https://mapped.earth). Nothing here is copied from it.

## Licence

Code: MIT (see `LICENSE`). The data in `site/data` keeps its sources' terms.
