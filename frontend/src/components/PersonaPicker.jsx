import React from "react";
import { Sparkles, Sigma, Code2, FlaskConical } from "lucide-react";
import { PERSONAS } from "../lib/personas";

const ICONS = { Sparkles, Sigma, Code2, FlaskConical };

export default function PersonaPicker({ activeId, onChange }) {
  return (
    <div className="persona-picker">
      {PERSONAS.map((p) => {
        const Icon = ICONS[p.icon];
        const isActive = p.id === activeId;
        return (
          <button
            key={p.id}
            className={`persona-chip ${isActive ? "active" : ""}`}
            style={isActive ? { background: p.color } : {}}
            onClick={() => onChange(p.id)}
          >
            <Icon size={13} />
            {p.tagline}
          </button>
        );
      })}
    </div>
  );
}
