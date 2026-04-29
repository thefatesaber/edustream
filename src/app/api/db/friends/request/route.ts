import { NextResponse } from 'next/server';
import { convex, queryRef, mutationRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

// POST — send friend request
export async function POST(request: Request) {
  try {
    const { matricule, password, targetMatricule } = await request.json();

    if (!matricule || !password || !targetMatricule) {
      return NextResponse.json({ error: 'Params manquants' }, { status: 400 });
    }

    if (matricule === targetMatricule) {
      return NextResponse.json({ error: "Tu ne peux pas t'ajouter toi-même" }, { status: 400 });
    }

    // Verify sender credentials
    const sender = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
    if (!sender || !verifyPassword(password, sender.passwordHash, sender.passwordSalt)) {
      return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });
    }

    // Check target exists
    const target = await convex().query(queryRef('users:getByMatricule'), { matricule: targetMatricule });
    if (!target) {
      return NextResponse.json({ error: 'Utilisateur non trouvé' }, { status: 404 });
    }

    const result = await convex().mutation(mutationRef('friends:sendRequest'), {
      fromMatricule: matricule,
      toMatricule: targetMatricule,
      fromName: sender.displayName || '',
      fromAvatar: sender.avatar || '',
      toName: target.displayName || '',
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    return NextResponse.json({ success: true, autoAccepted: result.autoAccepted || false });
  } catch (err) {
    console.error('Friend request error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// DELETE — cancel outgoing request
export async function DELETE(request: Request) {
  try {
    const { matricule, password, targetMatricule } = await request.json();

    const sender = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
    if (!sender || !verifyPassword(password, sender.passwordHash, sender.passwordSalt)) {
      return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });
    }

    await convex().mutation(mutationRef('friends:cancelRequest'), {
      fromMatricule: matricule,
      toMatricule: targetMatricule,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Cancel request error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
