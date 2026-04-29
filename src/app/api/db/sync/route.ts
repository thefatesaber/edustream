import { NextRequest, NextResponse } from 'next/server';
import { convex, queryRef, mutationRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

async function authenticate(matricule: string, password: string) {
  const user = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash, user.passwordSalt)) return null;
  return user;
}

// GET — load data from cloud
export async function GET(request: NextRequest) {
  try {
    const url = request.nextUrl;
    const matricule = url.searchParams.get('matricule');
    const password = url.searchParams.get('password');

    if (!matricule || !password) {
      return NextResponse.json({ error: 'Params manquants' }, { status: 400 });
    }

    const user = await authenticate(matricule, password);
    if (!user) return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });

    return NextResponse.json({
      data: user.data || null,
      updatedAt: user.updatedAt || 0,
    });
  } catch (err) {
    console.error('Sync GET error:', err);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}

// PUT — save data to cloud
export async function PUT(request: Request) {
  try {
    const { matricule, password, data, updatedAt } = await request.json();

    if (!matricule || !password) {
      return NextResponse.json({ error: 'Params manquants' }, { status: 400 });
    }

    const user = await authenticate(matricule, password);
    if (!user) return NextResponse.json({ error: 'Auth échouée' }, { status: 401 });

    // Strip chatHistory from synced data
    const syncData = { ...data };
    delete syncData.chatHistory;
    if (syncData.documents) {
      syncData.documents = syncData.documents.map((d: Record<string, unknown>) => {
        const { localUrl, ...rest } = d;
        return rest;
      });
    }

    await convex().mutation(mutationRef('users:updateSyncData'), {
      id: user._id,
      data: syncData,
      displayName: data?.settings?.userName || '',
      avatar: data?.settings?.avatar || '',
      xp: data?.userProgress?.xp || 0,
      streak: data?.userProgress?.streak || 0,
      updatedAt: updatedAt || Date.now(),
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Sync PUT error:', msg, err);
    return NextResponse.json({ error: 'Erreur serveur: ' + msg }, { status: 500 });
  }
}
