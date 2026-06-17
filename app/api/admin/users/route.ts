import { NextResponse } from 'next/server';
import { AdminService } from '@/services/admin.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const users = await AdminService.getUsersList();
    return NextResponse.json(users, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
