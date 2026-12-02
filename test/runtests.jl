using SpatialAtlas, Test, JSON3

const SITE = normpath(joinpath(@__DIR__, "..", "site"))

@testset "SpatialAtlas" begin

@testset "the committed layers are whole" begin
    r = check_site()
    @test "portugal_parishes_panel" in keys(r)
    p = r["portugal_parishes_panel"]
    # The 2,882 mainland parishes over 2018-2023, with the queen links of the
    # exact geometry (PortugalINE.jl, CAOP2024).
    @test p.units == 2882 && p.periods == 6 && p.links == 8409
    @test p.columns == ["income", "births", "area_km2"] && p.level == "parish"
    # All 308 municipalities over 2015-2024, mainland and islands: 739 mainland
    # and 32 island links (PortugalINE.jl, four CAOP2024 files).
    m = r["portugal_municipalities"]
    @test m.units == 308 && m.periods == 10 && m.links == 771 && m.level == "municipality"
    @test m.columns == ["rsi_n", "ub", "income", "gini", "p80p20", "pop", "pop15_24", "pop25_64", "area_km2"]
end

# A copy of the parish layer, damaged one way at a time.
function damaged(edit!, file)
    d = mktempdir(); name = "portugal_parishes_panel"
    src = joinpath(SITE, "data", name)
    for f in readdir(src); cp(joinpath(src, f), joinpath(d, f)); end
    path = joinpath(d, name * file)
    if endswith(file, ".json")
        obj = copy(JSON3.read(read(path, String), Dict{String, Any}))
        edit!(obj)
        open(io -> JSON3.write(io, obj), path, "w")
    else
        write(path, edit!(read(path, String)))
    end
    return d, name
end

@testset "a damaged layer is refused, naming the problem" begin
    cases = [
        (".values.json", v -> (v["units"] = reverse(v["units"])), "different order"),
        (".values.json", v -> (v["columns"]["income"]["values"] = v["columns"]["income"]["values"][1:5]), "periods"),
        (".values.json", v -> (v["columns"]["births"]["values"][1][7] = "x"), "numbers and null"),
        (".links.json", l -> push!(l["links"], [5, 5]), "is not a pair"),
        (".links.json", l -> push!(l["links"], l["links"][1]), "repeated"),
        (".links.json", l -> pop!(l["centroids"]), "one per unit"),
        ("_WEBMAP.md", s -> replace(s, "Direção-Geral do Território" => "someone"), "CC-BY"),
        ("_WEBMAP.md", s -> replace(s, "Statistics Portugal" => "someone", "CAOP" => "x", "INE" => "y"), "names no known source"),
    ]
    for (file, edit!, why) in cases
        d, name = damaged(edit!, file)
        err = try check_layer(d, name); nothing catch e; e end
        @test err isa ArgumentError && occursin(why, err.msg)
    end
    d = mktempdir()
    @test_throws ArgumentError check_layer(d, "nothing")
    # A European layer needs Eurostat's and OSM's credits and the ODbL.
    md = "> Source: Eurostat.
>
> Boundaries: © OpenStreetMap contributors, available under the Open Database License (ODbL)
"
    @test SpatialAtlas._check_credits("x", md) === nothing
    for (cut, why) in [("© OpenStreetMap contributors" => "OpenStreetMap data", "OpenStreetMap credit"),
                       ("Open Database License" => "a licence", "ODbL")]
        err = try SpatialAtlas._check_credits("x", replace(md, cut)); nothing catch e; e end
        @test err isa ArgumentError && occursin(why, err.msg)
    end
end

@testset "the pages load what exists, from pinned versions" begin
    maps = ["parish-panel", "municipalities", "europe-globe"]
    for page in ["index.html"; [joinpath("maps", m, "index.html") for m in maps]]
        html = read(joinpath(SITE, page), String)
        # Every library is pinned to an exact version.
        for m in eachmatch(r"https://(?:unpkg\.com|cdn\.jsdelivr\.net/npm)/([^\"']+)", html)
            @test occursin(r"@\d+\.\d+\.\d+", m.captures[1])
        end
    end
    for map in maps
        js = read(joinpath(SITE, "maps", map, "main.js"), String)
        paths = [m.captures[1] for m in eachmatch(r"\.\./\.\./data/([\w/.-]+\.(?:json|md))", js)]
        @test length(paths) == 4 && all(p -> isfile(joinpath(SITE, "data", p)), paths)
        # The gallery links every map.
        @test occursin("maps/$map/index.html", read(joinpath(SITE, "index.html"), String))
    end
end

end
