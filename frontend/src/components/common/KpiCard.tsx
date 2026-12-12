import React from "react";
import { Info } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  tooltip?: string;
  icon?: React.ReactNode;
  accent?: "teal" | "amber" | "slate" | "crimson";
  loading?: boolean;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtitle,
  tooltip,
  icon,
  accent = "teal",
  loading = false,
}) => {
  const accentClasses = {
    teal: "text-teal-700 bg-teal-50 border-teal-100",
    amber: "text-amber-800 bg-amber-50 border-amber-100",
    slate: "text-slate-700 bg-slate-50 border-slate-200",
    crimson: "text-rose-700 bg-rose-50 border-rose-100",
  }[accent];

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-pulse min-h-[128px]">
        <div className="flex justify-between items-start mb-3">
          <div className="h-4 bg-slate-200 rounded w-28"></div>
          <div className="h-8 w-8 bg-slate-100 rounded-lg"></div>
        </div>
        <div className="h-8 bg-slate-200 rounded w-36 mb-2"></div>
        <div className="h-3 bg-slate-100 rounded w-48"></div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow transition-shadow relative group">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          {label}
          {tooltip && (
            <span className="cursor-help relative group/tooltip" title={tooltip}>
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 transition-colors" />
            </span>
          )}
        </span>
        {icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${accentClasses}`}>
            {icon}
          </div>
        )}
      </div>

      <div className="text-2xl lg:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
        {value}
      </div>

      {subtitle && (
        <p className="text-xs text-slate-500 mt-2 font-medium leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
};
