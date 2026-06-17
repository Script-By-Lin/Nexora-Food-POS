import { NextResponse } from 'next/server';
import { InventoryService } from '@/services/inventory.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

type RouteParams = {
  params: Promise<{ id: string }>;
};

// PUT update inventory item (Admin, Cashier only)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Inventory ID' }, { status: 400 });
    }

    const { name, quantity, unit, reorderLevel, supplierId } = await req.json();
    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (unit !== undefined) updateData.unit = unit;

    if (quantity !== undefined) {
      const parsedQuantity = parseFloat(quantity);
      if (isNaN(parsedQuantity)) {
        return NextResponse.json({ error: 'Quantity must be a valid number' }, { status: 400 });
      }
      updateData.quantity = parsedQuantity;
    }

    if (reorderLevel !== undefined) {
      const parsedReorderLevel = parseFloat(reorderLevel);
      if (isNaN(parsedReorderLevel)) {
        return NextResponse.json({ error: 'Reorder level must be a valid number' }, { status: 400 });
      }
      updateData.reorderLevel = parsedReorderLevel;
    }

    if (supplierId !== undefined) {
      if (supplierId === null) {
        updateData.supplierId = null;
      } else {
        const parsedSupplierId = parseInt(supplierId, 10);
        if (isNaN(parsedSupplierId)) {
          return NextResponse.json({ error: 'supplierId must be a valid integer or null' }, { status: 400 });
        }
        updateData.supplierId = parsedSupplierId;
      }
    }

    const item = await InventoryService.updateInventoryItem(id, updateData);
    return NextResponse.json(item, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// DELETE inventory item (Admin only)
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Inventory ID' }, { status: 400 });
    }

    await InventoryService.deleteInventoryItem(id);
    return NextResponse.json({ message: 'Inventory item deleted successfully' }, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
