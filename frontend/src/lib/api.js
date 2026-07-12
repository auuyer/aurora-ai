// Streams a chat completion from our backend, which itself streams from NVIDIA's API.
// onToken is called with each incremental text chunk as it arrives.
// Returns an object with an `abort()` method so the UI can offer a Stop button.
function getApiBaseUrl() {
  return typeof window !== "undefined" && window.location.hostname !== "localhost"
    ? ""
    : "/";
}

export function streamChat({ messages, persona, onToken, onDone, onError }) {
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, persona }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed with status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() || "";

        for (const part of parts) {
          const lines = part.split("\n");
          const dataLine = lines.find((line) => line.trim().startsWith("data:"));
          if (!dataLine) continue;

          const jsonStr = dataLine.trim().slice(5).trim();
          if (!jsonStr) continue;

          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.text) onToken(parsed.text);
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.done) {
              onDone();
              return;
            }
          } catch {
            // Ignore incomplete or malformed frames until more bytes arrive.
          }
        }
      }

      if (buffer.trim()) {
        const dataLine = buffer.split("\n").find((line) => line.trim().startsWith("data:"));
        if (dataLine) {
          try {
            const parsed = JSON.parse(dataLine.trim().slice(5).trim());
            if (parsed.text) onToken(parsed.text);
            if (parsed.error) throw new Error(parsed.error);
          } catch {}
        }
      }
      onDone();
    } catch (err) {
      if (err.name === "AbortError") {
        onDone();
        return;
      }
      onError(err.message || "Something went wrong while talking to the model.");
    }
  })();

  return { abort: () => controller.abort() };
}
