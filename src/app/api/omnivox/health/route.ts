const SERVICE_URL = process.env.OMNIVOX_SERVICE_URL || 'http://localhost:3001';

export async function GET(): Promise<Response> {
  try {
    const res = await fetch(`${SERVICE_URL}/health`);
    const data = await res.json();
    return Response.json(data);
  } catch {
    return Response.json({ status: 'unreachable', version: 'unknown' }, { status: 503 });
  }
}
