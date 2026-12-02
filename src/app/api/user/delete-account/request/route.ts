import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth';
import { requestAccountDeletion } from '@/lib/account-deletion';

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const token = await requestAccountDeletion(session.user.id);

  // TODO: Enviar email com link de confirmação contendo o token
  // Por enquanto, retorna o token (em produção, NUNCA retornar o token via API)
  return NextResponse.json({
    message: 'Solicitação criada. Confirme via email.',
    // token removido em produção — apenas para dev/testing
  });
}