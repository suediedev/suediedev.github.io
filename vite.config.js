import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import {
  escapeHtml,
  lastLogDate,
  loadBooks,
  loadIdeas,
  loadProjects,
  loadStatus,
  renderBooks,
  renderIdeas,
  renderProjects,
  renderStatusLog
} from './scripts/content.mjs';

const root = process.cwd();
const siteUrl = (process.env.SITE_URL || process.env.URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')).replace(/\/+$/, '');
const pages = ['index.html', 'books/index.html', 'status/index.html', 'contact/index.html', 'projects/index.html', '404.html'];

const canvas = readFileSync(resolve(root, 'design-tokens.css'), 'utf8').match(/--color-canvas:\s*(#[0-9a-fA-F]{3,8})/)?.[1] || '';

const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: https://cdn.discordapp.com",
  "font-src 'self' data:",
  "connect-src 'self' https://api.lanyard.rest https://dcdn.dstn.to",
  "base-uri 'self'",
  "form-action 'none'",
  "object-src 'none'"
].join('; ');

function routeFor(filename) {
  const path = relative(root, filename).replaceAll('\\', '/');
  if (path === 'index.html') return '/';
  if (path === '404.html') return '/404.html';
  return `/${path.replace(/index\.html$/, '')}`;
}

function labSite() {
  return {
    name: 'lab-site',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const route = routeFor(ctx.filename);
        const isBuild = !ctx.server;
        const status = loadStatus(root);
        const projects = loadProjects(root);
        const noindex = route === '/404.html' || (route === '/projects/' && projects.length === 0);

        const title = html.match(/<title>([^<]*)<\/title>/)?.[1] || '';
        const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '';
        const head = [
          canvas && `<meta name="theme-color" content="${canvas}">`,
          isBuild && `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
          '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
          noindex && '<meta name="robots" content="noindex">',
          !noindex && siteUrl && `<link rel="canonical" href="${escapeHtml(siteUrl + route)}">`,
          !noindex && '<meta property="og:type" content="website">',
          !noindex && `<meta property="og:title" content="${title}">`,
          !noindex && description && `<meta property="og:description" content="${description}">`,
          !noindex && siteUrl && `<meta property="og:url" content="${escapeHtml(siteUrl + route)}">`,
          !noindex && '<meta name="twitter:card" content="summary">'
        ].filter(Boolean).join('\n  ');

        return html
          .replace('<!--@head-->', head)
          .replace('<!--@ideas-->', () => renderIdeas(loadIdeas(root)))
          .replace('<!--@books-->', () => renderBooks(loadBooks(root)))
          .replace('<!--@projects-->', () => renderProjects(projects, status))
          .replace('<!--@status-line-->', () => escapeHtml(status.line || 'STATUS UNAVAILABLE'))
          .replace('<!--@status-log-->', () => renderStatusLog(status))
          .replaceAll('<!--@last-log-->', lastLogDate(status))
          .replace('<!--@idea-count-->', String(loadIdeas(root).length).padStart(2, '0'));
      }
    },
    generateBundle() {
      const projects = loadProjects(root);
      const routes = ['/', '/books/', '/status/', '/contact/', ...(projects.length ? ['/projects/'] : [])];
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: ['User-agent: *', 'Allow: /', ...(siteUrl ? [`Sitemap: ${siteUrl}/sitemap.xml`] : [])].join('\n') + '\n'
      });
      if (siteUrl) {
        const urls = routes.map((route) => `  <url><loc>${escapeHtml(siteUrl + route)}</loc></url>`).join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
        });
      }
      this.emitFile({ type: 'asset', fileName: 'data/status.json', source: readFileSync(resolve(root, 'data/status.json')) });
    }
  };
}

export default defineConfig({
  base: '/',
  plugins: [labSite()],
  build: {
    rollupOptions: { input: pages.map((file) => resolve(root, file)) }
  }
});
