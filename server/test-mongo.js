import dns from 'dns';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// ensure Node can resolve SRV records
dns.setServers(['8.8.8.8', '1.1.1.1']);

const buildMongoUri = () => {
  const rawUri = process.env.MONGO_URI;
  if (rawUri && rawUri.trim() !== '') {
    // Attempt to repair URIs with unencoded passwords like user:pass@host
    // Strategy: split at the last '@' to separate credentials from host,
    // then URL-encode the password portion.
    try {
      const prefix = 'mongodb+srv://';
      if (rawUri.startsWith(prefix)) {
        const rest = rawUri.slice(prefix.length);
        const lastAt = rest.lastIndexOf('@');
        if (lastAt > -1) {
          const cred = rest.slice(0, lastAt); // user:password (password may contain @)
          const hostAndRest = rest.slice(lastAt + 1);
          const colon = cred.indexOf(':');
          if (colon > -1) {
            const user = cred.slice(0, colon);
            const pass = cred.slice(colon + 1);
            const encPass = encodeURIComponent(pass);
            return `${prefix}${user}:${encPass}@${hostAndRest}`;
          }
        }
      }
    } catch (e) {
      // fall back to raw URI
      return rawUri;
    }
    return rawUri;
  }
  const user = process.env.DB_USER || 'DevSharma';
  const pass = encodeURIComponent(process.env.DB_PASSWORD || '');
  const host = process.env.DB_HOST || 'cluster0.bm47lbw.mongodb.net';
  const db = process.env.DB_NAME || 'admin';
  return `mongodb+srv://${user}:${pass}@${host}/${db}?retryWrites=true&w=majority`;
};

const uri = buildMongoUri();
async function run() {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    await mongoose.connection.db.admin().ping();
    console.log('Pinged your deployment. You successfully connected to MongoDB!');
  } catch (err) {
    console.error('Connection test failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();

// --- debug info ---
const showDebug = () => {
  const user = process.env.DB_USER || 'DevSharma';
  const host = process.env.DB_HOST || (process.env.MONGO_URI ? null : 'cluster0.bm47lbw.mongodb.net');
  const masked = uri.replace(/(mongodb\+srv:\/\/[^:]+:)([^@]+)(@.*)/, '$1****$3');
  console.log('Using URI:', masked);
  if (host) console.log('DB host:', host);
};

showDebug();
