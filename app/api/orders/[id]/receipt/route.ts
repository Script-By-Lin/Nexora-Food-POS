import { NextResponse } from 'next/server';
import { OrderService } from '@/services/order.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Order ID' }, { status: 400 });
    }

    const receiptText = await OrderService.generateReceiptText(id);
    
    // Return plain text response
    return new Response(receiptText, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8'
      }
    });
  } catch (error: any) {
    return handleApiError(error);
  }
}
