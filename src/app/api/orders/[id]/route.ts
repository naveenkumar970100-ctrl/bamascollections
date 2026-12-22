import { NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';
import { emitRealtime } from '@/lib/realtime-bus';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const user = await getAuthUser(req);
    if (!user) {
      return errorResponse('Authentication required', 401);
    }

    const { id } = await params;
    const order = await Order.findById(id).populate('user', 'name email phone');
    if (!order) {
      return errorResponse('Order not found', 404);
    }

    const ownerId = order.user?._id?.toString() || order.user?.toString();
    if (user.role !== 'admin' && ownerId !== user._id?.toString()) {
      return errorResponse('Not authorized to view this order', 403);
    }

    return jsonResponse({ data: order });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const user = await getAuthUser(req);
    if (!user || user.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const { id } = await params;
    const body = await req.json();

    const order = await Order.findByIdAndUpdate(id, body, { new: true });
    if (!order) {
      return errorResponse('Order not found', 404);
    }

    emitRealtime('order:updated', order);
    return jsonResponse({ data: order, message: 'Order updated' });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const user = await getAuthUser(req);
    if (!user || user.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const { id } = await params;
    const order = await Order.findByIdAndDelete(id);
    if (!order) {
      return errorResponse('Order not found', 404);
    }

    emitRealtime('order:deleted', { id });
    return jsonResponse({ message: 'Order deleted successfully' });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
