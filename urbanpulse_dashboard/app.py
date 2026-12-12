from __future__ import annotations

import json, io, math

from pathlib import Path

from datetime import datetime

import numpy as np

import pandas as pd

import streamlit as st

import plotly.express as px

import plotly.graph_objects as go
import requests
import os
import time

# -------------------- Project paths / artifact discovery --------------------

def find_project_root() -> Path:

    candidates = [Path.cwd(), Path.cwd().parent, Path(__file__).resolve().parent, Path(__file__).resolve().parent.parent]

    for p in candidates:

        if (p / "data").exists() and (p / "reports").exists():

            return p

    # common Windows folder if the app is run from project root or dashboard folder

    return Path.cwd()

PROJECT_ROOT = find_project_root()

REPORTS = PROJECT_ROOT / "reports"

DATA = PROJECT_ROOT / "data"

EXPERIMENTS = PROJECT_ROOT / "experiments"

st.set_page_config(page_title="UrbanPulse | City Intelligence", page_icon="🏙️", layout="wide", initial_sidebar_state="expanded")

# Optional periodic rerun. If package is unavailable, manual refresh still works.
try:
    from streamlit_autorefresh import st_autorefresh
    st_autorefresh(interval=60_000, key="urbanpulse_live_refresh")
except Exception:
    pass

LIVE_CRASH_URL = "https://data.cityofchicago.org/resource/85ca-t3if.json"
LIVE_REQUEST_TIMEOUT = 15

# -------------------- Premium but restrained visual system --------------------

st.markdown("""

<style>

@import url('https\://fonts.googleapis.com/css2?family=DM+Sans:wght\@400;500;600;700&family=Manrope:wght\@400;500;600;700;800&display=swap');

:root { --bg:#F4F7FB; --surface:#FFFFFF; --ink:#142337; --muted:#64748B; --line:#E2E8F0; --teal:#0F766E; --teal2:#14B8A6; --navy:#10243A; --amber:#B7791F; }

html, body, [class*="css"] { font-family:'DM Sans',sans-serif; }

.stApp { background:var(--bg); color:var(--ink); }

[data-testid="stHeader"] { background:rgba(244,247,251,.86); }

[data-testid="stSidebar"] { background:linear-gradient(180deg,#10243A 0%,#142E45 100%); border-right:1px solid rgba(255,255,255,.08); }

[data-testid="stSidebar"] * { color:#E7F0F7 !important; }

[data-testid="stSidebar"] [data-testid="stRadio"] label { padding:8px 10px; border-radius:9px; }

[data-testid="stSidebar"] [data-testid="stRadio"] label:hover { background:rgba(255,255,255,.08); }

h1,h2,h3 { font-family:'Manrope',sans-serif !important; letter-spacing:-.035em; color:#142337; }

h1 { font-weight:800 !important; }

h2,h3 { font-weight:700 !important; }

p, li, label, .stMarkdown { line-height:1.55; }

.block-container { padding-top:1.5rem; padding-bottom:3rem; max-width:1500px; }

.hero { background:linear-gradient(120deg,#10243A 0%,#164E63 56%,#0F766E 100%); border-radius:22px; padding:28px 30px; color:white; box-shadow:0 12px 28px rgba(16,36,58,.12); margin-bottom:22px; }

.hero h1 { color:white !important; font-size:2.05rem !important; margin:0 0 7px 0; }

.hero p { color:#D9E9F0; margin:0; font-size:1rem; max-width:850px; }

.eyebrow { text-transform:uppercase; letter-spacing:.17em; font-size:.70rem; font-weight:700; color:#5EEAD4; margin-bottom:9px; }

.kpi { background:white; border:1px solid #E3EAF2; border-radius:16px; padding:17px 18px; min-height:122px; box-shadow:0 3px 12px rgba(16,36,58,.035); }

.kpi-label { color:#64748B; font-size:.78rem; font-weight:600; margin-bottom:10px; }

.kpi-value { color:#142337; font-family:'Manrope',sans-serif; font-size:1.72rem; font-weight:800; line-height:1.15; }

.kpi-foot { color:#718096; font-size:.75rem; margin-top:8px; }

.panel { background:white; border:1px solid #E3EAF2; border-radius:16px; padding:18px 20px; box-shadow:0 3px 12px rgba(16,36,58,.03); }

.note { border-left:4px solid #0F766E; background:#E9F7F5; border-radius:9px; padding:12px 15px; color:#214A50; font-size:.88rem; }

.warn { border-left:4px solid #D69E2E; background:#FFF8E8; border-radius:9px; padding:12px 15px; color:#744210; font-size:.88rem; }

.small-muted { color:#64748B; font-size:.82rem; }

div[data-testid="stMetric"] { background:#fff; border:1px solid #E3EAF2; border-radius:14px; padding:13px 16px; }

div[data-testid="stMetricLabel"] { color:#64748B; }

.stButton button, .stDownloadButton button { border-radius:10px; font-weight:600; border:1px solid #CBD5E1; }

.stButton button[kind="primary"] { background:#0F766E; border-color:#0F766E; }

hr { border-color:#E2E8F0; }

footer {visibility:hidden;}

</style>

""", unsafe_allow_html=True)

