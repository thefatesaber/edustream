import { NextResponse } from 'next/server';
import { convex, queryRef, mutationRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

// DELETE — remove a friend (bidirectional)
export async function DELETE(request: Request) {
  try {
    const { matricule, password, friendMatricule } = await request.json();

    if (!matricule || !password || !friendMatricule) {
      return NextResponse.json({ error: 'Params manquants' }, { status: 400 });
    }

    const user = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });
    }

    await convex().mutation(mutationRef('friends:removeFriend'), {
      matricule,
      friendMatricule,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Friend remove error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
