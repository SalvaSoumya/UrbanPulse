import React, { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { CityOverviewPage } from "../pages/CityOverviewPage";
import { GeographicExplorerPage } from "../pages/GeographicExplorerPage";
import { CrossDomainPage } from "../pages/CrossDomainPage";
import { DataWorkspacePage } from "../pages/DataWorkspacePage";
import { ExplainabilityPage } from "../pages/ExplainabilityPage";
import { ResearchEvaluationPage } from "../pages/ResearchEvaluationPage";
import { ProvenanceHealthPage } from "../pages/ProvenanceHealthPage";
import { LiveDataCentrePage } from "../pages/LiveDataCentrePage";
import { PredictionLabPage } from "../pages/PredictionLabPage";
import { AlertsPage } from "../pages/AlertsPage";
import { NetworkScenariosPage } from "../pages/NetworkScenariosPage";
import { AssistantPage } from "../pages/AssistantPage";
import { analyticsApi } from "../services/analyticsApi";
import {
  LiveFeedResponse,
  OverviewAnalyticsResponse,
  SystemHealthResponse,
} from "../types/analytics";

export const AppLayout: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<string>("overview");
  const [collapsed, setCollapsed] = useState<boolean>(false);

  // Application Data States
  const [overviewData, setOverviewData] = useState<OverviewAnalyticsResponse | null>(null);
  const [liveFeedData, setLiveFeedData] = useState<LiveFeedResponse | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealthResponse | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isRefreshingLive, setIsRefreshingLive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchOverview = async (forceRefresh = false) => {
    try {
      const data = await analyticsApi.getOverview(forceRefresh);
      setOverviewData(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load historical analytics.");
    }
  };

  const fetchLive = async (forceRefresh = false) => {
    setIsRefreshingLive(true);
    try {
      const live = await analyticsApi.getLiveFeed(5000, forceRefresh);
      setLiveFeedData(live);
    } catch (err: any) {
      // Live feed errors are surfaced inside the live panel rather than crashing the overview
      console.warn("Live feed poll error:", err);
    } finally {
      setIsRefreshingLive(false);
    }
  };

  const fetchHealth = async () => {
    try {
      const health = await analyticsApi.getSystemHealth();
      setSystemHealth(health);
    } catch {
      // ignore
    }
  };

  const loadAll = async (forceRefresh = false) => {
    setIsRefreshing(true);
    await Promise.allSettled([
      fetchOverview(forceRefresh),
      fetchLive(forceRefresh),
      fetchHealth(),
    ]);
    setLastUpdated(new Date());
    setIsLoading(false);
    setIsRefreshing(false);
  };

  useEffect(() => {
    loadAll(false);
    // Poll live feed every 60 seconds
    const interval = setInterval(() => {
      fetchLive(false);
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    loadAll(true);
  };

  const formattedDateRange = overviewData
    ? `${overviewData.date_min} to ${overviewData.date_max}`
    : undefined;

  const formattedLastUpdated = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : undefined;

  // Header titles
  let pageTitle = "City Overview";
  let pageSubtitle = "Observed crash patterns, data enrichment coverage, and live Chicago ingestion health.";
  if (currentTab === "geo_explorer") {
    pageTitle = "Geographic Risk Explorer";
    pageSubtitle = "Spatial crash distribution, collision type filtering, and density mapping across Chicago.";
  } else if (currentTab === "cross_domain") {
    pageTitle = "Cross-Domain Studio";
    pageSubtitle = "Bivariate empirical associations, linear regression trendlines, and feature missingness analysis.";
  } else if (currentTab === "data_workspace") {
    pageTitle = "Data Integration Workspace";
    pageSubtitle = "Agent-assisted multi-source discovery, semantic schema mapping, and cardinality-guarded joins.";
  } else if (currentTab === "research_evaluation") {
    pageTitle = "Research Evaluation & Comparative Analysis";
    pageSubtitle = "Empirical verification of integration reliability and cross-domain predictive performance under strict protocol.";
  } else if (currentTab === "explainability") {
    pageTitle = "Explainable AI & Risk Attribution";
    pageSubtitle = "Verified Random Forest evaluation metrics, SHAP feature importance, and retrospective risk explanations.";
  } else if (currentTab === "live_centre") {
    pageTitle = "Live Data Centre & Ingestion Feeds";
    pageSubtitle = "External feed monitoring, local snapshot tracking, freshness latency, and verified ingestion status.";
  } else if (currentTab === "prediction_lab") {
    pageTitle = "Prediction Lab & Model Exploration";
    pageSubtitle = "Interactive inference using validated models, transparent risk tiering, and rigorous scientific boundary governance.";
  } else if (currentTab === "provenance") {
    pageTitle = "Provenance & System Health";
    pageSubtitle = "Cryptographic SHA-256 dataset inventory, pipeline lineage, historical integration runs, and backend service verification.";
  } else if (currentTab === "alerts") {
    pageTitle = "Alerts & Investigations";
    pageSubtitle = "Empirical safety alerts, threshold breaches, incident dossiers, and multi-tier evidence classification.";
  } else if (currentTab === "network_scenarios") {
    pageTitle = "Road Network & Counterfactual Scenarios";
    pageSubtitle = "OpenStreetMap network risk profiles, high-incident arterial corridors, and hypothetical intervention simulations.";
  } else if (currentTab === "assistant") {
    pageTitle = "UrbanPulse Grounded Assistant";
    pageSubtitle = "Deterministic, local-artifact-grounded Q&A with cryptographic citations, dataset metadata, and zero external telemetry.";
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      {/* Navy Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        backendHealthy={systemHealth?.status === "healthy"}
        artifactsAvailable={systemHealth?.artifacts_available ?? 12}
        artifactsTotal={systemHealth?.artifacts_tracked ?? 12}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <Header
          title={pageTitle}
          subtitle={pageSubtitle}
          dateRangeStr={formattedDateRange}
          lastUpdatedStr={formattedLastUpdated}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          liveFeedData={liveFeedData}
        />

        {/* Scrollable Content View */}
        <main className="flex-1 overflow-y-auto">
          {currentTab === "overview" && (
            <CityOverviewPage
              overviewData={overviewData}
              liveFeedData={liveFeedData}
              isLoading={isLoading}
              error={error}
              onRetry={() => loadAll(true)}
              onRefreshLive={() => fetchLive(true)}
              isRefreshingLive={isRefreshingLive}
            />
          )}

          {currentTab === "live_centre" && <LiveDataCentrePage />}

          {currentTab === "geo_explorer" && <GeographicExplorerPage />}

          {currentTab === "cross_domain" && <CrossDomainPage />}

          {currentTab === "data_workspace" && <DataWorkspacePage />}

          {currentTab === "research_evaluation" && <ResearchEvaluationPage />}

          {currentTab === "prediction_lab" && <PredictionLabPage />}

          {currentTab === "explainability" && <ExplainabilityPage />}

          {currentTab === "provenance" && <ProvenanceHealthPage />}

          {currentTab === "alerts" && <AlertsPage />}

          {currentTab === "network_scenarios" && <NetworkScenariosPage />}

          {currentTab === "assistant" && <AssistantPage />}
        </main>
      </div>
    </div>
  );
};