# -------------------- Safe artifact utilities --------------------

def rel(p: Path) -> str:

    try: return str(p.relative_to(PROJECT_ROOT))

    except Exception: return str(p)

def first_file(paths):

    for p in paths:

        if p.exists() and p.is_file(): return p

    return None

def read_csv(path: Path | None) -> pd.DataFrame:

    if not path: return pd.DataFrame()

    try: return pd.read_csv(path, low_memory=False)

    except Exception: return pd.DataFrame()

def read_json(path: Path | None):

    if not path: return None

    try: return json.loads(path.read_text(encoding="utf-8"))

    except Exception: return None

def existing_artifacts():

    candidates = [

        ("Crash records", DATA/"processed/chicago_crashes_clean.csv", "Processed Chicago crash dataset"),

        ("Crash + weather", DATA/"processed/chicago_crashes_with_weather.csv", "Weather-enriched crash data"),

        ("Crash + PM2.5", DATA/"processed/chicago_crashes_weather_pm25.csv", "Environmental integration output"),

        ("Crash + road features", DATA/"processed/chicago_crashes_with_osm_features.csv", "OpenStreetMap road features"),

        ("Road graph", DATA/"raw/openstreetmap/chicago_road_network.graphml", "OpenStreetMap road network"),

        ("Model comparison", REPORTS/"final_model_comparison.csv", "Injury-model comparison"),

        ("Future-crash validation", REPORTS/"future_crash_validation/baseline_and_tuning_comparison.csv", "Future recorded-crash pilot comparison"),

        ("SHAP global importance", REPORTS/"shap_global_importance.png", "Saved explainability plot"),

        ("Dependency graph", REPORTS/"urbanpulse_dependency_graph.png", "Saved cross-domain graph"),

        ("Recommendations", REPORTS/"urbanpulse_rule_based_recommendations.csv", "Rule-based review signals"),

        ("Agent evaluation", REPORTS/"agent_evaluation_summary.json", "Agent tests and benchmark summary"),

        ("Crash manifest", DATA/"manifests/chicago_crashes_manifest.json", "Data source metadata"),

    ]

    rows=[]

    for name,p,desc in candidates:

        size = ""

        if p.exists():

            try: size=f"{p.stat().st_size/1024:,.0f} KB"

            except Exception: pass

        rows.append({"Artifact":name,"Status":"Available" if p.exists() else "Missing","Path":rel(p),"Description":desc,"Size":size})

    return pd.DataFrame(rows)

@st.cache_data(show_spinner=False)

def load_crash_data(path_str: str, mtime: float):

    p=Path(path_str)

    df=pd.read_csv(p,low_memory=False)

    # normalize common column names

    lower={str(c).strip().lower():c for c in df.columns}

    def choose(*names):

        for n in names:

            if n.lower() in lower: return lower[n.lower()]

        return None

    t=choose("crash_date","date","timestamp","crash_datetime")

    lat=choose("latitude","lat")

    lon=choose("longitude","lon","lng")

    if t:

        df["_up_date"]=pd.to_datetime(df[t],errors="coerce")

    if lat: df["_up_lat"]=pd.to_numeric(df[lat],errors="coerce")

    if lon: df["_up_lon"]=pd.to_numeric(df[lon],errors="coerce")

    # target/known label if available

    injury=choose("injuries_total","injuries_total_model","injuries_fatal")

    if injury: df["_up_injury"]=pd.to_numeric(df[injury],errors="coerce").fillna(0).gt(0)

    return df

def fmt_num(x, digits=0):

    try:

        if pd.isna(x): return "—"

        return f"{float(x):,.{digits}f}"

    except Exception: return "—"

def hero(title, subtitle, eyebrow="CITY INTELLIGENCE"):

    st.markdown(f'<div class="hero"><div class="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>',unsafe_allow_html=True)

def kpi(label,value,foot="",accent=""):

    st.markdown(f'<div class="kpi"><div class="kpi-label">{label}</div><div class="kpi-value">{value}</div><div class="kpi-foot">{foot}</div></div>',unsafe_allow_html=True)

def section(title, subtitle=None):

    st.subheader(title)

    if subtitle: st.caption(subtitle)

def find_crash_csv():

    return first_file([

        DATA/"processed/chicago_crashes_spatial_ready.csv",

        DATA/"processed/chicago_crashes_with_osm_features.csv",

        DATA/"processed/chicago_crashes_weather_pm25.csv",

        DATA/"processed/chicago_crashes_clean.csv",

        DATA/"raw/chicago_crashes/chicago_crashes_sample.csv",

    ])


