import dns from 'dns';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';

// Fix for Node.js on Windows resolving SRV records for MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
  if (dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch (e) {}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const assetsDir = path.resolve(__dirname, '../src/assets');

const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!uri) {
  console.error('❌ MONGO_URI is missing in .env');
  process.exit(1);
}

if (
  !process.env.CLOUDINARY_CLOUD_NAME ||
  !process.env.CLOUDINARY_API_KEY ||
  !process.env.CLOUDINARY_API_SECRET
) {
  console.error('❌ Cloudinary credentials are missing in .env');
  process.exit(1);
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

async function uploadAsset(fileName, folder, publicId) {
  const filePath = path.join(assetsDir, fileName);
  const res = await cloudinary.uploader.upload(filePath, {
    folder,
    public_id: publicId,
    overwrite: true,
    resource_type: 'image',
  });
  return res.secure_url;
}

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  originalPrice: { type: Number },
  detail: { type: String },
  description: { type: String },
  fabric: { type: String },
  color: { type: String },
  border: { type: String },
  position: { type: String, default: '' },
  image: { type: String, required: true },
  images: [{ type: String }],
  inStock: { type: Boolean, default: true },
  countInStock: { type: Number, default: 10 },
  isFeatured: { type: Boolean, default: false },
  rating: { type: Number, default: 5 },
  numReviews: { type: Number, default: 0 },
}, { timestamps: true });

const siteConfigSchema = new mongoose.Schema({
  brandName: { type: String, default: 'Bamas Collection' },
  tagline: { type: String, default: 'Timeless Sarees. Modern You.' },
  logoUrl: { type: String },
  heroBannerUrl: { type: String },
  heroHeading: { type: String, default: 'Bamas Collection · Timeless sarees. Modern you.' },
  heroSubheading: {
    type: String,
    default: 'For the moments that become memories. Discover sarees as beautifully individual as you.',
  },
  contactEmail: { type: String, default: 'support@bamascollections.com' },
  contactPhone: { type: String, default: '+91 98765 43210' },
}, { timestamps: true });

