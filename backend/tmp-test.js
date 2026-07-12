const key = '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';
(async () => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        'Authorization': 'Bearer ' + key,
      },
      body: JSON.stringify({
        model: 'google/gemma-3n-e2b-it',
        messages: [{ role: 'system', content: 'You are a helpful assistant.' }, { role: 'user', content: 'Say hello' }],
        max_tokens: 20,
        temperature: 0.2,
        stream: true,
      }),
      signal: controller.signal,
    });
    console.log('status', res.status);
    console.log('content-type', res.headers.get('content-type'));
    const text = await res.text();
    console.log(text.slice(0, 1000));
  } catch (err) {
    console.error('ERR', err.name, err.message);
  } finally {
    clearTimeout(timeout);
  }
})();
