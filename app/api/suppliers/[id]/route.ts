import { NextResponse } from 'next/server';
import { InventoryService } from '@/services/inventory.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

type RouteParams = {
  params: Promise<{ id: string }>;
};

// PUT update supplier (Admin only)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Supplier ID' }, { status: 400 });
    }

    const { name, contactName, phone, email, address } = await req.json();
    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (contactName !== undefined) updateData.contactName = contactName;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (address !== undefined) updateData.address = address;

    const supplier = await InventoryService.updateSupplier(id, updateData);
    return NextResponse.json(supplier, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// DELETE supplier (Admin only)
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Supplier ID' }, { status: 400 });
    }

    await InventoryService.deleteSupplier(id);
    return NextResponse.json({ message: 'Supplier deleted successfully' }, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