@st.cache_data(ttl=60, show_spinner=False)
def fetch_live_crashes(limit: int = 5000):
    """Fetch the newest public Chicago crash records; cache briefly to avoid API overload."""
    params = {"$limit": int(limit), "$order": "crash_date DESC"}
    response = requests.get(LIVE_CRASH_URL, params=params, timeout=LIVE_REQUEST_TIMEOUT)
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, list):
        raise ValueError("Unexpected response format from Chicago Data Portal.")
    df = pd.DataFrame(payload)
    if not df.empty:
        if "crash_date" in df:
            df["crash_date"] = pd.to_datetime(df["crash_date"], errors="coerce")
        for col in ("latitude", "longitude", "injuries_total"):
            if col in df:
                df[col] = pd.to_numeric(df[col], errors="coerce")
    return df, datetime.now().astimezone().isoformat(timespec="seconds")

def render_live_status():
    st.subheader("Live feed · Chicago crash records")
    st.caption("Source: Chicago Data Portal public Socrata API. This is live source retrieval, not a guarantee that the authority publishes every crash immediately.")
    try:
        live_df, fetched_at = fetch_live_crashes()
        latest = live_df["crash_date"].max() if "crash_date" in live_df else pd.NaT
        total = len(live_df)
        injury_rate = None
        if "injuries_total" in live_df:
            injury_rate = (pd.to_numeric(live_df["injuries_total"], errors="coerce").fillna(0) > 0).mean() * 100
        c1, c2, c3 = st.columns(3)
        with c1: st.metric("Latest records fetched", f"{total:,}")
        with c2: st.metric("Latest source event", latest.strftime("%Y-%m-%d %H:%M") if pd.notna(latest) else "Unavailable")
        with c3: st.metric("Injury-related share in fetched rows", f"{injury_rate:.1f}%" if injury_rate is not None else "Unavailable")
        st.caption(f"Last successful API fetch: {fetched_at}")
        if pd.notna(latest):
            age_hours = max(0.0, (pd.Timestamp.now(tz=latest.tz) - latest).total_seconds()/3600) if latest.tz is not None else max(0.0, (pd.Timestamp.now().tz_localize(None)-latest).total_seconds()/3600)
            if age_hours > 72:
                st.warning(f"The newest source event is approximately {age_hours/24:.1f} days old. Treat the feed as delayed/stale, not live operational coverage.")
            else:
                st.success("The source has returned recent records. Verify publication latency before operational use.")
        # Transparent data-derived signal, not an operational emergency alert.
        if "crash_date" in live_df:
            valid = live_df.dropna(subset=["crash_date"]).copy()
            now = pd.Timestamp.now(tz=valid["crash_date"].dt.tz) if valid["crash_date"].dt.tz is not None else pd.Timestamp.now().tz_localize(None)
            last24 = valid[valid["crash_date"] >= now - pd.Timedelta(hours=24)]
            prev24 = valid[(valid["crash_date"] < now - pd.Timedelta(hours=24)) & (valid["crash_date"] >= now - pd.Timedelta(hours=48))]
            if len(prev24) >= 10:
                change = (len(last24)-len(prev24))/len(prev24)*100
                if change >= 25:
                    st.warning(f"Review signal: fetched records in the last 24 hours are {change:.1f}% higher than the previous 24-hour window ({len(last24)} vs {len(prev24)}). Check source completeness and exposure before action.")
                elif change <= -25:
                    st.info(f"Coverage check: fetched records in the last 24 hours are {abs(change):.1f}% lower than the previous 24-hour window ({len(last24)} vs {len(prev24)}). This may reflect reporting delay.")
                else:
                    st.caption(f"No large change signal under the current comparison rule: {len(last24)} records in the latest 24-hour window vs {len(prev24)} in the prior window.")
            else:
                st.info("Not enough records in the comparison window to generate a 24-hour change signal.")
        with st.expander("Inspect newest source records"):
            st.dataframe(live_df.head(100), use_container_width=True, hide_index=True)
        return {"status":"available","fetched_at":fetched_at,"rows":total,"latest_event":str(latest) if pd.notna(latest) else None}
    except Exception as e:
        st.error(f"Live crash feed unavailable: {type(e).__name__}: {e}")
        st.caption("Historical artifacts remain available. The dashboard does not label historical data as live when the API fails.")
        return {"status":"unavailable","error":str(e)}

def plot_theme(fig, height=None):

    fig.update_layout(template="plotly_white",paper_bgcolor="rgba(0,0,0,0)",plot_bgcolor="rgba(0,0,0,0)",

                      font=dict(family="DM Sans, sans-serif",color="#334155",size=12),

                      margin=dict(l=10,r=10,t=35,b=10),legend_title_text="")

    if height: fig.update_layout(height=height)

    return fig

# -------------------- Sidebar --------------------

