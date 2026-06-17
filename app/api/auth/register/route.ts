import { NextResponse } from 'next/server';
import { AuthService } from '@/services/auth.service';
import { handleApiError } from '@/services/auth.middleware';

export async function POST(req: Request) {
  try {
    const { email, password, name, roleName } = await req.json();

    if (!email || !password || !name || !roleName) {
      return NextResponse.json(
        { error: 'All fields (email, password, name, roleName) are required' },
        { status: 400 }
      );
    }

    const user = await AuthService.register({ email, password, name, roleName });
    return NextResponse.json({
      message: 'User registered successfully',
      user,
    }, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
