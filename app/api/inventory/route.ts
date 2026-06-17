import { NextResponse } from 'next/server';
import { InventoryService } from '@/services/inventory.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

// GET all inventory ingredients
export async function GET(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER']);
    
    const { searchParams } = new URL(req.url);
    const lowStock = searchParams.get('lowStock') === 'true';

    const items = await InventoryService.getAllInventory({ lowStock });
    return NextResponse.json(items, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// POST create inventory item (Admin only)
export async function POST(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const { name, quantity, unit, reorderLevel, supplierId } = await req.json();

    if (!name || !unit) {
      return NextResponse.json(
        { error: 'Fields (name, unit) are required' },
        { status: 400 }
      );
    }

    const parsedQuantity = quantity !== undefined ? parseFloat(quantity) : 0;
    const parsedReorderLevel = reorderLevel !== undefined ? parseFloat(reorderLevel) : 0;
    
    let parsedSupplierId: number | undefined = undefined;
    if (supplierId !== undefined && supplierId !== null) {
      parsedSupplierId = parseInt(supplierId, 10);
      if (isNaN(parsedSupplierId)) {
        return NextResponse.json({ error: 'supplierId must be a valid integer' }, { status: 400 });
      }
    }

    const item = await InventoryService.createInventoryItem({
      name,
      quantity: parsedQuantity,
      unit,
      reorderLevel: parsedReorderLevel,
      supplierId: parsedSupplierId
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
