const CONVERSATIONS_KEY = "aurora:conversations";
const THEME_KEY = "aurora:theme";

export function loadConversations() {
  try {
    const raw = localStorage.getItem(CONVERSATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations) {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch (e) {
    console.error("Failed to save conversations:", e);
  }
}

export function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "light";
  } catch {
    return "light";
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {
    console.error("Failed to save theme:", e);
  }
}

export function createConversation(personaId) {
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    persona: personaId,
    messages: [],
    createdAt: Date.now(),
  };
}

// Derives a short title from the first user message, Claude-style.
export function deriveTitle(text) {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= 42) return clean;
  return clean.slice(0, 42).trimEnd() + "…";
}
