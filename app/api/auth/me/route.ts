import { NextResponse } from 'next/server';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    const user = authenticateRequest(req);
    return NextResponse.json({ user }, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
