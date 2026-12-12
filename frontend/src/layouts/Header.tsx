import React from "react";
import { RefreshCw, Radio, Clock, Database } from "lucide-react";
import { LiveFeedResponse } from "../types/analytics";

interface HeaderProps {
  title: string;
  subtitle: string;
  dateRangeStr?: string;
  lastUpdatedStr?: string;
  onRefresh: () => void;
  isRefreshing: boolean;
  liveFeedData: LiveFeedResponse | null;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  dateRangeStr,
  lastUpdatedStr,
  onRefresh,
  isRefreshing,
  liveFeedData,
}) => {
  const isLiveAvailable = liveFeedData?.status === "available";
  const isLiveDelayed = liveFeedData?.status === "delayed";

  return (
    <header className="h-20 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-20 shrink-0 sticky top-0 shadow-sm">
      {/* Title & Context */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-0.5">
          <span>UrbanPulse</span>
          <span>/</span>
          <span className="text-teal-700">Operations</span>
          <span>/</span>
          <span className="text-slate-800">{title}</span>
        </div>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-extrabold text-slate-900 font-display tracking-tight">
            {title}
          </h1>
          {dateRangeStr && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              <Database className="w-3 h-3 text-slate-500" />
              {dateRangeStr}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 hidden sm:block truncate max-w-xl">
          {subtitle}
        </p>
      </div>

      {/* Actions & Status */}
      <div className="flex items-center gap-4">
        {/* Live Feed Status Beacon */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-slate-50 text-xs">
          <Radio
            className={`w-3.5 h-3.5 ${
              isLiveAvailable
                ? "text-emerald-500 animate-pulse"
                : isLiveDelayed
                ? "text-amber-500"
                : "text-rose-500"
            }`}
          />
          <div className="text-[11px]">
            <span className="font-semibold text-slate-700">Chicago Socrata API: </span>
            <span
              className={`font-bold capitalize ${
                isLiveAvailable
                  ? "text-emerald-600"
                  : isLiveDelayed
                  ? "text-amber-600"
                  : "text-rose-600"
              }`}
            >
              {liveFeedData?.status || "Checking..."}
            </span>
            {liveFeedData?.source_latency_hours !== undefined && liveFeedData?.source_latency_hours !== null && (
              <span className="text-slate-400 ml-1">({liveFeedData.source_latency_hours}h ago)</span>
            )}
          </div>
        </div>

        {/* Last updated indicator */}
        {lastUpdatedStr && (
          <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Updated: {lastUpdatedStr}</span>
          </div>
        )}

        {/* Real Refresh Button */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh datasets and live feed"
          className="flex items-center gap-2 px-3.5 py-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white rounded-lg text-xs font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">Refresh Data</span>
        </button>
      </div>
    </header>
  );
};
