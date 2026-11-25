import { execSync } from 'node:child_process';

export default function globalSetup() {
  execSync('make -C .. be-seed', { stdio: 'inherit' });
}
