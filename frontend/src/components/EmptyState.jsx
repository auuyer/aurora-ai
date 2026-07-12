import React from "react";

export default function EmptyState({ persona, onSuggestionClick }) {
  return (
    <div className="empty-state">
      <div className="empty-state-badge">{persona.name}</div>
      <h1>Welcome to {persona.name}</h1>
      <p>{persona.greeting}</p>
      <div className="suggestion-grid">
        {persona.suggestions.map((s, i) => (
          <button key={i} className="suggestion-card" onClick={() => onSuggestionClick(s.body)}>
            <strong>{s.title}</strong>
            <span>{s.body}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
