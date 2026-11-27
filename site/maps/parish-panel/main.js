// Parishes in 3D: the 2,882-parish panel from PortugalINE.jl, drawn with
// MapLibre GL (base map) and deck.gl (extruded parishes, the weights network).
// The data are committed files (site/data), written by PortugalINE.write_webmap.
"use strict";

const FILES = {
  topo: "../../data/portugal_parishes_panel/portugal_parishes_panel.topo.json",
  values: "../../data/portugal_parishes_panel/portugal_parishes_panel.values.json",
  links: "../../data/portugal_parishes_panel/portugal_parishes_panel.links.json",
};
const PROVENANCE = "../../data/portugal_parishes_panel/portugal_parishes_panel_WEBMAP.md";

// Credits are a condition of reuse of both sources: shown on the map itself.
const CREDITS = [
  '<a href="https://www.ine.pt" target="_blank" rel="noopener">Statistics Portugal (INE)</a>, indicators 0012748, 0008234, 0011866',
  'Informação geográfica cedida pela <a href="https://www.dgterritorio.gov.pt" target="_blank" rel="noopener">Direção-Geral do Território</a> (CAOP2024, CC-BY-4.0)',
  `<a href="${PROVENANCE}" target="_blank">provenance</a>`,
];

// One hue, seven steps of lightness (ColorBrewer Blues): low values dark, high
// values bright, which reads on the dark base map. Lightness alone carries the
// order, so it holds for every kind of colour blindness and in greyscale. The
// darkest step is mid-navy, not the darkest navy, so the lowest class stays
// distinct from the base map.
const PALETTE = ["#08519c", "#2171b5", "#4292c6", "#6baed6", "#9ecae1", "#c6dbef", "#eff3ff"]
  .map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const NODATA = [74, 74, 74];         // neutral grey: no hue, apart from the ramp
const SELECTED = [255, 179, 71];     // orange: the one colour that is not on the ramp
const MAX_HEIGHT = 25000;   // metres for the top percentile, at the country view

const fmtInt = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}

// Quantile breaks: within one year, or over every year at once.
function quantileBreaks(values, k) {
  const v = values.filter(x => x != null && isFinite(x)).sort((a, b) => a - b);
  const out = [];
  for (let i = 1; i < k; i++) out.push(v[Math.floor((i / k) * (v.length - 1))]);
  return out;
}
// The share of values at or below x (binary search on the sorted values).
function percentile(sorted, x) {
  let lo = 0, hi = sorted.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] <= x) lo = m + 1; else hi = m; }
  return lo / sorted.length;
}
function classOf(x, breaks) {
  let c = 0;
  while (c < breaks.length && x > breaks[c]) c++;
  return c;
}

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  return { year: h.get("year"), height: h.get("h"), colour: h.get("c"), sel: h.get("p"), scale: h.get("s") };
}

