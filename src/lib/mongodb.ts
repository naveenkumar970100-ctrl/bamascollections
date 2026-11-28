import dns from 'dns';
import mongoose from 'mongoose';

// Fix for Node.js resolving SRV records for MongoDB Atlas on Windows/Vercel
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
  if (dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch {
  // Ignore in restricted environments
}

const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  'mongodb+srv://Bama123:Bama123@bamascollenctions.uefgz3u.mongodb.net/bamascollections?retryWrites=true&w=majority';

if (!MONGO_URI) {
  throw new Error('Please define the MONGO_URI environment variable in .env or Vercel Settings');
}

/**
 * Global is used here to maintain a cached connection across hot reloads in development
 * and across serverless function invocations in production (Vercel).
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

let cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Resolve a `mongodb+srv://` URI to a standard `mongodb://` seed-list URI using
 * public DNS (`8.8.8.8` / `1.1.1.1`) when the OS/ISP default DNS refuses SRV lookups.
 */
async function resolveSrvToDirectUri(srvUri: string): Promise<string | null> {
  try {
    const parsed = new URL(srvUri);
    const host = parsed.hostname;
    const resolver = new dns.promises.Resolver();
    resolver.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);

    const srvRecords = await resolver.resolveSrv(`_mongodb._tcp.${host}`);
    if (!srvRecords || srvRecords.length === 0) return null;

    const hosts = srvRecords.map((r) => `${r.name}:${r.port}`).join(',');
    const params = new URLSearchParams(parsed.search);

    try {
      const txtRecords = await resolver.resolveTxt(host);
      for (const chunks of txtRecords) {
        const txt = chunks.join('');
        for (const pair of txt.split('&')) {
          const [k, v] = pair.split('=');
          if (k && v && !params.has(k)) params.set(k, v);
        }
      }
    } catch {
      // TXT record is optional
    }

    if (!params.has('ssl') && !params.has('tls')) params.set('tls', 'true');
    if (!params.has('authSource')) params.set('authSource', 'admin');

    const auth =
      parsed.username || parsed.password
        ? `${parsed.username}:${parsed.password}@`
        : '';
    const dbPath = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/bamascollections';
    return `mongodb://${auth}${hosts}${dbPath}?${params.toString()}`;
  } catch {
    return null;
  }
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  // Ensure Node's c-ares DNS uses public resolvers in case Next.js workers reset it
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
    if (dns.setDefaultResultOrder) {
      dns.setDefaultResultOrder('ipv4first');
    }
  } catch {
    // Ignore in restricted environments
  }

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      family: 4,
    };

    cached.promise = mongoose.connect(MONGO_URI, opts).catch(async (err: any) => {
      if (
        MONGO_URI.startsWith('mongodb+srv://') &&
        (err?.message?.includes('querySrv') || err?.code === 'ECONNREFUSED')
      ) {
        const directUri = await resolveSrvToDirectUri(MONGO_URI);
        if (directUri) {
          return mongoose.connect(directUri, opts);
        }
      }
      throw err;
    }).then((m) => {
      console.log(`✅ [MongoDB Atlas Connected]: ${m.connection.host} (DB: ${m.connection.name})`);
      return m;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e: any) {
    cached.promise = null;
    console.error(`❌ [MongoDB Connection Error]:`, e.message);
    throw e;
  }

  return cached.conn;
}

export default connectDB;
