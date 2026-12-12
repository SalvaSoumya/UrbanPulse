import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
} from "react-leaflet";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Filter,
  Info,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  CategoryCountItem,
  SpatialQueryResponse,
} from "../types/analytics";
import { MarkerClusterLayer } from "../features/spatial/MarkerClusterLayer";
import { HeatmapLayer } from "../features/spatial/HeatmapLayer";

export const GeographicExplorerPage: React.FC = () => {
  // Data states
  const [pointsData, setPointsData] = useState<SpatialQueryResponse | null>(null);
  const [crashTypes, setCrashTypes] = useState<CategoryCountItem[]>([]);

  // Filter states
  const [selectedCrashType, setSelectedCrashType] = useState<string>("ALL");
  const [injuryOnly, setInjuryOnly] = useState<boolean>(false);
  const [sampleLimit, setSampleLimit] = useState<number>(2000);
  const [displayMode, setDisplayMode] = useState<"points" | "clusters" | "heatmap">("clusters");

  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tileError, setTileError] = useState<boolean>(false);
  const [showMethodology, setShowMethodology] = useState<boolean>(false);

  // Chicago Geographic Center
  const chicagoCenter: [number, number] = [41.8781, -87.6298];

  // Fetch initial crash types
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const types = await analyticsApi.getCrashTypes();
        setCrashTypes(types);
      } catch (err: any) {
        console.error("Failed to load crash types:", err);
      }
    };
    fetchMetadata();
  }, []);

  const loadSpatialData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await analyticsApi.getSpatialCrashes({
        crash_type: selectedCrashType,
        injury_only: injuryOnly,
        limit: sampleLimit,
      });
      setPointsData(res);
    } catch (err: any) {
      setError(err.message || "Failed to query spatial records.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSpatialData();
  }, [selectedCrashType, injuryOnly, sampleLimit]);

  const injuryPointsCount =
    pointsData?.points.filter(
      (p) => p.injuries_total !== null && p.injuries_total !== undefined && p.injuries_total > 0
    ).length ?? 0;
  const pdoPointsCount =
    pointsData?.points.filter((p) => p.injuries_total === 0).length ?? 0;
  const unrecordedPointsCount =
    pointsData?.points.filter(
      (p) => p.injuries_total === null || p.injuries_total === undefined
    ).length ?? 0;

  return (
    <div className="p-5 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      {/* Scope & Methodology Banner */}
      <div className="bg-amber-50/90 border border-amber-200/90 rounded-lg p-3 text-xs text-amber-950 flex flex-col gap-1.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Historical Recorded Data Notice:</strong> Markers and density layers display recorded crash events (May–Oct 2026) from Chicago police reports, not a predictive risk forecast.
            </span>
          </div>
          <button
            onClick={() => setShowMethodology(!showMethodology)}
            className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-0.5 shrink-0 px-2 py-0.5 rounded hover:bg-amber-100/60 transition-colors"
          >
            {showMethodology ? "Less" : "Methodology"}
            {showMethodology ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showMethodology && (
          <div className="pt-2 border-t border-amber-200/80 text-[11px] text-amber-900 leading-relaxed space-y-1">
            <p>
              • Spatial clusters and heat zones reflect historical event frequency, heavily influenced by traffic volume, arterial road geometry, and reporting density.
            </p>
            <p>
              • Heatmaps are rendered from genuine crash coordinates with severity weighting (injuries = 1.0, property damage = 0.6) without synthetic point imputation.
            </p>
            <p>
              • 615 records from the 50,000 baseline extract omit geographic coordinates and are excluded from spatial analysis (49,385 geocoded records).
            </p>
          </div>
        )}
      </div>

      {/* Control Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Crash Type Dropdown */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 flex items-center gap-1 text-[11px] uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              Type:
            </span>
            <select
              value={selectedCrashType}
              onChange={(e) => setSelectedCrashType(e.target.value)}
              className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500 max-w-[200px]"
            >
              <option value="ALL">All Types ({crashTypes.reduce((a, b) => a + b.count, 0).toLocaleString()})</option>
              {crashTypes.map((t) => (
                <option key={t.category} value={t.category}>
                  {t.category} ({t.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          {/* Injury Only Checkbox */}
          <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 hover:bg-slate-100 transition-colors">
            <input
              type="checkbox"
              checked={injuryOnly}
              onChange={(e) => setInjuryOnly(e.target.checked)}
              className="w-3.5 h-3.5 text-teal-600 rounded focus:ring-teal-500"
            />
            <span>Injuries Only</span>
          </label>

          {/* Sample Limit */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 text-[11px] uppercase tracking-wider">Sample:</span>
            <select
              value={sampleLimit}
              onChange={(e) => setSampleLimit(Number(e.target.value))}
              className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value={500}>500 pts</option>
              <option value={1000}>1,000 pts</option>
              <option value={2000}>2,000 pts (Recommended)</option>
              <option value={3000}>3,000 pts</option>
              <option value={5000}>5,000 pts (High Density)</option>
            </select>
          </div>
        </div>

        {/* View Mode & Refresh */}
        <div className="flex items-center gap-2.5">
          <div className="bg-slate-100 p-0.5 rounded-lg border border-slate-200 flex items-center">
            <button
              onClick={() => setDisplayMode("points")}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                displayMode === "points"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Points
            </button>
            <button
              onClick={() => setDisplayMode("clusters")}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                displayMode === "clusters"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Clusters
            </button>
            <button
              onClick={() => setDisplayMode("heatmap")}
              className={`px-3 py-1 rounded-md font-semibold transition-all ${
                displayMode === "heatmap"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Heatmap
            </button>
          </div>

          <button
            onClick={loadSpatialData}
            disabled={isLoading}
            className="flex items-center gap-1 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold disabled:opacity-50 transition-colors shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {/* Map Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
        {/* Map Header Status Strip */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            {displayMode === "points" && (
              <>
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                  Injury ({injuryPointsCount})
                </span>
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-600 inline-block" />
                  Property Damage ({pdoPointsCount})
                </span>
                {unrecordedPointsCount > 0 && (
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" />
                    Unrecorded ({unrecordedPointsCount})
                  </span>
                )}
              </>
            )}

            {displayMode === "clusters" && (
              <div className="flex items-center gap-3">
                <span className="text-slate-500 font-semibold text-[11px] uppercase">Cluster Size:</span>
                <span className="flex items-center gap-1 text-[11px] text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-600 inline-block" /> &lt;20
                </span>
                <span className="flex items-center gap-1 text-[11px] text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> 20–100
                </span>
                <span className="flex items-center gap-1 text-[11px] text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> &gt;100
                </span>
              </div>
            )}

            {displayMode === "heatmap" && (
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-semibold text-[11px] uppercase">Density Gradient:</span>
                <div className="flex items-center gap-1 text-[11px] text-slate-700">
                  <span>Low</span>
                  <div className="w-20 h-2.5 rounded bg-gradient-to-r from-teal-500 via-amber-500 to-rose-600 inline-block border border-slate-200" />
                  <span>High Concentration</span>
                </div>
              </div>
            )}

            <span className="text-slate-400">|</span>
            <span className="text-slate-600 font-medium">
              Active sample: {pointsData?.returned_count.toLocaleString() ?? 0} of{" "}
              {pointsData?.total_matching.toLocaleString() ?? 0} matching crashes
              {pointsData?.sampling_ratio ? ` (${(pointsData.sampling_ratio * 100).toFixed(1)}%)` : ""}
            </span>
          </div>

          <div className="text-slate-500 text-[11px] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>OpenStreetMap Standard Tiles</span>
          </div>
        </div>

        {/* Map Container Viewport */}
        <div className="relative w-full h-[660px] bg-slate-100">
          {/* Tile error alert */}
          {tileError && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-rose-50 text-rose-800 border border-rose-200 rounded-lg px-4 py-2 text-xs flex items-center gap-2 shadow-md">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Map tiles failed to load. Crash data points remain active.</span>
              <button
                onClick={() => setTileError(false)}
                className="underline font-bold text-rose-900 ml-2"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoading && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-xs z-[1000] flex flex-col items-center justify-center">
              <RefreshCw className="w-7 h-7 text-teal-600 animate-spin mb-2" />
              <div className="text-xs font-bold text-slate-700">Loading spatial records...</div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 bg-white/90 z-[1000] flex flex-col items-center justify-center p-6 text-center">
              <AlertTriangle className="w-8 h-8 text-rose-500 mb-2" />
              <div className="text-sm font-bold text-slate-900">Spatial Query Error</div>
              <div className="text-xs text-slate-600 max-w-md mt-1">{error}</div>
              <button
                onClick={loadSpatialData}
                className="mt-3 px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Retry
              </button>
            </div>
          )}

          {!isLoading && !error && pointsData && pointsData.returned_count === 0 && (
            <div className="absolute inset-0 bg-white/80 z-[900] flex flex-col items-center justify-center p-6 text-center">
              <MapPin className="w-8 h-8 text-slate-400 mb-2" />
              <div className="text-sm font-bold text-slate-800">No Crash Records Found</div>
              <div className="text-xs text-slate-500 max-w-sm mt-1">
                No crashes match the selected crash type and injury filter within the Chicago bounds.
              </div>
            </div>
          )}

          <MapContainer
            center={chicagoCenter}
            zoom={11}
            scrollWheelZoom={true}
            style={{ width: "100%", height: "100%" }}
            className="z-0"
          >
            {/* Standard OpenStreetMap Tile Service - Real Chicago streets, parks, highways without watermarks */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
              eventHandlers={{
                tileerror: () => setTileError(true),
                tileload: () => setTileError(false),
              }}
            />

            {/* Mode 1: Individual Points */}
            {displayMode === "points" &&
              pointsData?.points.map((pt) => {
                const isInjury = pt.injury_occurred;
                const isUnrecorded = pt.injuries_total === null || pt.injuries_total === undefined;
                return (
                  <CircleMarker
                    key={pt.id}
                    center={[pt.lat, pt.lon]}
                    radius={isInjury ? 5.5 : 4}
                    pathOptions={{
                      color: isInjury ? "#BE123C" : isUnrecorded ? "#475569" : "#0F766E",
                      fillColor: isInjury ? "#E11D48" : isUnrecorded ? "#94A3B8" : "#14B8A6",
                      fillOpacity: 0.8,
                      weight: isInjury ? 1.5 : 1,
                    }}
                  >
                    <Popup className="text-xs">
                      <div className="font-bold text-slate-900 text-sm mb-1">
                        {pt.first_crash_type}
                      </div>
                      <div className="space-y-1 text-slate-700">
                        <div>
                          <strong>Date:</strong> {pt.crash_date || pt.date || "Unknown"}
                        </div>
                        <div>
                          <strong>Injuries:</strong>{" "}
                          {pt.injuries_total !== null && pt.injuries_total !== undefined ? (
                            <span
                              className={`font-semibold ${
                                pt.injuries_total > 0 ? "text-rose-600 font-bold" : "text-slate-600"
                              }`}
                            >
                              {pt.injuries_total > 0
                                ? `${pt.injuries_total} reported (Injury)`
                                : "0 reported (No injuries)"}
                            </span>
                          ) : (
                            <span className="font-semibold text-amber-600">
                              Unrecorded / Not reported
                            </span>
                          )}
                        </div>
                        {pt.posted_speed_limit !== null && pt.posted_speed_limit !== undefined && (
                          <div>
                            <strong>Speed Limit:</strong> {pt.posted_speed_limit} mph
                          </div>
                        )}
                        {pt.weather_condition && (
                          <div>
                            <strong>Weather:</strong> {pt.weather_condition}
                          </div>
                        )}
                        {pt.lighting_condition && (
                          <div>
                            <strong>Lighting:</strong> {pt.lighting_condition}
                          </div>
                        )}
                        <div
                          className="text-[10px] text-slate-400 pt-1 border-t border-slate-100"
                          title={pt.id}
                        >
                          ID: {pt.id.length > 20 ? `${pt.id.substring(0, 20)}...` : pt.id}
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}

            {/* Mode 2: Marker Clustering */}
            {displayMode === "clusters" && pointsData?.points && (
              <MarkerClusterLayer points={pointsData.points} />
            )}

            {/* Mode 3: Genuine Density Heatmap */}
            {displayMode === "heatmap" && pointsData?.points && (
              <HeatmapLayer points={pointsData.points} />
            )}
          </MapContainer>
        </div>

        {/* Map Compact Footer */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>49,385 geocoded crashes in Cook County / Chicago (615 records excluded for missing coordinates)</span>
          </div>
          <div>
            Center: 41.88°N, -87.63°W | Bounding Box: [41.64°N, 42.02°N], [-87.91°W, -87.52°W]
          </div>
        </div>
      </div>
    </div>
  );
};
