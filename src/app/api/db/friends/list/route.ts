import { NextRequest, NextResponse } from 'next/server';
import { convex, queryRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

// GET — get friends list + pending requests
export async function GET(request: NextRequest) {
  try {
    const url = request.nextUrl;
    const matricule = url.searchParams.get('matricule');
    const password = url.searchParams.get('password');

    if (!matricule || !password) {
      return NextResponse.json({ error: 'Params manquants' }, { status: 400 });
    }

    // Verify credentials
    const user = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });
    }

    const [friends, incomingRequests, outgoingRequests] = await Promise.all([
      convex().query(queryRef('friends:listFriends'), { matricule }),
      convex().query(queryRef('friends:listIncomingRequests'), { matricule }),
      convex().query(queryRef('friends:listOutgoingRequests'), { matricule }),
    ]);

    return NextResponse.json({ friends, incomingRequests, outgoingRequests });
  } catch (err) {
    console.error('Friends list error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
