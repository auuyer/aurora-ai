// Netlify Function (new web-standard API): receives a standard Request,
// returns a standard Response. Because the Response body is a ReadableStream,
// tokens stream to the browser as the model generates them.
import { getPersona } from "./personas.mjs";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.NVIDIA_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || process.env.NVIDIA_MODEL || "openai/gpt-oss-120b:free";
const OPENROUTER_URL = process.env.OPENROUTER_URL || "https://openrouter.ai/api/v1/chat/completions";

function toChatMessages(messages, systemPrompt) {
  const turns = messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({ role: m.role, content: m.content }));
  return [{ role: "system", content: systemPrompt }, ...turns];
}

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default async (req) => {
  if (req.method !== "POST") {
    return jsonError("Method not allowed", 405);
  }

  if (!OPENROUTER_API_KEY) {
    return jsonError(
      "Server is missing the AI API key. Add OPENROUTER_API_KEY (or NVIDIA_API_KEY) in Netlify's Site settings → Environment variables, then redeploy.",
      500
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const { messages, persona } = body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return jsonError("messages array is required", 400);
  }

  const activePersona = getPersona(persona);

  const payload = {
    model: OPENROUTER_MODEL,
    messages: toChatMessages(messages, activePersona.systemInstruction),
    max_tokens: Number(process.env.MAX_TOKENS || 2048),
    temperature: 0.6,
    top_p: 0.9,
    frequency_penalty: 0,
    presence_penalty: 0,
    stream: true,
  };

  let nvidiaResponse;
  try {
    nvidiaResponse = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "Aurora AI",
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    return jsonError(`Could not reach the AI API: ${err.message || err}`, 502);
  }

  if (!nvidiaResponse.ok || !nvidiaResponse.body) {
    const errText = await nvidiaResponse.text().catch(() => "");
    return jsonError(`AI API error (${nvidiaResponse.status}). ${errText.slice(0, 300)}`, nvidiaResponse.status);
  }

  // Re-package the OpenAI-style SSE stream into our own simplified `{text}`
  // SSE events — identical wire format to the Express backend, so the
  // frontend code doesn't care whether it's talking to Express or here.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const outStream = new ReadableStream({
    async start(controller) {
      const reader = nvidiaResponse.body.getReader();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop();

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;

            try {
              const parsed = JSON.parse(jsonStr);
              const text = parsed?.choices?.[0]?.delta?.content || "";
              if (text) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
              }
            } catch {
              // Partial JSON chunk — it'll complete once more bytes arrive.
            }
          }
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
      } catch (err) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: String(err.message || err) })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(outStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
};

export const config = {
  path: "/api/chat",
};
