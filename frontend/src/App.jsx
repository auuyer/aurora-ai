import React, { useState, useEffect, useRef, useCallback } from "react";
import { Menu, AlertTriangle } from "lucide-react";
import Sidebar from "./components/Sidebar.jsx";
import PersonaPicker from "./components/PersonaPicker.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import MessageBubble from "./components/MessageBubble.jsx";
import EmptyState from "./components/EmptyState.jsx";
import Composer from "./components/Composer.jsx";
import { getPersonaById } from "./lib/personas";
import {
  loadConversations,
  saveConversations,
  loadTheme,
  saveTheme,
  createConversation,
  deriveTitle,
} from "./lib/storage";
import { streamChat } from "./lib/api";

export default function App() {
  const [theme, setTheme] = useState(loadTheme());
  const [conversations, setConversations] = useState(loadConversations());
  const [activeId, setActiveId] = useState(conversations[0]?.id || null);
  const [draft, setDraft] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [connectionWarning, setConnectionWarning] = useState(null);

  const streamHandleRef = useRef(null);
  const scrollRef = useRef(null);

  const activeConversation = conversations.find((c) => c.id === activeId) || null;
  const activePersona = getPersonaById(activeConversation?.persona || "general");

  // Persist theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    saveTheme(theme);
  }, [theme]);

  // Persist conversations
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  // Auto-scroll on new content
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConversation?.messages]);

  // Health check on mount
  useEffect(() => {
    const healthUrl = "/api/health";

    fetch(healthUrl)
      .then((r) => r.json())
      .then((d) => {
        if (!d.hasKey) {
          setConnectionWarning(
            "The deployed site is running but the AI API key is missing. Add OPENROUTER_API_KEY (or NVIDIA_API_KEY) in Netlify environment variables and redeploy."
          );
        }
      })
      .catch(() => {
        setConnectionWarning(
          "Can't reach the backend service. If you're running locally, make sure the backend server is started with npm run dev inside /backend."
        );
      });
  }, []);

  const updateConversation = useCallback((id, updater) => {
    setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
  }, []);

  const handleNewChat = (personaId) => {
    const conv = createConversation(personaId || activePersona.id || "general");
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    setDraft("");
    setSidebarCollapsed(true);
  };

  const handleSelectConversation = (id) => {
    setActiveId(id);
    setSidebarCollapsed(true);
  };

  const handleDeleteConversation = (id) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handlePersonaChange = (personaId) => {
    if (activeConversation) {
      updateConversation(activeConversation.id, (c) => ({ ...c, persona: personaId }));
    } else {
      handleNewChat(personaId);
    }
  };

  const ensureConversation = () => {
    if (activeConversation) return activeConversation;
    const conv = createConversation("general");
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    return conv;
  };

  const handleSend = (overrideText) => {
    const text = (overrideText ?? draft).trim();
    if (!text || isStreaming) return;

    const conv = ensureConversation();
    const isFirstMessage = conv.messages.length === 0;
    const userMessage = { role: "user", content: text, id: crypto.randomUUID() };
    const assistantMessage = { role: "assistant", content: "", id: crypto.randomUUID() };

    const nextMessages = [...conv.messages, userMessage, assistantMessage];

    updateConversation(conv.id, (c) => ({
      ...c,
      title: isFirstMessage ? deriveTitle(text) : c.title,
      messages: nextMessages,
    }));

    setDraft("");
    setIsStreaming(true);

    const historyForApi = [...conv.messages, userMessage];

    streamHandleRef.current = streamChat({
      messages: historyForApi,
      persona: conv.persona,
      onToken: (chunk) => {
        updateConversation(conv.id, (c) => {
          const msgs = [...c.messages];
          const last = msgs[msgs.length - 1];
          if (last && last.role === "assistant") {
            msgs[msgs.length - 1] = { ...last, content: last.content + chunk };
          }
          return { ...c, messages: msgs };
        });
      },
      onDone: () => {
        setIsStreaming(false);
      },
      onError: (errMsg) => {
        updateConversation(conv.id, (c) => {
          const msgs = [...c.messages];
          const last = msgs[msgs.length - 1];
          if (last && last.role === "assistant") {
            msgs[msgs.length - 1] = { ...last, content: errMsg, error: true };
          }
          return { ...c, messages: msgs };
        });
        setIsStreaming(false);
      },
    });
  };

  const handleStop = () => {
    streamHandleRef.current?.abort();
    setIsStreaming(false);
  };

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={sidebarCollapsed}
        conversations={conversations}
        activeId={activeId}
        onNewChat={() => handleNewChat(activePersona.id)}
        onSelect={handleSelectConversation}
        onDelete={handleDeleteConversation}
      />

      <div className="main-col">
        <div className="topbar">
          <div className="topbar-left">
            <button className="icon-btn" onClick={() => setSidebarCollapsed((v) => !v)} title="Toggle sidebar">
              <Menu size={18} />
            </button>
            <PersonaPicker activeId={activePersona.id} onChange={handlePersonaChange} />
          </div>
          <ThemeToggle theme={theme} onChange={setTheme} />
        </div>

        {connectionWarning && (
          <div
            style={{
              margin: "10px 24px 0",
              padding: "10px 14px",
              borderRadius: 10,
              background: "#f5a52310",
              border: "1px solid #f5a52340",
              color: "#b8790a",
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <AlertTriangle size={15} />
            {connectionWarning}
          </div>
        )}

        <div className="chat-scroll" ref={scrollRef}>
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <EmptyState persona={activePersona} onSuggestionClick={handleSend} />
          ) : (
            <div className="chat-inner">
              {activeConversation.messages.map((m) => (
                <MessageBubble key={m.id} message={m} persona={activePersona} theme={theme} />
              ))}
            </div>
          )}
        </div>

        <Composer
          value={draft}
          onChange={setDraft}
          onSend={() => handleSend()}
          onStop={handleStop}
          isStreaming={isStreaming}
          personaColor={activePersona.color}
        />
      </div>
    </div>
  );
}
