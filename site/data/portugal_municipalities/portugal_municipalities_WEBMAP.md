# portugal_municipalities: web map layers

> Source: Statistics Portugal (INE), indicators 0008251, 0008272, 0009934, 0009942, 0009947, 0010278, 0011866, 0012716, 0012744, 0012749, 0012917, 0013383, 0013417, reference periods 2015 to 2024, extracted 2026-12-02. Informação geográfica cedida pela Direção-Geral do Território (CAOP, CC-BY-4.0, https://creativecommons.org/licenses/by/4.0/)

Both credits are conditions of reuse: show them on any map drawn from these files.

| file | contents |
|---|---|
| `portugal_municipalities.topo.json` | 308 units, TopoJSON, longitude and latitude |
| `portugal_municipalities.values.json` | 9 columns x 10 period(s) |
| `portugal_municipalities.links.json` | 771 queen links and centroids |

## The geometry is for display

Boundaries: CAOP edition `CAOP2024`, combined from 4 files, each converted to longitude and latitude:

- `caop2024_municipios.json`, SHA-256 `b1c4afcdeea92fa31b95e6fc577be105b5ec3eb443cc7fbde7e848a93b32b197`
- `raa_co.json`, SHA-256 `41562b3602703e5be4efdbe0b072a70a3bc51c154678d39f040a758c6f7a4e1e`
- `raa_oc.json`, SHA-256 `cd41edaedbd743ea19f45275c4b3473fa2412aaf0ce333fe92aae67e20e9b22d`
- `ram.json`, SHA-256 `7e45b38c197158112b8f1c710e1249724f3d888fc61b01e5d885c23a59d24b45`

Each shared border was simplified once, as one arc (Douglas-Peucker, 20 m), so neighbours stay flush: 1718 arcs, 780 of them shared.
Vertices: 1017434 in, 86879 out. Reprojected to longitude and latitude (ETRS89 on the mainland, PTRA08 on the islands, both the same as WGS84 to under a metre) and quantised to a 10^6 grid. **Do not compute weights from it**: the links file carries the weights, computed on the exact vertices.

## Spliced columns

These columns join successive INE indicators (`splice_indicators`).

- `rsi_n`: 0008251 for 2015-2022, 0013417 for 2023-2024. Why the splice is sound: the old and new indicators carry the same definition note, word for word, and the same source (Instituto de Informática, social security); municipalities are the same on the NUTS 2013 and NUTS 2024 maps; the sum over the 308 municipalities stays at the same share of INE's national total (0005982) in every year 2015-2025, on both sides of the break; and the spread of municipal changes from 2022 to 2023 is within the range of the other years
- `ub`: 0010278 for 2015-2022, 0013383 for 2023-2024. Why the splice is sound: the old and new indicators carry the same definition note, word for word, and the same source (Instituto de Informática, social security); municipalities are the same on the NUTS 2013 and NUTS 2024 maps; the sum over the 308 municipalities stays at the same share of INE's national total (0004348) in every year 2015-2025, on both sides of the break; and the spread of municipal changes from 2022 to 2023 is within the range of the other years
- `income`: 0009934 for 2015-2017, 0012749 for 2018-2024. Where the series overlap (2018, 2019, 2020, 2021), 1190 unit values were compared and agree within 1 (largest difference 1).
- `gini`: 0009942 for 2015-2017, 0012744 for 2018-2024. Where the series overlap (2018, 2019, 2020, 2021), 1190 unit values were compared and all are equal.
- `p80p20`: 0009947 for 2015-2017, 0012716 for 2018-2024. Where the series overlap (2018, 2019, 2020, 2021), 1190 unit values were compared and all are equal.
- `pop`: 0008272 for 2015-2020, 0012917 for 2021-2024. Where the series overlap (2021, 2022, 2023), 924 unit values were compared and all are equal.
- `pop15_24`: 0008272 for 2015-2020, 0012917 for 2021-2024. Where the series overlap (2021, 2022, 2023), 924 unit values were compared and all are equal.
- `pop25_64`: 0008272 for 2015-2020, 0012917 for 2021-2024. Where the series overlap (2021, 2022, 2023), 924 unit values were compared and all are equal.

## Units and links

All 308 municipalities: 278 on the mainland, 19 in the Azores, 11 in Madeira.
Queen contiguity, computed on the exact vertices of each file: 771 links,
739 on the mainland and 32 on the islands, none between the islands and the
mainland or between islands. Five municipalities are alone on their island and
have no link: Porto Santo (3201), Vila do Porto (4101), Santa Cruz da Graciosa
(4401), Horta (4701) and Corvo (4901).

## Names

Names are INE's current spelling (RSI indicator 0013417, 2024), which
tells apart the municipalities that share a name: 3101 Calheta -> Calheta (R.A.M.); 4201 Lagoa -> Lagoa (R.A.A.); 4501 Calheta -> Calheta (R.A.A.).

## Indicators

Titles, as INE states them in Portuguese:

- **0008251** - Beneficiárias/os do rendimento social de inserção, da segurança social (N.º)
- **0008272** - População residente (N.º)
- **0009934** - Valor mediano do rendimento bruto declarado por sujeito passivo (€)
- **0009942** - Coeficiente de Gini do rendimento bruto declarado deduzido do IRS liquidado por agregado fiscal (%)
- **0009947** - Desigualdade na distribuição do rendimento bruto declarado dos agregados fiscais (P80/P20) ( N.º)
- **0010278** - Beneficiárias/os de subsídios de desemprego, da segurança social (N.º)
- **0011866** - Superfície (km²) das unidades territoriais
- **0012716** - Desigualdade na distribuição do rendimento bruto declarado dos agregados fiscais (P80/P20 - N.º)
- **0012744** - Coeficiente de Gini do rendimento bruto declarado deduzido do IRS liquidado por agregado fiscal (%)
- **0012749** - Valor mediano do rendimento bruto declarado por sujeito passivo (€)
- **0012917** - População residente (N.º)
- **0013383** - Beneficiárias/os de subsídios de desemprego, da segurança social (N.º)
- **0013417** - Beneficiárias/os do rendimento social de inserção, da segurança social (N.º)

The RSI rate is not a column: INE's old and new rates use different population
denominators. Divide `rsi_n` by `pop` for recipients per resident. From 2021 INE's
population estimates are built from administrative records, so any per-capita
figure can move at 2020/2021 for that reason alone.

Produced by `scripts/build_municipal_webmap.jl` in
[PortugalINE.jl](https://github.com/randsley/PortugalINE.jl).
