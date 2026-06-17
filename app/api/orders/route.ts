import { NextResponse } from 'next/server';
import { OrderService } from '@/services/order.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

export async function POST(req: Request) {
  try {
    const user = authenticateRequest(req);
    const body = await req.json();

    const { customerName, items, discountAmount, paymentMethod, paymentStatus } = body;

    if (!items || !paymentMethod) {
      return NextResponse.json(
        { error: 'Fields (items, paymentMethod) are required' },
        { status: 400 }
      );
    }

    // Determine cashierId or userId from token
    let cashierId: number | undefined = undefined;
    let userId: number | undefined = undefined;

    if (user.role.toUpperCase() === 'CASHIER' || user.role.toUpperCase() === 'ADMIN') {
      cashierId = user.userId;
    } else {
      userId = user.userId;
    }

    const result = await OrderService.createOrder({
      userId,
      customerName,
      cashierId,
      items,
      discountAmount: discountAmount ? parseFloat(discountAmount) : 0,
      paymentMethod,
      paymentStatus,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

export async function GET(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER']);
    const orders = await OrderService.getAllOrders();
    return NextResponse.json(orders, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
