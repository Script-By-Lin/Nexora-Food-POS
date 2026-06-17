import { NextResponse } from 'next/server';
import { AdminService } from '@/services/admin.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN']);

    const { searchParams } = new URL(req.url);
    const limitQuery = searchParams.get('limit');
    const limit = limitQuery ? parseInt(limitQuery, 10) : 5;

    if (limitQuery && isNaN(limit)) {
      return NextResponse.json({ error: 'Limit must be a valid integer' }, { status: 400 });
    }

    const topProducts = await AdminService.getTopSellingProducts(limit);
    return NextResponse.json(topProducts, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
