// Mirrors backend/personas.js ids so the two stay in sync.
// Each persona carries a CSS color var + sample prompts used on the empty state.

export const PERSONAS = [
  {
    id: "general",
    name: "Aurora",
    tagline: "General",
    color: "var(--accent-general)",
    soft: "var(--accent-general-soft)",
    icon: "Sparkles",
    greeting: "Ask me anything — I’ll adapt to the task and keep it clear and useful.",
    suggestions: [
      { title: "Plan my week", body: "Help me build a study + gym schedule" },
      { title: "Explain simply", body: "What is blockchain, in plain English?" },
      { title: "Write something", body: "Write a polished follow-up email to a recruiter" },
      { title: "Brainstorm", body: "Give me 5 practical college project ideas" },
    ],
  },
  {
    id: "math",
    name: "Aurora Math",
    tagline: "Math Tutor",
    color: "var(--accent-math)",
    soft: "var(--accent-math-soft)",
    icon: "Sigma",
    greeting: "Bring me a problem — I’ll teach it step by step and explain the reasoning.",
    suggestions: [
      { title: "Solve step-by-step", body: "Solve 2x² − 5x − 3 = 0 and explain each step" },
      { title: "Check my work", body: "Review my proof for why √2 is irrational" },
      { title: "Build intuition", body: "Why does the determinant tell us about invertibility?" },
      { title: "Practice", body: "Give me 3 practice problems on Bayes’ theorem" },
    ],
  },
  {
    id: "code",
    name: "Aurora Code",
    tagline: "Code Mentor",
    color: "var(--accent-code)",
    soft: "var(--accent-code-soft)",
    icon: "Code2",
    greeting: "Paste your code or describe the problem — I’ll help you debug or design it.",
    suggestions: [
      { title: "Debug this", body: "Why does my React useEffect run twice?" },
      { title: "Design a system", body: "How would you design a URL shortener?" },
      { title: "Review my code", body: "Review this Python function for bugs" },
      { title: "Explain a concept", body: "Explain time complexity of quicksort" },
    ],
  },
  {
    id: "science",
    name: "Aurora Science",
    tagline: "Science Expert",
    color: "var(--accent-science)",
    soft: "var(--accent-science-soft)",
    icon: "FlaskConical",
    greeting: "Curious about how something works? I’ll explain it intuitively and precisely.",
    suggestions: [
      { title: "Explain a concept", body: "How does CRISPR actually edit genes?" },
      { title: "Everyday physics", body: "Why does the sky turn orange at sunset?" },
      { title: "Chemistry", body: "Explain Le Chatelier’s principle with an example" },
      { title: "Current science", body: "What is the current understanding of dark matter?" },
    ],
  },
];

export function getPersonaById(id) {
  return PERSONAS.find((p) => p.id === id) || PERSONAS[0];
}
