import { defineConfig } from 'vite';
import { cpSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const pageFiles = [
  'index.html',
  'books/index.html',
  'status/index.html',
  'contact/index.html',
  'admin/index.html'
];

export default defineConfig({
  base: '/',
  plugins: [{
    name: 'copy-content-data-and-cms-config',
    closeBundle() {
      const output = resolve(root, 'dist');
      mkdirSync(output, { recursive: true });
      cpSync(resolve(root, 'content'), resolve(output, 'content'), { recursive: true });
      cpSync(resolve(root, 'data'), resolve(output, 'data'), { recursive: true });
      mkdirSync(resolve(output, 'admin'), { recursive: true });
      cpSync(resolve(root, 'admin/config.yml'), resolve(output, 'admin/config.yml'));
    }
  }],
  build: {
    rollupOptions: {
      input: pageFiles.map((file) => resolve(root, file))
    }
  }
});
