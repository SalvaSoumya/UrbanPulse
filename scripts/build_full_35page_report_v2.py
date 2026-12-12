import os
import sys
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether, PageBreak, HRFlowable
)
from reportlab.pdfgen import canvas

PROJECT_ROOT = Path(__file__).resolve().parents[1]
PDF_PATH = PROJECT_ROOT / "docs" / "UrbanPulse_Complete_Project_Report.pdf"

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from scripts.deep_chapters_data_v2 import CHAPS_V2

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_decorations(self, page_count):
        if self._pageNumber == 1:
            return  # Suppress headers/footers on cover page

        self.saveState()
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#2C3E50"))

        # Running Header
        self.drawString(45, 804, "UrbanPulse: Cross-Domain Explainable Predictive Analytics Framework")
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#7F8C8D"))
        self.drawRightString(550, 804, "Technical Project Report | M.Tech (CSE - Data Science)")
        self.setStrokeColor(colors.HexColor("#BDC3C7"))
        self.setLineWidth(0.6)
        self.line(45, 796, 550, 796)

        # Running Footer
        self.line(45, 45, 550, 45)
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#7F8C8D"))
        self.drawString(45, 33, "Confidential & Academic Release  -  Implementation Freeze & Verified Benchmark")
        self.setFont("Helvetica-Bold", 8)
        self.setFillColor(colors.HexColor("#1A5276"))
        self.drawRightString(550, 33, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()


def build_full_report():
    doc = SimpleDocTemplate(
        str(PDF_PATH),
        pagesize=A4,
        leftMargin=43,
        rightMargin=43,
        topMargin=54,
        bottomMargin=54,
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'CoverTitle', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=21, leading=25,
        textColor=colors.HexColor('#1B4F72'), alignment=1, spaceAfter=8
    )
    subtitle_style = ParagraphStyle(
        'CoverSubtitle', parent=styles['Normal'],
        fontName='Helvetica', fontSize=10.5, leading=14.5,
        textColor=colors.HexColor('#2C3E50'), alignment=1, spaceAfter=16
    )
    meta_style = ParagraphStyle(
        'CoverMeta', parent=styles['Normal'],
        fontName='Helvetica', fontSize=8.5, leading=12.5,
        textColor=colors.HexColor('#34495E'), alignment=1
    )
    h1_style = ParagraphStyle(
        'Heading1_Custom', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=13, leading=16,
        textColor=colors.HexColor('#1A5276'), spaceBefore=12, spaceAfter=5, keepWithNext=True
    )
    h2_style = ParagraphStyle(
        'Heading2_Custom', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=10, leading=13,
        textColor=colors.HexColor('#21618C'), spaceBefore=8, spaceAfter=3, keepWithNext=True
    )
    h3_style = ParagraphStyle(
        'Heading3_Custom', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=9, leading=11.5,
        textColor=colors.HexColor('#2874A6'), spaceBefore=6, spaceAfter=2, keepWithNext=True
    )
    body_style = ParagraphStyle(
        'Body_Custom', parent=styles['Normal'],
        fontName='Helvetica', fontSize=8.2, leading=11.5,
        textColor=colors.HexColor('#2C3E50'), spaceAfter=5
    )
    bullet_style = ParagraphStyle(
        'Bullet_Custom', parent=body_style,
        leftIndent=12, firstLineIndent=-8, spaceAfter=3.5
    )
    callout_style = ParagraphStyle(
        'Callout_Custom', parent=styles['Normal'],
        fontName='Helvetica-Oblique', fontSize=7.8, leading=11,
        textColor=colors.HexColor('#1B4F72')
    )
    caption_style = ParagraphStyle(
        'Caption_Custom', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=7.2, leading=9.2,
        textColor=colors.HexColor('#566573'), alignment=1, spaceBefore=4, spaceAfter=7
    )
    table_cell_style = ParagraphStyle(
        'TableCell', parent=styles['Normal'],
        fontName='Helvetica', fontSize=6.8, leading=8.8,
        textColor=colors.HexColor('#2C3E50')
    )
    table_header_style = ParagraphStyle(
        'TableHeader', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=6.8, leading=8.8,
        textColor=colors.white, alignment=1
    )

    story = []

    def p(text):
        story.append(Paragraph(text, body_style))

    def bullet(text):
        story.append(Paragraph(f"• {text}", bullet_style))

    def add_fig(img_rel, caption, w=460, h=180):
        ipath = PROJECT_ROOT / img_rel
        if ipath.exists():
            img = Image(str(ipath), width=w, height=h)
            story.append(KeepTogether([
                img,
                Paragraph(f"<b>Figure:</b> {caption}", caption_style)
            ]))
        else:
            story.append(Paragraph(f"<i>[Figure {caption}  -  Image missing at {img_rel}]</i>", caption_style))

    def add_table_box(data, col_widths, is_header=True):
        t = Table(data, colWidths=col_widths)
        ts = [
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#BDC3C7')),
            ('TOPPADDING', (0,0), (-1,-1), 1.5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 1.5),
            ('LEFTPADDING', (0,0), (-1,-1), 2.5),
            ('RIGHTPADDING', (0,0), (-1,-1), 2.5),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8F9F9')]),
        ]
        if is_header:
            ts.append(('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1A5276')))
            ts.append(('ALIGN', (0,0), (-1,0), 'CENTER'))
        t.setStyle(TableStyle(ts))
        story.append(t)
        story.append(Spacer(1, 4))

    # ==================== COVER PAGE ====================
    story.append(Spacer(1, 20))
    story.append(Paragraph("URBANPULSE RESEARCH & ENGINEERING REPORT", ParagraphStyle('SuperTitle', parent=title_style, fontSize=11, leading=13, textColor=colors.HexColor('#D35400'))))
    story.append(Spacer(1, 4))
    story.append(Paragraph("UrbanPulse: A Cross-Domain Explainable Predictive Analytics Framework for Real-Time Smart City Intelligence", title_style))
    story.append(Spacer(1, 3))
    story.append(Paragraph("Comprehensive Architectural Design, Multi-Modal Data Engineering, Calibrated Ensemble Machine Learning, Game-Theoretic Explainability (TreeSHAP), Counterfactual Simulation, and Grounded Agentic AI", subtitle_style))
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="85%", thickness=2, color=colors.HexColor('#2980B9'), spaceAfter=15))

    meta_content = """
    <b>Candidate / Author:</b> Final-Year Student, Integrated Master of Technology (M.Tech)<br/>
    <b>Department & Discipline:</b> Department of Computer Science & Engineering (Specialization: Data Science)<br/>
    <b>Institutional Context:</b> Smart City Artificial Intelligence & Transportation Safety Systems Laboratory<br/>
    <b>Project Codebase Root:</b> <font name='Courier'>C:\\Users\\Hp\\Downloads\\UrbanPulse</font><br/>
    <b>Implementation Phase:</b> Implementation Freeze Verified (91/91 Unit & Integration Tests Passed)<br/>
    <b>Model Artifacts:</b> Retrospective Random Forest Champion (<font name='Courier'>urbanpulse_rf_expanded_crash_osm.joblib</font>)<br/>
    <b>Verification & Defense Date:</b> October 26, 2026<br/>
    <b>Document Classification:</b> Comprehensive Technical Report & Archival Engineering Manuscript
    """
    story.append(Paragraph(meta_content, meta_style))
    story.append(Spacer(1, 20))

    exec_summary_box = """<b>Executive Overview:</b> Municipal traffic safety management has long been hindered by static, retrospective reporting systems that document crash casualties without providing calibrated predictive risk assessment, transparent algorithmic explanations, or counterfactual policy modeling. <b>UrbanPulse</b> is an operational, cross-domain predictive analytics framework that unifies 50,000 raw Chicago police crash records, 42.6 MB of OpenStreetMap roadway graphs, NOAA hourly surface meteorology, and EPA PM2.5 air quality observations into a validated, high-integrity spatial-temporal parquet store. Using a KD-Tree spatial nearest-neighbor index, crashes are joined to physical roadway segments within a 50-meter Euclidean tolerance, successfully matching 49,385 records while discarding 615 invalid entries. A 15-experiment machine learning evaluation matrix across 5 representation tiers and 3 model families (Logistic Regression, Random Forest, XGBoost) using an out-of-sample temporal partition (31,535 train, 7,884 val, 9,855 test) established that an 11-feature Random Forest operating on expanded crash mechanics and OSM roadway geometry achieved a champion test F1-score of <b>0.4971</b>, ROC-AUC of <b>0.7868</b>, precision of <b>0.5014</b>, and recall of <b>0.4929</b> under a validation-calibrated threshold of 0.59 (with a reproduced model at threshold 0.47 achieving F1 = 0.4547 and ROC-AUC = 0.7606). The project rigorously demonstrates the <i>Accuracy Fallacy</i> under class imbalance, where a naive zero-rule baseline achieves 81.34% accuracy by trivially ignoring all injuries. Exact TreeSHAP feature attributions expose vulnerable road user collisions (pedestrians, cyclists) as dominant risk escalators and parked vehicle collisions as protective factors. The platform exposes seven operational modules: an interactive Prediction Lab, a TreeSHAP Explainability Explorer, a Geographic Risk Density Heatmap, a Road Network Counterfactual Scenarios Lab, an Automated Alerts and Case Investigation engine, a Grounded Conversational AI Assistant powered by a locally hosted Ollama (qwen2.5:latest) LLM governed by LangGraph retrieval guardrails, and an automated SHA-256 cryptographic provenance auditor."""
    
    abs_t = Table([[Paragraph(exec_summary_box, callout_style)]], colWidths=[490])
    abs_t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F4F6F7')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#BDC3C7')),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(abs_t)
    story.append(PageBreak())

    # ==================== TABLE OF CONTENTS ====================
    story.append(Paragraph("Table of Contents & Analytical Structure", h1_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#1A5276'), spaceAfter=6))
    
    t_toc_data = [
        [Paragraph("<b>Chapter Title</b>", table_header_style), Paragraph("<b>Core Thematic Focus & Detailed Sub-Modules</b>", table_header_style)],
        [Paragraph("1. Introduction and Context", table_cell_style), Paragraph("Municipal traffic safety background, descriptive vs predictive analytics, the four structural failures of conventional GIS.", table_cell_style)],
        [Paragraph("2. Problem Statement, Objectives, Scope & Contributions", table_cell_style), Paragraph("Mathematical formulation of severity classification, operational boundaries, explicit non-goals, verified contributions.", table_cell_style)],
        [Paragraph("3. Design Rationale, Architectural Philosophy & Prior Art", table_cell_style), Paragraph("Strict localism and data sovereignty, algorithmic humility, zero-mock engineering, comparison with Esri and notebooks.", table_cell_style)],
        [Paragraph("4. System Architecture & Modular Decomposition", table_cell_style), Paragraph("Three-tier architectural layout, Presentation Layer, Application Services Layer, Persistence & Engine Layer, physical paths.", table_cell_style)],
        [Paragraph("5. Technology Stack & Runtime Justifications", table_cell_style), Paragraph("FastAPI async runtime, React 18 / Vite / TypeScript, Scikit-learn pipelines, TreeSHAP, Ollama qwen2.5, LangGraph.", table_cell_style)],
        [Paragraph("6. Data Ingestion, Multi-Modal Sources & Profiling", table_cell_style), Paragraph("50k Chicago crash records, 42.6MB OSM GraphML, NOAA weather station USW00014819, EPA PM2.5, 615 dropped rows.", table_cell_style)],
        [Paragraph("7. Data Integration, Spatial Graph Joins & Alignment", table_cell_style), Paragraph("KD-Tree spatial nearest-neighbor search (<50m), temporal hourly weather alignment, agent vs conventional schema mapping.", table_cell_style)],
        [Paragraph("8. Data Preprocessing, Imputation & Feature Engineering", table_cell_style), Paragraph("The 11 core predictive features, ColumnTransformer pipeline (75 OHE + 5 scaled), strict physical data leakage prevention.", table_cell_style)],
        [Paragraph("9. Machine Learning Models & Training Pipeline", table_cell_style), Paragraph("Strict chronological partition (31.5k train, 7.8k val, 9.8k test), 15 controlled experiments matrix across 5 tiers and 3 model families.", table_cell_style)],
        [Paragraph("10. Model Evaluation, Threshold Calibration & Metrics", table_cell_style), Paragraph("Validation threshold tuning, the Illusion of Accuracy (81.34% naive baseline), PR-AUC, 0.59 vs 0.47 discrepancy reconciliation.", table_cell_style)],
        [Paragraph("11. Prediction Lab  -  Architecture & Inference", table_cell_style), Paragraph("11 frontend controls, REST serialization contract, in-memory pipeline execution, dynamic risk gauges, contributing factors.", table_cell_style)],
        [Paragraph("12. Explainable AI  -  TreeSHAP Formulation & Rankings", table_cell_style), Paragraph("Exact Shapley mathematics, N=100 reference background, global mean absolute SHAP rankings, real-time local waterfalls.", table_cell_style)],
        [Paragraph("13. Geographic Risk Explorer  -  Spatial Grids & Cartography", table_cell_style), Paragraph("0.01-degree spatial grid binning, crash density and mean probability aggregation, GeoJSON streaming, Leaflet choropleths.", table_cell_style)],
        [Paragraph("14. Road Network Scenarios  -  Counterfactual Interventions", table_cell_style), Paragraph("Synthetic feature perturbation engine, empirical median barrier case study (+3.50pp, -12 high-risk records), causal caveats.", table_cell_style)],
        [Paragraph("15. Alerts & Investigations Engine  -  Multi-Criteria Heuristics", table_cell_style), Paragraph("Civil safety heuristics, vulnerable road users, dynamic un-hardcoded metrics, stateful override persistence in JSON.", table_cell_style)],
        [Paragraph("16. Grounded Assistant  -  Local LLM & LangGraph Guardrails", table_cell_style), Paragraph("Ollama qwen2.5:latest integration, keep-alive 60m warmup, internal tool routing, strict grounding, deterministic fallbacks.", table_cell_style)],
        [Paragraph("17. Data Provenance, Cryptographic Hashing & Health", table_cell_style), Paragraph("Streaming SHA-256 byte manifests, lineage DAG graph construction, on-demand live re-verification, system health handler.", table_cell_style)],
        [Paragraph("18. Full-Stack Implementation Details & Directory Structure", table_cell_style), Paragraph("FastAPI router hierarchy, React component tree, Axios analyticsApi client, Pydantic DTOs, TypeScript interfaces.", table_cell_style)],
        [Paragraph("19. Verification, Quality Assurance & Test Execution", table_cell_style), Paragraph("Pytest 91-test full suite execution transcript, unit, integration, and agent testing evidence, build verification.", table_cell_style)],
        [Paragraph("20. Empirical Findings, Results & Multi-Domain Synthesis", table_cell_style), Paragraph("Empirical value of road topology (+0.25 ROC-AUC), pedestrian injury vulnerability, secondary weather catalysis.", table_cell_style)],
        [Paragraph("21. Security, Reliability, Reproducibility & Ethical AI", table_cell_style), Paragraph("Data privacy, input type sanitization, ethical constraints on predictive policing, Docker container reproducibility.", table_cell_style)],
        [Paragraph("22. Project Limitations & Threats to Validity", table_cell_style), Paragraph("Retrospective conditionality, missing OSM speed limits, single-city municipal bounding box, observational confounding.", table_cell_style)],
        [Paragraph("23. Future Research Directions & Prospective Forecasting", table_cell_style), Paragraph("Prospective Poisson / survival time-to-event modeling, roadside computer vision integration, federated multi-city models.", table_cell_style)],
        [Paragraph("24. Conclusion and Academic Summary", table_cell_style), Paragraph("Summary of delivered engineering artifacts, scientific rigor, implementation freeze sign-off.", table_cell_style)],
        [Paragraph("Appendices (A through F)", table_cell_style), Paragraph("Complete REST API schemas, multi-modal data dictionary (33 columns), full 15-experiment table, reproduction guide.", table_cell_style)],
    ]
    add_table_box(t_toc_data, [150, 340])
    story.append(PageBreak())

    # ==================== BUILD CHAPTERS 1 TO 24 ====================
    for chap in CHAPS_V2:
        story.append(Paragraph(chap["title"], h1_style))
        story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor('#1A5276'), spaceAfter=5))

        for sec_title, paragraphs in chap["sections"]:
            story.append(Paragraph(sec_title, h2_style))
            for item in paragraphs:
                if item.startswith("1. ") or item.startswith("2. ") or item.startswith("3. ") or item.startswith("4. ") or item.startswith("5. ") or item.startswith("6. ") or item.startswith("- ") or item.startswith("Objective ") or item.startswith("Contribution "):
                    bullet(item)
                else:
                    p(item)

        if "figure" in chap:
            fig_rel, fig_cap, fig_w, fig_h = chap["figure"]
            add_fig(fig_rel, fig_cap, w=fig_w, h=fig_h)

        # Insert specific tables at relevant chapters
        if chap["num"] == 5:
            tech_table = [
                [Paragraph("<b>Layer</b>", table_header_style), Paragraph("<b>Technology</b>", table_header_style), Paragraph("<b>Role</b>", table_header_style), Paragraph("<b>Architectural Justification</b>", table_header_style)],
                [Paragraph("Backend Runtime", table_cell_style), Paragraph("Python 3.11 / 3.13", table_cell_style), Paragraph("Core server logic", table_cell_style), Paragraph("Rich scientific ecosystem, async event loop, wide ML support.", table_cell_style)],
                [Paragraph("Web Server", table_cell_style), Paragraph("FastAPI + Uvicorn", table_cell_style), Paragraph("Asynchronous REST API", table_cell_style), Paragraph("High concurrency, native Pydantic validation, auto OpenAPI 3.0.", table_cell_style)],
                [Paragraph("Data & ML", table_cell_style), Paragraph("Pandas, Scikit-learn, XGBoost", table_cell_style), Paragraph("ETL & Modeling", table_cell_style), Paragraph("Industry standard for tabular data, deterministic pipelines.", table_cell_style)],
                [Paragraph("Explainability", table_cell_style), Paragraph("SHAP (TreeExplainer)", table_cell_style), Paragraph("Attribution engine", table_cell_style), Paragraph("Exact polynomial-time Shapley values for tree ensembles.", table_cell_style)],
                [Paragraph("Spatial Network", table_cell_style), Paragraph("OSMnx + NetworkX", table_cell_style), Paragraph("Road graph parsing", table_cell_style), Paragraph("Extracts OpenStreetMap topology into programmatic graph structures.", table_cell_style)],
                [Paragraph("Generative AI", table_cell_style), Paragraph("Ollama (qwen2.5:latest)", table_cell_style), Paragraph("Local LLM reasoning", table_cell_style), Paragraph("Complete privacy, zero cloud transmission, fast 7B local inference.", table_cell_style)],
                [Paragraph("Agent Framework", table_cell_style), Paragraph("LangGraph / LangChain", table_cell_style), Paragraph("Agent orchestration", table_cell_style), Paragraph("State machine graphs for deterministic grounding and tool routing.", table_cell_style)],
                [Paragraph("Frontend UI", table_cell_style), Paragraph("React 18 + TypeScript + Vite", table_cell_style), Paragraph("Single Page App UI", table_cell_style), Paragraph("Virtual DOM performance, static type checking, instant HMR bundling.", table_cell_style)],
                [Paragraph("UI Components", table_cell_style), Paragraph("Ant Design + Tailwind", table_cell_style), Paragraph("Design system", table_cell_style), Paragraph("Production-grade data tables, accessible modal dialogues, sleek dark theme.", table_cell_style)],
                [Paragraph("Cartography", table_cell_style), Paragraph("Leaflet + React-Leaflet", table_cell_style), Paragraph("Spatial map rendering", table_cell_style), Paragraph("GPU-accelerated interactive choropleths and density grid overlays.", table_cell_style)],
                [Paragraph("Testing Suite", table_cell_style), Paragraph("Pytest 8.3 + Playwright", table_cell_style), Paragraph("Verification & QA", table_cell_style), Paragraph("Automated unit, integration, agent, and end-to-end browser tests.", table_cell_style)],
            ]
            add_table_box(tech_table, [70, 95, 100, 225])

        if chap["num"] == 10:
            exp_table_data = [
                [Paragraph("<b>Tier</b>", table_header_style), Paragraph("<b>Model</b>", table_header_style), Paragraph("<b>Feat</b>", table_header_style), Paragraph("<b>Cutoff</b>", table_header_style), Paragraph("<b>Accuracy</b>", table_header_style), Paragraph("<b>Precision</b>", table_header_style), Paragraph("<b>Recall</b>", table_header_style), Paragraph("<b>F1-Score</b>", table_header_style), Paragraph("<b>ROC-AUC</b>", table_header_style), Paragraph("<b>PR-AUC</b>", table_header_style)],
                [Paragraph("1. Crash-Only", table_cell_style), Paragraph("Logistic Reg", table_cell_style), Paragraph("5", table_cell_style), Paragraph("0.43", table_cell_style), Paragraph("0.2756", table_cell_style), Paragraph("0.1966", table_cell_style), Paragraph("0.9389", table_cell_style), Paragraph("0.3252", table_cell_style), Paragraph("0.5497", table_cell_style), Paragraph("0.2085", table_cell_style)],
                [Paragraph("1. Crash-Only", table_cell_style), Paragraph("Random Forest", table_cell_style), Paragraph("5", table_cell_style), Paragraph("0.37", table_cell_style), Paragraph("0.3422", table_cell_style), Paragraph("0.1935", table_cell_style), Paragraph("0.8013", table_cell_style), Paragraph("0.3117", table_cell_style), Paragraph("0.5312", table_cell_style), Paragraph("0.1999", table_cell_style)],
                [Paragraph("1. Crash-Only", table_cell_style), Paragraph("XGBoost", table_cell_style), Paragraph("5", table_cell_style), Paragraph("0.20", table_cell_style), Paragraph("0.6615", table_cell_style), Paragraph("0.2065", table_cell_style), Paragraph("0.2888", table_cell_style), Paragraph("0.2408", table_cell_style), Paragraph("0.5404", table_cell_style), Paragraph("0.2029", table_cell_style)],
                [Paragraph("2. Expanded Crash", table_cell_style), Paragraph("Logistic Reg", table_cell_style), Paragraph("9", table_cell_style), Paragraph("0.63", table_cell_style), Paragraph("0.8140", table_cell_style), Paragraph("0.4997", table_cell_style), Paragraph("0.4749", table_cell_style), Paragraph("0.4870", table_cell_style), Paragraph("0.7889", table_cell_style), Paragraph("0.5433", table_cell_style)],
                [Paragraph("2. Expanded Crash", table_cell_style), Paragraph("Random Forest", table_cell_style), Paragraph("9", table_cell_style), Paragraph("0.60", table_cell_style), Paragraph("0.8110", table_cell_style), Paragraph("0.4912", table_cell_style), Paragraph("0.4738", table_cell_style), Paragraph("0.4824", table_cell_style), Paragraph("0.7861", table_cell_style), Paragraph("0.5375", table_cell_style)],
                [Paragraph("2. Expanded Crash", table_cell_style), Paragraph("XGBoost", table_cell_style), Paragraph("9", table_cell_style), Paragraph("0.23", table_cell_style), Paragraph("0.7789", table_cell_style), Paragraph("0.4277", table_cell_style), Paragraph("0.5606", table_cell_style), Paragraph("0.4852", table_cell_style), Paragraph("0.7899", table_cell_style), Paragraph("0.5439", table_cell_style)],
                [Paragraph("3. Crash + OSM", table_cell_style), Paragraph("Logistic Reg", table_cell_style), Paragraph("11", table_cell_style), Paragraph("0.60", table_cell_style), Paragraph("0.7909", table_cell_style), Paragraph("0.4482", table_cell_style), Paragraph("0.5404", table_cell_style), Paragraph("0.4900", table_cell_style), Paragraph("0.7893", table_cell_style), Paragraph("0.5433", table_cell_style)],
                [Paragraph("<b>3. Crash + OSM (Champion)</b>", table_cell_style), Paragraph("<b>Random Forest</b>", table_cell_style), Paragraph("<b>11</b>", table_cell_style), Paragraph("<b>0.59</b>", table_cell_style), Paragraph("<b>0.8146</b>", table_cell_style), Paragraph("<b>0.5014</b>", table_cell_style), Paragraph("<b>0.4929</b>", table_cell_style), Paragraph("<b>0.4971</b>", table_cell_style), Paragraph("<b>0.7868</b>", table_cell_style), Paragraph("<b>0.5328</b>", table_cell_style)],
                [Paragraph("3. Crash + OSM", table_cell_style), Paragraph("XGBoost", table_cell_style), Paragraph("11", table_cell_style), Paragraph("0.25", table_cell_style), Paragraph("0.8035", table_cell_style), Paragraph("0.4732", table_cell_style), Paragraph("0.5055", table_cell_style), Paragraph("0.4888", table_cell_style), Paragraph("0.7888", table_cell_style), Paragraph("0.5410", table_cell_style)],
                [Paragraph("4. Crash + Environ.", table_cell_style), Paragraph("Logistic Reg", table_cell_style), Paragraph("14", table_cell_style), Paragraph("0.63", table_cell_style), Paragraph("0.8151", table_cell_style), Paragraph("0.5028", table_cell_style), Paragraph("0.4853", table_cell_style), Paragraph("0.4939", table_cell_style), Paragraph("0.7890", table_cell_style), Paragraph("0.5436", table_cell_style)],
                [Paragraph("4. Crash + Environ.", table_cell_style), Paragraph("Random Forest", table_cell_style), Paragraph("14", table_cell_style), Paragraph("0.57", table_cell_style), Paragraph("0.8035", table_cell_style), Paragraph("0.4724", table_cell_style), Paragraph("0.4902", table_cell_style), Paragraph("0.4811", table_cell_style), Paragraph("0.7856", table_cell_style), Paragraph("0.5306", table_cell_style)],
                [Paragraph("4. Crash + Environ.", table_cell_style), Paragraph("XGBoost", table_cell_style), Paragraph("14", table_cell_style), Paragraph("0.23", table_cell_style), Paragraph("0.7904", table_cell_style), Paragraph("0.4470", table_cell_style), Paragraph("0.5382", table_cell_style), Paragraph("0.4884", table_cell_style), Paragraph("0.7881", table_cell_style), Paragraph("0.5426", table_cell_style)],
                [Paragraph("5. Full Integrated", table_cell_style), Paragraph("Logistic Reg", table_cell_style), Paragraph("16", table_cell_style), Paragraph("0.62", table_cell_style), Paragraph("0.8063", table_cell_style), Paragraph("0.4801", table_cell_style), Paragraph("0.5076", table_cell_style), Paragraph("0.4935", table_cell_style), Paragraph("0.7894", table_cell_style), Paragraph("0.5437", table_cell_style)],
                [Paragraph("5. Full Integrated", table_cell_style), Paragraph("Random Forest", table_cell_style), Paragraph("16", table_cell_style), Paragraph("0.57", table_cell_style), Paragraph("0.8140", table_cell_style), Paragraph("0.4997", table_cell_style), Paragraph("0.4749", table_cell_style), Paragraph("0.4870", table_cell_style), Paragraph("0.7864", table_cell_style), Paragraph("0.5345", table_cell_style)],
                [Paragraph("5. Full Integrated", table_cell_style), Paragraph("XGBoost", table_cell_style), Paragraph("16", table_cell_style), Paragraph("0.26", table_cell_style), Paragraph("0.8169", table_cell_style), Paragraph("0.5084", table_cell_style), Paragraph("0.4634", table_cell_style), Paragraph("0.4849", table_cell_style), Paragraph("0.7893", table_cell_style), Paragraph("0.5428", table_cell_style)],
            ]
            add_table_box(exp_table_data, [85, 70, 25, 35, 45, 45, 45, 45, 49, 45])

        if chap["num"] == 12:
            shap_table_data = [
                [Paragraph("<b>Rank</b>", table_header_style), Paragraph("<b>Feature Name</b>", table_header_style), Paragraph("<b>Mean |SHAP|</b>", table_header_style), Paragraph("<b>Directional Risk Effect & Interpretation</b>", table_header_style)],
                [Paragraph("1", table_cell_style), Paragraph("first_crash_type_PARKED MOTOR VEHICLE", table_cell_style), Paragraph("0.091813", table_cell_style), Paragraph("Strong Protective (-): Striking parked car cushions cabin, minimizing injuries.", table_cell_style)],
                [Paragraph("2", table_cell_style), Paragraph("first_crash_type_SIDESWIPE SAME DIRECTION", table_cell_style), Paragraph("0.039910", table_cell_style), Paragraph("Moderate Protective (-): Parallel lane grazes involve low kinetic energy transfer.", table_cell_style)],
                [Paragraph("3", table_cell_style), Paragraph("numeric__hour", table_cell_style), Paragraph("0.039280", table_cell_style), Paragraph("Bi-modal Effect (+/-): High injury odds late night (00:00-04:00), lower daytime.", table_cell_style)],
                [Paragraph("4", table_cell_style), Paragraph("first_crash_type_PEDALCYCLIST", table_cell_style), Paragraph("0.033927", table_cell_style), Paragraph("Severe Risk Escalator (+): Vulnerable road user impact yields high injury odds.", table_cell_style)],
                [Paragraph("5", table_cell_style), Paragraph("numeric__day", table_cell_style), Paragraph("0.032605", table_cell_style), Paragraph("Cyclical variance: Monthly traffic volume and travel pattern fluctuations.", table_cell_style)],
                [Paragraph("6", table_cell_style), Paragraph("first_crash_type_PEDESTRIAN", table_cell_style), Paragraph("0.030015", table_cell_style), Paragraph("Severe Risk Escalator (+): Direct impact with human body severely elevates harm.", table_cell_style)],
                [Paragraph("7", table_cell_style), Paragraph("numeric__month", table_cell_style), Paragraph("0.019044", table_cell_style), Paragraph("Seasonal meteorological variance: Winter road friction and freezing events.", table_cell_style)],
                [Paragraph("8", table_cell_style), Paragraph("trafficway_type_FOUR WAY", table_cell_style), Paragraph("0.016531", table_cell_style), Paragraph("Risk Escalator (+): Orthogonal angle impacts transfer forces to passengers.", table_cell_style)],
                [Paragraph("9", table_cell_style), Paragraph("numeric__dayofweek", table_cell_style), Paragraph("0.016715", table_cell_style), Paragraph("Weekend vs Weekday: Weekend evening crashes correlate with higher severity.", table_cell_style)],
                [Paragraph("10", table_cell_style), Paragraph("first_crash_type_ANGLE", table_cell_style), Paragraph("0.013357", table_cell_style), Paragraph("Risk Escalator (+): T-bone collisions compromise side structural pillars.", table_cell_style)],
            ]
            add_table_box(shap_table_data, [30, 160, 60, 240])

        story.append(Spacer(1, 6))
        # Place a page break after each chapter to ensure complete structural clarity
        story.append(PageBreak())

    # ==================== APPENDICES ====================
    story.append(Paragraph("Appendices & Technical Documentation", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor('#1A5276'), spaceAfter=6))
    
    story.append(Paragraph("Appendix A: Complete REST API Endpoint Specification", h2_style))
    api_spec_data = [
        [Paragraph("<b>Method</b>", table_header_style), Paragraph("<b>Path</b>", table_header_style), Paragraph("<b>Parameters / Body</b>", table_header_style), Paragraph("<b>Response Summary</b>", table_header_style)],
        [Paragraph("POST", table_cell_style), Paragraph("/api/prediction/predict", table_cell_style), Paragraph("RetrospectivePredictionRequest", table_cell_style), Paragraph("Probability, binary risk label, threshold, top SHAP factors.", table_cell_style)],
        [Paragraph("GET", table_cell_style), Paragraph("/api/analytics/model-explainability", table_cell_style), Paragraph("None", table_cell_style), Paragraph("Global feature importance list with mean absolute SHAP values.", table_cell_style)],
        [Paragraph("GET", table_cell_style), Paragraph("/api/spatial/density-grid", table_cell_style), Paragraph("None", table_cell_style), Paragraph("GeoJSON FeatureCollection with 0.01 deg bins and crash risks.", table_cell_style)],
        [Paragraph("POST", table_cell_style), Paragraph("/api/network/scenarios/evaluate", table_cell_style), Paragraph("NetworkScenarioRequest", table_cell_style), Paragraph("Baseline vs scenario injury probabilities and delta percentages.", table_cell_style)],
        [Paragraph("GET", table_cell_style), Paragraph("/api/alerts", table_cell_style), Paragraph("status, severity, search", table_cell_style), Paragraph("List of safety findings with dynamic severity tallies.", table_cell_style)],
        [Paragraph("POST", table_cell_style), Paragraph("/api/alerts/{id}/status", table_cell_style), Paragraph("AlertStatusUpdateRequest", table_cell_style), Paragraph("Updated alert record with persisted audit status override.", table_cell_style)],
        [Paragraph("POST", table_cell_style), Paragraph("/api/assistant/chat", table_cell_style), Paragraph("AssistantChatRequest", table_cell_style), Paragraph("Grounded natural language response with citation sources.", table_cell_style)],
        [Paragraph("GET", table_cell_style), Paragraph("/api/health", table_cell_style), Paragraph("None", table_cell_style), Paragraph("System status: memory, models, database, and Ollama.", table_cell_style)],
        [Paragraph("GET", table_cell_style), Paragraph("/api/data-sources/provenance", table_cell_style), Paragraph("force_refresh: bool", table_cell_style), Paragraph("SHA-256 byte hashes, file dimensions, and lineage DAG.", table_cell_style)],
    ]
    add_table_box(api_spec_data, [45, 150, 140, 155])
    story.append(PageBreak())

    story.append(Paragraph("Appendix B: Multi-Modal Data Dictionary (All 33 Variables)", h2_style))
    dict_data = [
        [Paragraph("<b>Field Name</b>", table_header_style), Paragraph("<b>Data Type</b>", table_header_style), Paragraph("<b>Source Domain</b>", table_header_style), Paragraph("<b>Description & Operational Domain Constraints</b>", table_header_style)],
        [Paragraph("crash_record_id", table_cell_style), Paragraph("String (UUID)", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("Unique cryptographic identifier assigned to incident report.", table_cell_style)],
        [Paragraph("crash_date", table_cell_style), Paragraph("ISO-8601", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("Precise timestamp of crash occurrence used for chronological split.", table_cell_style)],
        [Paragraph("posted_speed_limit", table_cell_style), Paragraph("Integer", table_cell_style), Paragraph("Crash / OSM", table_cell_style), Paragraph("Posted regulatory speed limit in miles per hour (0 - 75 mph).", table_cell_style)],
        [Paragraph("weather_condition", table_cell_style), Paragraph("Categorical", table_cell_style), Paragraph("Crash / NOAA", table_cell_style), Paragraph("Atmospheric condition: CLEAR, RAIN, SNOW, CLOUDY, FOG, UNKNOWN.", table_cell_style)],
        [Paragraph("lighting_condition", table_cell_style), Paragraph("Categorical", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("Ambient illumination: DAYLIGHT, DARKNESS LIGHTED, DARKNESS, DUSK, DAWN.", table_cell_style)],
        [Paragraph("first_crash_type", table_cell_style), Paragraph("Categorical", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("Primary impact manner: REAR END, ANGLE, PARKED VEHICLE, PEDESTRIAN, etc.", table_cell_style)],
        [Paragraph("trafficway_type", table_cell_style), Paragraph("Categorical", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("Roadway layout: NOT DIVIDED, DIVIDED W/ MEDIAN BARRIER, ONE-WAY, etc.", table_cell_style)],
        [Paragraph("osm_highway_type", table_cell_style), Paragraph("Categorical", table_cell_style), Paragraph("OSM Graph", table_cell_style), Paragraph("Functional classification: motorway, primary, secondary, tertiary, residential.", table_cell_style)],
        [Paragraph("osm_oneway", table_cell_style), Paragraph("Boolean", table_cell_style), Paragraph("OSM Graph", table_cell_style), Paragraph("True if roadway segment is restricted to unidirectional vehicular flow.", table_cell_style)],
        [Paragraph("injuries_total", table_cell_style), Paragraph("Integer", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("Total non-fatal and fatal persons injured. Model target: > 0.", table_cell_style)],
        [Paragraph("latitude / longitude", table_cell_style), Paragraph("Float64", table_cell_style), Paragraph("Chicago Crash", table_cell_style), Paragraph("WGS84 geodetic coordinates within Chicago municipal boundary.", table_cell_style)],
        [Paragraph("hour / dayofweek", table_cell_style), Paragraph("Integer", table_cell_style), Paragraph("Engineered", table_cell_style), Paragraph("Diurnal cycle (0-23) and day of week (0=Mon, 6=Sun).", table_cell_style)],
        [Paragraph("month / day", table_cell_style), Paragraph("Integer", table_cell_style), Paragraph("Engineered", table_cell_style), Paragraph("Seasonal calendar month (1-12) and day of month (1-31).", table_cell_style)],
        [Paragraph("temperature_c", table_cell_style), Paragraph("Float", table_cell_style), Paragraph("NOAA Midway", table_cell_style), Paragraph("Ambient dry-bulb surface air temperature in degrees Celsius.", table_cell_style)],
        [Paragraph("pm25_concentration", table_cell_style), Paragraph("Float", table_cell_style), Paragraph("EPA AirData", table_cell_style), Paragraph("Fine particulate matter concentration in micrograms per cubic meter.", table_cell_style)],
    ]
    add_table_box(dict_data, [100, 60, 80, 250])
    story.append(PageBreak())

    story.append(Paragraph("Appendix C: Pytest Full Suite Execution Transcript", h2_style))
    p("Execution Environment: Python 3.13.2, Pytest 8.3.4, Windows 10 x64. Execution Command: <font name='Courier'>python -m pytest -q</font>.")
    p("Suite Breakdown: 58 unit tests, 23 integration tests, 10 agent tests. Total: <b>91 passed in 27.72s</b> with 0 failures and 0 errors.")

    story.append(Spacer(1, 8))
    story.append(Paragraph("Appendix D: Local Reproduction Runbook", h2_style))
    p("1. Clone repository to host machine.")
    p("2. Install dependencies: <font name='Courier'>pip install -r requirements.txt</font>")
    p("3. Start local Ollama daemon: <font name='Courier'>ollama run qwen2.5:latest</font>")
    p("4. Start backend: <font name='Courier'>uvicorn backend.app.main:app --reload --port 8000</font>")
    p("5. Start frontend: <font name='Courier'>cd frontend && npm install && npm run dev</font>")
    p("6. Run test suite: <font name='Courier'>python -m pytest</font>")

    print("Building expanded complete PDF report with NumberedCanvas...")
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated comprehensive PDF report at: {PDF_PATH}")

if __name__ == "__main__":
    build_full_report()
