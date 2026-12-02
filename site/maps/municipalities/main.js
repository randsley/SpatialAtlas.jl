// Municipalities, 2015-2024: the 308-municipality layer from PortugalINE.jl,
// mainland and islands, drawn with MapLibre GL (base map, and two inset maps
// for the Azores and Madeira) and deck.gl (the municipalities, the weights).
// The data are committed files (site/data), written by PortugalINE.write_webmap.
"use strict";

const FILES = {
  topo: "../../data/portugal_municipalities/portugal_municipalities.topo.json",
  values: "../../data/portugal_municipalities/portugal_municipalities.values.json",
  links: "../../data/portugal_municipalities/portugal_municipalities.links.json",
};
const PROVENANCE = "../../data/portugal_municipalities/portugal_municipalities_WEBMAP.md";

// Credits are a condition of reuse of both sources: shown on the map itself.
// The main map carries them for the insets too.
const CREDITS = [
  // The thirteen INE indicator codes are in the provenance, linked here.
  '<a href="https://www.ine.pt" target="_blank" rel="noopener">Statistics Portugal (INE)</a>, 13 indicators',
  'Informação geográfica cedida pela <a href="https://www.dgterritorio.gov.pt" target="_blank" rel="noopener">Direção-Geral do Território</a> (CAOP2024, CC-BY-4.0)',
  `<a href="${PROVENANCE}" target="_blank">provenance</a>`,
];

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// Levels: one hue, seven steps of lightness (ColorBrewer Blues), low dark and
// high light on the dark base map, as on every atlas map.
const LEVEL = ["#08519c", "#2171b5", "#4292c6", "#6baed6", "#9ecae1", "#c6dbef", "#eff3ff"].map(hex);
// The classes are tail-split percentiles of the year's values: the 10th, 25th,
// 50th, 75th, 90th and 97th. RSI per resident has a maximum 7-8 times its
// median, so equal-count classes would put a range of 34 to 121 in one class;
// these give the extremes their own: 10, 21, 46, 77, 77, 46 and 31 units.
const TAIL = [0.10, 0.25, 0.50, 0.75, 0.90, 0.97];
const BANDS = ["bottom 10%", "10–25%", "25–50%", "50–75%", "75–90%", "90–97%", "top 3%"];

// Change: percentile points of rank gained or lost since the first year. Two
// hues, blue for a fall and orange for a rise, each lighter as the change
// grows, with dark grey for little change. Checked in simulated protanopia,
// deuteranopia and tritanopia (Machado et al. 2009, full severity, CIELAB):
// every pair of classes at least 19 apart, a fall and the rise of the same
// size at least 52. Orange is the rise, so on this page the selection is a
// white outline, not an orange fill.
const CHANGE = ["#a8d1f0", "#4a92cf", "#1f5f9e", "#454b57", "#9a4a12", "#e07b24", "#fdc287"].map(hex);
const CHANGE_BREAKS = [-25, -10, -3, 3, 10, 25];
const CHANGE_LABELS = ["fell more than 25", "fell 10 to 25", "fell 3 to 10", "within 3",
                       "rose 3 to 10", "rose 10 to 25", "rose more than 25"];

const OUTLINE = [8, 10, 16, 170], NODATA_LINE = [150, 155, 165, 200];
const SELECT_LINE = [255, 255, 255, 255], SELECT_HALO = [0, 0, 0, 200];
const LINKS = [94, 200, 229, 170];
const NODATA_3D = [70, 74, 84, 150];   // in 3D no outline is drawn, so no data is a flat dim grey
// 3D: height is a second indicator's percentile rank within the year, as on
// the parish map (a height proportional to population would leave all but
// Lisbon and Porto flat). Metres for the top percentile at the opening view;
// heights shrink as you zoom in, by about half per level.
const MAX_HEIGHT = 30000;

