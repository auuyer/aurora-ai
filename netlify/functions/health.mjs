export default async () => {
  const hasKey = Boolean(process.env.OPENROUTER_API_KEY || process.env.NVIDIA_API_KEY);
  return new Response(
    JSON.stringify({
      ok: true,
      model: process.env.OPENROUTER_MODEL || process.env.NVIDIA_MODEL || "openai/gpt-oss-120b:free",
      hasKey,
    }),
    { headers: { "Content-Type": "application/json" } }
  );
};

export const config = {
  path: "/api/health",
};