with st.sidebar:

    st.markdown("## 🏙️ UrbanPulse")

    st.markdown("<div style='font-size:.78rem;color:#B8CCD9!important;margin-top:-10px;margin-bottom:20px'>CROSS-DOMAIN URBAN RISK INTELLIGENCE</div>",unsafe_allow_html=True)

    page=st.radio("WORKSPACE",[

        "City Overview","Geographic Risk Explorer","Prediction Lab","Cross-Domain Analysis",

        "Explainable AI","Recommendations & Alerts","Network & Simulation","Data Upload & Quality","Provenance & Health"

    ],label_visibility="visible")

    st.markdown("---")

    st.markdown("**Study area**")

    st.caption("Chicago, Illinois · Research prototype")

    st.markdown("---")

    st.caption("Evidence-first decision support. Not an emergency dispatch system.")

    if st.button("Refresh artifact scan",use_container_width=True):

        st.cache_data.clear()

        st.rerun()

# -------------------- Load available artifacts --------------------

artifact_df=existing_artifacts()

crash_path=find_crash_csv()

crashes=pd.DataFrame()

load_error=None

if crash_path:

    try: crashes=load_crash_data(str(crash_path),crash_path.stat().st_mtime)

    except Exception as e: load_error=str(e)

future_metrics=read_csv(REPORTS/"future_crash_validation/baseline_and_tuning_comparison.csv")

injury_metrics=read_csv(REPORTS/"final_model_comparison.csv")

if injury_metrics.empty:

    injury_metrics=read_csv(EXPERIMENTS/"evaluation/urbanpulse_unified_model_comparison.csv")

recommendations=read_csv(REPORTS/"urbanpulse_rule_based_recommendations.csv")

agent_summary=read_json(REPORTS/"agent_evaluation_summary.json")

validity=read_json(REPORTS/"urbanpulse_model_validity_audit.json")

# common filters only for loaded crash data

filtered=crashes.copy()

if not crashes.empty:

    if "_up_date" in crashes:

        dates=crashes["_up_date"].dropna()

        if not dates.empty:

            with st.sidebar:

                st.markdown("**Explore date range**")

                date_range=st.date_input("Crash dates",value=(dates.min().date(),dates.max().date()),min_value=dates.min().date(),max_value=dates.max().date())

            if isinstance(date_range,(tuple,list)) and len(date_range)==2:

                filtered=filtered[filtered["_up_date"].dt.date.between(date_range[0],date_range[1])]

    # optional categorical filter

    crash_type=next((c for c in filtered.columns if str(c).lower() in ["first_crash_type","crash_type","collision_type"]),None)

    if crash_type and filtered[crash_type].nunique(dropna=True) <= 80:

        with st.sidebar:

            opts=sorted(filtered[crash_type].dropna().astype(str).unique().tolist())

            selected=st.multiselect("Crash type",opts,default=[])

        if selected: filtered=filtered[filtered[crash_type].astype(str).isin(selected)]

# -------------------- Pages --------------------

