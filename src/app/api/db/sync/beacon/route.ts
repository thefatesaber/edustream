import { NextResponse } from 'next/server';
import { convex, queryRef, mutationRef } from '@/lib/convex';
import { verifyPassword } from '@/lib/auth';

// POST — lightweight sync endpoint for navigator.sendBeacon()
export async function POST(request: Request) {
  try {
    const { matricule, password, data } = await request.json();

    if (!matricule || !password || !data) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Verify credentials
    const user = await convex().query(queryRef('users:getByIdentifier'), { identifier: matricule });
    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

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
      updatedAt: Date.now(),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
