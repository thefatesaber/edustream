import { NextResponse } from 'next/server';
import { convex, queryRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { matricule, email, password } = await request.json();
    const identifier = matricule || email;

    if (!identifier || !password) {
      return NextResponse.json({ error: 'Identifiant et mot de passe requis' }, { status: 400 });
    }

    const user = await convex().query(queryRef('users:getByIdentifier'), { identifier });

    if (!user) {
      return NextResponse.json({ error: 'Compte non trouvé' }, { status: 404 });
    }

    if (!verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      data: user.data || null,
      updatedAt: user.updatedAt,
      displayName: user.displayName,
      matricule: user.matricule || '',
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
