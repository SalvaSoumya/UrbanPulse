from unittest.mock import MagicMock, patch
import json
import pytest
import requests


@pytest.fixture(autouse=True)
def mock_ollama_endpoints(request):
    """
    Step 6 compliance fixture:
    'Mock Ollama in automated tests; they must not require the real model.'

    Intercepts requests to Ollama (http://127.0.0.1:11434) across automated tests.
    Inner patch() blocks in individual unit tests cleanly override this fixture.
    """
    if "live_ollama" in request.keywords:
        yield
        return

    real_get = requests.get
    real_post = requests.post

    def mock_get(url, *args, **kwargs):
        if "11434" in str(url) or "/api/tags" in str(url):
            resp = MagicMock()
            resp.status_code = 200
            resp.json.return_value = {
                "models": [
                    {"name": "qwen2.5:latest"},
                    {"name": "qwen2.5vl:3b"},
                    {"name": "llama3:latest"},
                ]
            }
            return resp
        return real_get(url, *args, **kwargs)

    def mock_post(url, *args, **kwargs):
        if "11434" in str(url) or "/api/generate" in str(url):
            payload = kwargs.get("json", {})
            prompt = payload.get("prompt", "")

            resp = MagicMock()
            resp.status_code = 200

            # 1. Schema mapping reasoning
            if "analyze this dataset column mapping" in prompt.lower():
                resp.json.return_value = {
                    "response": json.dumps({
                        "source_column": "source",
                        "target_column": "target",
                        "rationale": "Automated test semantic match",
                        "recommended_action": "Review and verify",
                        "confidence": 0.88,
                    })
                }
            # 2. Quality findings executive summary
            elif "summarize these audit findings" in prompt.lower():
                resp.json.return_value = {
                    "response": json.dumps({
                        "summary": "Automated test quality audit summary",
                        "critical_risks": ["Out-of-bounds spatial coordinates flagged"],
                        "recommended_mitigations": ["Apply boundary clip"],
                        "source_assessment": "Quality Verified",
                    })
                }
            # 3. LangGraph Assistant generation
            else:
                resp.json.return_value = {
                    "response": (
                        "The calibrated decision threshold is 0.470, achieving a test F1-score of 0.4547 on the 80/20 chronological test split. "
                        "The prospective crash occurrence forecasting pilot experiences 68.8% zero-crash sparsity on the 1km x 1km spatial grid. "
                        "Multi-domain data integration cardinality guardrails prevented 16,286 duplicate rows from left-join multiplication."
                    )
                }
            return resp
        return real_post(url, *args, **kwargs)

    with patch("requests.get", side_effect=mock_get), patch("requests.post", side_effect=mock_post):
        yield
