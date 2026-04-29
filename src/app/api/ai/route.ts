import { NextResponse } from 'next/server';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_API_KEY || '';
const MODEL = process.env.OPENROUTER_MODEL || 'x-ai/grok-4.1-fast';

export async function POST(request: Request) {
  try {
    const { messages, max_tokens = 500, temperature = 0.7 } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages requis' }, { status: 400 });
    }

    if (!OPENROUTER_API_KEY) {
      return NextResponse.json({ error: 'OPENROUTER_API_KEY manquante' }, { status: 500 });
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        max_tokens,
        temperature,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('OpenRouter error:', response.status, err);
      return NextResponse.json({ error: `OpenRouter ${response.status}` }, { status: 502 });
    }

    const data = await response.json();

    // OpenRouter already returns OpenAI-compatible format
    return NextResponse.json({
      choices: data.choices,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('AI error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
