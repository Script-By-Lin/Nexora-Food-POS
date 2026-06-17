import { NextResponse } from 'next/server';
import { AdminService } from '@/services/admin.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN']);

    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') === 'monthly' ? 'monthly' : 'daily';

    const revenueData = await AdminService.getRevenueReports(period);
    return NextResponse.json(revenueData, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
