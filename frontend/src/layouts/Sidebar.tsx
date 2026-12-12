import React from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Brain,
  Database,
  Globe2,
  Layers,
  MapPin,
  Network,
  Scale,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tabId: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  backendHealthy: boolean;
  artifactsAvailable: number;
  artifactsTotal: number;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  status: "active" | "planned";
  category: "operations" | "analytics" | "governance";
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  backendHealthy,
  artifactsAvailable,
  artifactsTotal,
}) => {
  const navItems: NavItem[] = [
    // Operations & Ingestion
    { id: "overview", label: "City Overview", icon: <BarChart3 className="w-4 h-4" />, status: "active", category: "operations" },
    { id: "live_centre", label: "Live Data Centre", icon: <Activity className="w-4 h-4" />, status: "active", category: "operations" },
    { id: "data_workspace", label: "Data Workspace", icon: <Database className="w-4 h-4" />, status: "active", category: "operations" },
    
    // Analytics & Modeling
    { id: "geo_explorer", label: "Geographic Risk Explorer", icon: <MapPin className="w-4 h-4" />, status: "active", category: "analytics" },
    { id: "cross_domain", label: "Cross-Domain Studio", icon: <Network className="w-4 h-4" />, status: "active", category: "analytics" },
    { id: "research_evaluation", label: "Research Evaluation", icon: <Scale className="w-4 h-4" />, status: "active", category: "analytics" },
    { id: "prediction_lab", label: "Prediction Lab", icon: <Brain className="w-4 h-4" />, status: "active", category: "analytics" },
    { id: "explainability", label: "Explainable AI", icon: <Layers className="w-4 h-4" />, status: "active", category: "analytics" },
    { id: "alerts", label: "Alerts & Investigations", icon: <AlertTriangle className="w-4 h-4" />, status: "active", category: "analytics" },
    { id: "network_scenarios", label: "Network & Scenarios", icon: <Network className="w-4 h-4" />, status: "active", category: "analytics" },
    
    // Governance & Assistants
    { id: "assistant", label: "UrbanPulse Assistant", icon: <Bot className="w-4 h-4" />, status: "active", category: "governance" },
    { id: "provenance", label: "Provenance & Health", icon: <ShieldCheck className="w-4 h-4" />, status: "active", category: "governance" },
  ];

  return (
    <aside
      className={`bg-gradient-to-b from-[#10243A] to-[#142E45] text-slate-100 flex flex-col justify-between border-r border-slate-800 transition-all duration-300 z-30 select-none ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-600 to-teal-400 flex items-center justify-center shadow-md shadow-teal-900/30 shrink-0">
              <Globe2 className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <div className="font-display font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                  UrbanPulse
                  <span className="text-[10px] font-semibold bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1.5 py-0.2 rounded">
                    v0.1
                  </span>
                </div>
                <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                  Urban Intelligence
                </div>
              </div>
            )}
          </div>
          <button
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Study Context Badge */}
        {!collapsed && (
          <div className="px-4 py-3 border-b border-white/5 bg-white/[0.02]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-teal-400/90 mb-1">
              Active Study Domain
            </div>
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              Chicago, IL (Cook County)
            </div>
          </div>
        )}

        {/* Navigation Items */}
        <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-220px)]">
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            const isPlanned = item.status === "planned";

            return (
              <button
                key={item.id}
                onClick={() => !isPlanned && onSelectTab(item.id)}
                disabled={isPlanned}
                title={collapsed ? `${item.label} (${isPlanned ? "Planned" : "Active"})` : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all text-left relative ${
                  isActive
                    ? "bg-teal-700/80 text-white font-semibold shadow-sm border border-teal-500/40"
                    : isPlanned
                    ? "text-slate-400/80 hover:text-slate-300 cursor-not-allowed hover:bg-white/[0.02]"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
              >
                <span className={`shrink-0 ${isActive ? "text-teal-200" : "text-slate-400"}`}>
                  {item.icon}
                </span>

                {!collapsed && (
                  <div className="flex items-center justify-between flex-1 truncate">
                    <span className="truncate">{item.label}</span>
                    {isPlanned && (
                      <span className="text-[9px] font-medium bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                        Planned
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer System Status */}
      <div className="p-3 border-t border-white/10 bg-black/10">
        {!collapsed ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[11px]">Backend API</span>
              <span className="flex items-center gap-1.5 text-[11px] font-medium">
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendHealthy ? "bg-emerald-400 shadow-sm shadow-emerald-500/50" : "bg-rose-400"
                  }`}
                />
                <span className={backendHealthy ? "text-emerald-300" : "text-rose-300"}>
                  {backendHealthy ? "Connected" : "Offline"}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[11px]">Artifacts Scan</span>
              <span className="text-teal-300 font-semibold text-[11px]">
                {artifactsAvailable}/{artifactsTotal} Ready
              </span>
            </div>
          </div>
        ) : (
          <div className="flex justify-center" title={`Backend: ${backendHealthy ? "Connected" : "Offline"}`}>
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                backendHealthy ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />
          </div>
        )}
      </div>
    </aside>
  );
};
