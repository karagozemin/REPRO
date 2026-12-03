import { config } from 'dotenv';
import { resolve } from 'node:path';
import { createApp } from './app.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
const port = Number(process.env.API_PORT ?? 4100);
if (process.env.APP_MODE && process.env.APP_MODE !== 'fixture') throw new Error('Only fixture mode is implemented; refusing live startup.');
createApp().listen({ port, host: '127.0.0.1' }).catch(() => { process.exitCode = 1; });