if page=="City Overview":

    hero("City risk, made understandable.","A decision-support workspace for exploring recorded crash patterns, environmental context, model evidence, and review priorities.","OPERATIONS OVERVIEW")

    render_live_status()
    with st.expander("How UrbanPulse was implemented", expanded=False):
        st.markdown("""
        **Data integration:** Chicago crash records are enriched with NOAA weather observations, OpenAQ PM2.5 observations, and OpenStreetMap road-network attributes where matches are available.

        **Data preparation:** timestamps, coordinates, missing values, and target eligibility are checked before downstream analysis. Coverage and matching limitations must be retained when interpreting results.

        **Agent-assisted integration:** validation, schema mapping, and integration agents are evaluated with tests and benchmark artifacts. Synthetic schema-mapping benchmark results must be labelled synthetic rather than generalized to all real sources.

        **Prediction experiments:** the injury task predicts injury conditional on a recorded crash. The separate future-crash pilot predicts whether a grid cell has a recorded crash on the next day. They are different targets and must not be combined in one vote.

        **Evaluation and explainability:** saved chronological model-comparison metrics and SHAP artifacts are displayed when present. SHAP indicates model associations, not causation.

        **Recommendations:** current recommendations are rule-based review signals derived from group-level patterns, not validated emergency alerts.
        """)


    if crash_path is None:

        st.warning("No crash dataset was detected. Run your existing data pipeline, or use Data Upload & Quality to inspect a file.")

    if load_error: st.error(f"Could not load crash data: {load_error}")

    total=len(filtered) if not filtered.empty else 0

    datecol=filtered["_up_date"] if "_up_date" in filtered else pd.Series(dtype="datetime64[ns]")

    valid_dates=datecol.dropna()

    injury_rate=filtered["_up_injury"].mean()*100 if "_up_injury" in filtered else np.nan

    coord_count=int(filtered[["_up_lat","_up_lon"]].dropna().shape[0]) if "_up_lat" in filtered and "_up_lon" in filtered else 0

    a,b,c,d=st.columns(4)

    with a: kpi("RECORDS IN CURRENT VIEW",fmt_num(total),"After sidebar filters")

    with b: kpi("INJURY-RELATED RECORDS",f"{injury_rate:.1f}%" if not pd.isna(injury_rate) else "Unavailable","Only if a compatible injury field exists")

    with c: kpi("MAPPABLE RECORDS",fmt_num(coord_count),"Rows with valid coordinates")

    with d: kpi("AVAILABLE DATA SOURCES",str(int((artifact_df.Status=="Available").sum())),f"of {len(artifact_df)} tracked artifacts")

    st.write("")

    left,right=st.columns([1.35,1])

    with left:

        section("Recorded crashes over time","Counts from the selected dataset and filters; these are observed records, not forecasts.")

        if "_up_date" in filtered and filtered["_up_date"].notna().any():

            ts=filtered.dropna(subset=["_up_date"]).assign(Day=lambda x:x["_up_date"].dt.date).groupby("Day").size().reset_index(name="Recorded crashes")

            freq=st.selectbox("Time aggregation",["Daily","Weekly","Monthly"],index=1,key="overview_freq")

            ts["Day"]=pd.to_datetime(ts["Day"])

            if freq=="Weekly": ts=ts.set_index("Day").resample("W")["Recorded crashes"].sum().reset_index()

            elif freq=="Monthly": ts=ts.set_index("Day").resample("MS")["Recorded crashes"].sum().reset_index()

            fig=px.line(ts,x="Day",y="Recorded crashes",markers=False)

            fig.update_traces(line=dict(color="#0F766E",width=3),fill="tozeroy",fillcolor="rgba(20,184,166,.10)")

            st.plotly_chart(plot_theme(fig,320),use_container_width=True)

        else: st.info("Timestamp column unavailable; time trend cannot be computed.")

    with right:

        section("Data readiness","Current artifact discovery, not an assumption that all data are complete.")

        counts=artifact_df.Status.value_counts().rename_axis("Status").reset_index(name="Artifacts")

        fig=px.pie(counts,names="Status",values="Artifacts",hole=.68,color="Status",color_discrete_map={"Available":"#0F766E","Missing":"#D7E0EA"})

        fig.update_traces(textinfo="label+value",sort=False)

        st.plotly_chart(plot_theme(fig,250),use_container_width=True)

        st.caption("Availability means a file exists. It does not certify source coverage or freshness.")

    st.markdown('<div class="warn"><b>Research guardrail:</b> the crash source has previously been downloaded as a 50,000-row extract. Verify its temporal completeness before interpreting zero-count areas as safe. Injury risk and future-crash occurrence are separate prediction tasks.</div>',unsafe_allow_html=True)

    section("Decision queue","Existing recommendation artifacts, if present.")

    if not recommendations.empty:

        st.dataframe(recommendations.head(10),use_container_width=True,hide_index=True)

    else: st.info("No saved recommendation table found yet. The dashboard will not invent priority areas.")

elif page=="Geographic Risk Explorer":

    hero("Geographic Risk Explorer","Explore recorded crash concentrations and compare areas using transparent filters. Map markers represent observed records, not validated forecasts.","PLACE-BASED ANALYSIS")

    if filtered.empty or "_up_lat" not in filtered or "_up_lon" not in filtered:

        st.warning("A dataset with latitude and longitude is required for the map. Upload and validate one under Data Upload & Quality.")

    else:

        geo=filtered.dropna(subset=["_up_lat","_up_lon"]).copy()

        geo=geo[geo["_up_lat"].between(41.60,42.10)&geo["_up_lon"].between(-88.00,-87.40)]

        st.caption(f"Displaying {len(geo):,} mappable records from {len(filtered):,} filtered rows. Geographic bounds are a Chicago-focused plausibility check.")

        max_points=st.slider("Maximum map points",100,10000,2500,step=100)

        if len(geo)>max_points: geo=geo.sample(max_points,random_state=42)

        colorcol=next((c for c in geo.columns if str(c).lower() in ["first_crash_type","crash_type"]),None)

        fig=px.scatter_map(geo,lat="_up_lat",lon="_up_lon",color=colorcol if colorcol else None,

            hover_data=[c for c in ["_up_date", "first_crash_type","traffic_control_device","weather_condition","roadway_surface_cond"] if c in geo.columns],

            zoom=9,center={"lat":41.8781,"lon":-87.6298},height=590,opacity=.55)

        fig.update_layout(map_style="carto-positron",map=dict(center={"lat":41.8781,"lon":-87.6298},zoom=9))

        st.plotly_chart(plot_theme(fig),use_container_width=True)

        if "first_crash_type" in geo.columns:

            st.write("**Crash-type distribution in mapped records**")

            ct=geo["first_crash_type"].fillna("Unknown").value_counts().head(12).sort_values()

            st.plotly_chart(plot_theme(px.bar(ct,x=ct.values,y=ct.index,orientation="h",labels={"x":"Records","y":"Crash type"})),use_container_width=True)

        st.markdown('<div class="note">For authority use, hotspot ranking should eventually include exposure (traffic volume), severity, uncertainty, and reporting coverage—not raw crash counts alone.</div>',unsafe_allow_html=True)

