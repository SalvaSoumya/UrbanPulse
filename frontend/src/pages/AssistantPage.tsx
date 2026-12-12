import React, { useEffect, useState, useRef } from "react";
import {
  Bot,
  User,
  Send,
  Sparkles,
  FileText,
  Database,
  RotateCcw,
  Cpu,
  Workflow,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  AlertCircle,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  AssistantMessage,
  AssistantSuggestionItem,
  CitationReference,
} from "../types/analytics";

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  confidenceLevel?: string;
  executionMode?: "ollama_langgraph" | "deterministic_fallback" | "error";
  modelName?: string | null;
  graphNodesExecuted?: string[];
  citations?: CitationReference[];
  dataPoints?: Record<string, any>;
  disclaimer?: string;
}

const renderFormattedText = (text: string): React.ReactNode => {
  if (!text) return null;
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={match.index} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={match.index}
          className="px-1 py-0.5 bg-slate-100 text-teal-800 rounded font-mono text-[11px] border border-slate-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }
  return parts.length > 0 ? parts : text;
};

export const AssistantPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello! I am the **UrbanPulse AI Assistant**, powered by local **Ollama** (`qwen2.5:latest`) and **LangGraph**.\n\nI can analyze Chicago crash patterns, explain our Random Forest risk model (0.470 threshold, 0.4547 F1), evaluate high-risk arterial corridors, and provide evidence-based urban safety recommendations. How can I help you today?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      confidenceLevel: "verified_fact",
      executionMode: undefined, // Initial welcome is an intro notice, not a live AI inference
      modelName: "qwen2.5:latest",
    },
  ]);

  const [inputQuery, setInputQuery] = useState<string>("");
  const [suggestions, setSuggestions] = useState<AssistantSuggestionItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const data = await analyticsApi.getAssistantSuggestions();
        setSuggestions(data.slice(0, 4));
      } catch (err) {
        console.warn("Failed to load assistant suggestions:", err);
      }
    };
    fetchSuggestions();
  }, []);

  const toggleEvidence = (msgId: string) => {
    setExpandedEvidenceIds((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendMessage = async (queryToSend?: string) => {
    const q = queryToSend || inputQuery;
    if (!q.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery("");
    setIsLoading(true);

    try {
      // Send genuine conversation history excluding welcome prompts
      const historyPayload: AssistantMessage[] = messages
        .filter((m) => m.id !== "welcome" && !m.id.startsWith("welcome-"))
        .slice(-8)
        .map((m) => ({
          role: m.sender,
          content: m.text,
          timestamp_utc: new Date().toISOString(),
        }));

      const res = await analyticsApi.askAssistant({
        query: q,
        conversation_history: historyPayload,
      });

      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        sender: "assistant",
        text: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        confidenceLevel: res.confidence_level,
        executionMode: res.execution_mode,
        modelName: res.model_name,
        graphNodesExecuted: res.graph_nodes_executed,
        citations: res.citations,
        dataPoints: res.verified_data_points,
        disclaimer: res.scientific_disclaimer,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: "assistant",
        text: `Error contacting local assistant service: ${err.message || "Unknown error"}. Please ensure the backend is running.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        executionMode: "error",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: "assistant",
        text: "Conversation reset. You can ask any question about Chicago crash patterns, model threshold calibration (0.470), high-risk arterial corridors, or data integration safety.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        confidenceLevel: "verified_fact",
        executionMode: undefined,
        modelName: "qwen2.5:latest",
      },
    ]);
  };

  return (
    <div className="p-5 max-w-5xl mx-auto flex flex-col h-[calc(100vh-5.5rem)] space-y-3">
      {/* Clean Top Header */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center shadow-xs">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-sm text-slate-900">UrbanPulse Assistant</h1>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Local AI (qwen2.5:latest · Ollama)
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Grounded conversational analytics powered by local Ollama & LangGraph. 100% private.
            </p>
          </div>
        </div>

        <button
          onClick={handleResetChat}
          className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
          title="Reset conversation"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Suggested Starter Chips */}
      {suggestions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 shrink-0 scrollbar-none">
          <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-teal-600" /> Suggestions:
          </span>
          {suggestions.map((s) => (
            <button
              key={s.id}
              onClick={() => handleSendMessage(s.query)}
              disabled={isLoading}
              className="text-[11px] bg-white hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 hover:border-teal-300 px-3 py-1 rounded-full whitespace-nowrap transition-colors shadow-2xs disabled:opacity-50"
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      {/* Chat Messages Area */}
      <div className="flex-1 bg-white border border-slate-200 rounded-xl p-4 overflow-y-auto space-y-3.5 shadow-xs">
        {messages.map((msg) => {
          const hasEvidence =
            (msg.citations && msg.citations.length > 0) ||
            (msg.dataPoints && Object.keys(msg.dataPoints).length > 0);
          const isExpanded = !!expandedEvidenceIds[msg.id];

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                msg.sender === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  msg.sender === "user"
                    ? "bg-slate-800 text-white"
                    : "bg-teal-600 text-white shadow-2xs"
                }`}
              >
                {msg.sender === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-2xl rounded-xl p-3.5 text-xs leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-slate-900 text-white rounded-tr-none"
                    : "bg-slate-50 text-slate-800 border border-slate-200 rounded-tl-none space-y-2"
                }`}
              >
                {/* Assistant Message Header */}
                {msg.sender === "assistant" && (
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/60">
                    <div className="flex items-center gap-1.5">
                      {msg.executionMode === "ollama_langgraph" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold bg-purple-100 text-purple-900 px-2 py-0.5 rounded border border-purple-200">
                          <Cpu className="w-3 h-3 text-purple-700" />
                          AI GENERATED ({msg.modelName || "qwen2.5:latest"} · Ollama)
                        </span>
                      ) : msg.executionMode === "deterministic_fallback" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                          <Workflow className="w-3 h-3 text-amber-700" />
                          DETERMINISTIC FALLBACK
                        </span>
                      ) : msg.executionMode === "error" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold bg-rose-100 text-rose-800 px-2 py-0.5 rounded border border-rose-300">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          SERVICE NOTICE
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                          <Sparkles className="w-3 h-3 text-teal-600" />
                          ASSISTANT READY
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 font-mono">{msg.timestamp}</span>
                      <button
                        onClick={() => copyToClipboard(msg.text, msg.id)}
                        className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded hover:bg-slate-200/50"
                        title="Copy answer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Message Body Content */}
                <div className="text-xs space-y-1.5 leading-relaxed">
                  {msg.text.split("\n").map((line, i) => {
                    const trimmed = line.trim();
                    if (!trimmed) {
                      return <div key={i} className="h-1" />;
                    }
                    if (trimmed.startsWith("### ")) {
                      return (
                        <h4
                          key={i}
                          className="font-bold text-slate-900 text-xs mt-2.5 mb-1 text-teal-900 border-b border-slate-100 pb-0.5"
                        >
                          {renderFormattedText(trimmed.substring(4))}
                        </h4>
                      );
                    }
                    if (trimmed.startsWith("> ")) {
                      return (
                        <div
                          key={i}
                          className="border-l-2 border-amber-400 pl-2.5 py-1 text-slate-700 bg-amber-50/50 rounded-r text-[11px] my-1"
                        >
                          {renderFormattedText(trimmed.substring(2))}
                        </div>
                      );
                    }
                    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                      return (
                        <div key={i} className="flex items-start gap-1.5 ml-1.5 my-0.5">
                          <span className="text-teal-600 font-bold shrink-0 mt-0.5">•</span>
                          <span className="flex-1">{renderFormattedText(trimmed.substring(2))}</span>
                        </div>
                      );
                    }
                    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
                    if (numMatch) {
                      return (
                        <div key={i} className="flex items-start gap-1.5 ml-1.5 my-0.5">
                          <span className="font-mono text-teal-700 font-semibold text-[11px] shrink-0 mt-0.5">
                            {numMatch[1]}.
                          </span>
                          <span className="flex-1">{renderFormattedText(numMatch[2])}</span>
                        </div>
                      );
                    }
                    return (
                      <p key={i} className="my-0.5">
                        {renderFormattedText(line)}
                      </p>
                    );
                  })}
                </div>

                {/* Expandable Evidence Accordion */}
                {hasEvidence && (
                  <div className="pt-2 border-t border-slate-200/60 mt-2">
                    <button
                      onClick={() => toggleEvidence(msg.id)}
                      className="flex items-center justify-between w-full text-[11px] font-semibold text-teal-800 bg-teal-50/70 hover:bg-teal-50 px-2.5 py-1.5 rounded-lg border border-teal-200/80 transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-teal-600" />
                        <span>
                          {isExpanded ? "Hide" : "View"} Verified Evidence & Citations ({msg.citations?.length || 0})
                        </span>
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-teal-700" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-teal-700" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 space-y-2 p-2.5 bg-white rounded-lg border border-slate-200 text-[11px]">
                        {/* Verified Metric Chips */}
                        {msg.dataPoints && Object.keys(msg.dataPoints).length > 0 && (
                          <div>
                            <div className="font-semibold text-slate-700 text-[10px] uppercase tracking-wider mb-1">
                              Retrieved Data Points
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(msg.dataPoints).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="font-mono text-[10px] bg-slate-50 border border-slate-200 text-slate-700 px-1.5 py-0.5 rounded"
                                >
                                  <strong>{k}:</strong> {String(v)}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Citations List */}
                        {msg.citations && msg.citations.length > 0 && (
                          <div className="space-y-1">
                            <div className="font-semibold text-slate-700 text-[10px] uppercase tracking-wider">
                              Authoritative Sources
                            </div>
                            {msg.citations.map((c, idx) => (
                              <div
                                key={idx}
                                className="p-2 rounded bg-slate-50 border border-slate-200/80 space-y-0.5"
                              >
                                <div className="flex items-center justify-between font-medium text-slate-900">
                                  <span className="flex items-center gap-1">
                                    <FileText className="w-3 h-3 text-slate-400" />
                                    {c.title}
                                  </span>
                                  <span className="font-mono text-[9px] bg-slate-200/60 text-slate-600 px-1 rounded">
                                    {c.source_type}
                                  </span>
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 truncate">
                                  {c.path}
                                </div>
                                <div className="text-slate-600 text-[10px]">
                                  {c.metric_or_fact}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Scientific Disclaimer */}
                        {msg.disclaimer && (
                          <div className="text-[10px] font-mono text-slate-400 border-t border-slate-100 pt-1">
                            Governance: {msg.disclaimer}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl rounded-tl-none p-3 text-xs text-slate-600 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-purple-600 animate-ping" />
              <span>Thinking with local Ollama model...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Query Input Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2.5 shadow-xs shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask a question (e.g. 'hii', or 'Which road corridors should we prioritize and why?')..."
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            disabled={isLoading}
            className="flex-1 text-xs border border-slate-300 rounded-lg px-3.5 py-2.5 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputQuery.trim() || isLoading}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-medium text-xs rounded-lg shadow-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
