import { NextResponse } from 'next/server';
import { convex, queryRef, mutationRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

// POST — accept or decline a friend request
export async function POST(request: Request) {
  try {
    const { matricule, password, fromMatricule, action } = await request.json();

    if (!matricule || !password || !fromMatricule || !['accept', 'decline'].includes(action)) {
      return NextResponse.json({ error: 'Params manquants' }, { status: 400 });
    }

    // Verify credentials
    const self = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
    if (!self || !verifyPassword(password, self.passwordHash, self.passwordSalt)) {
      return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });
    }

    await convex().mutation(mutationRef('friends:respondToRequest'), {
      matricule,
      fromMatricule,
      action,
      selfName: self.displayName || '',
      selfAvatar: self.avatar || '',
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Friend respond error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
