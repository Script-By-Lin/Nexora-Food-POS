import { NextResponse } from 'next/server';
import { AdminService } from '@/services/admin.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    // Restrict access to ADMIN
    authenticateRequest(req, ['ADMIN']);
    
    const summary = await AdminService.getSalesSummary();
    return NextResponse.json(summary, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
