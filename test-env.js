import dotenv from 'dotenv';
import { resolve } from 'path';

const result = dotenv.config({ path: resolve('.env') });

console.log('Parsed:', result.parsed);
console.log('process.env.GITHUB_TOKEN:', process.env.GITHUB_TOKEN);
