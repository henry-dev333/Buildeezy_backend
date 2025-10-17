import path from 'path';
import { config as dotenvConfig } from 'dotenv';

// Load environment variables from the correct .env file
export function loadEnv(): void {
  dotenvConfig(); // Default .env load
  
  const envPath = process.env.USE_LOCAL_ENV === 'true'
    ? path.resolve(__dirname, '../../.env')
    : path.resolve(__dirname, '../.env');

  dotenvConfig({ path: envPath });
}
