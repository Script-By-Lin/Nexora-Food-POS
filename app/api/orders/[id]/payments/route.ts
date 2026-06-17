import { NextResponse } from 'next/server';
import { OrderService } from '@/services/order.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';
import { PaymentMethod } from '@prisma/client';

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function POST(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Order ID' }, { status: 400 });
    }

    const { amount, method, transactionId } = await req.json();

    if (amount === undefined || !method) {
      return NextResponse.json(
        { error: 'Fields (amount, method) are required' },
        { status: 400 }
      );
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 });
    }

    // Verify valid payment method enum
    if (!Object.values(PaymentMethod).includes(method as PaymentMethod)) {
      return NextResponse.json({ error: `Invalid payment method. Must be: ${Object.values(PaymentMethod).join(', ')}` }, { status: 400 });
    }

    const result = await OrderService.addPayment(id, {
      amount: parsedAmount,
      method: method as PaymentMethod,
      transactionId,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
