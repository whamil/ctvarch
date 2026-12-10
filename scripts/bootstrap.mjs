import { existsSync, copyFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

if (!existsSync('.env')) {
  copyFileSync('.env.example', '.env');
  console.log('Created .env from .env.example');
} else {
  console.log('.env already exists; not overwriting.');
}

if (!existsSync('node_modules')) {
  console.log('Installing dependencies...');
  execSync('npm install', { stdio: 'inherit' });
} else {
  console.log('node_modules present; skipping install.');
}
