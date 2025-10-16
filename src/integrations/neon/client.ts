import { neon } from '@neondatabase/serverless';

// Front-only Neon client (Option 1)
// Make sure to set VITE_NEON_DATABASE_URL in your .env.local
const url = import.meta.env.VITE_NEON_DATABASE_URL as string | undefined;

let sqlImpl: any;
if (!url) {
  // Do not throw at import time; throw when actually used
  sqlImpl = () => {
    throw new Error('VITE_NEON_DATABASE_URL is not set. Please create .env.local with VITE_NEON_DATABASE_URL');
  };
} else {
  sqlImpl = neon(url);
}

export const sql: any = sqlImpl;
