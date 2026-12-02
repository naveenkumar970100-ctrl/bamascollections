import { NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const admin = await getAuthUser(req);
    if (!admin || admin.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const { id } = await params;
    const body = await req.json();
    const user = await User.findById(id).select('+password');
    if (!user) {
      return errorResponse('User not found', 404);
    }

    if (body.name !== undefined) user.name = String(body.name).trim();
    if (body.email !== undefined) user.email = String(body.email).toLowerCase().trim();
    if (body.phone !== undefined) user.phone = String(body.phone).trim();
    if (body.role === 'customer' || body.role === 'admin') user.role = body.role;
    if (body.address && typeof body.address === 'object') {
      user.address = { ...user.address, ...body.address };
    }
    if (body.password && String(body.password).length >= 6) {
      user.password = String(body.password);
    }

    const updated = await user.save();
    return jsonResponse({
      data: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        role: updated.role,
        address: updated.address,
        createdAt: updated.createdAt,
      },
      message: 'User updated successfully',
    });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const admin = await getAuthUser(req);
    if (!admin || admin.role !== 'admin') {
      return errorResponse('Not authorized as admin', 403);
    }

    const { id } = await params;
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return errorResponse('User not found', 404);
    }

    return jsonResponse({ message: 'User deleted successfully' });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
