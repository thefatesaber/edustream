const SERVICE_URL = process.env.OMNIVOX_SERVICE_URL || 'http://localhost:3001';

export async function POST(request: Request): Promise<Response> {
  const body = await request.json();

  const res = await fetch(`${SERVICE_URL}/scrape`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  return Response.json(data, { status: res.status });
}
