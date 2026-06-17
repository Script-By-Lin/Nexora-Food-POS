import { NextResponse } from 'next/server';
import { InventoryService } from '@/services/inventory.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

// GET all suppliers
export async function GET(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER']);
    const suppliers = await InventoryService.getAllSuppliers();
    return NextResponse.json(suppliers, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// POST create supplier (Admin only)
export async function POST(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const { name, contactName, phone, email, address } = await req.json();

    if (!name) {
      return NextResponse.json({ error: 'Supplier name is required' }, { status: 400 });
    }

    const supplier = await InventoryService.createSupplier({
      name,
      contactName,
      phone,
      email,
      address
    });

    return NextResponse.json(supplier, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