elif page=="Prediction Lab":

    hero("Prediction Lab","Compare saved evaluation results by target. Results are loaded from your reports; no metrics are fabricated when an artifact is missing.","MODEL EVIDENCE")

    st.markdown('<div class="warn"><b>Do not combine unlike targets.</b> Injury prediction estimates injury conditional on a recorded crash. The future-crash pilot estimates a recorded crash in a grid cell on the next day. They must not be majority-voted together.</div>',unsafe_allow_html=True)

    for title,df,desc in [

        ("Future recorded-crash pilot",future_metrics,"Next-day recorded-crash occurrence at grid-cell/day level. Exploratory labels depend on extract coverage."),

        ("Crash-injury model comparison",injury_metrics,"Injury prediction conditional on a crash being present in the dataset. Check columns to confirm test metrics and feature set.")

    ]:

        section(title,desc)

        if df.empty:

            st.info(f"No saved result found for {title}. Expected report path is missing.")

        else:

            st.dataframe(df,use_container_width=True,hide_index=True)

            metriccol=next((c for c in df.columns if str(c).lower() in ["f1","test_f1"]),None)

            modelcol=next((c for c in df.columns if str(c).lower() in ["model","model_name"]),None)

            if metriccol and modelcol:

                chartdf=df.copy()

                chartdf[metriccol]=pd.to_numeric(chartdf[metriccol],errors="coerce")

                chartdf=chartdf.dropna(subset=[metriccol])

                if not chartdf.empty:

                    fig=px.bar(chartdf,x=modelcol,y=metriccol,color=metriccol,color_continuous_scale=["#B8DAD6","#0F766E"],text_auto=".3f",labels={metriccol:"F1 score",modelcol:"Model"})

                    st.plotly_chart(plot_theme(fig,300),use_container_width=True)

    st.subheader("Confidence and ensemble readiness")

    st.info("A saved evaluation CSV is not a deployable prediction model. Per-record scores and voting should be enabled only after the serialized model, exact preprocessing/features, and probability calibration are registered. The current dashboard does not fabricate per-area confidence scores.")

    st.markdown("**Suggested ensemble rule once models are compatible:** calibrate each model on validation data, compare validation performance, then use a validation-selected weighted probability average. Show model disagreement alongside the ensemble score.")

elif page=="Cross-Domain Analysis":

    hero("Cross-Domain Analysis","Explore how recorded crash patterns vary alongside available weather, air-quality, and road-network attributes.","HETEROGENEOUS DATA")

    path_options=[

        ("Crash + weather",DATA/"processed/chicago_crashes_with_weather.csv"),

        ("Crash + weather + PM2.5",DATA/"processed/chicago_crashes_weather_pm25.csv"),

        ("Crash + road features",DATA/"processed/chicago_crashes_with_osm_features.csv"),

    ]

    labels=[n for n,p in path_options if p.exists()]

    if not labels: st.warning("No integrated cross-domain datasets were detected.")

    else:

        selected=st.selectbox("Integrated dataset",labels)

        path=dict(path_options)[selected]

        df=read_csv(path)

        st.caption(f"Loaded {len(df):,} rows · {len(df.columns)} columns · {rel(path)}")

        cols=df.columns.tolist()

        numeric=df.select_dtypes(include=np.number).columns.tolist()

        c1,c2=st.columns(2)

        with c1:

            x=st.selectbox("Variable A",numeric,index=0 if numeric else None,key="cross_x") if numeric else None

        with c2:

            y=st.selectbox("Variable B",numeric,index=min(1,len(numeric)-1) if len(numeric)>1 else 0,key="cross_y") if numeric else None

        if x and y and x!=y:
            sample = df[[x, y]].replace([np.inf, -np.inf], np.nan).dropna()

            if len(sample) > 5000:
                sample = sample.sample(5000, random_state=42)

            fig = px.scatter(
                sample,
                x=x,
                y=y,
                opacity=0.45,
                labels={x: x, y: y},
            )

            # Add a linear trend line using NumPy only.
            # This avoids the optional statsmodels dependency.
            if len(sample) > 2 and sample[x].nunique() > 1:
                x_values = sample[x].to_numpy(dtype=float)
                y_values = sample[y].to_numpy(dtype=float)

                valid = np.isfinite(x_values) & np.isfinite(y_values)
                x_values = x_values[valid]
                y_values = y_values[valid]

                if len(x_values) > 2 and np.ptp(x_values) > 0:
                    slope, intercept = np.polyfit(x_values, y_values, 1)
                    line_x = np.linspace(x_values.min(), x_values.max(), 100)
                    line_y = slope * line_x + intercept

                    fig.add_trace(
                        go.Scatter(
                            x=line_x,
                            y=line_y,
                            mode="lines",
                            name="Linear trend",
                            line=dict(color="#0F766E", width=3),
                        )
                    )

                    st.plotly_chart(
                        plot_theme(fig, 420),
                        use_container_width=True,
                    )

                    corr = sample[x].corr(sample[y])
                    st.metric(
                        "Pearson correlation (exploratory)",
                        f"{corr:.3f}" if not pd.isna(corr) else "Unavailable",
                        help="Association only; not evidence of causation.",
                    )


        st.write("**Column completeness**")

        completeness=pd.DataFrame({"Column":df.columns,"Missing %":[round(df[c].isna().mean()*100,2) for c in df.columns]})

        st.dataframe(completeness.sort_values("Missing %",ascending=False).head(25),use_container_width=True,hide_index=True)

        st.markdown('<div class="warn">Environmental measurements may come from a single monitor or daily station. Do not imply that they represent exact conditions at every crash location and timestamp.</div>',unsafe_allow_html=True)

