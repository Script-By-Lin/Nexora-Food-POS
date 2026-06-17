import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';
import { handleApiError } from '@/services/auth.middleware';

export async function POST(req: Request) {
  try {
    const { refreshToken } = await req.json();

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token is required' },
        { status: 400 }
      );
    }

    const data = await AuthService.refresh(refreshToken);
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
