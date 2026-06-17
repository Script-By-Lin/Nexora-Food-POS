import { NextResponse } from 'next/server';
import { ProductService } from '@/services/product.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

type RouteParams = {
  params: Promise<{ id: string }>;
};

// GET product by ID
export async function GET(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Product ID' }, { status: 400 });
    }

    const product = await ProductService.getProductById(id);
    return NextResponse.json(product, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// PUT update product (Admin only)
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Product ID' }, { status: 400 });
    }

    const { name, description, price, imageUrl, categoryId, isAvailable } = await req.json();
    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    
    if (price !== undefined) {
      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json({ error: 'Price must be a valid non-negative number' }, { status: 400 });
      }
      updateData.price = parsedPrice;
    }

    if (categoryId !== undefined) {
      const parsedCategoryId = parseInt(categoryId, 10);
      if (isNaN(parsedCategoryId)) {
        return NextResponse.json({ error: 'categoryId must be a valid integer' }, { status: 400 });
      }
      updateData.categoryId = parsedCategoryId;
    }

    if (isAvailable !== undefined) {
      updateData.isAvailable = Boolean(isAvailable);
    }

    const product = await ProductService.updateProduct(id, updateData);
    return NextResponse.json(product, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// DELETE product (Admin only)
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    authenticateRequest(req, ['ADMIN']);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Product ID' }, { status: 400 });
    }

    await ProductService.deleteProduct(id);
    return NextResponse.json({ message: 'Product deleted successfully' }, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
