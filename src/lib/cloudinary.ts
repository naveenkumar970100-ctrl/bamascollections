import { v2 as cloudinary } from 'cloudinary';

export function getCloudinaryConfig() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;

  if (!cloud_name || !api_key || !api_secret) {
    throw new Error('Cloudinary credentials are not configured in .env');
  }

  cloudinary.config({
    cloud_name,
    api_key,
    api_secret,
    secure: true,
  });

  return { cloud_name, cloudinary };
}

/**
 * Uploads a base64 Data URI (or non-Cloudinary remote URL) to Cloudinary and
 * returns the permanent `https://res.cloudinary.com/...` URL.
 */
export async function ensureCloudinaryUrl(
  input: string | undefined | null,
  folder = 'bamascollections/products'
): Promise<string> {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';

  const { cloud_name, cloudinary: cld } = getCloudinaryConfig();

  // Already hosted on this Cloudinary account
  if (trimmed.includes(`res.cloudinary.com/${cloud_name}/`)) {
    return trimmed;
  }

  // Local relative static asset path (leave as-is)
  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  // Data URI or external image URL -> upload directly to Cloudinary
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const result = await cld.uploader.upload(trimmed, {
      folder,
      resource_type: 'image',
    });
    return result.secure_url;
  }

  return trimmed;
}

/**
 * Ensures an array of image strings are all stored in Cloudinary.
 */
export async function ensureCloudinaryUrls(
  inputs: string[] | undefined | null,
  folder = 'bamascollections/products'
): Promise<string[]> {
  if (!Array.isArray(inputs) || inputs.length === 0) return [];
  const uploaded = await Promise.all(
    inputs.filter(Boolean).map((item) => ensureCloudinaryUrl(item, folder))
  );
  return Array.from(new Set(uploaded.filter(Boolean)));
}

