import { execSync } from 'node:child_process';

// 1. Bootstrap env + deps
await import('./bootstrap.mjs');

// 2. Generate Prisma client
console.log('Generating Prisma client...');
execSync('npx prisma generate', { stdio: 'inherit' });

// 3. Push schema to the database
console.log('Pushing database schema...');
execSync('npx prisma db push', { stdio: 'inherit' });

console.log('Setup complete. Start with: npm run dev');