elif page=="Explainable AI":

    hero("Explainable AI","Inspect saved model explanations and understand which features influenced the model outputs.","TRANSPARENCY")

    img_candidates=[

        ("SHAP global importance",REPORTS/"shap_global_importance.png"),

        ("SHAP summary plot",REPORTS/"shap_summary.png"),

        ("Recommendation traceability graph",REPORTS/"urbanpulse_recommendation_traceability_graph.png"),

    ]

    cols=st.columns(2)

    for i,(name,p) in enumerate(img_candidates):

        with cols[i%2]:

            st.subheader(name)

            if p.exists(): st.image(str(p),use_container_width=True)

            else: st.info(f"Artifact missing: {rel(p)}")

    imp_path=REPORTS/"shap_feature_importance.csv"

    imp=read_csv(imp_path)

    if not imp.empty:

        st.subheader("Feature importance table")

        st.dataframe(imp,use_container_width=True,hide_index=True)

        numeric=imp.select_dtypes(include=np.number).columns.tolist()

        featurecol=next((c for c in imp.columns if c.lower() in ["feature","feature_name"]),imp.columns[0])

        valuecol=next((c for c in numeric if "importance" in c.lower() or "mean_abs" in c.lower()),numeric[0] if numeric else None)

        if valuecol:

            plot=imp.sort_values(valuecol).tail(20)

            st.plotly_chart(plot_theme(px.bar(plot,x=valuecol,y=featurecol,orientation="h",labels={valuecol:"Importance",featurecol:"Feature"})),use_container_width=True)

    st.markdown('<div class="note">SHAP explains model behavior, not cause and effect. Confirm that the plotted model and feature schema match the evaluated model before treating the plot as an explanation of that evaluation.</div>',unsafe_allow_html=True)

elif page=="Recommendations & Alerts":

    hero("Recommendations & Alerts","Prioritize human review using saved rule-based signals, and make the evidence behind each signal visible.","DECISION SUPPORT")

    if recommendations.empty:

        st.warning("Recommendation artifact not found. Run the existing recommendation-generation workflow first.")

    else:

        df=recommendations.copy()

        search=st.text_input("Search recommendations",placeholder="Search area, category, or reason...")

        if search:

            mask=df.astype(str).apply(lambda col:col.str.contains(search,case=False,na=False)).any(axis=1)

            df=df[mask]

        allcols=df.columns.tolist()

        prioritycol=next((c for c in allcols if any(k in c.lower() for k in ["priority","risk","recommendation","action","reason"])),None)

        st.caption(f"{len(df):,} recommendation rows shown from saved artifact.")

        st.dataframe(df,use_container_width=True,hide_index=True)

        st.download_button("Download filtered review queue",df.to_csv(index=False).encode("utf-8"),file_name="urbanpulse_review_queue.csv",mime="text/csv")

        st.markdown('<div class="warn">These are review signals, not verified emergency alerts. A real operational alert needs calibrated thresholds, data freshness checks, false-alarm evaluation, and human approval.</div>',unsafe_allow_html=True)

elif page=="Network & Simulation":

    hero("Network & Scenario Studio","Explore the saved urban dependency graphs and configure what-if analysis without pretending that unimplemented dynamics are validated.","SYSTEM RELATIONSHIPS")

    graph_paths=[

        ("Urban dependency graph",REPORTS/"urbanpulse_dependency_graph.png"),

        ("Recommendation traceability graph",REPORTS/"urbanpulse_recommendation_traceability_graph.png"),

    ]

    cols=st.columns(2)

    for i,(name,p) in enumerate(graph_paths):

        with cols[i]:

            st.subheader(name)

            if p.exists(): st.image(str(p),use_container_width=True)

            else: st.info(f"Missing graph: {rel(p)}")

    edge_path=first_file([REPORTS/"urbanpulse_dependency_edges.csv",EXPERIMENTS/"urbanpulse_dependency_edges.csv"])

    if edge_path:

        edges=read_csv(edge_path)

        st.subheader("Dependency edge explorer")

        st.caption(f"Loaded {len(edges):,} saved edges from {rel(edge_path)}.")

        st.dataframe(edges.head(300),use_container_width=True,hide_index=True)

        st.download_button("Download dependency edges",edges.to_csv(index=False).encode(),file_name="urbanpulse_dependency_edges.csv",mime="text/csv")

    st.subheader("What-if configuration")

    c1,c2,c3=st.columns(3)

    with c1: lookback=st.slider("Historical lookback (days)",1,30,7)

    with c2: grid=st.select_slider("Grid resolution",options=["0.005°","0.01°","0.02°"],value="0.01°")

    with c3: factor=st.slider("Scenario adjustment (%)",-50,50,0,step=5)

    st.write({"lookback_days":lookback,"grid_resolution":grid,"scenario_adjustment_pct":factor})

    st.info("These controls define a scenario configuration only. No prediction is recalculated until a real model or explicit graph propagation function is connected. A video-like simulation should animate documented edge/node dynamics, not decorative movement.")

