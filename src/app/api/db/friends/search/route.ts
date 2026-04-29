import { NextRequest, NextResponse } from 'next/server';
import { convex, queryRef } from '@/lib/convex';

// GET — search users by matricule
export async function GET(request: NextRequest) {
  try {
    const url = request.nextUrl;
    const q = url.searchParams.get('q') || '';
    const selfMatricule = url.searchParams.get('matricule') || '';

    if (!q || q.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const results = await convex().query(queryRef('users:searchByMatriculePrefix'), {
      prefix: q,
      selfMatricule,
    });

    return NextResponse.json({ results });
  } catch (err) {
    console.error('Friends search error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
