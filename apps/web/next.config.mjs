import { config } from 'dotenv';
import { fileURLToPath, URL } from 'node:url';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

export default {};
