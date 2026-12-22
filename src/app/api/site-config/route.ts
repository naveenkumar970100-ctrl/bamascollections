import { NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import SiteConfig from '@/models/SiteConfig';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';
import { emitRealtime } from '@/lib/realtime-bus';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    let config = await SiteConfig.findOne().lean();
    if (!config) {
      config = (await SiteConfig.create({})).toObject();
    }
    return Response.json(
      { success: true, data: config },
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

export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const user = await getAuthUser(req);
    if (!user || user.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const body = await req.json();
    let config = await SiteConfig.findOne();
    if (!config) {
      config = await SiteConfig.create(body);
    } else {
      config = await SiteConfig.findByIdAndUpdate(config._id, body, { new: true });
    }

    emitRealtime('config:updated', config);
    return jsonResponse({ data: config, message: 'Site configuration updated' });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
