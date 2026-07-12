import React from "react";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { getPersonaById } from "../lib/personas";

export default function Sidebar({
  collapsed,
  conversations,
  activeId,
  onNewChat,
  onSelect,
  onDelete,
}) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="brand">
        <div className="brand-mark">
          <Sparkles size={15} />
        </div>
        Aurora AI
      </div>

      <button className="new-chat-btn" onClick={onNewChat}>
        <Plus size={16} />
        New chat
      </button>

      <div className="sidebar-section-label">Recent</div>
      <div className="conversation-list">
        {conversations.length === 0 && (
          <div style={{ padding: "10px 8px", fontSize: 13, color: "var(--text-tertiary)" }}>
            No conversations yet.
          </div>
        )}
        {conversations.map((c) => {
          const persona = getPersonaById(c.persona);
          return (
            <div
              key={c.id}
              className={`conversation-item ${c.id === activeId ? "active" : ""}`}
              onClick={() => onSelect(c.id)}
            >
              <span className="conversation-dot" style={{ background: persona.color }} />
              <span className="conversation-title">{c.title}</span>
              <button
                className="conversation-delete"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(c.id);
                }}
                title="Delete conversation"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