elif page=="Data Upload & Quality":

    hero("Data Upload & Quality Control","Inspect a new CSV or JSON dataset before integrating it. Uploaded files are profiled in memory and do not overwrite project data.","DATA GOVERNANCE")

    uploaded=st.file_uploader("Upload CSV or JSON",type=["csv","json"],help="Maximum recommended size: 20 MB.")

    if uploaded:

        try:

            raw=uploaded.getvalue()

            if len(raw)>20*1024*1024: st.error("File exceeds 20 MB. Please use a smaller extract.")

            else:

                df=pd.read_csv(io.BytesIO(raw),low_memory=False) if uploaded.name.lower().endswith(".csv") else pd.read_json(io.BytesIO(raw))

                if df.empty: st.warning("Dataset is empty.")

                else:

                    a,b,c,d=st.columns(4)

                    with a: kpi("ROWS",fmt_num(len(df)),"Uploaded dataset")

                    with b: kpi("COLUMNS",fmt_num(len(df.columns)),"Schema width")

                    with c: kpi("DUPLICATE ROWS",fmt_num(df.duplicated().sum()),"Exact duplicate rows")

                    with d: kpi("MISSING CELLS",fmt_num(df.isna().sum().sum()),"Across all columns")

                    st.subheader("Preview")

                    st.dataframe(df.head(100),use_container_width=True,hide_index=True)

                    profile=pd.DataFrame({"Column":df.columns.astype(str),"Type":[str(x) for x in df.dtypes],"Missing":[int(df[c].isna().sum()) for c in df.columns],"Missing %":[round(df[c].isna().mean()*100,2) for c in df.columns],"Unique":[int(df[c].nunique(dropna=True)) for c in df.columns]})

                    st.subheader("Column profile")

                    st.dataframe(profile.sort_values("Missing %",ascending=False),use_container_width=True,hide_index=True)

                    st.download_button("Download quality report",profile.to_csv(index=False).encode("utf-8"),file_name="urbanpulse_uploaded_data_quality.csv",mime="text/csv")

                    lower={str(c).lower():c for c in df.columns}

                    lat=lower.get("latitude",lower.get("lat")); lon=lower.get("longitude",lower.get("lon",lower.get("lng")))

                    if lat and lon:

                        xy=df[[lat,lon]].apply(pd.to_numeric,errors="coerce").dropna()

                        st.write(f"Coordinate completeness: {len(xy):,}/{len(df):,} rows")

                        if len(xy):

                            st.write(f"Latitude range: {xy[lat].min():.4f} to {xy[lat].max():.4f} · Longitude range: {xy[lon].min():.4f} to {xy[lon].max():.4f}")

                    st.success("Profile generated. This does not merge or retrain any model.")

        except Exception as e: st.error(f"Could not parse upload: {e}")

elif page=="Provenance & Health":

    hero("Provenance & System Health","Understand which artifacts exist, where the dashboard found them, and which evidence is still missing.","AUDITABILITY")

    st.caption(f"Detected project root: `{PROJECT_ROOT}`")

    counts=artifact_df.Status.value_counts()

    a,b=st.columns(2)

    with a: st.metric("Artifacts available",int((artifact_df.Status=="Available").sum()))

    with b: st.metric("Artifacts missing",int((artifact_df.Status=="Missing").sum()))

    st.dataframe(artifact_df,use_container_width=True,hide_index=True)

    st.download_button("Download artifact inventory",artifact_df.to_csv(index=False).encode(),file_name="urbanpulse_artifact_inventory.csv",mime="text/csv")

    if agent_summary is not None:

        st.subheader("Agent evaluation summary")

        st.json(agent_summary)

    if validity is not None:

        st.subheader("Model validity audit")

        st.json(validity)

    st.subheader("Study limitations to retain in reports")

    st.markdown("""

    - Crash records are a limited extract; a row limit can bias temporal and spatial coverage.

    - Zero-crash grid-days are zero recorded events in the extract, not verified absence of crashes.

    - Injury prediction and future recorded-crash prediction are distinct tasks.

    - Weather and PM2.5 may not represent local conditions at each crash.

    - Model explanations describe learned associations and are not causal proof.

    - This prototype supports exploratory review, not emergency dispatch decisions.

    """)

st.markdown("---")

st.markdown("<div style='display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#718096;font-size:.75rem'><span>UrbanPulse · Cross-domain urban risk analytics</span><span>Evidence-first · Human review required · Prototype</span></div>",unsafe_allow_html=True)
