// Europe's regions on a globe: the 258 NUTS 2 regions of the europe_nuts2
// layer (written by SpatialEconometrics.jl's build_europe_layer.jl through
// PortugalINE.write_layer), on MapLibre's globe.
//
// The regions are MapLibre's own layers (fill, line, fill-extrusion), which
// MapLibre draws on the globe natively, as it draws the base map. The weights
// network is a deck.gl LineLayer: deck.gl's MapboxOverlay reads MapLibre's
// globe projection and draws in a GlobeView. Its view culls back faces by
// default, which hides flat primitives on the near side of a MapLibre globe
// (deck.gl issue 10519), so the layer turns culling off. Then links on the far
// side would show through the globe, so links with an end behind it are left
// out, by MapLibre's own occlusion test (the one that hides its markers).
"use strict";

const FILES = {
  topo: "../../data/europe_nuts2/europe_nuts2.topo.json",
  values: "../../data/europe_nuts2/europe_nuts2.values.json",
  links: "../../data/europe_nuts2/europe_nuts2.links.json",
};
const PROVENANCE = "../../data/europe_nuts2/europe_nuts2_WEBMAP.md";

// Both credits are conditions of reuse: shown on the map itself. The
// boundaries are derived from OpenStreetMap and offered under the ODbL.
const CREDITS = [
  '<a href="https://ec.europa.eu/eurostat" target="_blank" rel="noopener">Eurostat</a>, regional statistics',
  'Boundaries © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL',
  `<a href="${PROVENANCE}" target="_blank">provenance</a>`,
];

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgb = c => `rgb(${c.join(",")})`;

// Levels and change: the municipalities map's design (see its main.js for the
// colour-blindness check of the change scale).
const LEVEL = ["#08519c", "#2171b5", "#4292c6", "#6baed6", "#9ecae1", "#c6dbef", "#eff3ff"].map(hex);
const TAIL = [0.10, 0.25, 0.50, 0.75, 0.90, 0.97];
const BANDS = ["bottom 10%", "10–25%", "25–50%", "50–75%", "75–90%", "90–97%", "top 3%"];
const CHANGE = ["#a8d1f0", "#4a92cf", "#1f5f9e", "#454b57", "#9a4a12", "#e07b24", "#fdc287"].map(hex);
const CHANGE_BREAKS = [-25, -10, -3, 3, 10, 25];
const CHANGE_LABELS = ["fell more than 25", "fell 10 to 25", "fell 3 to 10", "within 3",
                       "rose 3 to 10", "rose 10 to 25", "rose more than 25"];
const NODATA = "rgb(70, 74, 84)";
const LINKS = [255, 204, 102, 150];          // the weights network: amber, over the blues
const SELECT_LINE = [255, 255, 255, 235];
// 3D: height is a second indicator's percentile within the year. Metres for
// the top percentile: Europe is about 4,000 km across.
const MAX_HEIGHT = 300000;

// Places to go: the outermost regions are thousands of kilometres away.
const VIEWS = {
  europe: { label: "Europe", center: [12, 51], zoom: 2.6 },
  atlantic: { label: "Azores, Madeira, Canarias", center: [-21, 34], zoom: 4.2 },
  caribbean: { label: "Guadeloupe, Martinique, Guyane", center: [-58, 10], zoom: 4.3 },
  indian: { label: "Mayotte, La Réunion", center: [50, -17], zoom: 4.6 },
  arctic: { label: "Svalbard og Jan Mayen", center: [8, 76], zoom: 3.4 },
};

const fmt0 = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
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
  if (!v.length) return { sorted: v, breaks: [], pct: row.map(() => null) };
  const q = p => v[Math.floor(p * (v.length - 1))];
  const below = x => { let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] < x) lo = m + 1; else hi = m; } return lo; };
  const upto = x => { let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m] <= x) lo = m + 1; else hi = m; } return lo; };
  const pct = row.map(x => x == null || !isFinite(x) ? null : 100 * (below(x) + 0.5 * (upto(x) - below(x))) / v.length);
  return { sorted: v, breaks: TAIL.map(q), pct };
}
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  return { year: h.get("year"), colour: h.get("c"), mode: h.get("m"), sel: h.get("p"),
           height: h.get("h"), d3: h.get("3d"), links: h.get("l") };
}

