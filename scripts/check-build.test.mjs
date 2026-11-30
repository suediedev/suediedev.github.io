import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadBooks, loadIdeas, loadStatus } from './content.mjs';

const root = process.cwd();
const dist = (path) => resolve(root, 'dist', path);
const read = (path) => readFileSync(dist(path), 'utf8');
const pages = ['index.html', 'books/index.html', 'status/index.html', 'contact/index.html', 'projects/index.html', '404.html'];

test('build output exists', () => {
  for (const file of [...pages, 'data/status.json', 'robots.txt', 'favicon.svg', '_headers']) {
    assert.ok(existsSync(dist(file)), `${file} missing from dist`);
  }
});

test('every page is dark, described, titled and shares the same nav', () => {
  const navs = new Set();
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /<html lang="en" class="dark">/, `${file}: html.dark`);
    assert.match(html, /<title>[^<]+<\/title>/, `${file}: title`);
    assert.match(html, /<meta name="description" content="[^"]+">/, `${file}: description`);
    assert.match(html, /<h1[ >]/, `${file}: h1`);
    assert.match(html, /<link rel="icon"/, `${file}: favicon`);
    assert.doesNotMatch(html, /<!--@/, `${file}: unreplaced template marker`);
    assert.doesNotMatch(html, /fonts\.googleapis\.com/, `${file}: external font request`);
    navs.add(html.match(/<div class="nav-links">([\s\S]*?)<\/div>/)[1].replace(/ aria-current="page"/, '').replace(/\s+/g, ' '));
  }
  assert.equal(navs.size, 1, 'nav differs between pages');
});

test('index is prerendered with every idea', () => {
  const ideas = loadIdeas(root);
  const html = read('index.html');
  assert.equal(ideas.length, 9);
  assert.equal((html.match(/class="idea-row"/g) || []).length, ideas.length);
  for (const idea of ideas) assert.ok(html.includes(idea.title.replaceAll("'", '&#39;')), `missing idea: ${idea.title}`);
});

test('books are prerendered', () => {
  const books = loadBooks(root);
  assert.ok(books.length >= 7);
  assert.equal((read('books/index.html').match(/class="book-spine"/g) || []).length, books.length);
});

test('status log is prerendered and chronological', () => {
  const status = loadStatus(root);
  assert.ok(status.log.length > 0);
  const times = status.log.map((event) => new Date(event.timestamp).getTime());
  assert.ok(times.every((time, index) => Number.isFinite(time) && (index === 0 || time >= times[index - 1])), 'log is not chronological');
  assert.equal((read('status/index.html').match(/class="status-event"/g) || []).length, status.log.length);
});

test('contact has exactly the two static pills plus the Discord profile', () => {
  const html = read('contact/index.html');
  assert.equal((html.match(/class="outline-pill"/g) || []).length, 3);
  assert.ok(html.includes('huggingface.co/c4tdr0ut'));
  assert.ok(html.includes('github.com/suediedev'));
  assert.ok(html.includes('1259516092255174658'));
  assert.doesNotMatch(html, /<form|<textarea|<input/);
});

test('public pages ship a CSP and no third-party scripts', () => {
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /http-equiv="Content-Security-Policy"/, `${file}: CSP`);
    assert.doesNotMatch(html, /<script[^>]+src="https?:/, `${file}: third-party script`);
  }
});

test('CMS route and runtime are not included', () => {
  assert.ok(!existsSync(dist('admin/index.html')));
  assert.doesNotMatch(read('contact/index.html'), /netlify-identity|decap-cms/i);
});
