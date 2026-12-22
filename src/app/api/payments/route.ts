import { NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import Payment from '@/models/Payment';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';
import { escapeRegex } from '@/lib/security';
import { emitRealtime } from '@/lib/realtime-bus';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const user = await getAuthUser(req);
    if (!user || user.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const keyword = searchParams.get('keyword');

    const filter: any = {};
    if (status && status !== 'All') {
      filter.status = status;
    }
    if (keyword) {
      const safeKeyword = escapeRegex(keyword);
      filter.$or = [
        { transactionId: { $regex: safeKeyword, $options: 'i' } },
        { customerName: { $regex: safeKeyword, $options: 'i' } },
        { customerEmail: { $regex: safeKeyword, $options: 'i' } },
        { upiId: { $regex: safeKeyword, $options: 'i' } },
      ];
    }

    const payments = await Payment.find(filter)
      .populate('order', 'orderItems shippingAddress status totalPrice createdAt isPaid')
      .sort({ createdAt: -1 })
      .lean();

    const all =
      Object.keys(filter).length === 0
        ? payments
        : await Payment.find({}).select('status amount').lean();
    const totalVolume = all
      .filter((p) => p.status === 'Completed')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const completedCount = all.filter((p) => p.status === 'Completed').length;
    const pendingCount = all.filter((p) => p.status === 'Pending').length;
    const refundedCount = all.filter((p) => p.status === 'Refunded').length;

    return jsonResponse({
      data: payments,
      metrics: {
        totalVolume,
        totalTransactions: all.length,
        completedCount,
        pendingCount,
        refundedCount,
      },
    });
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
    const payment = await Payment.create(body);
    emitRealtime('payment:updated', payment);
    return jsonResponse({ data: payment, message: 'Payment recorded' }, 201);
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
