import { NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import Product from '@/models/Product';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';
import { escapeRegex } from '@/lib/security';
import { emitRealtime } from '@/lib/realtime-bus';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const keyword = searchParams.get('keyword');
    const sort = searchParams.get('sort');

    const query: any = {};

    if (category && category !== 'All') {
      const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.category = { $regex: new RegExp(escapedCategory, 'i') };
    }

    if (keyword) {
      const safeKeyword = escapeRegex(keyword);
      query.$or = [
        { name: { $regex: safeKeyword, $options: 'i' } },
        { detail: { $regex: safeKeyword, $options: 'i' } },
        { fabric: { $regex: safeKeyword, $options: 'i' } },
      ];
    }

    let sortOptions: any = { createdAt: -1 };
    if (sort === 'price-asc') sortOptions = { price: 1 };
    else if (sort === 'price-desc') sortOptions = { price: -1 };
    else if (sort === 'name-asc') sortOptions = { name: 1 };

    const products = await Product.find(query).sort(sortOptions).lean();

    return Response.json(
      {
        success: true,
        data: products,
        count: products.length,
        message: `Found ${products.length} product(s)`,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const user = await getAuthUser(req);
    if (!user || user.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const body = await req.json();
    const product = await Product.create(body);
    emitRealtime('product:updated', product);

    return jsonResponse({
      data: product,
      message: 'Product created successfully',
    }, 201);
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
