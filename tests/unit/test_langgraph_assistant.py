import json
import os
from unittest.mock import MagicMock, patch
import pytest
import requests
from starlette.testclient import TestClient

from backend.app.main import app
from urbanpulse.agents.llm_reasoning_agent import LLMReasoningAgent
from urbanpulse.agents.langgraph_assistant import (
    urbanpulse_assistant_graph,
    classify_intent_node,
    select_tool_node,
    execute_tool_node,
    validate_evidence_node,
)
from urbanpulse.agents.tools import (
    get_model_metrics_tool,
    get_prospective_pilot_tool,
    get_join_safety_evidence_tool,
    get_shap_drivers_tool,
    get_live_feed_status_tool,
    get_network_scenarios_tool,
    get_dataset_inventory_tool,
    get_general_overview_tool,
)


@pytest.fixture
def client():
    return TestClient(app)


# -------------------------------------------------------------------------
# 1. Tools Integrity & Grounding Tests
# -------------------------------------------------------------------------

def test_approved_tools_return_valid_evidence():
    """Verify all 8 approved tools return valid local citations and verified data points."""
    tools = [
        get_model_metrics_tool,
        get_prospective_pilot_tool,
        get_join_safety_evidence_tool,
        get_shap_drivers_tool,
        get_live_feed_status_tool,
        get_network_scenarios_tool,
        get_dataset_inventory_tool,
        get_general_overview_tool,
    ]
    for tool_fn in tools:
        res = tool_fn()
        assert isinstance(res, dict)
        assert "tool_name" in res
        assert "citations" in res
        assert isinstance(res["citations"], list)
        assert len(res["citations"]) > 0
        for citation in res["citations"]:
            assert "title" in citation
            assert "path" in citation
            assert "metric_or_fact" in citation
        assert "verified_data_points" in res
        assert isinstance(res["verified_data_points"], dict)
        assert len(res["verified_data_points"]) > 0


# -------------------------------------------------------------------------
# 2. LangGraph Node Flow & Intent Routing Tests
# -------------------------------------------------------------------------

def test_classify_intent_and_tool_selection():
    """Verify intent classification accurately maps query topics to approved tools."""
    # Model metrics query
    state1 = {"query": "What is the optimal decision threshold and F1 score?", "nodes_executed": []}
    res1 = classify_intent_node(state1)
    assert res1["intent"] == "model_metrics"
    tool_sel1 = select_tool_node({**state1, **res1})
    assert tool_sel1["tool_name"] == "model_metrics"

    # Prospective pilot query
    state2 = {"query": "Why is the prospective occurrence pilot disabled for real-time forecasting?", "nodes_executed": []}
    res2 = classify_intent_node(state2)
    assert res2["intent"] == "prospective_pilot"
    tool_sel2 = select_tool_node({**state2, **res2})
    assert tool_sel2["tool_name"] == "prospective_pilot"

    # Join safety cardinality query
    state3 = {"query": "How did cardinality guards prevent the 16286 duplicate rows?", "nodes_executed": []}
    res3 = classify_intent_node(state3)
    assert res3["intent"] == "join_safety"
    tool_sel3 = select_tool_node({**state3, **res3})
    assert tool_sel3["tool_name"] == "join_safety"


def test_unobserved_limitation_guardrail():
    """Verify guardrails intercept queries for unmeasured physical parameters."""
    state = {"query": "What is the real-time continuous pavement friction coefficient?", "nodes_executed": []}
    res = classify_intent_node(state)
    assert res["intent"] == "unobserved_limitation"

    # When executed through full graph
    graph_res = urbanpulse_assistant_graph.invoke({
        "query": "What is the real-time continuous pavement friction coefficient?",
        "conversation_history": [],
        "nodes_executed": [],
    })
    assert graph_res["execution_mode"] == "deterministic_fallback"
    assert "unobserved in available municipal datasets" in graph_res["generated_answer"]
    assert "GOVERNANCE GUARD" in graph_res["scientific_disclaimer"]


# -------------------------------------------------------------------------
# 3. Mocked Ollama Generation & Failure Recovery Tests
# -------------------------------------------------------------------------

