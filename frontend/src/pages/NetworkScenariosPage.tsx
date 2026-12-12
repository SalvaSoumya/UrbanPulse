import React, { useEffect, useState } from "react";
import {
  Sliders,
  Play,
  CheckCircle2,
  AlertTriangle,
  Search,
  MapPin,
  Info,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Shield,
  Layers,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  NetworkOverviewResponse,
  CorridorRiskProfile,
  NetworkScenarioRequest,
  NetworkScenarioResponse,
} from "../types/analytics";

export const NetworkScenariosPage: React.FC = () => {
  // Section A: Road Network State
  const [overview, setOverview] = useState<NetworkOverviewResponse | null>(null);
  const [corridors, setCorridors] = useState<CorridorRiskProfile[]>([]);
  const [corridorSearch, setCorridorSearch] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"hierarchy" | "corridors">("hierarchy");
  const [isLoadingNetwork, setIsLoadingNetwork] = useState<boolean>(true);
  const [networkError, setNetworkError] = useState<string | null>(null);

  // Section B: Counterfactual Scenario Form State
  const [scenarioId, setScenarioId] = useState<"speed_reduction" | "median_barrier" | "combined_safety">("speed_reduction");
  const [targetScope, setTargetScope] = useState<"all" | "corridor" | "highway">("all");
  const [selectedCorridor, setSelectedCorridor] = useState<string>("");
  const [selectedHighwayClass, setSelectedHighwayClass] = useState<string>("secondary");
  const [speedDelta, setSpeedDelta] = useState<number>(10);

  // Section C: Execution & Results State
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [scenarioResult, setScenarioResult] = useState<NetworkScenarioResponse | null>(null);
  const [scenarioError, setScenarioError] = useState<string | null>(null);
  const [isLimitationsOpen, setIsLimitationsOpen] = useState<boolean>(false);

  // Fetch verified network overview and corridor profiles
  const fetchNetworkData = async () => {
    setIsLoadingNetwork(true);
    setNetworkError(null);
    try {
      const [overviewData, corridorsData] = await Promise.all([
        analyticsApi.getNetworkOverview(),
        analyticsApi.getNetworkCorridors(30),
      ]);
      setOverview(overviewData);
      setCorridors(corridorsData);
      if (corridorsData.length > 0 && !selectedCorridor) {
        setSelectedCorridor(corridorsData[0].corridor_name);
      }
      if (overviewData.highway_classes.length > 0 && !selectedHighwayClass) {
        setSelectedHighwayClass(overviewData.highway_classes[0].highway_type);
      }
    } catch (err: any) {
      console.error("Failed to load road network data:", err);
      setNetworkError(err?.message || "Failed to load road network data.");
    } finally {
      setIsLoadingNetwork(false);
    }
  };

  useEffect(() => {
    fetchNetworkData();
  }, []);

  // Reset results whenever parameters change to prevent displaying stale results
  const handleScenarioChange = (id: "speed_reduction" | "median_barrier" | "combined_safety") => {
    setScenarioId(id);
    setScenarioResult(null);
    setScenarioError(null);
  };

  const handleScopeChange = (scope: "all" | "corridor" | "highway") => {
    setTargetScope(scope);
    setScenarioResult(null);
    setScenarioError(null);
  };

  const handleSpeedDeltaChange = (delta: number) => {
    setSpeedDelta(delta);
    setScenarioResult(null);
    setScenarioError(null);
  };

  const handleCorridorSelect = (corridor: string) => {
    setSelectedCorridor(corridor);
    setScenarioResult(null);
    setScenarioError(null);
  };

  const handleHighwayClassSelect = (hwClass: string) => {
    setSelectedHighwayClass(hwClass);
    setScenarioResult(null);
    setScenarioError(null);
  };

  // Evaluate counterfactual scenario on the backend
  const handleRunScenario = async () => {
    setIsSimulating(true);
    setScenarioError(null);
    setScenarioResult(null);

    try {
      const req: NetworkScenarioRequest = {
        scenario_id: scenarioId,
        target_corridors: targetScope === "corridor" ? [selectedCorridor] : null,
        target_highway_types: targetScope === "highway" ? [selectedHighwayClass] : null,
        speed_reduction_mph: scenarioId === "median_barrier" ? 0 : speedDelta,
        install_median_barrier: scenarioId === "median_barrier" || scenarioId === "combined_safety",
      };

      const res = await analyticsApi.evaluateNetworkScenario(req);
      setScenarioResult(res);
    } catch (err: any) {
      console.error("Scenario evaluation error:", err);
      setScenarioError(err?.message || "Scenario evaluation failed. Please check network connectivity or backend logs.");
    } finally {
      setIsSimulating(false);
    }
  };

  const filteredCorridors = corridors.filter((c) =>
    c.corridor_name.toLowerCase().includes(corridorSearch.toLowerCase())
  );

  const topCorridor = corridors.length > 0 ? corridors[0] : null;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 tracking-tight">
          Road Network & Counterfactual Scenarios
        </h1>
        <p className="text-sm text-slate-500 mt-1 max-w-3xl">
          Understand empirical road-network crash patterns and evaluate supported what-if safety interventions
          using the validated model and topological road features.
        </p>
      </div>

      {/* ========================================================================= */}
      {/* SECTION A: ROAD NETWORK OVERVIEW                                          */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-bold font-display text-slate-900">
              Road Network Overview
            </h2>
          </div>
          {isLoadingNetwork && (
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Loading network data...</span>
            </div>
          )}
        </div>

        {networkError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Unable to load road network data:</span> {networkError}
            </div>
          </div>
        )}

        {/* Compact Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Network Crashes Matched
            </div>
            <div className="text-2xl font-bold font-display text-slate-900 mt-1">
              {overview ? overview.total_network_crashes.toLocaleString() : "N/A"}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Empirical crashes on OSM ways</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Spatial Match Rate
            </div>
            <div className="text-2xl font-bold font-display text-teal-600 mt-1">
              {overview?.spatial_edge_match_rate_pct != null
                ? `${overview.spatial_edge_match_rate_pct.toFixed(2)}%`
                : "N/A"}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">KDTree nearest centerline</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Highway Classes
            </div>
            <div className="text-2xl font-bold font-display text-slate-900 mt-1">
              {overview?.highway_classes ? overview.highway_classes.length : "N/A"}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">OSM functional road types</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Highest-Volume Corridor
            </div>
            <div className="text-base font-bold font-display text-slate-800 truncate mt-1">
              {topCorridor ? topCorridor.corridor_name : "N/A"}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {topCorridor ? `${topCorridor.total_crashes.toLocaleString()} crashes recorded` : "N/A"}
            </div>
          </div>
        </div>

        {/* Tabbed Highway Class & Corridor Explorer */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("hierarchy")}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === "hierarchy"
                    ? "bg-white text-slate-900 border border-slate-300 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Highway Classes ({overview?.highway_classes.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("corridors")}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                  activeTab === "corridors"
                    ? "bg-white text-slate-900 border border-slate-300 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Road Corridors ({corridors.length})
              </button>
            </div>

            {activeTab === "corridors" && (
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter corridor street..."
                  value={corridorSearch}
                  onChange={(e) => setCorridorSearch(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
            )}
          </div>

          {activeTab === "hierarchy" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Road Type</th>
                    <th className="py-2.5 px-4 text-right">Crash Count</th>
                    <th className="py-2.5 px-4 text-right">Injury Count</th>
                    <th className="py-2.5 px-4 text-right">Injury Rate</th>
                    <th className="py-2.5 px-4 text-right">Mean Posted Speed Limit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview?.highway_classes && overview.highway_classes.length > 0 ? (
                    overview.highway_classes.map((cls) => (
                      <tr key={cls.highway_type} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-mono font-medium text-slate-800">
                          {cls.highway_type || "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {cls.total_crashes != null ? cls.total_crashes.toLocaleString() : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-amber-700 font-medium">
                          {cls.injury_crashes != null ? cls.injury_crashes.toLocaleString() : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                          {cls.injury_rate_pct != null ? `${cls.injury_rate_pct.toFixed(1)}%` : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                          {cls.avg_speed_limit_mph != null ? `${cls.avg_speed_limit_mph.toFixed(1)} mph` : "N/A"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        {isLoadingNetwork ? "Loading highway classes..." : "No highway classes available"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-2.5 px-4">Corridor Street</th>
                    <th className="py-2.5 px-4">Road Type</th>
                    <th className="py-2.5 px-4 text-right">Crash Count</th>
                    <th className="py-2.5 px-4 text-right">Injury Count</th>
                    <th className="py-2.5 px-4 text-right">Injury Rate</th>
                    <th className="py-2.5 px-4 text-right">Mean Posted Speed Limit</th>
                    <th className="py-2.5 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCorridors.length > 0 ? (
                    filteredCorridors.map((c) => (
                      <tr key={c.corridor_name} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-semibold text-slate-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          {c.corridor_name}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600">
                          {c.highway_type || "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {c.total_crashes != null ? c.total_crashes.toLocaleString() : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-amber-700 font-medium">
                          {c.injury_crashes != null ? c.injury_crashes.toLocaleString() : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                          {c.injury_rate_pct != null ? `${c.injury_rate_pct.toFixed(1)}%` : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                          {c.avg_speed_limit_mph != null ? `${c.avg_speed_limit_mph.toFixed(0)} mph` : "N/A"}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              handleScopeChange("corridor");
                              handleCorridorSelect(c.corridor_name);
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium bg-teal-50 text-teal-700 border border-teal-200 rounded hover:bg-teal-100 transition-colors"
                          >
                            Target Corridor
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        {isLoadingNetwork ? "Loading corridors..." : "No matching corridors found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION B: COUNTERFACTUAL SAFETY SCENARIO                                  */}
      {/* ========================================================================= */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
          <Sliders className="w-5 h-5 text-teal-600" />
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">
              Counterfactual Safety Scenario
            </h2>
            <p className="text-xs text-slate-500">
              Configure a supported intervention to simulate model-estimated changes in injury probability.
            </p>
          </div>
        </div>

        {scenarioError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Scenario Evaluation Error</div>
              <div className="mt-0.5">{scenarioError}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 1. Intervention Type */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              1. Intervention
            </label>
            <div className="space-y-2">
              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  scenarioId === "speed_reduction"
                    ? "bg-teal-50/60 border-teal-500 text-teal-950"
                    : "border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <input
                  type="radio"
                  name="scenario_id"
                  checked={scenarioId === "speed_reduction"}
                  onChange={() => handleScenarioChange("speed_reduction")}
                  className="mt-0.5 text-teal-600 focus:ring-teal-500"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">Speed-Limit Reduction</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Simulates lowering legal posted speed limits across targeted segments.
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  scenarioId === "median_barrier"
                    ? "bg-teal-50/60 border-teal-500 text-teal-950"
                    : "border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <input
                  type="radio"
                  name="scenario_id"
                  checked={scenarioId === "median_barrier"}
                  onChange={() => handleScenarioChange("median_barrier")}
                  className="mt-0.5 text-teal-600 focus:ring-teal-500"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">Physical Median Separation</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Simulates retrofitting roadway segments with physical median barriers.
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  scenarioId === "combined_safety"
                    ? "bg-teal-50/60 border-teal-500 text-teal-950"
                    : "border-slate-200 hover:bg-slate-50 text-slate-700"
                }`}
              >
                <input
                  type="radio"
                  name="scenario_id"
                  checked={scenarioId === "combined_safety"}
                  onChange={() => handleScenarioChange("combined_safety")}
                  className="mt-0.5 text-teal-600 focus:ring-teal-500"
                />
                <div className="text-xs">
                  <div className="font-semibold text-slate-900">Combined Package</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Simulates speed calming paired with physical median separation.
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* 2. Target Scope */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              2. Target Scope
            </label>
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="target_scope"
                    checked={targetScope === "all"}
                    onChange={() => handleScopeChange("all")}
                    className="text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-slate-700 font-medium">All Corridors</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="target_scope"
                    checked={targetScope === "corridor"}
                    onChange={() => handleScopeChange("corridor")}
                    className="text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-slate-700 font-medium">Single Corridor</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="target_scope"
                    checked={targetScope === "highway"}
                    onChange={() => handleScopeChange("highway")}
                    className="text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-slate-700 font-medium">Highway Class</span>
                </label>
              </div>

              {targetScope === "corridor" && (
                <div>
                  <label className="text-[11px] text-slate-500 mb-1 block">Select Road Corridor:</label>
                  <select
                    value={selectedCorridor}
                    onChange={(e) => handleCorridorSelect(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    {corridors.map((c) => (
                      <option key={c.corridor_name} value={c.corridor_name}>
                        {c.corridor_name} ({c.total_crashes} crashes)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetScope === "highway" && (
                <div>
                  <label className="text-[11px] text-slate-500 mb-1 block">Select Highway Class:</label>
                  <select
                    value={selectedHighwayClass}
                    onChange={(e) => handleHighwayClassSelect(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    {overview?.highway_classes.map((cls) => (
                      <option key={cls.highway_type} value={cls.highway_type}>
                        {cls.highway_type} ({cls.total_crashes.toLocaleString()} crashes)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {targetScope === "all" && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-500 text-[11px] leading-relaxed">
                  Applies counterfactual inference across all arterial crash records on the OpenStreetMap network.
                </div>
              )}
            </div>
          </div>

          {/* 3. Parameter (Speed Reduction) & Evaluate Action */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              3. Parameter & Action
            </label>

            {/* Parameter selection only shown when applicable */}
            {scenarioId !== "median_barrier" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Speed Limit Reduction:</span>
                  <span className="font-mono font-bold text-teal-700">-{speedDelta} mph</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[5, 10, 15, 20].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleSpeedDeltaChange(d)}
                      className={`py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors ${
                        speedDelta === d
                          ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      -{d} mph
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-500 text-[11px] leading-relaxed">
                Median separation intervention has no speed parameter; roadway cross-section is converted to divided with barrier.
              </div>
            )}

            {/* Clear Single Action Button */}
            <button
              type="button"
              onClick={handleRunScenario}
              disabled={isSimulating}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs bg-teal-600 text-white hover:bg-teal-700 shadow-md shadow-teal-900/10 transition-all disabled:opacity-50 mt-4"
            >
              {isSimulating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Evaluating Scenario...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Evaluate Scenario</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION C: RESULTS AND LIMITATIONS                                        */}
      {/* ========================================================================= */}
      {scenarioResult && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
          {/* Results Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-200 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-teal-700 font-mono bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  Evaluated Result
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {scenarioResult.outcome.cohort_crashes_count.toLocaleString()} cohort records evaluated
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display mt-1">
                {scenarioResult.scenario_title}
              </h3>
              <div className="text-xs text-slate-500 mt-0.5">
                Target: <span className="font-medium text-slate-700">{scenarioResult.target_description}</span> | Model: <span className="font-mono text-slate-600">{scenarioResult.model_used}</span>
              </div>
            </div>
          </div>

          {/* Mandatory Short Explanation */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
            <Info className="w-4 h-4 text-slate-500 shrink-0" />
            <p className="text-xs text-slate-700 font-medium">
              These results are hypothetical model estimates, not guaranteed real-world outcomes.
            </p>
          </div>

          {/* Result Cards Grid */}
          {(() => {
            const baseProb = scenarioResult.outcome.baseline_avg_injury_probability;
            const cfProb = scenarioResult.outcome.counterfactual_avg_injury_probability;
            const absDiff = (cfProb - baseProb) * 100;
            const isIncrease = absDiff > 0.005;
            const isReduction = absDiff < -0.005;
            const relChangePct = baseProb > 0 ? (absDiff / (baseProb * 100)) * 100 : 0;

            const baseHighRisk = scenarioResult.outcome.baseline_high_risk_count;
            const cfHighRisk = scenarioResult.outcome.counterfactual_high_risk_count;
            const highRiskDelta = cfHighRisk - baseHighRisk;
            const isHighRiskReduced = highRiskDelta < 0;
            const isHighRiskIncreased = highRiskDelta > 0;
            const highRiskRelPct = baseHighRisk > 0 ? (Math.abs(highRiskDelta) / baseHighRisk) * 100 : 0;
            const thresholdFormatted = scenarioResult.outcome.decision_threshold
              ? scenarioResult.outcome.decision_threshold.toFixed(2)
              : "0.47";

            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* 1. Historical Baseline */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Baseline Injury Probability
                      </div>
                      <div className="text-2xl font-bold font-mono text-slate-900 mt-2">
                        {(baseProb * 100).toFixed(2)}%
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
                      Observed historical cohort mean
                    </div>
                  </div>

                  {/* 2. Model-Estimated Under Intervention */}
                  <div className="bg-teal-50/50 rounded-xl p-4 border border-teal-200 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-teal-800 uppercase tracking-wider">
                        Model-Estimated Probability
                      </div>
                      <div className="text-2xl font-bold font-mono text-teal-700 mt-2">
                        {(cfProb * 100).toFixed(2)}%
                      </div>
                    </div>
                    <div className="text-[11px] text-teal-700 mt-2 pt-2 border-t border-teal-200/60">
                      Estimated under intervention
                    </div>
                  </div>

                  {/* 3. Clearly Distinguished Absolute vs Relative Change */}
                  <div className="bg-slate-900 text-white rounded-xl p-4 border border-slate-800 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-xs font-semibold text-teal-300 uppercase tracking-wider">
                          Probability Delta
                        </div>
                        {isIncrease && (
                          <span className="text-[10px] font-mono font-bold uppercase text-amber-300 bg-amber-950/70 px-1.5 py-0.5 rounded border border-amber-700/60">
                            Increase
                          </span>
                        )}
                        {isReduction && (
                          <span className="text-[10px] font-mono font-bold uppercase text-emerald-300 bg-emerald-950/70 px-1.5 py-0.5 rounded border border-emerald-700/60">
                            Reduction
                          </span>
                        )}
                      </div>

                      {/* Absolute Percentage-Point Change */}
                      <div className="mt-2.5 flex items-baseline justify-between">
                        <span className="text-[11px] text-slate-400">Absolute Change:</span>
                        <span
                          className={`font-mono font-bold text-base ${
                            isIncrease ? "text-amber-400" : isReduction ? "text-emerald-400" : "text-slate-300"
                          }`}
                        >
                          {absDiff > 0 ? "+" : ""}
                          {absDiff.toFixed(2)} pp
                        </span>
                      </div>

                      {/* Relative Percentage Change */}
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-[11px] text-slate-400">Relative Change:</span>
                        <span
                          className={`font-mono font-bold text-base ${
                            isIncrease ? "text-amber-300" : isReduction ? "text-teal-300" : "text-slate-300"
                          }`}
                        >
                          {relChangePct > 0 ? "+" : ""}
                          {relChangePct.toFixed(2)}%
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-800">
                      pp = percentage points | % = relative change vs baseline
                    </div>
                  </div>

                  {/* 4. High-Risk Threshold Shift */}
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        High-Risk Records (≥ {thresholdFormatted})
                      </div>
                      <div className="mt-2 flex items-baseline justify-between text-xs">
                        <span className="text-slate-500">Baseline Count:</span>
                        <span className="font-mono font-bold text-slate-800">
                          {baseHighRisk.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between text-xs">
                        <span className="text-slate-500">Estimated Count:</span>
                        <span className="font-mono font-bold text-teal-700">
                          {cfHighRisk.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between text-xs pt-1.5 border-t border-slate-200">
                        <span className="text-slate-700 font-medium">
                          {isHighRiskReduced ? "Net Shift Below:" : isHighRiskIncreased ? "Net Shift Above:" : "Net Shift:"}
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            isHighRiskReduced ? "text-emerald-600" : isHighRiskIncreased ? "text-amber-700" : "text-slate-700"
                          }`}
                        >
                          {isHighRiskReduced
                            ? `-${Math.abs(highRiskDelta).toLocaleString()}`
                            : isHighRiskIncreased
                            ? `+${highRiskDelta.toLocaleString()}`
                            : "0"}{" "}
                          ({highRiskRelPct.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-2">
                      Evaluated against calibrated decision threshold
                    </div>
                  </div>
                </div>

                {/* Neutral Distribution Explanation Note */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 leading-relaxed">
                  <div className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-800">Interpreting Model Output:</span>{" "}
                      Average injury probability and the count of records above the threshold evaluate distinct statistical properties.
                      The average probability reflects shifts across all {scenarioResult.outcome.cohort_crashes_count.toLocaleString()} cohort records,
                      whereas the high-risk count measures only the tail exceeding the configured decision threshold (≥ {thresholdFormatted}).
                      {isIncrease && isHighRiskReduced && (
                        <span> Here, the average probability increased (+{absDiff.toFixed(2)} pp) because lower-severity incidents shifted upward toward divided arterial norms in observational data, while extreme high-risk incidents simultaneously decreased by {Math.abs(highRiskDelta)} records.</span>
                      )}
                      {isReduction && isHighRiskReduced && (
                        <span> Both the average injury probability (-{Math.abs(absDiff).toFixed(2)} pp) and high-risk incidents (-{Math.abs(highRiskDelta)} records) decreased consistently under the intervention.</span>
                      )}
                      {" "}These results reflect observational model weights under hypothetical feature values, not guaranteed causal safety benefits.
                    </div>
                  </div>
                </div>
              </>
            );
          })()}

          {/* Compact Expandable Assumptions & Limitations */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
            <button
              type="button"
              onClick={() => setIsLimitationsOpen(!isLimitationsOpen)}
              className="w-full px-4 py-3 text-left flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-100/80 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-teal-600" />
                <span>Methodological Assumptions & Scientific Limitations</span>
              </span>
              {isLimitationsOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {isLimitationsOpen && (
              <div className="p-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 bg-white text-xs">
                {/* Engineering Assumptions */}
                <div className="space-y-2">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                    <span>Stated Engineering Assumptions</span>
                  </div>
                  <ul className="text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                    {scenarioResult.assumptions.map((item: string, idx: number) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                {/* Methodological Limitations */}
                <div className="space-y-2">
                  <div className="font-bold text-amber-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Known Methodological Limitations</span>
                  </div>
                  <ul className="text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                    {scenarioResult.methodology_and_limitations.map((item: string, idx: number) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