// The islands, by the district part of the DICO code, and their inset views.
const REGIONS = {
  az: { name: "Azores", test: c => c[0] === "4", bounds: [[-31.3, 36.92], [-25.0, 39.75]] },
  md: { name: "Madeira", test: c => c[0] === "3", bounds: [[-17.3, 32.35], [-16.25, 33.15]] },
};
const regionOf = c => c[0] === "4" ? "Azores" : c[0] === "3" ? "Madeira" : "mainland";
const MAINLAND = [[-9.6, 36.9], [-6.1, 42.2]];
const BLANK = { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#11151d" } }] };

const fmt0 = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = x => (x > 0 ? "+" : x < 0 ? "−" : "±") + fmt0.format(Math.abs(x));

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
}
function classOf(x, breaks) {
  let c = 0;
  while (c < breaks.length && x > breaks[c]) c++;
  return c;
}
// The year's scale: sorted values, tail-split breaks, and each unit's
// percentile rank (mid-rank for ties, as a share of the units with data).
function scale(row) {
  const v = row.filter(x => x != null && isFinite(x)).sort((a, b) => a - b);
  const q = p => v[Math.floor(p * (v.length - 1))];
  const below = x => { let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < x) lo = m + 1; else hi = m; } return lo; };
  const upto = x => { let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] <= x) lo = m + 1; else hi = m; } return lo; };
  const pct = row.map(x => x == null || !isFinite(x) ? null : 100 * (below(x) + 0.5 * (upto(x) - below(x))) / v.length);
  return { sorted: v, breaks: TAIL.map(q), pct };
}
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  return { year: h.get("year"), colour: h.get("c"), mode: h.get("m"), sel: h.get("p"), links: h.get("l"),
           height: h.get("h"), d3: h.get("3d") };
}

