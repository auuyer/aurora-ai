import React from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle({ theme, onChange }) {
  return (
    <div className="theme-toggle">
      <button className={theme === "light" ? "active" : ""} onClick={() => onChange("light")} title="Light theme">
        <Sun size={14} />
      </button>
      <button className={theme === "dark" ? "active" : ""} onClick={() => onChange("dark")} title="Dark theme">
        <Moon size={14} />
      </button>
    </div>
  );
}