async function main() {
  const [topo, vals, lk] = await Promise.all([getJSON(FILES.topo), getJSON(FILES.values), getJSON(FILES.links)]);
  const fc = topojson.feature(topo, topo.objects.units);
  const n = vals.units.length, T = vals.periods.length;
  const index = new Map(vals.units.map((u, i) => [u, i]));
  fc.features.forEach(f => { f.properties.i = index.get(f.id); });

  // Variables: the published columns and one derived from them. Births are a
  // count, so their density is the comparable figure across parishes.
  const col = name => vals.columns[name].values;
  const births = col("births"), area = col("area_km2");
  const VARS = {
    births: { label: "Live births", unit: "", fmt: fmtInt, values: births, src: "INE 0008234, both sexes" },
    births_density: { label: "Live births per km²", unit: "", fmt: fmt2,
      values: births.map((row, t) => row.map((b, i) => b == null || !area[t][i] ? null : b / area[t][i])),
      src: "0008234 ÷ 0011866" },
    income: { label: "Gross declared income per taxpayer", unit: " €", fmt: fmtInt, values: col("income"), src: "INE 0012748" },
    area_km2: { label: "Area", unit: " km²", fmt: fmt1, values: area, src: "INE 0011866" },
  };
  // Two scales. "Within each year" (the default) ranks parishes against the
  // same year, so every year spreads over the whole ramp: income rose by about
  // a quarter over 2018-2023, and with one scale for all years 2023 put 52% of
  // parishes in the top two classes and 2% in the bottom one. "All years"
  // ranks against every year at once, which shows the rise itself.
  // Heights are percentile ranks too: births per km² run from a median of 0.3
  // to 231 in central Lisbon, so a height proportional to the value leaves all
  // but a few parishes flat.
  const sortv = a => a.filter(x => x != null && isFinite(x)).sort((p, q) => p - q);
  for (const v of Object.values(VARS)) {
    const all = v.values.flat();
    v.all = { breaks: quantileBreaks(all, PALETTE.length), sorted: sortv(all) };
    v.year = v.values.map(row => ({ breaks: quantileBreaks(row, PALETTE.length), sorted: sortv(row) }));
  }
  const scaleOf = (k, t = state.t) => state.scale === "all" ? VARS[k].all : VARS[k].year[t];

  // Neighbours of each parish, from the queen links of the exact geometry.
  const nbrs = Array.from({ length: n }, () => []);
  for (const [i, j] of lk.links) { nbrs[i].push(j); nbrs[j].push(i); }

  const h0 = readHash();
  const state = {
    t: Math.max(0, vals.periods.indexOf(h0.year)),
    height: VARS[h0.height] ? h0.height : "births_density",
    colour: VARS[h0.colour] ? h0.colour : "income",
    sel: h0.sel && index.has(h0.sel) ? index.get(h0.sel) : null,
    scale: h0.scale === "all" ? "all" : "year",
    extrude: true, links: false, playing: null, escale: 1,
  };
  // Heights shrink as you zoom in, by about half per level, so a parish 2 km
  // across is not under a 6 km tower at street scale.
  const ZOOM0 = 6.35;
  const escaleAt = z => Math.min(1, Math.pow(2, -0.85 * (z - ZOOM0)));

  // Controls.
  const hs = document.getElementById("height"), cs = document.getElementById("colour");
  for (const [k, v] of Object.entries(VARS)) {
    hs.add(new Option(v.label, k)); cs.add(new Option(v.label, k));
  }
  hs.value = state.height; cs.value = state.colour;
  const slider = document.getElementById("year");
  slider.max = T - 1; slider.value = state.t;

  const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/dark",
    center: [-8.1, 39.55], zoom: ZOOM0, pitch: 52, bearing: -12, maxPitch: 75,
    attributionControl: { compact: true, customAttribution: CREDITS },
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  window.atlas = { map, state };    // for inspection from the console

  const overlay = new deck.MapboxOverlay({
    interleaved: false,
    getTooltip: ({ object }) => object && object.properties ? tooltip(object.properties.i) : null,
  });
  map.addControl(overlay);
  window.atlas.overlay = overlay;

  const selSet = () => state.sel == null ? null : new Set(nbrs[state.sel]);

  function fill(i, s) {
    const v = VARS[state.colour].values[state.t][i];
    const c = v == null ? NODATA : PALETTE[classOf(v, scaleOf(state.colour).breaks)];
    if (s == null) return [...c, 235];
    if (i === state.sel) return [...SELECTED, 255];
    if (s.has(i)) return [...c, 255];
    return [...c, 28];   // the rest fade, so the neighbourhood stands out
  }
  function elevation(i) {
    if (!state.extrude) return 0;
    const v = VARS[state.height].values[state.t][i];
    return v == null ? 0 : percentile(scaleOf(state.height).sorted, v) * MAX_HEIGHT;
  }

  function render() {
    const s = selSet();
    const layers = [
      // One layer id per mode. Flipping `extruded` on a single layer makes
      // deck.gl rebuild the polygons under a running colour transition, and
      // the colours then stop updating (seen after 3D off and on again).
      new deck.GeoJsonLayer({
        id: state.extrude ? "parishes-3d" : "parishes-2d",
        data: fc, pickable: true, extruded: state.extrude, wireframe: false,
        elevationScale: state.escale,
        stroked: !state.extrude, filled: true,
        getFillColor: f => fill(f.properties.i, s),
        getElevation: f => elevation(f.properties.i),
        getLineColor: [8, 10, 16, 160], lineWidthMinPixels: 0.3,
        material: { ambient: 0.55, diffuse: 0.6, shininess: 24, specularColor: [40, 40, 40] },
        autoHighlight: s == null, highlightColor: [255, 179, 71, 230],
        transitions: { getElevation: 650, getFillColor: 450 },
        updateTriggers: { getFillColor: [state.colour, state.t, state.sel, state.scale], getElevation: [state.height, state.t, state.extrude, state.scale] },
        onClick: ({ object }) => select(object ? object.properties.i : null, false),
      }),
    ];
    // The weights: all links when asked for, a selected parish's always.
    const edges = state.links ? lk.links : state.sel == null ? [] : nbrs[state.sel].map(j => [state.sel, j]);
    if (edges.length) {
      const top = i => state.extrude ? elevation(i) * state.escale + 30 : 0;
      layers.push(new deck.LineLayer({
        id: "links", data: edges, pickable: false,
        getSourcePosition: e => [...lk.centroids[e[0]], top(e[0])],
        getTargetPosition: e => [...lk.centroids[e[1]], top(e[1])],
        getColor: state.sel == null ? [94, 200, 229, 170] : [255, 179, 71, 255],
        getWidth: state.sel == null ? 1 : 2.2, widthUnits: "pixels",
        // On top of the parishes, which would otherwise hide links running
        // between lower prisms.
        parameters: { depthCompare: "always" },
        updateTriggers: { getSourcePosition: [state.height, state.t, state.extrude, state.escale], getTargetPosition: [state.height, state.t, state.extrude, state.escale] },
      }));
    }
    overlay.setProps({ layers });
    legend(); info(); writeHash();
  }

  function tooltip(i) {
    const y = vals.periods[state.t];
    const row = k => `<div><span style="color:var(--muted)">${VARS[k].label}</span> ${val(k, i)}</div>`;
    return { html: `<b>${esc(vals.names[i])}</b> <span class="mono" style="color:var(--faint)">${vals.units[i]} · ${y}</span>`
      + row(state.height) + (state.colour !== state.height ? row(state.colour) : "") };
  }
  function val(k, i, t = state.t) {
    const v = VARS[k].values[t][i];
    return v == null ? "—" : VARS[k].fmt.format(v) + VARS[k].unit;
  }

  function legend() {
    const v = VARS[state.colour];
    document.getElementById("l-title").textContent = `${v.label}, ${vals.periods[state.t]}`;
    document.getElementById("l-ramp").innerHTML = PALETTE.map(c => `<span style="background:rgb(${c})"></span>`).join("");
    const b = scaleOf(state.colour).breaks;
    document.getElementById("l-breaks").innerHTML =
      `<span>${v.fmt.format(b[0])}</span><span>${v.fmt.format(b[Math.floor(b.length / 2)])}</span><span>${v.fmt.format(b[b.length - 1])}</span>`;
    const over = state.scale === "all" ? "over all years" : `within ${vals.periods[state.t]}`;
    document.getElementById("l-height").textContent = state.extrude
      ? `Height: percentile of ${VARS[state.height].label.toLowerCase()}. Colours: quantiles. Both ranked ${over}.`
      : `Colours: quantiles, ranked ${over}.`;
  }

  function info() {
    const box = document.getElementById("info");
    if (state.sel == null) { box.classList.remove("on"); return; }
    const i = state.sel;
    document.getElementById("i-name").textContent = vals.names[i];
    document.getElementById("i-code").textContent = `DICOFRE ${vals.units[i]} · ${nbrs[i].length} neighbours`;
    const rows = Object.keys(VARS).map(k => `<tr><td>${VARS[k].label}</td><td>${val(k, i)}</td></tr>`);
    document.getElementById("i-table").innerHTML = rows.join("")
      + `<tr><td colspan="2" class="sub">${VARS[state.height].label}, by year</td></tr>`
      + vals.periods.map((p, t) => `<tr><td>${p}</td><td>${val(state.height, i, t)}</td></tr>`).join("");
    box.classList.add("on");
  }

  // Fly to a selected parish: most are too small to see at the country's scale.
  function select(i, fly = true) {
    state.sel = i; render();
    if (i != null && fly) map.flyTo({ center: lk.centroids[i], zoom: Math.max(map.getZoom(), 10.5), pitch: state.extrude ? 55 : 0, duration: 1600 });
  }
  function setYear(t) {
    state.t = t; slider.value = t;
    document.getElementById("yearlabel").textContent = vals.periods[t];
    render();
  }
  function writeHash() {
    const h = new URLSearchParams({ year: vals.periods[state.t], h: state.height, c: state.colour });
    if (state.scale === "all") h.set("s", "all");
    if (state.sel != null) h.set("p", vals.units[state.sel]);
    history.replaceState(null, "", "#" + h.toString());
  }

  hs.onchange = () => { state.height = hs.value; render(); };
  cs.onchange = () => { state.colour = cs.value; render(); };
  slider.oninput = () => setYear(+slider.value);
  document.getElementById("close").onclick = () => select(null);
  const t3d = document.getElementById("t3d"), tl = document.getElementById("tlinks");
  t3d.onclick = () => {
    state.extrude = !state.extrude; t3d.setAttribute("aria-pressed", state.extrude);
    map.easeTo({ pitch: state.extrude ? 52 : 0, duration: 800 });
    render();
  };
  tl.onclick = () => { state.links = !state.links; tl.setAttribute("aria-pressed", state.links); render(); };
  const ts = document.getElementById("tscale");
  const showScale = () => {
    ts.setAttribute("aria-pressed", state.scale === "all");
    ts.textContent = state.scale === "all" ? "Ranked over all years" : "Ranked within each year";
  };
  ts.onclick = () => { state.scale = state.scale === "all" ? "year" : "all"; showScale(); render(); };
  showScale();
  const play = document.getElementById("play");
  play.onclick = () => {
    if (state.playing) { clearInterval(state.playing); state.playing = null; play.textContent = "▶"; play.setAttribute("aria-label", "Play"); return; }
    play.textContent = "❚❚"; play.setAttribute("aria-label", "Pause");
    state.playing = setInterval(() => setYear((state.t + 1) % T), 1300);
  };
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "SELECT") return;
    if (e.key === "ArrowRight") setYear(Math.min(T - 1, state.t + 1));
    else if (e.key === "ArrowLeft") setYear(Math.max(0, state.t - 1));
    else if (e.key === "Escape") select(null);
    else if (e.key === " ") { e.preventDefault(); play.click(); }
  });

  map.on("zoom", () => {
    const e = escaleAt(map.getZoom());
    if (Math.abs(e - state.escale) / state.escale > 0.04) { state.escale = e; render(); }
  });
  map.on("load", () => {
    document.getElementById("loading").remove(); setYear(state.t);
    if (state.sel != null) select(state.sel);     // a shared link opens on its parish
  });
}

function esc(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

main().catch(err => {
  document.getElementById("loading").textContent = "Could not load the map: " + err.message;
  console.error(err);
});
