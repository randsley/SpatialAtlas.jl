"""
    SpatialAtlas

Interactive maps of the data that PortugalINE.jl (and, later, pyptine and
dataeuropa) publish, and of SpatialEconometrics.jl's results. The maps are a
static site in `site/`, drawn in the browser with MapLibre GL and deck.gl.

The data arrives one way, as files: each data repository writes a *layer*
(`<name>.topo.json`, `<name>.values.json`, `<name>.links.json` and
`<name>_WEBMAP.md`, see `PortugalINE.write_webmap`), and it is committed under
`site/data/<name>/`. Nothing here depends on those packages.

This package checks that a committed layer is whole and consistent before a
page draws it: the units of the geometry, the values and the links agree, the
values have the shape they claim, the links are within range, and both credits
are present. A map that silently colours the wrong parish is worse than no map.
"""
module SpatialAtlas

using JSON3

export check_layer, check_site, layers

"""
    layers(site = joinpath(pkgdir, "site")) -> Vector{String}

The names of the layers committed under `site/data`, one per directory.
"""
layers(site::AbstractString = _site()) =
    sort([d for d in readdir(joinpath(site, "data")) if isdir(joinpath(site, "data", d))])

_site() = normpath(joinpath(@__DIR__, "..", "site"))

_fail(name, msg) = throw(ArgumentError("layer $(repr(name)): $msg"))

"""
    check_layer(dir, name) -> NamedTuple

Check the layer `name` in directory `dir` and return a summary
`(units, periods, columns, links, level)`. Throws `ArgumentError` naming the
first problem found:

- a file is missing;
- the TopoJSON's `units` object does not list the same codes, in the same
  order, as the values file (pages index one by the other);
- a column's values are not `periods x units`, or hold something other than
  numbers and `null`;
- a link is not a pair `0 <= i < j < units`, or is repeated; the centroids
  are not one per unit, or not longitude and latitude;
- the provenance file lacks INE's or DGT's credit, which are conditions of
  reuse and must be shown on the map.
"""
function check_layer(dir::AbstractString, name::AbstractString)
    f(ext) = joinpath(dir, name * ext)
    for ext in (".topo.json", ".values.json", ".links.json", "_WEBMAP.md")
        isfile(f(ext)) || _fail(name, "no file $(name * ext) in $dir")
    end
    topo = JSON3.read(read(f(".topo.json"), String))
    vals = JSON3.read(read(f(".values.json"), String))
    lk = JSON3.read(read(f(".links.json"), String))

    get(topo, :type, nothing) == "Topology" || _fail(name, "the geometry is not TopoJSON")
    haskey(topo.objects, :units) || _fail(name, "the TopoJSON has no `units` object")
    ids = [String(g.id) for g in topo.objects.units.geometries]
    units = String.(vals.units)
    length(units) == length(unique(units)) || _fail(name, "a unit code is repeated in the values")
    ids == units || _fail(name, string(
        "the geometry and the values list different units or a different order: ",
        length(ids), " vs ", length(units), " units, first difference at ",
        something(findfirst(i -> i > length(ids) || i > length(units) || ids[i] != units[i],
                             1:max(length(ids), length(units))), 0)))
    length(vals.names) == length(units) || _fail(name, "the names are not one per unit")

    n = length(units); T = length(vals.periods)
    order = String.(vals.order)
    Set(order) == Set(String.(collect(keys(vals.columns)))) ||
        _fail(name, "`order` and the columns disagree")
    for c in order
        v = vals.columns[Symbol(c)].values
        length(v) == T || _fail(name, "column $c has $(length(v)) periods, not $T")
        for (t, row) in enumerate(v)
            length(row) == n || _fail(name, "column $c, period $t has $(length(row)) values, not $n")
            all(x -> x === nothing || x isa Real, row) ||
                _fail(name, "column $c, period $t holds something other than numbers and null")
        end
        haskey(vals.columns[Symbol(c)], :indicator) ||
            _fail(name, "column $c does not say which indicator it is")
    end

    lk.units == n || _fail(name, "the links file is for $(lk.units) units, not $n")
    length(lk.centroids) == n || _fail(name, "the centroids are not one per unit")
    all(c -> -180 <= c[1] <= 180 && -90 <= c[2] <= 90, lk.centroids) ||
        _fail(name, "a centroid is not longitude and latitude")
    seen = Set{Tuple{Int, Int}}()
    for e in lk.links
        (length(e) == 2 && 0 <= e[1] < e[2] < n) ||
            _fail(name, "link $(collect(e)) is not a pair 0 <= i < j < $n")
        (e[1], e[2]) in seen && _fail(name, "link $(collect(e)) is repeated")
        push!(seen, (e[1], e[2]))
    end

    md = read(f("_WEBMAP.md"), String)
    _check_credits(name, md)

    return (units = n, periods = T, columns = order, links = length(lk.links),
            level = String(vals.level))
end

# Each layer's sources set the credits its provenance must carry. A layer
# whose sources are not one of these is refused: add its credits here first.
const CREDITS = [
    "Portugal (INE, CAOP)" => [
        ("Statistics Portugal", "INE") => "does not cite INE",
        ("Direção-Geral do Território",) => "lacks DGT's CC-BY credit for CAOP"],
    "Europe (Eurostat, OpenStreetMap)" => [
        ("Eurostat",) => "does not cite Eurostat",
        ("© OpenStreetMap contributors",) => "lacks the OpenStreetMap credit",
        ("Open Database License",) => "does not offer the OSM-derived geometry under the ODbL"],
]

function _check_credits(name, md)
    # The layer's source is whichever set it names first: INE or Eurostat.
    portugal = occursin("Statistics Portugal", md) || occursin("CAOP", md)
    europe = occursin("Eurostat", md) && occursin("OpenStreetMap", md)
    (portugal || europe) || _fail(name, "the provenance file names no known source: " *
        join(first.(CREDITS), " or ") * ". Add the layer's credits to `CREDITS` first.")
    set = portugal ? CREDITS[1] : CREDITS[2]
    for (words, why) in last(set)
        any(w -> occursin(w, md), words) || _fail(name, "the provenance file " * why)
    end
end

"""
    check_site(site = joinpath(pkgdir, "site")) -> Dict{String, NamedTuple}

Run [`check_layer`](@ref) on every committed layer.
"""
check_site(site::AbstractString = _site()) =
    Dict(l => check_layer(joinpath(site, "data", l), l) for l in layers(site))

end # module
