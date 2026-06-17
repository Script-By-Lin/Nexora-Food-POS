import { NextResponse } from 'next/server';
import { ProductService } from '@/services/product.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

type RouteParams = {
  params: Promise<{ id: string }>;
};

// PUT update category (Admin only)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Category ID' }, { status: 400 });
    }

    const { name, description } = await req.json();
    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const category = await ProductService.updateCategory(id, name, description);
    return NextResponse.json(category, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// DELETE category (Admin only)
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Category ID' }, { status: 400 });
    }

    await ProductService.deleteCategory(id);
    return NextResponse.json({ message: 'Category deleted successfully' }, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
