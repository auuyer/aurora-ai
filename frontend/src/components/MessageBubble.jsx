import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight, oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Check, Copy, Sparkles, Sigma, Code2, FlaskConical } from "lucide-react";

const ICONS = { Sparkles, Sigma, Code2, FlaskConical };

function CodeBlock({ language, value, theme }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span>{language || "text"}</span>
        <button className="copy-btn" onClick={handleCopy}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || "text"}
        style={theme === "dark" ? oneDark : oneLight}
        customStyle={{ background: "var(--bg-code)" }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  );
}

function MarkdownContent({ content, theme }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // react-markdown v9 no longer passes an `inline` boolean to the code
        // renderer. Fenced code blocks get a `language-xxx` class from remark;
        // inline `code spans` don't, so we use that to tell them apart.
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || "");
          const value = String(children).replace(/\n$/, "");
          if (!match) {
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          }
          return <CodeBlock language={match[1]} value={value} theme={theme} />;
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export default function MessageBubble({ message, persona, theme }) {
  const isUser = message.role === "user";
  const PersonaIcon = ICONS[persona.icon] || Sparkles;

  return (
    <div className={`message-row ${isUser ? "user" : "assistant"}`}>
      <div className={`avatar ${isUser ? "user" : "assistant"}`}>
        {isUser ? "You" : <PersonaIcon size={15} />}
      </div>
      <div className="bubble-col">
        <span className="sender-name">{isUser ? "You" : persona.name}</span>
        {message.error ? (
          <div className="bubble assistant error">{message.content}</div>
        ) : (
          <div className={`bubble ${isUser ? "user" : "assistant"}`}>
            {isUser ? (
              message.content
            ) : message.content ? (
              <MarkdownContent content={message.content} theme={theme} />
            ) : (
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
