# europe_nuts2: web map layers

> Source: Eurostat, regional statistics (nama_10r_2gdp, nama_10r_2gvagr, nama_10r_3popgdp, lfst_r_lfe2emp, lfst_r_lfu3rt, nama_10r_2gfcf, reg_area3), extracted 2026-11-09.
>
> Boundaries: © OpenStreetMap contributors, available under the Open Database License (ODbL)

Each credit is a condition of reuse: show them on any map drawn from these files.

| file | contents |
|---|---|
| `europe_nuts2.topo.json` | 258 units, TopoJSON, longitude and latitude |
| `europe_nuts2.values.json` | 7 columns x 27 period(s) |
| `europe_nuts2.links.json` | 561 queen links and centroids |

## The geometry is for display

Boundaries: each region's OpenStreetMap relation, found by its NUTS 2 code (the tags `ref:nuts:2`, `ref:NUTS` or `ref:nuts`) in the Overpass responses `build_europe.jl` caches. OSM tags PT19, PT1C, PT1D only at NUTS 3, so each of these is built from the borders its NUTS 3 relations do not share. The ways were stitched into rings and clipped to OSM's simplified land polygons (`simplified-land-polygons-complete-3857.zip`, SHA-256 `21fb9ebf0d207583ae39cd167d23db95fe670722c6ed5bde62d213f3fe8e1a34`, OSM data of 2026-12-01, from <https://osmdata.openstreetmap.de/download/simplified-land-polygons-complete-3857.zip>), because coastal relations run their boundary out to sea. Lakes are land in those polygons, so they stay inside their regions. Longitude and latitude (WGS84). Each region's clipped area is within 0.8-1.2 of Eurostat's total area (`reg_area3`, TOTAL); the ratios run from 0.920 to 1.178.

Each shared border was simplified once, as one arc (Douglas-Peucker, 500 m), so neighbours stay flush: 16716 arcs, 769 of them shared.
Vertices: 3678565 in, 183536 out, quantised to a 10^6 grid over the layer's extent. **Do not compute weights from it**: the links file carries the weights.

## Regions

258 NUTS 2 regions: every region of the EU27, Norway and Switzerland with a GDP figure in
`nama_10r_2gdp`. They are the 247 regions of SpatialEconometrics.jl's
`notebooks/data/europe_nuts2_*` files and 11 more, drawn where they are and
given no links: ES63 (enclave in North Africa (Ceuta)); ES64 (enclave in North Africa (Melilla)); ES70 (outermost region (Canarias)); FRY1 (outermost region (Guadeloupe)); FRY2 (outermost region (Martinique)); FRY3 (outermost region (Guyane)); FRY4 (outermost region (La Réunion)); FRY5 (outermost region (Mayotte)); NO0B (Svalbard and Jan Mayen); PT20 (outermost region (Açores)); PT30 (outermost region (Madeira)).
Names are Eurostat's English labels.

## Links

Queen contiguity on land: two regions are neighbours when their OSM boundaries share a node,
with links across Lake Constance added and none across the sea. Identical to
`europe_nuts2_queen.gal` for the 247 regions there.

## Licence

**Eurostat** data may be reused, commercially or not, provided the source is acknowledged
(Commission Decision 2011/833/EU). The **boundaries** are a database derived from
OpenStreetMap (<https://www.openstreetmap.org/copyright>): they are offered under the
Open Database License 1.0 (<https://opendatacommons.org/licenses/odbl/1-0/>). Credit
"© OpenStreetMap contributors", and offer any public adapted version under the ODbL too.

## Source files

| file | SHA-256 |
|---|---|
| `nama_10r_2gdp.json` | `93116cdd7dc564815b7221a7ad519ccd4067aa75b509250a18cc5c8cadc1cbd9` |
| `nama_10r_2gvagr.json` | `c523f735d1fe841a1e580c5617f9a62a7ac18cd7d9483bb28d31700d3ca6cfc7` |
| `nama_10r_3popgdp.json` | `f0336df1d645e43b1c5aeb715b929543dfec39b0c3df03cd79314d7f6ac0c8e2` |
| `lfst_r_lfe2emp.json` | `1f3fa870ccafaf084943b54a3de1d1e7acdc132a33dad542235aef3cf109f8a8` |
| `lfst_r_lfu3rt.json` | `c8c80741c546fcef5ceb054bddc166f3ed4b807d8121655513bc8760d1e62cda` |
| `nama_10r_2gfcf.json` | `aea9c9754608bbde38a8f2a7630012915de5393e9f68a5a34df19c2c638ae5e0` |
| `reg_area3.json` | `b90032f9c8da91742d46f5287b0db31b67f55fb77111d37e6506d55e092e7b10` |
| `osm_nuts2_AT.json` | `8762f7c29842e6aae1d4493667aecec67583198f053782593be2e092906010a2` |
| `osm_nuts2_BE.json` | `08ddbabd67e666c2d63e7e114b3ded57027b36cb37482c75929fdc05329dddcf` |
| `osm_nuts2_BG.json` | `4cb637db79875cd221eaedf6b5f67c1b5e9101b23c8b96f7687d65701287e74f` |
| `osm_nuts2_CY.json` | `ab46de5aff3ed945685f53601cd85510483364885280b789b166918210fc6fef` |
| `osm_nuts2_CZ.json` | `d6d1333ea3c323a22f480633c1ef9c1fc4a6e6736c340b31b9ea9c605f6163d6` |
| `osm_nuts2_DE.json` | `c786d393c45076cbb4bcfae395a4bc23e4089992052766aac6ed997c6bf22bb5` |
| `osm_nuts2_DK.json` | `13585db38ad08e8040f699ce726999612dea863f673f4534ee4c12c0f86257d4` |
| `osm_nuts2_EE.json` | `7414cdd4e7bba22a2093025c3fb3d185cd78c6ce75476a721cfa5d194226268a` |
| `osm_nuts2_EL.json` | `87f4f3e47e3f7d02ed687d829d7e624ea1094844d4e7cc11690af428f86b7b8e` |
| `osm_nuts2_ES.json` | `af5a2acca9c49e46727a38961459ea2e98c84bd0c637e807af5dc01c17485ac5` |
| `osm_nuts2_FI.json` | `5862798a49326756e664282a2ed1153176fb9d03c1126f346d3975cd7f3cb86a` |
| `osm_nuts2_FR.json` | `022c78c9283d67147bbc79016cd96c5c3ec58c2405cec56cd6c5e5fd80e79c03` |
| `osm_nuts2_HR.json` | `22ca0379e4f9a38e00cdc2ae01c3af3788a14e9e3ac68ce5fef361ce0b91bbdd` |
| `osm_nuts2_HU.json` | `48694f77d8e3bae60d6ae8161c7d3fe95090a9aa9d5718cf580e9e16487e645b` |
| `osm_nuts2_IE.json` | `5e4e00665122e1be859d2d557d9142967e98e65692e82c91224bb0bb95a44b6e` |
| `osm_nuts2_IT.json` | `c0747a29cbb3e769abb3cfd659ac4d7033d26b974e53a34a28739c5802d71814` |
| `osm_nuts2_LT.json` | `7a3eb0633426c46c0dc4c9ad1e8f734ea59111b435eddef8f064c7e3f23e0519` |
| `osm_nuts2_LU.json` | `2982765db3b50e7e378372298bf066ee7edb00ac0ae1e6b3b9ea27bd6702d412` |
| `osm_nuts2_LV.json` | `244188a44eed1dcfd8bb703d005977f21aedbd31cdca3cddbf6dbdec8f319062` |
| `osm_nuts2_MT.json` | `5771032393f01c84aab16f893b9488cf3fab274d4831e90bf6e1cd1b1e0970d5` |
| `osm_nuts2_NL.json` | `55864a66f8ae0ce1e71865f75abba52a091719ab8563097ec861785874135592` |
| `osm_nuts2_PL.json` | `56ca76a3bded97036a41ce00f8f451ae56f864de5816ce48c9e3cc791ca2f1a6` |
| `osm_nuts2_PT.json` | `ee64ac04a5bcb2cf1d5d712362a5da300683e54d602f60101ca1943d61302950` |
| `osm_nuts3_PT.json` | `01731552e6bfc37b83f50ef0b6227d325e57ad60e2d1af1224bb073bd21bfb9a` |
| `osm_nuts2_RO.json` | `b69c0b567cb379949e655345553c78e97bf1d5ae0b7054b992721fcab69df52a` |
| `osm_nuts2_SE.json` | `ae65de8ea40a261a646dfa88adba298fdae0f274617c4c08117b3a0a7a14a849` |
| `osm_nuts2_SI.json` | `cdd8716e1fe3f662a6d2f1dbce713f54397b50bf9ae6cc6ca1b26a13d2be5244` |
| `osm_nuts2_SK.json` | `2af2e7fc225eb4f87f342851198912dcd5fcecec928ea20b6972906771a4900d` |
| `osm_nuts2_NO.json` | `564965c80ac7bd06cf72fd5efacfa4c1dc1d7303d853a9b562009feb2ef010f6` |
| `osm_nuts2_CH.json` | `66d4e3e9d46d73f322216f2f7bfa1ca93750c50257287c8f8a6c5a96e759777d` |
| `simplified-land-polygons-complete-3857.zip` | `21fb9ebf0d207583ae39cd167d23db95fe670722c6ed5bde62d213f3fe8e1a34` |

Built 2026-12-02 by `notebooks/data/build/build_europe_layer.jl`
in SpatialEconometrics.jl.
