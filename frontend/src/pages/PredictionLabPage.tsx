import React, { useEffect, useState } from "react";
import {
  Brain,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Sliders,
  ShieldAlert,
  RefreshCw,
  Lock,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Lightbulb,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  ModelInfoItem,
  RetrospectivePredictionRequest,
  RetrospectivePredictionResponse,
} from "../types/analytics";

// Default scenario specifications requested for initial selection
const INITIAL_SCENARIO: RetrospectivePredictionRequest = {
  posted_speed_limit: 30,
  lighting_condition: "DAYLIGHT",
  weather_condition: "CLEAR",
  first_crash_type: "REAR END",
  trafficway_type: "DIVIDED - W/MEDIAN (NOT RAISED)",
  osm_highway_type: "secondary",
  osm_oneway: false,
  hour: 14,
  dayofweek: 2, // Wednesday
  month: 8, // August
  day: 15,
};

// Practical rule-based engineering recommendations grounded in scenario parameters
const getScenarioRecommendations = (
  req: RetrospectivePredictionRequest,
  res: RetrospectivePredictionResponse | null
) => {
  const recs: { title: string; desc: string; domain: string }[] = [];

  if (res && res.prediction === 1) {
    recs.push({
      title: "Elevated Severity Review",
      desc: `Estimated injury probability (${res.probability_percentage.toFixed(1)}%) exceeds the 47% calibrated threshold. Initiate municipal high-injury corridor safety audit.`,
      domain: "Vision Zero Audit",
    });
  }

  if (req.first_crash_type === "PEDESTRIAN" || req.first_crash_type === "PEDALCYCLIST") {
    recs.push({
      title: "Vulnerable Road User Protection",
      desc: "Implement leading pedestrian intervals (LPI), high-visibility crosswalk markings, and curb extensions to reduce crossing distances and exposure.",
      domain: "Pedestrian Safety",
    });
  }

  if (req.posted_speed_limit >= 35) {
    recs.push({
      title: "Corridor Speed Management",
      desc: `Impact momentum increases quadratically above 30 mph. Consider lane narrowing, radar speed feedback displays, or automated enforcement on ${req.posted_speed_limit} mph segments.`,
      domain: "Speed Control",
    });
  }

  if (req.first_crash_type === "TURNING" || req.trafficway_type === "FOUR WAY") {
    recs.push({
      title: "Intersection Conflict Mitigation",
      desc: "Crossing-path turning conflicts carry elevated angular impact severity. Evaluate protected-only left-turn phasing and access management to reduce conflict points.",
      domain: "Intersection Geometry",
    });
  }

  if (req.lighting_condition === "DARKNESS" || req.lighting_condition === "DAWN") {
    recs.push({
      title: "Nocturnal Illumination Upgrade",
      desc: "Unlit darkness correlates with delayed driver reaction times. Prioritize municipal LED street luminaire deployment and retroreflective pavement markings.",
      domain: "Roadway Lighting",
    });
  }

  if (recs.length === 0) {
    recs.push({
      title: "Standard Corridor Maintenance",
      desc: "Collision parameters align predominantly with minor property-damage incident history. Maintain routine pavement friction testing and signage upkeep.",
      domain: "Routine Upkeep",
    });
  }

  return recs;
};

