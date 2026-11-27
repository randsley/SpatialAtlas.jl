# portugal_parishes_panel: web map layers

> Source: Statistics Portugal (INE), indicators 0008234, 0011866, 0012748, reference periods 2018 to 2023, extracted 2026-11-26. Informação geográfica cedida pela Direção-Geral do Território (CAOP, CC-BY-4.0, https://creativecommons.org/licenses/by/4.0/) Informação geográfica cedida pela Direção-Geral do Território (CAOP, CC-BY-4.0, https://creativecommons.org/licenses/by/4.0/)

Both credits are conditions of reuse: show them on any map drawn from these files.

| file | contents |
|---|---|
| `portugal_parishes_panel.topo.json` | 2882 units, TopoJSON, longitude and latitude |
| `portugal_parishes_panel.values.json` | 3 columns x 6 period(s) |
| `portugal_parishes_panel.links.json` | 8409 queen links and centroids |

## The geometry is for display

Boundaries: CAOP edition `CAOP2024`, file `caop2024_freguesias.json`, SHA-256 `dd6be6d0cf4b741a4833e94dae749b5d18c97a9c7335745796e18a15cd30120d`, EPSG:3763.
Each shared border was simplified once, as one arc (Douglas-Peucker, 20 m), so neighbours stay flush: 8940 arcs, 8318 of them shared.
Vertices: 1657313 in, 174407 out. Reprojected to longitude and latitude (ETRS89, the same as WGS84 to under a metre) and quantised to a 10^6 grid. **Do not compute weights from it**: the links file carries the weights, computed on the exact vertices.
