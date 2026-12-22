import { NextRequest } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getAuthUser, jsonResponse, errorResponse } from '@/lib/auth';
import { checkRateLimit, getClientIp, validateImageFile } from '@/lib/security';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'ddgjubbbx',
  api_key: process.env.CLOUDINARY_API_KEY || '741746916456468',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'cwCBl397PPnJZ6I561wwyd5QsIo',
  secure: true,
});

const ALLOWED_FOLDERS = new Set([
  'bamascollections/products',
  'bamascollections/reviews',
  'bamascollections/payments',
  'bamascollections/branding',
]);

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return errorResponse('Authentication required to upload images', 401);
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`upload:${ip}:${user._id}`, 30, 15 * 60 * 1000);
    if (!rate.allowed) {
      return errorResponse(`Too many uploads. Please try again in ${rate.retryAfterSeconds}s.`, 429);
    }

    const formData = await req.formData();
    const file = formData.get('image') as File | null;
    const requestedFolder = (formData.get('folder') as string) || 'bamascollections/products';
    const folder = ALLOWED_FOLDERS.has(requestedFolder) ? requestedFolder : 'bamascollections/products';

    if (!file) {
      return errorResponse('Please attach an image file to upload', 400);
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      return errorResponse(validationError, 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = `data:${file.type};base64,${buffer.toString('base64')}`;

    const result = await cloudinary.uploader.upload(base64Data, {
      folder,
      resource_type: 'image',
    });

    return jsonResponse({
      data: {
        url: result.secure_url,
        public_id: result.public_id,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
      },
      message: 'Image uploaded successfully',
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return errorResponse(`Upload error: ${error.message}`, 500);
  }
}
