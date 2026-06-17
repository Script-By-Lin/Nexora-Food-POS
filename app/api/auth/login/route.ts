import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';
import { handleApiError } from '@/services/auth.middleware';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const data = await AuthService.login(email, password);
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
