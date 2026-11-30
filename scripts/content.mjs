import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const OPACITY_LEVELS = 9;

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function parseMarkdown(raw) {
  const text = raw.replace(/^\uFEFF/, '');
  const match = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?([\s\S]*)$/);
  if (!match) return { body: text.trim() };

  const fields = {};
  const lines = match[1].split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const field = lines[index].match(/^([\w-]+):\s*(.*)$/);
    if (!field) continue;
    const [, key, value] = field;
    if (['|', '|-', '>', '>-'].includes(value)) {
      const block = [];
      while (index + 1 < lines.length && (lines[index + 1].trim() === '' || /^\s+/.test(lines[index + 1]))) {
        block.push(lines[index + 1].trim());
        index += 1;
      }
      fields[key] = block.join(value.startsWith('>') ? ' ' : '\n').trim();
    } else {
      fields[key] = value.trim().replace(/^(['"])([\s\S]*)\1$/, '$2');
    }
  }
  return { ...fields, body: (fields.body || match[2]).trim() };
}

export function loadCollection(root, folder) {
  const directory = join(root, 'content', folder);
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((file) => file.endsWith('.md'))
    .map((file) => ({ slug: file.slice(0, -3), ...parseMarkdown(readFileSync(join(directory, file), 'utf8')) }));
}

export function loadStatus(root) {
  const path = join(root, 'data', 'status.json');
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return {};
  }
}

const byOrder = (a, b) => (Number(a.order) || 1000) - (Number(b.order) || 1000) || String(a.title).localeCompare(String(b.title));

export function loadIdeas(root) {
  return loadCollection(root, 'ideas').sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }));
}
export const loadBooks = (root) => loadCollection(root, 'books').sort(byOrder);
export const loadProjects = (root) => loadCollection(root, 'projects').sort(byOrder);

function paragraphs(body) {
  return body.split(/\n\s*\n/).filter(Boolean).map((paragraph) => `<p>${escapeHtml(paragraph.trim().replace(/\s*\n\s*/g, ' '))}</p>`).join('');
}

export function formatTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { text: String(value ?? ''), iso: '' };
  const iso = date.toISOString();
  return { text: `${iso.slice(0, 19).replace('T', ' ')} UTC`, iso };
}

export function lastLogDate(status) {
  const stamp = status.log?.at(-1)?.timestamp;
  const date = stamp ? new Date(stamp) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : 'UNAVAILABLE';
}

export function renderIdeas(ideas) {
  const last = String(Math.max(ideas.length - 1, 0)).padStart(2, '0');
  return ideas.map((idea, index) => {
    const number = escapeHtml(idea.number || String(index).padStart(2, '0'));
    const level = Math.min(index, OPACITY_LEVELS - 1);
    return `<li class="idea-row" data-level="${level}">
        <button class="idea-trigger" type="button" aria-expanded="false" aria-controls="idea-description-${index}">
          <span class="idea-number">${number}</span><span class="idea-title">${escapeHtml(idea.title)}</span>
        </button>
        <div class="idea-description" id="idea-description-${index}" role="region" aria-label="Idea ${number}" hidden>
          ${paragraphs(idea.body)}
          <span class="idea-foot">NOTE ${number} / ${last}</span>
        </div>
      </li>`;
  }).join('\n      ');
}

export function renderBooks(books) {
  return books.map((book, index) => `<button class="book-spine" type="button" aria-expanded="false" aria-describedby="book-note-${index}">
        <span class="book-title">${escapeHtml(book.title)}</span>
        <span class="book-note" id="book-note-${index}">${escapeHtml(book.body)}</span>
        <span class="book-author">${escapeHtml(book.author)}</span>
      </button>`).join('\n      ');
}

export function renderProjects(projects, status) {
  if (!projects.length) return '<p class="empty-state">NO PROJECTS PUBLISHED</p>';
  return projects.map((project) => {
    const label = String(status.projects?.[project.slug] || project.status || 'STATUS UNAVAILABLE').toUpperCase();
    return `<article class="project-card">
        <h2>${escapeHtml(project.title)}</h2>
        <p>${escapeHtml(project.description)}</p>
        <span class="caption">${escapeHtml(label)}</span>
      </article>`;
  }).join('\n      ');
}

export function renderStatusLog(status) {
  const log = status.log || [];
  if (!log.length) return '<li class="status-event"><p>NO EVENTS LOGGED</p></li>';
  return log.map((event) => {
    const { text, iso } = formatTimestamp(event.timestamp);
    const time = iso ? `<time datetime="${escapeHtml(iso)}">${escapeHtml(text)}</time>` : `<time>${escapeHtml(text)}</time>`;
    return `<li class="status-event">${time}<span class="event-name">${escapeHtml(event.event)}</span><p>${escapeHtml(event.detail)}</p></li>`;
  }).join('\n      ');
}