def test_langgraph_mocked_ollama_success():
    """Mock a successful Ollama generation call and verify execution_mode == 'ollama_langgraph'."""
    mock_tags_resp = MagicMock()
    mock_tags_resp.status_code = 200
    mock_tags_resp.json.return_value = {"models": [{"name": "qwen2.5:latest"}]}

    mock_gen_resp = MagicMock()
    mock_gen_resp.status_code = 200
    mock_gen_resp.json.return_value = {
        "response": "The calibrated decision threshold is 0.470, achieving a test F1-score of 0.4547 on the 80/20 split."
    }

    def mock_requests(url, **kwargs):
        if "/api/tags" in url:
            return mock_tags_resp
        elif "/api/generate" in url:
            return mock_gen_resp
        return MagicMock(status_code=404)

    with patch("requests.get", side_effect=mock_requests), patch("requests.post", side_effect=mock_requests):
        state = {
            "query": "What is the calibrated decision threshold and test F1 score?",
            "conversation_history": [],
            "nodes_executed": [],
        }
        res = urbanpulse_assistant_graph.invoke(state)

        assert res["execution_mode"] == "ollama_langgraph"
        assert res["model_name"] == "qwen2.5:latest"
        assert "0.470" in res["generated_answer"]
        assert len(res["citations"]) > 0
        assert res["nodes_executed"] == [
            "classify_intent", "select_tool", "execute_tool",
            "validate_evidence", "generate_answer", "validate_final_response"
        ]


def test_langgraph_mocked_ollama_timeout_fallback():
    """Mock an Ollama timeout and verify graceful degradation to deterministic fallback."""
    mock_tags_resp = MagicMock()
    mock_tags_resp.status_code = 200
    mock_tags_resp.json.return_value = {"models": [{"name": "qwen2.5:latest"}]}

    with patch("requests.get", return_value=mock_tags_resp), patch(
        "requests.post", side_effect=requests.exceptions.Timeout("Read timed out")
    ):
        state = {
            "query": "What is the calibrated decision threshold and test F1 score?",
            "conversation_history": [],
            "nodes_executed": [],
        }
        res = urbanpulse_assistant_graph.invoke(state)

        assert res["execution_mode"] == "deterministic_fallback"
        assert "0.470" in res["generated_answer"]  # Grounded fallback output
        assert "DETERMINISTIC FALLBACK" in res["scientific_disclaimer"]
        assert "timeout" in res.get("error_detail", "")


def test_langgraph_mocked_ollama_connection_error():
    """Mock Ollama connection error (daemon offline) and verify fallback."""
    with patch("requests.get", side_effect=requests.exceptions.ConnectionError("Connection refused")):
        state = {
            "query": "What are the primary SHAP risk drivers for severe crash injury?",
            "conversation_history": [],
            "nodes_executed": [],
        }
        res = urbanpulse_assistant_graph.invoke(state)

        assert res["execution_mode"] == "deterministic_fallback"
        assert "Pedestrian" in res["generated_answer"] or "pedestrian" in res["generated_answer"]
        assert "DETERMINISTIC FALLBACK" in res["scientific_disclaimer"]


def test_langgraph_mocked_ollama_missing_model():
    """Mock Ollama reporting model not found and verify fallback."""
    mock_tags_resp = MagicMock()
    mock_tags_resp.status_code = 200
    mock_tags_resp.json.return_value = {"models": [{"name": "some_other_model:latest"}]}

    with patch("requests.get", return_value=mock_tags_resp):
        state = {
            "query": "What is the reporting latency of the live Chicago crash feed?",
            "conversation_history": [],
            "nodes_executed": [],
        }
        res = urbanpulse_assistant_graph.invoke(state)

        assert res["execution_mode"] == "deterministic_fallback"
        assert "29.4" in res["generated_answer"] or "latency" in res["generated_answer"].lower()


