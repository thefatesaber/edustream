import { NextResponse } from 'next/server';
import { convex, queryRef, mutationRef } from '@/lib/convex';
import { hashPassword } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { matricule, email, password, displayName, avatar } = await request.json();
    const userId = matricule || email;

    if (!userId || !password) {
      return NextResponse.json({ error: 'Identifiant et mot de passe requis' }, { status: 400 });
    }

    // Check if user already exists
    const existing = await convex().query(queryRef('users:getByIdentifier'), { identifier: userId });
    if (existing) {
      return NextResponse.json({ error: 'Ce compte est déjà enregistré' }, { status: 409 });
    }

    // If registering by email, also check no one has this email
    if (email && !matricule) {
      const emailCheck = await convex().query(queryRef('users:getByEmail'), { email });
      if (emailCheck) {
        return NextResponse.json({ error: 'Cet email est déjà utilisé' }, { status: 409 });
      }
    }

    const { hash, salt } = hashPassword(password);

    await convex().mutation(mutationRef('users:create'), {
      matricule: matricule || '',
      email: email || '',
      passwordHash: hash,
      passwordSalt: salt,
      displayName: displayName || '',
      avatar: avatar || '',
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Register error:', msg, err);
    return NextResponse.json({ error: 'Erreur serveur: ' + msg }, { status: 500 });
  }
}
