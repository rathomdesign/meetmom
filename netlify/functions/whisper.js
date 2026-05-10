const GROQ_KEY = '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';

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: 'Method not allowed' };
  }

  try {
    // event.body is base64-encoded audio
    const { audio, mimeType } = JSON.parse(event.body);
    const audioBuffer = Buffer.from(audio, 'base64');
    const blob = new Blob([audioBuffer], { type: mimeType || 'audio/webm' });

    const formData = new FormData();
    formData.append('file', blob, 'meeting.webm');
    formData.append('model', 'whisper-large-v3');
    formData.append('language', 'id');
    formData.append('response_format', 'verbose_json');
    formData.append('prompt', 'Percakapan meeting bisnis dalam Bahasa Indonesia dan Bahasa Inggris. Nama produk, nama orang, dan istilah bisnis harus akurat.');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${GROQ_KEY}` },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Groq error ${res.status}: ${err}`);
    }

    const data = await res.json();
    return {
      statusCode: 200,
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: data.text, segments: data.segments || [] }),
    };
  } catch (e) {
    console.error('Whisper proxy error:', e);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: e.message }),
    };
  }
};
