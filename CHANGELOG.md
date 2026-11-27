# Changelog

## Unreleased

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
