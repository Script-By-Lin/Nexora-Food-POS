import { NextResponse } from 'next/server';
import { KdsService } from '@/services/kds.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    // Restrict access to kitchen staff, cashiers, and admins
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER', 'KITCHEN_STAFF']);
    
    const orders = await KdsService.getActiveKdsOrders();
    return NextResponse.json(orders, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
