import React, { useRef, useEffect } from "react";
import { ArrowUp, Square } from "lucide-react";

export default function Composer({ value, onChange, onSend, onStop, isStreaming, personaColor }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) onSend();
    }
  };

  return (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          ref={textareaRef}
          rows={1}
          placeholder="Message Aurora…"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        {isStreaming ? (
          <button className="send-btn stop" onClick={onStop} title="Stop generating">
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button
            className="send-btn"
            style={value.trim() ? { background: personaColor } : {}}
            disabled={!value.trim()}
            onClick={onSend}
            title="Send message"
          >
            <ArrowUp size={17} />
          </button>
        )}
      </div>
      <div className="composer-hint">Aurora can make mistakes. Verify important information.</div>
    </div>
  );
}
