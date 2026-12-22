import { NextRequest } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/security';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`reset-pw:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return errorResponse(`Too many attempts. Please try again in ${rate.retryAfterSeconds}s.`, 429);
    }

    await connectDB();
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return errorResponse('Authentication required to update password', 401);
    }

    const body = await req.json();
    const { email, newPassword, confirmPassword } = body;

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return errorResponse('New password must be at least 6 characters', 400);
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return errorResponse('Passwords do not match', 400);
    }

    const targetEmail = (email || authUser.email || '').toLowerCase().trim();
    if (authUser.role !== 'admin' && targetEmail !== authUser.email?.toLowerCase()) {
      return errorResponse('Not authorized to change another account password', 403);
    }

    const user = await User.findOne({ email: targetEmail }).select('+password');
    if (!user) {
      return errorResponse('Account not found with this email', 404);
    }

    user.password = newPassword;
    await user.save();

    return jsonResponse({
      message: 'Password updated successfully.',
    });
  } catch (error: any) {
    return errorResponse(error.message, 500);
  }
}