export const PredictionLabPage: React.FC = () => {
  const [models, setModels] = useState<ModelInfoItem[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState<boolean>(true);
  const [isPredicting, setIsPredicting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<RetrospectivePredictionRequest>(INITIAL_SCENARIO);
  const [predictionResult, setPredictionResult] = useState<RetrospectivePredictionResponse | null>(null);
  const [showPilotDetails, setShowPilotDetails] = useState<boolean>(false);

  // Load models catalog
  const loadModels = async () => {
    setIsLoadingModels(true);
    try {
      const res = await analyticsApi.getPredictionModels();
      setModels(res);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load model registry from backend.");
    } finally {
      setIsLoadingModels(false);
    }
  };

  useEffect(() => {
    loadModels();
  }, []);

  // Execute actual model prediction
  const handlePredict = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsPredicting(true);
    setError(null);
    try {
      const res = await analyticsApi.makePrediction(form);
      setPredictionResult(res);
    } catch (err: any) {
      setError(err.message || "Prediction execution failed. Please verify inputs.");
      setPredictionResult(null);
    } finally {
      setIsPredicting(false);
    }
  };

  // Run initial prediction once on page mount
  useEffect(() => {
    if (models.length > 0 && !predictionResult) {
      handlePredict();
    }
  }, [models]);

  // Reset to initial scenario
  const handleReset = () => {
    setForm(INITIAL_SCENARIO);
    setPredictionResult(null);
    setError(null);
  };

  // Quick preset loader (populates inputs only; does not insert prediction results)
  const handleApplyPreset = (preset: "default" | "pedestrian" | "parked" | "night_arterial") => {
    setPredictionResult(null);
    if (preset === "default") {
      setForm(INITIAL_SCENARIO);
    } else if (preset === "pedestrian") {
      setForm({
        posted_speed_limit: 30,
        lighting_condition: "DAYLIGHT",
        weather_condition: "CLEAR",
        first_crash_type: "PEDESTRIAN",
        trafficway_type: "NOT DIVIDED",
        osm_highway_type: "secondary",
        osm_oneway: false,
        hour: 17,
        dayofweek: 4,
        month: 10,
        day: 15,
      });
    } else if (preset === "parked") {
      setForm({
        posted_speed_limit: 20,
        lighting_condition: "DAYLIGHT",
        weather_condition: "CLEAR",
        first_crash_type: "PARKED MOTOR VEHICLE",
        trafficway_type: "NOT DIVIDED",
        osm_highway_type: "residential",
        osm_oneway: false,
        hour: 14,
        dayofweek: 2,
        month: 5,
        day: 10,
      });
    } else if (preset === "night_arterial") {
      setForm({
        posted_speed_limit: 40,
        lighting_condition: "DARKNESS, LIGHTED ROAD",
        weather_condition: "CLEAR",
        first_crash_type: "TURNING",
        trafficway_type: "FOUR WAY",
        osm_highway_type: "primary",
        osm_oneway: false,
        hour: 22,
        dayofweek: 5,
        month: 8,
        day: 20,
      });
    }
  };

  const recommendations = getScenarioRecommendations(form, predictionResult);
  const deployedModel = models.find((m) => m.model_id === "rf_retrospective_osm");
  const pilotModel = models.find((m) => m.model_id === "rf_prospective_pilot");

  if (isLoadingModels) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600 mb-3" />
        <p className="text-sm font-medium text-slate-700">Loading Validated UrbanPulse Models...</p>
        <p className="text-xs text-slate-400 mt-1">Initializing scikit-learn Random Forest inference pipeline</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* 1. Header & One-Line Description */}
      <div>
        <h1 className="text-2xl font-bold font-display text-slate-900 tracking-tight">
          Prediction Lab & Model Exploration
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Interactive scenario simulation evaluating conditional crash injury likelihood using the validated Random Forest classifier.
        </p>
      </div>

      {/* Concise Scientific Limitation Notice */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-slate-900">Scientific Boundary: </strong>
          This model estimates the probability of bodily injury conditional on an already-recorded crash incident (
          <span className="font-mono text-slate-900 font-semibold">P(Injury | Recorded Crash)</span>). It does not predict future crash occurrence. Estimated probabilities reflect empirical dataset correlations, not guaranteed causal outcomes.
        </div>
      </div>

      {/* Error Banner if any */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-slate-400 hover:text-slate-700 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* 2 & 3. Main Workspace: Scenario Form (Left) & Live Prediction Results (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: SCENARIO INPUT FORM (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-teal-600" />
              <h2 className="font-bold text-sm text-slate-900">Incident Scenario Parameters</h2>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">11-Feature Model Schema</span>
          </div>

          {/* Quick Scenario Presets */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Quick Demonstration Presets:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleApplyPreset("default")}
                className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg transition font-medium"
              >
                🚗 Default Rear-End (30 mph)
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset("pedestrian")}
                className="px-2.5 py-1 text-xs bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg transition font-medium"
              >
                🚶 Pedestrian Crossing (30 mph)
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset("parked")}
                className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-lg transition font-medium"
              >
                🅿️ Parked Car (20 mph)
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset("night_arterial")}
                className="px-2.5 py-1 text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg transition font-medium"
              >
                🌙 Night Arterial Turn (40 mph)
              </button>
            </div>
          </div>

          {/* Input Controls Grid */}
          <form onSubmit={handlePredict} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* 1. Crash Type */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Collision Manner (First Crash Type)
                </label>
                <select
                  value={form.first_crash_type}
                  onChange={(e) => setForm({ ...form, first_crash_type: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="REAR END">Rear-End Collision</option>
                  <option value="PEDESTRIAN">Pedestrian Impact</option>
                  <option value="ANGLE">Angle Collision</option>
                  <option value="TURNING">Crossing-Path Turning</option>
                  <option value="SIDESWIPE SAME DIRECTION">Sideswipe (Same Direction)</option>
                  <option value="PARKED MOTOR VEHICLE">Parked Motor Vehicle</option>
                  <option value="FIXED OBJECT">Fixed Object</option>
                  <option value="PEDALCYCLIST">Pedalcyclist (Bicycle)</option>
                  <option value="SIDESWIPE OPPOSITE DIRECTION">Sideswipe (Opposite Direction)</option>
                </select>
              </div>

              {/* 2. Roadway Configuration */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Roadway Configuration (Trafficway)
                </label>
                <select
                  value={form.trafficway_type}
                  onChange={(e) => setForm({ ...form, trafficway_type: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="DIVIDED - W/MEDIAN (NOT RAISED)">Divided with Median (Not Raised)</option>
                  <option value="NOT DIVIDED">Not Divided (Two-Way)</option>
                  <option value="DIVIDED - W/MEDIAN BARRIER">Divided with Physical Barrier</option>
                  <option value="ONE-WAY">One-Way Street</option>
                  <option value="FOUR WAY">Four-Way Intersection</option>
                  <option value="T-INTERSECTION">T-Intersection</option>
                  <option value="PARKING LOT">Parking Lot / Non-Trafficway</option>
                  <option value="ALLEY">Alley</option>
                </select>
              </div>

              {/* 3. OSM Road Class */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Nearest Roadway Class (OSM)
                </label>
                <select
                  value={form.osm_highway_type}
                  onChange={(e) => setForm({ ...form, osm_highway_type: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="secondary">Secondary Collector</option>
                  <option value="primary">Primary Arterial</option>
                  <option value="residential">Residential Local Street</option>
                  <option value="tertiary">Tertiary Corridor</option>
                  <option value="motorway">Motorway / Expressway</option>
                  <option value="trunk">Trunk Highway</option>
                  <option value="unclassified">Unclassified Road</option>
                </select>
              </div>

              {/* 4. Lighting Condition */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Lighting Condition
                </label>
                <select
                  value={form.lighting_condition}
                  onChange={(e) => setForm({ ...form, lighting_condition: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="DAYLIGHT">Daylight</option>
                  <option value="DARKNESS, LIGHTED ROAD">Darkness, Lighted Road</option>
                  <option value="DARKNESS">Darkness (Unlit)</option>
                  <option value="DUSK">Dusk</option>
                  <option value="DAWN">Dawn</option>
                </select>
              </div>

              {/* 5. Weather Condition */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Weather Condition
                </label>
                <select
                  value={form.weather_condition}
                  onChange={(e) => setForm({ ...form, weather_condition: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="CLEAR">Clear</option>
                  <option value="RAIN">Rain</option>
                  <option value="SNOW">Snow</option>
                  <option value="CLOUDY/OVERCAST">Cloudy / Overcast</option>
                  <option value="FOG/SMOKE/HAZE">Fog / Smoke / Haze</option>
                  <option value="FREEZING RAIN/DRIZZLE">Freezing Rain / Drizzle</option>
                </select>
              </div>

              {/* 6. Posted Speed Limit */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-semibold text-slate-700">Posted Speed Limit</label>
                  <span className="font-bold font-mono text-teal-700">{form.posted_speed_limit} mph</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="65"
                  step="5"
                  value={form.posted_speed_limit}
                  onChange={(e) => setForm({ ...form, posted_speed_limit: parseInt(e.target.value) })}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>15 mph</span>
                  <span>30 mph (Default)</span>
                  <span>65 mph</span>
                </div>
              </div>

              {/* 7. Hour of Day */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-semibold text-slate-700">Time of Day (Hour: 0–23)</label>
                  <span className="font-bold font-mono text-slate-800">{form.hour}:00</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="23"
                  step="1"
                  value={form.hour}
                  onChange={(e) => setForm({ ...form, hour: parseInt(e.target.value) })}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>00:00 (Midnight)</span>
                  <span>14:00 (2 PM)</span>
                  <span>23:00 (11 PM)</span>
                </div>
              </div>

              {/* 8. Day of Week */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Day of Week</label>
                <select
                  value={form.dayofweek}
                  onChange={(e) => setForm({ ...form, dayofweek: parseInt(e.target.value) })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="0">Monday</option>
                  <option value="1">Tuesday</option>
                  <option value="2">Wednesday</option>
                  <option value="3">Thursday</option>
                  <option value="4">Friday</option>
                  <option value="5">Saturday</option>
                  <option value="6">Sunday</option>
                </select>
              </div>

              {/* 9. Month */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Month of Incident</label>
                <select
                  value={form.month}
                  onChange={(e) => setForm({ ...form, month: parseInt(e.target.value) })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="1">January</option>
                  <option value="2">February</option>
                  <option value="3">March</option>
                  <option value="4">April</option>
                  <option value="5">May</option>
                  <option value="6">June</option>
                  <option value="7">July</option>
                  <option value="8">August</option>
                  <option value="9">September</option>
                  <option value="10">October</option>
                  <option value="11">November</option>
                  <option value="12">December</option>
                </select>
              </div>

              {/* 10. Day of Month */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Day of Month (1–31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={form.day}
                  onChange={(e) => setForm({ ...form, day: parseInt(e.target.value) || 1 })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* 11. One-Way Street Toggle */}
            <div className="flex items-center gap-2.5 pt-1">
              <input
                type="checkbox"
                id="osm_oneway"
                checked={form.osm_oneway}
                onChange={(e) => setForm({ ...form, osm_oneway: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
              />
              <label htmlFor="osm_oneway" className="text-xs text-slate-700 font-medium cursor-pointer">
                One-Way Street Segment (OSM oneway attribute)
              </label>
            </div>

            {/* Form Actions: Predict & Reset */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Scenario
              </button>

              <button
                type="submit"
                disabled={isPredicting}
                className="px-6 py-2.5 bg-teal-600 hover:bg-teal-500 active:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition disabled:opacity-50"
              >
                <Brain className={`w-4 h-4 ${isPredicting ? "animate-spin" : ""}`} />
                {isPredicting ? "Computing Inference..." : "Predict Outcome"}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: PREDICTION RESULTS, EXPLANATIONS & RECOMMENDATIONS (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {predictionResult ? (
            <div className="space-y-4">
              {/* 3. Prediction Result Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-600" />
                    <h3 className="font-bold text-sm text-slate-900">Predicted Outcome</h3>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {predictionResult.computation_time_ms.toFixed(1)} ms
                  </span>
                </div>

                {/* Outcome Badge */}
                <div
                  className={`p-4 rounded-xl border flex items-center gap-3.5 ${
                    predictionResult.prediction === 1
                      ? "bg-rose-50/70 border-rose-200 text-rose-950"
                      : "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      predictionResult.prediction === 1
                        ? "bg-rose-100 text-rose-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {predictionResult.prediction === 1 ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-70 block">
                      Predicted Classification:
                    </span>
                    <div className="font-bold text-base leading-tight">
                      {predictionResult.prediction === 1 ? "Injury Likely" : "Injury Unlikely"}
                    </div>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        predictionResult.risk_tier.includes("High")
                          ? "bg-rose-600 text-white"
                          : predictionResult.risk_tier.includes("Elevated")
                          ? "bg-rose-100 text-rose-800"
                          : predictionResult.risk_tier.includes("Moderate")
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      Risk Tier: {predictionResult.risk_tier}
                    </span>
                  </div>
                </div>

                {/* Probability Meter & Threshold Marker */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">Model-Estimated Probability:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {predictionResult.probability_percentage.toFixed(1)}%
                    </span>
                  </div>

                  <div className="relative w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className={`h-full transition-all duration-500 ${
                        predictionResult.probability >= 0.47
                          ? "bg-gradient-to-r from-amber-500 to-rose-600"
                          : "bg-gradient-to-r from-teal-500 to-emerald-500"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(3, predictionResult.probability_percentage))}%`,
                      }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-slate-500 pt-0.5">
                    <span>0% (No Injury)</span>
                    <span className="font-semibold text-teal-700">Decision Threshold: 47.0%</span>
                    <span>100% (Injury)</span>
                  </div>
                </div>

                {/* Model and Threshold Info */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Model Used:</span>
                    <span className="font-semibold text-slate-800">Random Forest (+ OSM Features)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Decision Threshold:</span>
                    <span className="font-mono font-semibold text-slate-800">0.47 (Calibrated on Validation)</span>
                  </div>
                  <p className="text-[10px] text-slate-500 italic pt-1 border-t border-slate-200 mt-1">
                    * Estimated probability reflects empirical feature correlation on historical crash records; it is not a causal guarantee.
                  </p>
                </div>
              </div>

              {/* 4. Why this result? (SHAP Contributing Factors) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-sm text-slate-900">Why this result? (Key Contributing Factors)</h3>
                </div>

                {predictionResult.contributing_factors && predictionResult.contributing_factors.length > 0 ? (
                  <div className="space-y-2">
                    {predictionResult.contributing_factors.map((factor, idx) => (
                      <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">{factor.factor_name}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                              factor.influence_direction === "increases_injury_risk"
                                ? "bg-rose-100 text-rose-800"
                                : factor.influence_direction === "decreases_injury_risk"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {factor.influence_direction === "increases_injury_risk" ? (
                              <TrendingUp className="w-3 h-3 text-rose-600" />
                            ) : (
                              <TrendingDown className="w-3 h-3 text-emerald-600" />
                            )}
                            {factor.influence_direction === "increases_injury_risk"
                              ? "Increases Risk"
                              : "Decreases Risk"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{factor.rationale}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">
                    Feature values are distributed near sample medians without extreme positive or negative drivers.
                  </p>
                )}
              </div>

              {/* 5. Recommended Actions & Contextual Alerts */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-3">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  Recommended Engineering Actions
                </h3>

                {/* Contextual Alert Banner */}
                {predictionResult.prediction === 1 ? (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Elevated Severity Advisory: </span>
                      Incident attributes exceed the 47% injury threshold. Prioritize infrastructure interventions on this corridor.
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Standard Risk Profile: </span>
                      Incident dynamics align with property-damage history under calibrated decision threshold.
                    </div>
                  </div>
                )}

                {/* Practical Suggestions */}
                <div className="space-y-2 pt-1">
                  {recommendations.map((rec, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-0.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">{rec.title}</span>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">{rec.domain}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{rec.desc}</p>
                    </div>
                  ))}
                </div>

                <p className="text-[10px] text-slate-400 italic pt-1">
                  * Policy Note: Recommendations are rule-based engineering guidelines grounded in roadway standards, distinct from empirical model SHAP attributions.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-8 text-center text-slate-500">
              <Brain className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs">Select inputs and click "Predict Outcome" to run inference.</p>
            </div>
          )}
        </div>
      </div>

      {/* 6. Compact Model Performance Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-slate-900">
              Model Family Performance Comparison (Holdout Test N = 9,855)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified evaluation metrics on identical holdout partition across candidate model families.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
            Research Evaluation Benchmark
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4">Model Architecture</th>
                <th className="py-2.5 px-3">Decision Threshold</th>
                <th className="py-2.5 px-3">Test F1 Score</th>
                <th className="py-2.5 px-3">Test ROC-AUC</th>
                <th className="py-2.5 px-3">Test Accuracy</th>
                <th className="py-2.5 px-3">Test Precision</th>
                <th className="py-2.5 px-3">Test Recall</th>
                <th className="py-2.5 px-3">Interactive Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* Row 1: Random Forest (Active Deployed Model) */}
              <tr className="bg-teal-50/40 font-medium hover:bg-teal-50/60 transition">
                <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                  <span>Random Forest (+ OSM Road Features)</span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-600 text-white">
                    Deployed
                  </span>
                </td>
                <td className="py-3 px-3 font-mono font-bold text-teal-800">
                  {deployedModel ? deployedModel.decision_threshold.toFixed(2) : "0.47"}
                </td>
                <td className="py-3 px-3 font-mono font-bold text-slate-900">
                  {deployedModel ? deployedModel.metrics.f1_score.toFixed(4) : "0.4547"}
                </td>
                <td className="py-3 px-3 font-mono">
                  {deployedModel ? deployedModel.metrics.roc_auc.toFixed(4) : "0.7606"}
                </td>
                <td className="py-3 px-3 font-mono">
                  {deployedModel ? (deployedModel.metrics.accuracy * 100).toFixed(1) : "79.4"}%
                </td>
                <td className="py-3 px-3 font-mono">
                  {deployedModel ? deployedModel.metrics.precision.toFixed(4) : "0.4262"}
                </td>
                <td className="py-3 px-3 font-mono">
                  {deployedModel ? deployedModel.metrics.recall.toFixed(4) : "0.4872"}
                </td>
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    Live Inference Active
                  </span>
                </td>
              </tr>

              {/* Row 2: Logistic Regression (Offline Research Benchmark) */}
              <tr className="hover:bg-slate-50 transition">
                <td className="py-3 px-4 text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                  <span>Logistic Regression (L2 Regularized)</span>
                </td>
                <td className="py-3 px-3 font-mono text-slate-600">0.60</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.4900</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.7893</td>
                <td className="py-3 px-3 font-mono text-slate-800">79.1%</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.4482</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.5404</td>
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    <Lock className="w-3 h-3 text-slate-400" />
                    Offline Benchmark
                  </span>
                </td>
              </tr>

              {/* Row 3: XGBoost (Offline Research Benchmark) */}
              <tr className="hover:bg-slate-50 transition">
                <td className="py-3 px-4 text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                  <span>XGBoost Gradient Boosting</span>
                </td>
                <td className="py-3 px-3 font-mono text-slate-600">0.25</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.4888</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.7888</td>
                <td className="py-3 px-3 font-mono text-slate-800">80.4%</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.4732</td>
                <td className="py-3 px-3 font-mono text-slate-800">0.5055</td>
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    <Lock className="w-3 h-3 text-slate-400" />
                    Offline Benchmark
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="p-3.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600 leading-relaxed">
          <strong>Note on Model Deployment & Metrics: </strong>
          Only the Random Forest pipeline (<code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-800">urbanpulse_rf_expanded_crash_osm.joblib</code>) is deployed for live single-scenario scoring. Logistic Regression and XGBoost are research benchmark models whose test-set metrics are recorded above, but their live interactive endpoints are disabled because their pipeline weights were not serialized to disk. Test metrics measure aggregate cohort quality across 9,855 holdout crashes, distinct from single-scenario probability.
        </div>
      </div>

      {/* 7. Exploratory Next-Day Crash Prediction Pilot (Small Separate Section) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Prospective Next-Day Crash Occurrence Pilot (Experiment B)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Target: Binary occurrence of ≥1 crash in 0.01° grid cell (~1.1 km × 0.8 km) on the next calendar day.
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-amber-700" />
            Exploratory Pilot — Not Approved for Operational Dispatch
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Pilot Test F1</span>
              <span className="font-bold font-mono text-base text-slate-900">
                {pilotModel ? (pilotModel.metrics.f1_score * 100).toFixed(2) : "56.39"}%
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Threshold 0.38</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Pilot ROC-AUC</span>
              <span className="font-bold font-mono text-base text-slate-900">
                {pilotModel ? pilotModel.metrics.roc_auc.toFixed(4) : "0.7228"}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Spatial holdout</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Test Records</span>
              <span className="font-bold font-mono text-base text-slate-900">21,952</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Panel grid-days</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 block uppercase font-bold">Gain vs Persistence</span>
              <span className="font-bold font-mono text-base text-emerald-700">+12.08 pp</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">Baseline F1: 44.22%</span>
            </div>
          </div>

          <div className="text-xs">
            <button
              onClick={() => setShowPilotDetails(!showPilotDetails)}
              className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-slate-900 transition"
            >
              <span>Why Live Dispatch Inference is Intentionally Disabled</span>
              {showPilotDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showPilotDetails && (
              <ul className="mt-2 space-y-1.5 text-slate-600 pt-2 border-t border-slate-200">
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    <strong>68.8% Zero-Crash Spatial Sparsity:</strong> Across Chicago, nearly 69% of grid-days experience zero collisions. Live operational dispatching would trigger prohibitive false alarm rates.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    <strong>Absence of Real-Time Exposure Data:</strong> Vehicle Miles Traveled (VMT) and pedestrian traffic volumes are not available in real time. Without exposure data, models risk predicting traffic density rather than intrinsic hazard.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    <strong>Evaluation Boundary:</strong> Evaluated on a 5-month panel (May – October 2026); performance may not generalize across winter conditions or multi-year structural changes.
                  </span>
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
