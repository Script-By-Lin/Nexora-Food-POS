import { NextResponse } from 'next/server';
import { OrderService } from '@/services/order.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';
import { OrderStatus } from '@prisma/client';

type RouteParams = {
  params: Promise<{ id: string }>;
};

// GET order details
export async function GET(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Order ID' }, { status: 400 });
    }

    const order = await OrderService.getOrderById(id);
    return NextResponse.json(order, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// PUT update order status (Admin, Cashier, Kitchen Staff only)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER', 'KITCHEN_STAFF']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Order ID' }, { status: 400 });
    }

    const { status } = await req.json();
    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    }

    // Verify valid enum value
    if (!Object.values(OrderStatus).includes(status as OrderStatus)) {
      return NextResponse.json({ error: `Invalid status. Must be one of: ${Object.values(OrderStatus).join(', ')}` }, { status: 400 });
    }

    const updatedOrder = await OrderService.updateOrderStatus(id, status as OrderStatus);
    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
