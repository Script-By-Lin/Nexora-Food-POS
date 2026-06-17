import { NextResponse } from 'next/server';
import { ProductService } from '@/services/product.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

// GET all categories
export async function GET(req: Request) {
  try {
    authenticateRequest(req); // Any authenticated user can list
    const categories = await ProductService.getAllCategories();
    return NextResponse.json(categories, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// POST new category (Admin only)
export async function POST(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF']);
    const { name, description } = await req.json();

    if (!name) {
      return NextResponse.json(
        { error: 'Category name is required' },
        { status: 400 }
      );
    }

    const category = await ProductService.createCategory(name, description);
    return NextResponse.json(category, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
