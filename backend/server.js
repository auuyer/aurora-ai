require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { getPersona, listPersonas } = require("./personas");

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

const PORT = process.env.PORT || 5050;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.NVIDIA_API_KEY;
const FIXED_MODEL = "openai/gpt-oss-120b:free";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || FIXED_MODEL;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const STREAM_TIMEOUT_MS = Number(process.env.STREAM_TIMEOUT_MS || 180000);
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 2048);

if (!OPENROUTER_API_KEY) {
  console.warn(
    "\n⚠️  OPENROUTER_API_KEY is not set. Add it to backend/.env before starting the server.\n"
  );
}

// Simple health check + persona list for the frontend
app.get("/api/health", (req, res) => {
  res.json({ ok: true, model: OPENROUTER_MODEL, hasKey: Boolean(OPENROUTER_API_KEY) });
});

app.get("/api/personas", (req, res) => {
  res.json(listPersonas());
});

// Builds an OpenAI-style messages array: a "system" message carrying the
// persona's instructions, followed by the user/assistant turns as-is.
function toChatMessages(messages, systemPrompt) {
  const turns = messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role, content: m.content }));
  return [{ role: "system", content: systemPrompt }, ...turns];
}

app.post("/api/chat", async (req, res) => {
  try {
    const { messages, persona } = req.body;

    if (!OPENROUTER_API_KEY) {
      return res.status(500).json({ error: "Server is missing OPENROUTER_API_KEY. See backend/.env.example." });
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages array is required" });
    }

    const activePersona = getPersona(persona);

    const payload = {
      model: OPENROUTER_MODEL,
      messages: toChatMessages(messages, activePersona.systemInstruction),
      max_tokens: MAX_TOKENS,
      temperature: 0.6,
      top_p: 0.9,
      frequency_penalty: 0,
      presence_penalty: 0,
      stream: true,
    };

    const upstreamController = new AbortController();
    const timeoutId = setTimeout(() => upstreamController.abort(), STREAM_TIMEOUT_MS);

    try {
      const nvidiaResponse = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "HTTP-Referer": "http://localhost:5173",
          "X-Title": "Aurora AI",
        },
        body: JSON.stringify(payload),
        signal: upstreamController.signal,
      });

      if (!nvidiaResponse.ok || !nvidiaResponse.body) {
        const errText = await nvidiaResponse.text().catch(() => "");
        console.error("OpenRouter API error:", nvidiaResponse.status, errText);
        throw new Error(`OpenRouter API error (${nvidiaResponse.status}). ${errText.slice(0, 300)}`);
      }

      // Set up our own SSE stream to the frontend
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      const reader = nvidiaResponse.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // keep the last (possibly incomplete) line for next chunk

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;

          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(jsonStr);
            const text = parsed?.choices?.[0]?.delta?.content || "";
            if (text) {
              res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
          } catch (e) {
            // Ignore partial/non-JSON lines; they'll complete on the next chunk.
          }
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const message = err.name === "AbortError"
        ? "The AI service timed out. Please try again."
        : String(err.message || err);

      if (!res.headersSent) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders?.();
      }

      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (err) {
    console.error("Unhandled /api/chat error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error", detail: String(err.message || err) });
    } else {
      res.write(`data: ${JSON.stringify({ error: String(err.message || err) })}\n\n`);
      res.end();
    }
  }
});

app.listen(PORT, () => {
  console.log(`\n✨ Aurora AI backend running at http://localhost:${PORT}`);
  console.log(`   Using OpenRouter model: ${OPENROUTER_MODEL}\n`);
});
