const SERVICE_URL = process.env.OMNIVOX_SERVICE_URL || 'http://localhost:3001';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
): Promise<Response> {
  const { sessionId } = await params;
  const res = await fetch(`${SERVICE_URL}/status/${sessionId}`);
  const data = await res.json();
  return Response.json(data, { status: res.status });
}
