import { NextResponse } from 'next/server';
import { ProductService } from '@/services/product.service';
import { authenticateRequest, handleApiError } from '@/services/auth.middleware';

// GET all products
export async function GET(req: Request) {
  try {
    authenticateRequest(req);
    
    const { searchParams } = new URL(req.url);
    const categoryIdQuery = searchParams.get('categoryId');
    const isAvailableQuery = searchParams.get('isAvailable');

    const categoryId = categoryIdQuery ? parseInt(categoryIdQuery, 10) : undefined;
    if (categoryIdQuery && isNaN(categoryId!)) {
      return NextResponse.json({ error: 'Invalid categoryId filter' }, { status: 400 });
    }

    let isAvailable: boolean | undefined = undefined;
    if (isAvailableQuery === 'true') {
      isAvailable = true;
    } else if (isAvailableQuery === 'false') {
      isAvailable = false;
    }

    const products = await ProductService.getAllProducts({ categoryId, isAvailable });
    return NextResponse.json(products, { status: 200 });
  } catch (error: any) {
    return handleApiError(error);
  }
}

// POST new product (Admin only)
export async function POST(req: Request) {
  try {
    authenticateRequest(req, ['ADMIN', 'STAFF']);
    const { name, description, price, imageUrl, categoryId, isAvailable } = await req.json();

    if (!name || price === undefined || categoryId === undefined) {
      return NextResponse.json(
        { error: 'Fields (name, price, categoryId) are required' },
        { status: 400 }
      );
    }

    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return NextResponse.json({ error: 'Price must be a valid non-negative number' }, { status: 400 });
    }

    const parsedCategoryId = parseInt(categoryId, 10);
    if (isNaN(parsedCategoryId)) {
      return NextResponse.json({ error: 'categoryId must be a valid integer' }, { status: 400 });
    }

    const product = await ProductService.createProduct({
      name,
      description,
      price: parsedPrice,
      imageUrl,
      categoryId: parsedCategoryId,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    return handleApiError(error);
  }
}