const paymentMethodSchema = new mongoose.Schema({
  upiId: { type: String, required: true },
  payeeName: { type: String, required: true },
  bankName: { type: String, default: 'HDFC Bank' },
  qrCodeUrl: { type: String, default: '' },
  description: { type: String, default: 'Scan and pay using any UPI app (Google Pay, PhonePe, Paytm, BHIM)' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
const SiteConfig = mongoose.models.SiteConfig || mongoose.model('SiteConfig', siteConfigSchema);
const PaymentMethod = mongoose.models.PaymentMethod || mongoose.model('PaymentMethod', paymentMethodSchema);

async function seed() {
  try {
    console.log('☁️ Uploading all project images to Cloudinary (' + process.env.CLOUDINARY_CLOUD_NAME + ')...');
    const [
      logoUrl,
      heroUrl,
      roseUrl,
      ivoryUrl,
      wineUrl,
      sapphireUrl,
      maroonUrl,
      tissueUrl,
      lavenderUrl,
    ] = await Promise.all([
      uploadAsset('bamas-logo.jpg', 'bamascollections/branding', 'bamas-logo'),
      uploadAsset('saree-hero.jpg', 'bamascollections/products', 'saree-hero'),
      uploadAsset('rose-saree.jpg', 'bamascollections/products', 'rose-saree'),
      uploadAsset('ivory-saree.jpg', 'bamascollections/products', 'ivory-saree'),
      uploadAsset('wine-saree.jpg', 'bamascollections/products', 'wine-saree'),
      uploadAsset('sapphire-saree.jpg', 'bamascollections/products', 'sapphire-saree'),
      uploadAsset('maroon-saree.jpg', 'bamascollections/products', 'maroon-saree'),
      uploadAsset('tissue-saree.jpg', 'bamascollections/products', 'tissue-saree'),
      uploadAsset('lavender-saree.jpg', 'bamascollections/products', 'lavender-saree'),
    ]);
    console.log('✅ All 9 project images uploaded to Cloudinary!');

    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, family: 4 });
    console.log('✅ Connected to MongoDB Atlas:', mongoose.connection.host);

    const seedProducts = [
      {
        name: 'The Emerald Edit',
        slug: 'emerald',
        category: 'Festive',
        price: 14500,
        originalPrice: 16800,
        detail: 'Deep emerald tones, a graceful drape and an ornate golden border. A celebration of timeless saree style.',
        description: 'Woven with pristine heritage artistry, The Emerald Edit showcases a rich bottle-green base punctuated by intricate floral zari borders and an elaborate pallu.',
        fabric: 'Pure Mulberry Silk with Rich Gold Zari',
        color: 'Emerald Green',
        border: 'Antique Gold Zari Border',
        position: 'emerald-image',
        image: heroUrl,
        images: [heroUrl],
        inStock: true,
        countInStock: 8,
        isFeatured: true,
        rating: 5.0,
        numReviews: 24,
      },
      {
        name: 'Royal Sapphire Silk',
        slug: 'sapphire',
        category: 'Silk',
        price: 17500,
        originalPrice: 19800,
        detail: 'A luminous royal sapphire blue silk saree woven with timeless antique gold zari borders and regal peacock motifs.',
        description: 'Fit for royalty. Hand-spun deep sapphire blue silk paired with opulent pure zari weaving on pallu and borders.',
        fabric: 'Kanchipuram Brocade Silk',
        color: 'Royal Sapphire Blue',
        border: 'Heritage Temple Peacock Border',
        image: sapphireUrl,
        images: [sapphireUrl],
        inStock: true,
        countInStock: 6,
        isFeatured: true,
        rating: 5.0,
        numReviews: 31,
      },
      {
        name: 'Noor Banarasi Bridal',
        slug: 'maroon-bridal',
        category: 'Bridal',
        price: 24500,
        originalPrice: 28000,
        detail: 'Opulent crimson maroon Banarasi bridal saree adorned with intricate golden jaal work and rich royal pallu.',
        description: 'The pinnacle of bridal elegance. Heavy pure silk woven with uncompromised gold zari jaal artistry.',
        fabric: 'Pure Katan Silk Banarasi',
        color: 'Deep Crimson Maroon',
        border: 'Royal Floral Jaal Border',
        image: maroonUrl,
        images: [maroonUrl],
        inStock: true,
        countInStock: 4,
        isFeatured: true,
        rating: 5.0,
        numReviews: 42,
      },
      {
        name: 'Gilded Tissue Elegance',
        slug: 'tissue',
        category: 'Festive',
        price: 15200,
        originalPrice: 17500,
        detail: 'Effortlessly luminous champagne gold tissue silk saree designed with understated lotus motifs and fluid drape.',
        description: 'A contemporary take on metallic luxury. Ultra-lightweight champagne gold tissue threads intertwined with soft spun silk.',
        fabric: 'Champagne Tissue Metallic Silk',
        color: 'Shimmering Champagne Gold',
        border: 'Lotus Temple Zari Weave',
        image: tissueUrl,
        images: [tissueUrl],
        inStock: true,
        countInStock: 10,
        isFeatured: true,
        rating: 4.9,
        numReviews: 18,
      },
      {
        name: 'Rose Reverie',
        slug: 'rose',
        category: 'Silk',
        price: 12800,
        originalPrice: 14200,
        detail: 'Soft rose hues meet intricate golden motifs in a refined, romantic silhouette.',
        description: 'Delicate yet unforgettable. Rose Reverie merges pastel blush silk with micro-zari motifs across the body.',
        fabric: 'Handloom Kora Silk',
        color: 'Dusty Rose Pink',
        border: 'Rose Gold Floral Weave',
        image: roseUrl,
        images: [roseUrl],
        inStock: true,
        countInStock: 12,
        isFeatured: true,
        rating: 4.9,
        numReviews: 19,
      },
      {
        name: 'Lavender Whisper Organza',
        slug: 'lavender',
        category: 'Silk',
        price: 13400,
        originalPrice: 15000,
        detail: 'Ethereal pastel lilac organza saree embellished with delicate silver gota patti work and scalloped borders.',
        description: 'Light as summer mist. Pure organza base washed in subtle pastel lavender, accented with hand-cut scalloped borders.',
        fabric: 'Pure Organza Silk',
        color: 'Pastel Lilac Lavender',
        border: 'Hand-embroidered Scalloped Gota Patti',
        image: lavenderUrl,
        images: [lavenderUrl],
        inStock: true,
        countInStock: 11,
        isFeatured: true,
        rating: 4.8,
        numReviews: 16,
      },
      {
        name: 'Ivory Grace',
        slug: 'ivory',
        category: 'Everyday',
        price: 9500,
        originalPrice: 11200,
        detail: 'A luminous ivory palette with delicate golden accents. Quiet elegance for meaningful moments.',
        description: 'Graceful everyday luxury. Breathable Chanderi tussar silk blend with subtle golden border accents.',
        fabric: 'Chanderi Tussar Silk Blend',
        color: 'Warm Ivory & Cream',
        border: 'Minimal Antique Zari Border',
        image: ivoryUrl,
        images: [ivoryUrl],
        inStock: true,
        countInStock: 14,
        isFeatured: true,
        rating: 4.9,
        numReviews: 21,
      },
      {
        name: 'The Heritage Drape',
        slug: 'wine',
        category: 'Festive',
        price: 16900,
        originalPrice: 19200,
        detail: 'A rich wine palette and heritage-inspired golden detailing, brought together in an expressive drape.',
        description: 'Deep wine burgundy brocade silk enriched with heirloom-inspired golden weaving along the border and pallu.',
        fabric: 'Pure Banarasi Brocade Silk',
        color: 'Deep Wine Burgundy',
        border: 'Heirloom Gold Brocade Border',
        image: wineUrl,
        images: [wineUrl],
        inStock: true,
        countInStock: 7,
        isFeatured: true,
        rating: 5.0,
        numReviews: 27,
      },
    ];

    for (const p of seedProducts) {
      await Product.findOneAndUpdate({ slug: p.slug }, p, { upsert: true, new: true });
    }
    console.log(`✅ Seeded ${seedProducts.length} core collection sarees into MongoDB!`);

    const existingConfig = await SiteConfig.findOne();
    if (existingConfig) {
      existingConfig.logoUrl = logoUrl;
      existingConfig.heroBannerUrl = heroUrl;
      await existingConfig.save();
    } else {
      await SiteConfig.create({
        brandName: 'Bamas Collection',
        tagline: 'Timeless Sarees. Modern You.',
        logoUrl,
        heroBannerUrl: heroUrl,
      });
    }
    console.log('✅ Seeded SiteConfig with Cloudinary branding URLs!');

    const existingPay = await PaymentMethod.findOne();
    if (!existingPay) {
      await PaymentMethod.create({
        upiId: 'bamas@okhdfcbank',
        payeeName: 'Bamas Collections Atelier',
        bankName: 'HDFC Bank',
        isActive: true,
      });
      console.log('✅ Seeded default active UPI PaymentMethod!');
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeder failed:', err);
    process.exit(1);
  }
}

seed();