async function main() {
  const [topo, vals, lk] = await Promise.all([getJSON(FILES.topo), getJSON(FILES.values), getJSON(FILES.links)]);
  const fc = topojson.feature(topo, topo.objects.units);
  const n = vals.units.length, T = vals.periods.length;
  const index = new Map(vals.units.map((u, i) => [u, i]));
  fc.features.forEach(f => { f.properties.i = index.get(f.id); });

  const col = name => vals.columns[name].values;
  const ratio = (a, b, k) => a.map((row, t) => row.map((x, i) => x == null || !b[t][i] ? null : k * x / b[t][i]));
  const VARS = {
    pps: { label: "GDP per inhabitant, in PPS", short: "GDP per head (PPS)", fmt: fmt0, unit: "",
      values: col("gdp_pps_per_head"),
      note: "Purchasing power standards: euros adjusted for price levels, so regions compare across countries." },
    eur: { label: "GDP per inhabitant, in euros", short: "GDP per head (€)", fmt: fmt0, unit: " €",
      values: ratio(col("gdp_mio_eur"), col("population_ths"), 1000),
      note: "GDP at current prices over the average population (Eurostat's GDP and population tables)." },
    growth: { label: "Real GDP, index 2020 = 100", short: "Real GDP (2020 = 100)", fmt: fmt1, unit: "",
      values: col("real_gdp_index"), note: "Volume index: growth since or up to 2020, whatever the level." },
    unemp: { label: "Unemployment rate, 15–74", short: "Unemployment", fmt: fmt1, unit: "%",
      values: col("unemployment_rate"), note: "Labour force survey. Early years cover fewer regions (about 200 of 258 in 1999), so changes are measured from the first year with nine regions in ten." },
    gfcf: { label: "Investment (GFCF) as a share of GDP", short: "Investment share", fmt: fmt1, unit: "%",
      values: ratio(col("gfcf_mio_eur"), col("gdp_mio_eur"), 100),
      note: "Gross fixed capital formation over GDP, both at current prices." },
    pop: { label: "Population", short: "Population", fmt: fmt0, unit: " thousand",
      values: col("population_ths"), note: "" },
  };
  for (const v of Object.values(VARS)) {
    v.year = v.values.map(scale);
    // Change is measured from the first year with values for nine regions in
    // ten: before it, rankings would be over a different set of regions.
    v.base = v.values.findIndex(row => row.filter(x => x != null).length >= 0.9 * n);
    v.change = v.year.map((s, t) => t < v.base ? s.pct.map(() => null)
      : s.pct.map((p, i) => p == null || v.year[v.base].pct[i] == null ? null : p - v.year[v.base].pct[i]));
  }

  const nbrs = Array.from({ length: n }, () => []);
  for (const [i, j] of lk.links) { nbrs[i].push(j); nbrs[j].push(i); }
  const country = i => vals.units[i].slice(0, 2);

  const h0 = readHash();
  const lastFull = t0 => { let t = T - 1; while (t > 0 && VARS[t0].year[t].sorted.length < 0.9 * n) t--; return t; };
  const state = {
    colour: VARS[h0.colour] ? h0.colour : "pps",
    mode: h0.mode === "change" ? "change" : "level",
    sel: h0.sel && index.has(h0.sel) ? index.get(h0.sel) : null,
    playing: null,
    height: VARS[h0.height] ? h0.height : "pop",
    extrude: h0.d3 === "1" && h0.mode !== "change",
    links: h0.links === "1",
  };
  state.t = vals.periods.includes(h0.year) ? vals.periods.indexOf(h0.year) : lastFull(state.colour);

  const cs = document.getElementById("colour");
  for (const [k, v] of Object.entries(VARS)) cs.add(new Option(v.label, k));
  cs.value = state.colour;
  const hs = document.getElementById("height");
  for (const [k, v] of Object.entries(VARS)) hs.add(new Option(v.label, k));
  hs.value = state.height;
  const vs = document.getElementById("view");
  for (const [k, v] of Object.entries(VIEWS)) vs.add(new Option(v.label, k));
  const slider = document.getElementById("year");
  slider.max = T - 1; slider.value = state.t;

  const map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/dark",
    center: VIEWS.europe.center, zoom: VIEWS.europe.zoom,
    attributionControl: { compact: true, customAttribution: CREDITS },
    maxPitch: 70,
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
  map.on("style.load", () => map.setProjection({ type: "globe" }));
  const overlay = new deck.MapboxOverlay({ interleaved: false, layers: [] });
  map.addControl(overlay);
  window.atlas = { map, state, overlay };    // for inspection from the console

  const V = () => VARS[state.colour];
  const current = i => state.mode === "change" ? V().change[state.t][i] : V().values[state.t][i];
  function colourOf(i) {
    const x = current(i);
    if (x == null) return null;
    return state.mode === "change" ? CHANGE[classOf(x, CHANGE_BREAKS)] : LEVEL[classOf(x, V().year[state.t].breaks)];
  }

  // Each region's colour, fade and height are feature state: changing the
  // year or the indicator sets 258 states, the geometry stays put.
  function paint() {
    const s = state.sel == null ? null : new Set([state.sel, ...nbrs[state.sel]]);
    const hp = VARS[state.height].year[state.t].pct;
    for (let i = 0; i < n; i++) {
      const c = colourOf(i);
      map.setFeatureState({ source: "regions", id: i }, {
        c: c ? rgb(c) : NODATA, nd: !c,
        o: s == null || s.has(i) ? 0.94 : 0.28,
        h: hp[i] == null ? 0 : (hp[i] / 100) * MAX_HEIGHT,
      });
    }
    const id = state.sel == null ? -1 : state.sel;
    for (const l of ["sel-halo", "sel-line"]) map.setFilter(l, ["==", ["get", "i"], id]);
    // In 3D the flat layer stays, unseen: MapLibre (5.24) cannot query a
    // fill-extrusion on the globe, so hover and click use the footprints.
    map.setPaintProperty("fill", "fill-opacity", state.extrude ? 0
      : ["coalesce", ["feature-state", "o"], 0.94]);
    map.setLayoutProperty("ext", "visibility", state.extrude ? "visible" : "none");
    links();
  }
  // The weights: all 561 links when asked for, a selected region's always. In
  // 3D the ends sit on the prisms' tops. The outermost regions have none.
  // Which centroids are on the visible side of the globe. `isLocationOccluded`
  // is MapLibre's internal test (5.24); without it every link is drawn.
  const seen = new Uint8Array(n).fill(1);
  let seenKey = "";
  function look() {
    const t = map.transform;
    if (typeof t.isLocationOccluded !== "function") return false;
    for (let i = 0; i < n; i++) seen[i] = t.isLocationOccluded(new maplibregl.LngLat(...lk.centroids[i])) ? 0 : 1;
    const key = seen.join("");
    if (key === seenKey) return false;
    seenKey = key;
    return true;
  }
  function links() {
    look();
    const edges = (state.links ? lk.links : state.sel == null ? [] : nbrs[state.sel].map(j => [state.sel, j]))
      .filter(([i, j]) => seen[i] && seen[j]);
    const hp = VARS[state.height].year[state.t].pct;
    const z = i => !state.extrude || hp[i] == null ? 0 : (hp[i] / 100) * MAX_HEIGHT + 2000;
    overlay.setProps({ layers: edges.length ? [new deck.LineLayer({
      id: "links", data: edges, pickable: false,
      getSourcePosition: e => [...lk.centroids[e[0]], z(e[0])],
      getTargetPosition: e => [...lk.centroids[e[1]], z(e[1])],
      // The selected region's links stand out from the rest of the network.
      getColor: e => e[0] === state.sel || e[1] === state.sel ? SELECT_LINE : LINKS,
      getWidth: e => e[0] === state.sel || e[1] === state.sel ? 2.2 : 1.2, widthUnits: "pixels",
      parameters: { cullMode: "none" },        // see the note at the top
      updateTriggers: { getColor: state.sel, getWidth: state.sel,
                        getSourcePosition: [state.extrude, state.height, state.t],
                        getTargetPosition: [state.extrude, state.height, state.t] },
    })] : [] });
  }
  function render() { paint(); legend(); info(); writeHash(); }

  function addLayers() {
    // Under the base map's labels, so place names stay readable.
    const labels = map.getStyle().layers.find(l => l.type === "symbol");
    const before = labels ? labels.id : undefined;
    map.addSource("regions", { type: "geojson", data: fc, promoteId: "i" });
    map.addLayer({ id: "fill", type: "fill", source: "regions", paint: {
      "fill-color": ["coalesce", ["feature-state", "c"], NODATA],
      "fill-opacity": ["coalesce", ["feature-state", "o"], 0.94],
    } }, before);
    map.addLayer({ id: "ext", type: "fill-extrusion", source: "regions", layout: { visibility: "none" }, paint: {
      "fill-extrusion-color": ["coalesce", ["feature-state", "c"], NODATA],
      "fill-extrusion-height": ["coalesce", ["feature-state", "h"], 0],
      "fill-extrusion-opacity": 0.92,
    } }, before);
    map.addLayer({ id: "borders", type: "line", source: "regions", paint: {
      "line-color": ["case", ["boolean", ["feature-state", "nd"], false], "rgba(150,155,165,.8)", "rgba(8,10,16,.7)"],
      "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.3, 6, 0.9],
    } }, before);
    map.addLayer({ id: "sel-halo", type: "line", source: "regions", filter: ["==", ["get", "i"], -1],
      paint: { "line-color": "rgba(0,0,0,.8)", "line-width": 5 } }, before);
    map.addLayer({ id: "sel-line", type: "line", source: "regions", filter: ["==", ["get", "i"], -1],
      paint: { "line-color": "#ffffff", "line-width": 2.2 } }, before);
  }

  const tip = document.getElementById("tip");
  function hover(e) {
    const f = map.queryRenderedFeatures(e.point, { layers: ["fill"] })[0];
    map.getCanvas().style.cursor = f ? "pointer" : "";
    if (!f) { tip.hidden = true; return; }
    tip.innerHTML = tooltip(f.properties.i);
    tip.hidden = false;
    tip.style.left = (e.point.x + 14) + "px"; tip.style.top = (e.point.y + 14) + "px";
  }
  function tooltip(i) {
    const y = vals.periods[state.t], v = V();
    const x = v.values[state.t][i], p = v.year[state.t].pct[i], d = v.change[state.t][i];
    const body = x == null ? "no data" : `${v.fmt.format(x)}${v.unit} · percentile ${fmt0.format(p)}`
      + (state.mode === "change" && d != null ? ` (${signed(d)} since ${vals.periods[v.base]})` : "");
    const hrow = state.extrude && state.height !== state.colour
      ? `<div><span style="color:var(--muted)">${VARS[state.height].short}</span> ${val(state.height, i)} (height)</div>` : "";
    return `<b>${esc(vals.names[i])}</b> <span class="mono" style="color:var(--faint)">${vals.units[i]} · ${y}</span>`
      + `<div><span style="color:var(--muted)">${v.short}</span> ${body}</div>` + hrow;
  }
  function val(k, i, t = state.t) {
    const x = VARS[k].values[t][i];
    return x == null ? "—" : VARS[k].fmt.format(x) + VARS[k].unit;
  }

  // The legend states values: a tick per region over the classes drawn to
  // scale, then each class's range and count.
  function legend() {
    const v = V(), t = state.t, y = vals.periods[t];
    const change = state.mode === "change";
    document.getElementById("l-title").textContent = change
      ? `${v.short}: change in rank, ${vals.periods[v.base]}–${y}` : `${v.short}, ${y}`;
    const xs = change ? v.change[t] : v.values[t];
    const have = xs.filter(x => x != null);
    const strip = document.getElementById("l-strip"), rowsEl = document.getElementById("l-classes");
    const note = document.getElementById("l-note");
    document.getElementById("note").textContent = v.note;
    if (!have.length) {
      strip.innerHTML = ""; rowsEl.innerHTML = "";
      note.textContent = change && t <= v.base
        ? `Choose a year after ${vals.periods[v.base]}: changes are measured from it.`
        : `No values for ${y}.`;
      return;
    }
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
    let svg = pal.map((c, k) => `<rect x="${X(edges[k])}" y="13" width="${Math.max(0, X(edges[k + 1]) - X(edges[k]))}" height="9" fill="${rgb(c)}"/>`).join("");
    svg += have.map(x => `<line x1="${X(x).toFixed(1)}" x2="${X(x).toFixed(1)}" y1="1" y2="11" stroke="rgba(232,235,241,.45)" stroke-width="1"/>`).join("");
    const f = change ? signed : x => v.fmt.format(x);
    svg += `<text x="1" y="33">${f(lo)}</text><text x="${W - 1}" y="33" text-anchor="end">${f(hi)}</text>`;
    strip.innerHTML = svg;
    strip.setAttribute("aria-label", `${have.length} regions from ${f(lo)} to ${f(hi)}`);
    const members = pal.map(() => []);
    xs.forEach(x => { if (x != null) members[classOf(x, breaks)].push(x); });
    const rows = pal.map((c, k) => {
      const m = members[k];
      const range = change ? CHANGE_LABELS[k] + (k === 3 ? " points" : "")
        : m.length ? `${f(Math.min(...m))} – ${f(Math.max(...m))}${v.unit}` : "—";
      return `<tr><td><span class="sw" style="background:${rgb(c)}"></span></td><td>${range}</td><td class="band">${change ? "" : BANDS[k]}</td><td class="n">${m.length}</td></tr>`;
    }).reverse();
    const nd = n - have.length;
    if (nd) rows.push(`<tr><td><span class="sw" style="background:${NODATA}"></span></td><td>no data</td><td class="band"></td><td class="n">${nd}</td></tr>`);
    rowsEl.innerHTML = rows.join("");
    note.textContent = change
      ? `Percentile points gained or lost since ${vals.periods[v.base]}, each year ranked over the regions with data. A rise is a higher rank, whatever the indicator.`
      : `Classes: the 10th, 25th, 50th, 75th, 90th and 97th percentiles of ${y}'s ${have.length} values. Ticks: each region.`
        + (state.extrude ? ` Height: percentile of ${VARS[state.height].short.toLowerCase()} within ${y}.` : "");
  }

  function info() {
    const box = document.getElementById("info");
    if (state.sel == null) { box.classList.remove("on"); return; }
    const i = state.sel;
    document.getElementById("i-name").textContent = vals.names[i];
    const nb = nbrs[i].map(j => vals.units[j]).sort();
    document.getElementById("i-code").textContent = `${vals.units[i]} · ` + (nb.length
      ? `${nb.length} neighbour${nb.length > 1 ? "s" : ""}: ${nb.join(", ")}`
      : "no land neighbour in the weights");
    const pc = (k, t) => { const p = VARS[k].year[t].pct[i]; return p == null ? "" : ` <span class="p">p${fmt0.format(p)}</span>`; };
    const rows = Object.keys(VARS).map(k => `<tr><td>${VARS[k].short}</td><td>${val(k, i)}${pc(k, state.t)}</td></tr>`);
    document.getElementById("i-table").innerHTML = rows.join("")
      + `<tr><td colspan="2" class="sub">${V().short}, by year (percentile)</td></tr>`
      + vals.periods.map((p, t) => [p, t]).filter(([, t]) => VARS[state.colour].values[t][i] != null)
          .map(([p, t]) => `<tr${t === state.t ? ' class="now"' : ""}><td>${p}</td><td>${val(state.colour, i, t)}${pc(state.colour, t)}</td></tr>`).join("");
    box.classList.add("on");
  }

  function select(i, fly = true) {
    state.sel = i; render();
    if (i != null && fly) map.flyTo({ center: lk.centroids[i], zoom: Math.max(map.getZoom(), 4.5), duration: 1400 });
  }
  function setYear(t) {
    state.t = t; slider.value = t;
    document.getElementById("yearlabel").textContent = vals.periods[t];
    render();
  }
  function writeHash() {
    const h = new URLSearchParams({ year: vals.periods[state.t], c: state.colour });
    if (state.mode === "change") h.set("m", "change");
    if (state.extrude) { h.set("3d", "1"); h.set("h", state.height); }
    if (state.links) h.set("l", "1");
    if (state.sel != null) h.set("p", vals.units[state.sel]);
    history.replaceState(null, "", "#" + h.toString());
  }

  cs.onchange = () => { state.colour = cs.value; render(); };
  hs.onchange = () => { state.height = hs.value; render(); };
  vs.onchange = () => { const v = VIEWS[vs.value]; map.flyTo({ center: v.center, zoom: v.zoom, pitch: map.getPitch(), duration: 2200 }); };
  const t3d = document.getElementById("t3d"), hf = document.getElementById("hfield");
  const show3d = () => {
    t3d.setAttribute("aria-pressed", state.extrude);
    t3d.disabled = state.mode === "change";
    t3d.title = state.mode === "change" ? "3D shows levels only: a change in rank can be negative"
      : "Raise each region by a second indicator";
    hf.hidden = !state.extrude;
  };
  const set3d = on => {
    state.extrude = on; show3d();
    map.easeTo({ pitch: on ? 45 : 0, duration: 800 });
  };
  t3d.onclick = () => { set3d(!state.extrude); render(); };
  slider.oninput = () => setYear(+slider.value);
  document.getElementById("close").onclick = () => select(null, false);
  const tm = document.getElementById("tmode");
  const showMode = () => {
    tm.setAttribute("aria-pressed", state.mode === "change");
    tm.textContent = state.mode === "change" ? "Change in rank" : "Level in the year";
    tm.title = "Colour by the level in the year shown, or by the change in percentile rank since the indicator's first full year";
  };
  tm.onclick = () => {
    state.mode = state.mode === "change" ? "level" : "change"; showMode();
    if (state.mode === "change" && state.extrude) set3d(false); else show3d();
    render();
  };
  const tl = document.getElementById("tlinks");
  const showLinks = () => {
    tl.setAttribute("aria-pressed", state.links);
    tl.title = "Show the queen-contiguity links of the weights matrix";
  };
  tl.onclick = () => { state.links = !state.links; showLinks(); render(); };
  showMode(); show3d(); showLinks();
  const play = document.getElementById("play");
  play.onclick = () => {
    if (state.playing) { clearInterval(state.playing); state.playing = null; play.textContent = "▶"; play.setAttribute("aria-label", "Play"); return; }
    play.textContent = "❚❚"; play.setAttribute("aria-label", "Pause");
    state.playing = setInterval(() => setYear((state.t + 1) % T), 1100);
  };
  document.addEventListener("keydown", e => {
    if (e.target.tagName === "SELECT") return;
    if (e.key === "ArrowRight") setYear(Math.min(T - 1, state.t + 1));
    else if (e.key === "ArrowLeft") setYear(Math.max(0, state.t - 1));
    else if (e.key === "Escape") select(null, false);
    else if (e.key === " ") { e.preventDefault(); play.click(); }
  });

  map.on("load", () => {
    addLayers();
    if (state.extrude) map.jumpTo({ pitch: 45 });
    map.on("mousemove", hover);
    map.on("move", () => { if (look()) links(); });   // turning the globe hides or shows links
    map.on("mouseout", () => { tip.hidden = true; });
    map.on("click", e => {
      const f = map.queryRenderedFeatures(e.point, { layers: ["fill"] })[0];
      select(f ? f.properties.i : null, false);
    });
    document.getElementById("loading").remove(); setYear(state.t);
    if (state.sel != null) select(state.sel);     // a shared link opens on its region
  });
}

function esc(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

main().catch(err => {
  document.getElementById("loading").textContent = "Could not load the map: " + err.message;
  console.error(err);
});