def test_langgraph_mocked_ollama_malformed_response():
    """Mock Ollama returning an empty response body and verify fallback."""
    mock_tags_resp = MagicMock()
    mock_tags_resp.status_code = 200
    mock_tags_resp.json.return_value = {"models": [{"name": "qwen2.5:latest"}]}

    mock_gen_resp = MagicMock()
    mock_gen_resp.status_code = 200
    mock_gen_resp.json.return_value = {"response": ""}  # Empty malformed response

    with patch("requests.get", return_value=mock_tags_resp), patch("requests.post", return_value=mock_gen_resp):
        state = {
            "query": "How many crashes are matched to OpenStreetMap roadways?",
            "conversation_history": [],
            "nodes_executed": [],
        }
        res = urbanpulse_assistant_graph.invoke(state)

        assert res["execution_mode"] == "deterministic_fallback"
        assert "49,385" in res["generated_answer"] or "49385" in res["generated_answer"]


# -------------------------------------------------------------------------
# 4. LLMReasoningAgent Configuration Tests
# -------------------------------------------------------------------------

def test_llm_reasoning_agent_env_configuration():
    """Verify LLMReasoningAgent honors environment variables for base URL, model, and timeout."""
    with patch.dict(os.environ, {
        "OLLAMA_BASE_URL": "http://192.168.1.100:11434",
        "OLLAMA_MODEL": "llama3.1:8b",
        "OLLAMA_TIMEOUT_SECONDS": "45",
    }):
        agent = LLMReasoningAgent()
        assert agent.base_url == "http://192.168.1.100:11434"
        assert agent.model_name == "llama3.1:8b"
        assert agent.timeout == 45
        assert agent.generate_url == "http://192.168.1.100:11434/api/generate"
        assert agent.tags_url == "http://192.168.1.100:11434/api/tags"


# -------------------------------------------------------------------------
# 5. FastAPI Assistant Endpoint Compatibility
# -------------------------------------------------------------------------

def test_assistant_chat_api_endpoint(client):
    """Verify POST /api/assistant/chat returns typed schema with execution_mode."""
    resp = client.post("/api/assistant/chat", json={
        "query": "What is the calibrated decision threshold and test F1 score?",
        "conversation_history": [],
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "query" in data
    assert "answer" in data
    assert "execution_mode" in data
    assert data["execution_mode"] in ("ollama_langgraph", "deterministic_fallback")
    assert "citations" in data
    assert isinstance(data["citations"], list)
    assert len(data["citations"]) > 0
    assert "verified_data_points" in data
    assert "scientific_disclaimer" in data
    assert "timestamp_utc" in data


def test_greeting_intent_success(client):
    """Verify greeting query ('hi') through assistant endpoint returns genuine AI response when Ollama succeeds."""
    mock_tags = MagicMock(status_code=200)
    mock_tags.json.return_value = {"models": [{"name": "qwen2.5:latest"}]}

    mock_gen = MagicMock(status_code=200)
    mock_gen.json.return_value = {"response": "Hi there! I'm the UrbanPulse Assistant for Chicago."}

    with patch("requests.get", return_value=mock_tags), patch("requests.post", return_value=mock_gen):
        resp = client.post("/api/assistant/chat", json={"query": "hi", "conversation_history": []})
        assert resp.status_code == 200
        data = resp.json()
        assert data["execution_mode"] == "ollama_langgraph"
        assert data["model_name"] == "qwen2.5:latest"
        assert "UrbanPulse Assistant" in data["answer"]
        assert data["is_llm_augmented"] is True
        assert "LOCAL LLM REASONING" in data["scientific_disclaimer"]


def test_greeting_intent_timeout_fallback(client):
    """Verify greeting query ('hi') cleanly degrades to truthful deterministic fallback upon Ollama timeout."""
    with patch("urbanpulse.agents.llm_reasoning_agent.LLMReasoningAgent.generate", return_value=(None, "timeout")):
        resp = client.post("/api/assistant/chat", json={"query": "hi", "conversation_history": []})
        assert resp.status_code == 200
        data = resp.json()
        assert data["execution_mode"] == "deterministic_fallback"
        assert data["is_llm_augmented"] is False
        assert "DETERMINISTIC FALLBACK" in data["scientific_disclaimer"]
        assert "UrbanPulse" in data["answer"]