async function main() {
  const [topo, vals, lk] = await Promise.all([getJSON(FILES.topo), getJSON(FILES.values), getJSON(FILES.links)]);
  const fc = topojson.feature(topo, topo.objects.units);
  const n = vals.units.length, T = vals.periods.length;
  const index = new Map(vals.units.map((u, i) => [u, i]));
  fc.features.forEach(f => { f.properties.i = index.get(f.id); });

  // Variables: rates per resident are derived from the published counts. The
  // RSI rate INE publishes is not used: its old and new series divide by
  // different populations (see the provenance).
  const col = name => vals.columns[name].values;
  const per = (a, b, k = 1) => a.map((row, t) => row.map((x, i) => x == null || !b[t][i] ? null : k * x / b[t][i]));
  const pop = col("pop");
  const pop1564 = col("pop15_24").map((row, t) => row.map((x, i) => x == null || col("pop25_64")[t][i] == null ? null : x + col("pop25_64")[t][i]));
  const BREAK = "Counts from two INE series, joined at 2023 (checked against the national totals; see the provenance). ";
  const POPNOTE = "From 2021 INE's population estimates use administrative records, so a rate can move at 2021 for that reason alone.";
  const VARS = {
    rsi: { label: "Minimum income (RSI) recipients per 1,000 residents", short: "RSI per 1,000", fmt: fmt1, unit: "",
      values: per(col("rsi_n"), pop, 1000), src: "0008251/0013417 ÷ 0008272/0012917", note: BREAK + POPNOTE },
    ub: { label: "Unemployment-benefit recipients per 1,000 aged 15–64", short: "Unemployment benefit per 1,000 aged 15–64", fmt: fmt1, unit: "",
      values: per(col("ub"), pop1564, 1000), src: "0010278/0013383 ÷ 0008272/0012917", note: BREAK + POPNOTE },
    income: { label: "Median gross declared income per taxpayer", short: "Median income per taxpayer", fmt: fmt0, unit: " €",
      values: col("income"), src: "0009934/0012749",
      note: "INE withholds the income figures of about ten small municipalities a year (no data: outline only)." },
    gini: { label: "Gini coefficient of declared income", short: "Gini", fmt: fmt1, unit: "%",
      values: col("gini"), src: "0009942/0012744",
      note: "Most municipalities lie between 35 and 43: the legend's strip shows how close the seven classes are." },
    p80p20: { label: "Income ratio P80/P20", short: "P80/P20", fmt: fmt2, unit: "",
      values: col("p80p20"), src: "0009947/0012716", note: "" },
    density: { label: "Residents per km²", short: "Residents per km²", fmt: fmt1, unit: "",
      values: per(pop, col("area_km2")), src: "0008272/0012917 ÷ 0011866", note: POPNOTE },
    pop: { label: "Resident population", short: "Population", fmt: fmt0, unit: "",
      values: pop, src: "0008272/0012917", note: POPNOTE },
  };
  for (const v of Object.values(VARS)) {
    v.year = v.values.map(scale);
    // Change in percentile rank since the first year, for units with both.
    v.change = v.year.map(s => s.pct.map((p, i) => p == null || v.year[0].pct[i] == null ? null : p - v.year[0].pct[i]));
  }

  // Neighbours of each municipality, from the queen links of the exact geometry.
  const nbrs = Array.from({ length: n }, () => []);
  for (const [i, j] of lk.links) { nbrs[i].push(j); nbrs[j].push(i); }

  const h0 = readHash();
  const state = {
    t: vals.periods.includes(h0.year) ? vals.periods.indexOf(h0.year) : T - 1,
    colour: VARS[h0.colour] ? h0.colour : "rsi",
    mode: h0.mode === "change" ? "change" : "level",
    sel: h0.sel && index.has(h0.sel) ? index.get(h0.sel) : null,
    links: h0.links === "1", playing: null,
    height: VARS[h0.height] ? h0.height : "pop",
    // 3D is for levels only: a change in rank can be negative.
    extrude: h0.d3 === "1" && h0.mode !== "change", escale: 1,
  };

  // Controls.
  const cs = document.getElementById("colour");
  for (const [k, v] of Object.entries(VARS)) cs.add(new Option(v.label, k));
  cs.value = state.colour;
  const hs = document.getElementById("height");
  for (const [k, v] of Object.entries(VARS)) hs.add(new Option(v.label, k));
  hs.value = state.height;
  const slider = document.getElementById("year");
  slider.max = T - 1; slider.value = state.t;

  const wide = () => window.innerWidth > 720;
  const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/dark",
    bounds: MAINLAND, fitBoundsOptions: { padding: pad() },
    attributionControl: { compact: true, customAttribution: CREDITS },
    maxPitch: 75,
  });
  function pad() {
    return wide() ? { top: 24, bottom: 120, left: 380, right: 340 } : { top: 170, bottom: 120, left: 16, right: 16 };
  }
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
  let zoom0 = null;    // the opening zoom, where heights are at full scale
  const escaleAt = z => Math.min(1, Math.pow(2, -0.85 * (z - zoom0)));

  // The insets: fixed views of the islands on a plain background (the base
  // map's ocean says nothing at this scale), clickable but not pannable.
  const insets = Object.entries(REGIONS).map(([id, r]) => {
    const m = new maplibregl.Map({
      container: "map-" + id, style: BLANK, bounds: r.bounds, fitBoundsOptions: { padding: 6 },
      attributionControl: false, dragPan: false, scrollZoom: false, boxZoom: false, dragRotate: false,
      keyboard: false, doubleClickZoom: false, touchZoomRotate: false, touchPitch: false,
    });
    m.on("resize", () => m.fitBounds(r.bounds, { padding: 6, animate: false }));
    const units = fc.features.filter(f => r.test(f.id));
    const has = new Set(units.map(f => f.properties.i));
    return { id, map: m, features: { type: "FeatureCollection", features: units }, has,
             links: lk.links.filter(([i, j]) => has.has(i) && has.has(j)) };
  });
  const views = [{ id: "main", map, features: fc, has: null, links: lk.links }, ...insets];
  for (const v of views) {
    v.overlay = new deck.MapboxOverlay({
      interleaved: false,
      getTooltip: ({ object }) => object && object.properties ? tooltip(object.properties.i) : null,
    });
    v.map.addControl(v.overlay);
  }
  window.atlas = { map, insets: insets.map(v => v.map), state };    // for inspection from the console

  const V = () => VARS[state.colour];
  const current = i => state.mode === "change" ? V().change[state.t][i] : V().values[state.t][i];
  function colourOf(i) {
    const x = current(i);
    if (x == null) return null;
    return state.mode === "change" ? CHANGE[classOf(x, CHANGE_BREAKS)] : LEVEL[classOf(x, V().year[state.t].breaks)];
  }
  const selSet = () => state.sel == null ? null : new Set([state.sel, ...nbrs[state.sel]]);
  function elevation(i) {
    const p = VARS[state.height].year[state.t].pct[i];
    return p == null ? 0 : (p / 100) * MAX_HEIGHT;
  }
  // A unit's rings, as paths: for the selection outline, at the top of its prism in 3D.
  function rings(f, z) {
    const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    return polys.flat().map(r => r.map(([x, y]) => [x, y, z]));
  }

  function layersFor(view, s) {
    // The insets stay flat: at their scale the islands would be spikes.
    const flat = view.has != null || !state.extrude;
    const top = i => flat ? 0 : elevation(i) * state.escale + 30;
    const fill = f => {
      const i = f.properties.i, c = colourOf(i);
      if (c == null) return flat ? [0, 0, 0, 0] : NODATA_3D;   // no data: outline only (flat)
      return [...c, s == null || s.has(i) ? 240 : 40];  // the rest fade, so the neighbourhood stands out
    };
    const layers = [
      // One layer id per mode: flipping `extruded` on one layer stops its
      // colours updating (see the parish map).
      new deck.GeoJsonLayer({
        id: flat ? "municipalities" : "municipalities-3d", data: view.features, pickable: true,
        stroked: flat, filled: true, extruded: !flat, wireframe: false, elevationScale: state.escale,
        getFillColor: fill,
        getElevation: f => flat ? 0 : elevation(f.properties.i),
        getLineColor: f => colourOf(f.properties.i) == null ? NODATA_LINE : OUTLINE,
        getLineWidth: f => colourOf(f.properties.i) == null ? 1.2 : 0.6, lineWidthUnits: "pixels",
        material: { ambient: 0.55, diffuse: 0.6, shininess: 24, specularColor: [40, 40, 40] },
        autoHighlight: s == null, highlightColor: [255, 255, 255, 70],
        transitions: { getFillColor: 450, getElevation: 650 },
        updateTriggers: { getFillColor: [state.colour, state.t, state.sel, state.mode, flat],
                          getElevation: [state.height, state.t, flat],
                          getLineColor: [state.colour, state.t, state.mode], getLineWidth: [state.colour, state.t, state.mode] },
        onClick: ({ object }) => select(object ? object.properties.i : null),
      }),
    ];
    // The weights: all links when asked for, a selected municipality's always.
    let edges = state.links ? view.links : state.sel == null ? [] : nbrs[state.sel].map(j => [state.sel, j]);
    if (view.has) edges = edges.filter(([i, j]) => view.has.has(i) && view.has.has(j));
    if (edges.length) {
      layers.push(new deck.LineLayer({
        id: "links", data: edges, pickable: false,
        getSourcePosition: e => [...lk.centroids[e[0]], top(e[0])],
        getTargetPosition: e => [...lk.centroids[e[1]], top(e[1])],
        getColor: state.sel == null ? LINKS : SELECT_LINE,
        getWidth: state.sel == null ? 1 : 2, widthUnits: "pixels",
        // On top of the prisms, which would otherwise hide links between lower ones.
        parameters: { depthCompare: "always" },
        updateTriggers: { getSourcePosition: [state.height, state.t, flat, state.escale],
                          getTargetPosition: [state.height, state.t, flat, state.escale] },
      }));
    }
    // The selection: a white outline over a dark halo, seen on any fill; in
    // 3D it runs round the top of the prism.
    if (state.sel != null && (!view.has || view.has.has(state.sel))) {
      const f = view.features.features.find(g => g.properties.i === state.sel);
      const paths = rings(f, top(state.sel));
      for (const [id, colour, w] of [["sel-halo", SELECT_HALO, 5], ["sel-line", SELECT_LINE, 2.2]]) {
        layers.push(new deck.PathLayer({
          id, data: paths, pickable: false, getPath: p => p,
          getColor: colour, getWidth: w, widthUnits: "pixels", jointRounded: true,
          parameters: { depthCompare: "always" },
        }));
      }
    }
    return layers;
  }

  // Zooming changes only the heights' scale, so it redraws the layers alone:
  // the legend, card and URL stay as they are.
  function draw() {
    const s = selSet();
    for (const v of views) v.overlay.setProps({ layers: layersFor(v, s) });
  }
  function render() { draw(); legend(); info(); writeHash(); }

  function tooltip(i) {
    const y = vals.periods[state.t], v = V();
    const x = v.values[state.t][i], p = v.year[state.t].pct[i], d = v.change[state.t][i];
    const body = x == null ? "no data" : `${v.fmt.format(x)}${v.unit} · percentile ${fmt0.format(p)}`
      + (state.mode === "change" && d != null ? ` (${signed(d)} since ${vals.periods[0]})` : "");
    const hrow = state.extrude && state.height !== state.colour && regionOf(vals.units[i]) === "mainland"
      ? `<div><span style="color:var(--muted)">${VARS[state.height].short}</span> ${val(state.height, i)} (height)</div>` : "";
    return { html: `<b>${esc(vals.names[i])}</b> <span class="mono" style="color:var(--faint)">${vals.units[i]} · ${y}</span>`
      + `<div><span style="color:var(--muted)">${v.short}</span> ${body}</div>` + hrow };
  }
  function val(k, i, t = state.t) {
    const x = VARS[k].values[t][i];
    return x == null ? "—" : VARS[k].fmt.format(x) + VARS[k].unit;
  }

  // The legend states values: a strip with each municipality's value as a
  // tick over the classes drawn to scale, then each class's range and count.
  function legend() {
    const v = V(), t = state.t, y = vals.periods[t];
    const change = state.mode === "change";
    document.getElementById("l-title").textContent = change
      ? `${v.short}: change in rank, ${vals.periods[0]}–${y}` : `${v.short}, ${y}`;
    const xs = (change ? v.change[t] : v.values[t]);
    const have = xs.filter(x => x != null);
    let lo, hi, breaks, pal;
    if (change) {
      const m = Math.max(30, ...have.map(Math.abs));
      lo = -m; hi = m; breaks = CHANGE_BREAKS; pal = CHANGE;
    } else {
      lo = v.year[t].sorted[0]; hi = v.year[t].sorted[v.year[t].sorted.length - 1];
      breaks = v.year[t].breaks; pal = LEVEL;
    }
    const W = 246, X = x => hi > lo ? 1 + (W - 2) * (x - lo) / (hi - lo) : W / 2;
    const edges = [lo, ...breaks.map(b => Math.min(hi, Math.max(lo, b))), hi];
    let svg = pal.map((c, k) => `<rect x="${X(edges[k])}" y="13" width="${Math.max(0, X(edges[k + 1]) - X(edges[k]))}" height="9" fill="rgb(${c})"/>`).join("");
    svg += have.map(x => `<line x1="${X(x).toFixed(1)}" x2="${X(x).toFixed(1)}" y1="1" y2="11" stroke="rgba(232,235,241,.45)" stroke-width="1"/>`).join("");
    const f = change ? signed : x => v.fmt.format(x);
    svg += `<text x="1" y="33">${f(lo)}</text><text x="${W - 1}" y="33" text-anchor="end">${f(hi)}</text>`;
    const strip = document.getElementById("l-strip");
    strip.innerHTML = svg;
    strip.setAttribute("aria-label", `${have.length} municipalities from ${f(lo)} to ${f(hi)}`);

    // Rows, highest class first; ranges are those of the members.
    const members = pal.map(() => []);
    xs.forEach(x => { if (x != null) members[classOf(x, breaks)].push(x); });
    const rows = pal.map((c, k) => {
      const m = members[k];
      const range = change ? CHANGE_LABELS[k] + (k === 3 ? " points" : "")
        : m.length ? `${f(Math.min(...m))} – ${f(Math.max(...m))}${v.unit}` : "—";
      const band = change ? "" : BANDS[k];
      return `<tr><td><span class="sw" style="background:rgb(${c})"></span></td><td>${range}</td><td class="band">${band}</td><td class="n">${m.length}</td></tr>`;
    }).reverse();
    const nd = n - have.length;
    if (nd) rows.push(`<tr><td><span class="sw nodata"></span></td><td>no data</td><td class="band"></td><td class="n">${nd}</td></tr>`);
    document.getElementById("l-classes").innerHTML = rows.join("");
    document.getElementById("l-note").textContent = change
      ? (t === 0 ? `Choose a later year: this is the base year.`
         : `Percentile points gained or lost since ${vals.periods[0]}, each year ranked over all ${n}. A rise is a higher rank, whatever the indicator: for RSI, relatively more recipients.`)
      : `Classes: the 10th, 25th, 50th, 75th, 90th and 97th percentiles of ${y}'s ${have.length} values. Ticks: each municipality.`
        + (state.extrude ? ` Height: percentile of ${VARS[state.height].short.toLowerCase()} within ${y}; the islands stay flat.` : "");
    document.getElementById("note").textContent = v.note;
  }

  function info() {
    const box = document.getElementById("info");
    if (state.sel == null) { box.classList.remove("on"); return; }
    const i = state.sel;
    document.getElementById("i-name").textContent = vals.names[i];
    document.getElementById("i-code").textContent =
      `DICO ${vals.units[i]} · ${regionOf(vals.units[i])} · ${nbrs[i].length ? nbrs[i].length + " neighbours" : "no neighbours (alone on its island)"}`;
    const pc = (k, t) => { const p = VARS[k].year[t].pct[i]; return p == null ? "" : ` <span class="p">p${fmt0.format(p)}</span>`; };
    const rows = Object.keys(VARS).map(k => `<tr><td>${VARS[k].short}</td><td>${val(k, i)}${pc(k, state.t)}</td></tr>`);
    document.getElementById("i-table").innerHTML = rows.join("")
      + `<tr><td colspan="2" class="sub">${V().short}, by year (percentile)</td></tr>`
      + vals.periods.map((p, t) => `<tr${t === state.t ? ' class="now"' : ""}><td>${p}</td><td>${val(state.colour, i, t)}${pc(state.colour, t)}</td></tr>`).join("");
    box.classList.add("on");
  }

  // Fly to a selected mainland municipality; island ones are in their inset.
  function select(i, fly = true) {
    state.sel = i; render();
    if (i != null && fly && regionOf(vals.units[i]) === "mainland" && map.getZoom() < 7.5)
      map.flyTo({ center: lk.centroids[i], zoom: 8, duration: 1400 });
  }
  function setYear(t) {
    state.t = t; slider.value = t;
    document.getElementById("yearlabel").textContent = vals.periods[t];
    render();
  }
  function writeHash() {
    const h = new URLSearchParams({ year: vals.periods[state.t], c: state.colour });
    if (state.mode === "change") h.set("m", "change");
    if (state.links) h.set("l", "1");
    if (state.extrude) { h.set("3d", "1"); h.set("h", state.height); }
    if (state.sel != null) h.set("p", vals.units[state.sel]);
    history.replaceState(null, "", "#" + h.toString());
  }

  cs.onchange = () => { state.colour = cs.value; render(); };
  hs.onchange = () => { state.height = hs.value; render(); };
  const t3d = document.getElementById("t3d"), hf = document.getElementById("hfield");
  const show3d = () => {
    t3d.setAttribute("aria-pressed", state.extrude);
    t3d.disabled = state.mode === "change";
    t3d.title = state.mode === "change" ? "3D shows levels only: a change in rank can be negative"
      : "Raise each mainland municipality by a second indicator";
    hf.hidden = !state.extrude;
  };
  const set3d = on => {
    state.extrude = on; show3d();
    map.easeTo({ pitch: on ? 50 : 0, bearing: on ? -12 : 0, duration: 800 });
  };
  t3d.onclick = () => { set3d(!state.extrude); render(); };
  slider.oninput = () => setYear(+slider.value);
  document.getElementById("close").onclick = () => select(null);
  const tm = document.getElementById("tmode"), tl = document.getElementById("tlinks");
  const showMode = () => {
    tm.setAttribute("aria-pressed", state.mode === "change");
    tm.textContent = state.mode === "change" ? `Change since ${vals.periods[0]}` : "Level in the year";
  };
  tm.onclick = () => {
    state.mode = state.mode === "change" ? "level" : "change"; showMode();
    if (state.mode === "change" && state.extrude) set3d(false); else show3d();
    render();
  };
  showMode(); show3d();
  tl.setAttribute("aria-pressed", state.links);
  tl.onclick = () => { state.links = !state.links; tl.setAttribute("aria-pressed", state.links); render(); };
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
    if (zoom0 == null) return;
    const e = escaleAt(map.getZoom());
    if (Math.abs(e - state.escale) / state.escale > 0.04) { state.escale = e; if (state.extrude) draw(); }
  });
  map.on("load", () => {
    zoom0 = map.getZoom();
    if (state.extrude) map.jumpTo({ pitch: 50, bearing: -12 });
    document.getElementById("loading").remove(); setYear(state.t);
    if (state.sel != null) select(state.sel);     // a shared link opens on its municipality
  });
}

function esc(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

main().catch(err => {
  document.getElementById("loading").textContent = "Could not load the map: " + err.message;
  console.error(err);
});
