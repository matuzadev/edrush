import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { db } from '@/lib/db';
import { userPrivacySettings } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const settings = await db.query.userPrivacySettings.findFirst({
    where: eq(userPrivacySettings.userId, session.user.id),
  });

  return NextResponse.json(settings ?? {
    profileVisibility: 'public',
    showRealName: 1,
    showLocation: 1,
    showActivityLog: 1,
    showStats: 1,
    showInventory: 1,
  });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const now = new Date().toISOString();

  await db.insert(userPrivacySettings)
    .values({
      userId: session.user.id,
      profileVisibility: body.profileVisibility ?? 'public',
      showRealName: body.showRealName ?? 1,
      showLocation: body.showLocation ?? 1,
      showActivityLog: body.showActivityLog ?? 1,
      showStats: body.showStats ?? 1,
      showInventory: body.showInventory ?? 1,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userPrivacySettings.userId,
      set: {
        profileVisibility: body.profileVisibility ?? 'public',
        showRealName: body.showRealName ?? 1,
        showLocation: body.showLocation ?? 1,
        showActivityLog: body.showActivityLog ?? 1,
        showStats: body.showStats ?? 1,
        showInventory: body.showInventory ?? 1,
        updatedAt: now,
      },
    });

  return NextResponse.json({ success: true });
}