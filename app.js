const opacityLevels = [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.28, 0.2, 0.12];

async function getJson(path, fallback) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Unable to load ${path}`);
    return await response.json();
  } catch {
    return fallback;
  }
}

async function getMarkdown(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  const raw = await response.text();
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  const fields = {};
  if (match) {
    const lines = match[1].split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const field = lines[index].match(/^([\w-]+):\s*(.*)$/);
      if (!field) continue;
      const [, key, value] = field;
      if (value === '|' || value === '|-' || value === '>' || value === '>-') {
        const block = [];
        while (index + 1 < lines.length && /^\s+/.test(lines[index + 1])) {
          block.push(lines[index + 1].trim());
          index += 1;
        }
        fields[key] = block.join(value.startsWith('>') ? ' ' : '\n');
      } else {
        fields[key] = value.replace(/^['"]|['"]$/g, '');
      }
    }
    return { ...fields, body: fields.body || match[2].trim() };
  }
  return { body: raw.trim() };
}

async function loadEntries(folder, indexPath) {
  const slugs = await getJson(indexPath, []);
  const entries = await Promise.all(slugs.map(async (slug) => {
    try { return { slug, ...(await getMarkdown(`/content/${folder}/${slug}.md`)) }; }
    catch { return null; }
  }));
  return entries.filter(Boolean);
}

async function renderIdeas() {
  const list = document.querySelector('[data-ideas]');
  const entries = await loadEntries('ideas', '/content/ideas/index.json');
  let expanded = null;
  entries.forEach((entry, index) => {
    const row = document.createElement('li');
    row.className = 'idea-row';
    row.style.setProperty('--row-opacity', opacityLevels[index] ?? 0.12);
    const number = document.createElement('span');
    number.className = 'idea-number';
    number.textContent = entry.number || String(index).padStart(2, '0');
    const button = document.createElement('button');
    button.className = 'idea-trigger';
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', `idea-description-${index}`);
    const title = document.createElement('span');
    title.className = 'idea-title';
    title.textContent = entry.title;
    button.append(title);
    button.addEventListener('click', () => {
      if (expanded === row) {
        row.classList.remove('is-open');
        document.querySelector(`#idea-description-${index}`)?.remove();
        button.setAttribute('aria-expanded', 'false');
        expanded = null;
        document.querySelectorAll('.idea-row').forEach((item) => item.classList.remove('is-dimmed'));
        return;
      }
      document.querySelectorAll('.idea-row').forEach((item) => {
        item.classList.remove('is-open');
        item.classList.add('is-dimmed');
        item.querySelector('.idea-trigger')?.setAttribute('aria-expanded', 'false');
        item.querySelector('.idea-description')?.remove();
      });
      row.classList.remove('is-dimmed');
      row.classList.add('is-open');
      button.setAttribute('aria-expanded', 'true');
      const description = document.createElement('p');
      description.id = `idea-description-${index}`;
      description.className = 'idea-description';
      description.textContent = entry.body;
      row.append(description);
      expanded = row;
    });
    row.append(number, button);
    list.append(row);
  });
}

async function renderBooks() {
  const shelf = document.querySelector('[data-book-shelf]');
  const entries = await loadEntries('books', '/content/books/index.json');
  entries.forEach((entry, index) => {
    const button = document.createElement('button');
    button.className = 'book-spine';
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', `${entry.title} by ${entry.author}`);
    const title = document.createElement('span');
    title.className = 'book-title';
    title.textContent = entry.title;
    const note = document.createElement('span');
    note.className = 'book-note';
    note.textContent = entry.body;
    const author = document.createElement('span');
    author.className = 'book-author';
    author.textContent = entry.author;
    button.append(title, note, author);
    button.addEventListener('click', () => {
      const willExpand = button.getAttribute('aria-expanded') !== 'true';
      shelf.querySelectorAll('.book-spine').forEach((spine) => spine.setAttribute('aria-expanded', 'false'));
      button.setAttribute('aria-expanded', String(willExpand));
    });
    shelf.append(button);
  });
}

async function getRemoteJson(path) {
  const response = await fetch(path, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response.json();
}

function createShowcaseCard({ href, title, label, details }) {
  const card = document.createElement('a');
  card.className = 'showcase-card';
  card.href = href;
  card.target = '_blank';
  card.rel = 'noreferrer';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const eyebrow = document.createElement('span');
  eyebrow.className = 'caption';
  eyebrow.textContent = label;
  card.append(heading, eyebrow);
  if (details) {
    const detail = document.createElement('p');
    detail.className = 'showcase-details';
    detail.textContent = details;
    card.append(detail);
  }
  return card;
}

async function renderHuggingFace() {
  const grid = document.querySelector('[data-hf-models]');
  try {
    const models = await getRemoteJson('https://huggingface.co/api/models?author=c4tdr0ut&sort=downloads&direction=-1&limit=6');
    models.forEach((model) => {
      const name = model.id.split('/').at(-1);
      const downloadsCount = model.downloads || 0;
      const likesCount = model.likes || 0;
      const downloads = new Intl.NumberFormat().format(downloadsCount);
      const likes = new Intl.NumberFormat().format(likesCount);
      grid.append(createShowcaseCard({
        href: `https://huggingface.co/${encodeURIComponent(model.id).replaceAll('%2F', '/')}`,
        title: name,
        label: (model.pipeline_tag || 'MODEL').replaceAll('-', ' ').toUpperCase(),
        details: `${downloads} ${downloadsCount === 1 ? 'download' : 'downloads'} · ${likes} ${likesCount === 1 ? 'like' : 'likes'}`
      }));
    });
    if (!models.length) grid.textContent = 'No public models found.';
  } catch {
    grid.textContent = 'Model list unavailable.';
  }
}

async function renderGitHub() {
  const summary = document.querySelector('[data-github-summary]');
  const grid = document.querySelector('[data-github-repositories]');
  try {
    const [profile, repositories] = await Promise.all([
      getRemoteJson('https://api.github.com/users/suediedev'),
      getRemoteJson('https://api.github.com/users/suediedev/repos?sort=updated&per_page=6')
    ]);
    summary.textContent = `${profile.login} / ${profile.public_repos} PUBLIC REPOSITORIES / ${profile.followers} FOLLOWERS`;
    repositories.forEach((repo) => {
      const metadata = [repo.language, `${new Intl.NumberFormat().format(repo.stargazers_count || 0)} STARS`, repo.fork ? 'FORK' : ''].filter(Boolean).join(' · ');
      grid.append(createShowcaseCard({
        href: repo.html_url,
        title: repo.name,
        label: metadata || 'PUBLIC REPOSITORY',
        details: repo.description || 'Public repository.'
      }));
    });
    if (!repositories.length) grid.textContent = 'No public repositories found.';
  } catch {
    summary.textContent = 'GITHUB PROFILE';
    grid.textContent = 'Repository list unavailable.';
  }
}

async function renderStatus() {
  const data = await getJson('/data/status.json', {});
  document.querySelector('[data-status-line]').textContent = data.line || 'STATUS UNAVAILABLE';
  const log = document.querySelector('[data-status-log]');
  (data.log || []).forEach((event) => {
    const item = document.createElement('li');
    item.className = 'status-event';
    const time = document.createElement('time');
    const parsedTime = new Date(event.timestamp);
    if (Number.isNaN(parsedTime.getTime())) {
      time.textContent = event.timestamp;
    } else {
      time.dateTime = parsedTime.toISOString();
      time.textContent = parsedTime.toISOString().slice(0, 10);
    }
    const name = document.createElement('span');
    name.className = 'event-name';
    name.textContent = event.event;
    const detail = document.createElement('p');
    detail.textContent = event.detail;
    item.append(time, name, detail);
    log.append(item);
  });
}

async function renderDiscord() {
  const userID = '1259516092255174658';
  const name = document.querySelector('[data-discord-name]');
  const handle = document.querySelector('[data-discord-handle]');
  const avatar = document.querySelector('[data-discord-avatar]');
  const status = document.querySelector('[data-discord-status]');
  const guild = document.querySelector('[data-discord-guild]');
  const created = document.querySelector('[data-discord-created]');
  const badges = document.querySelector('[data-discord-badges]');
  const activity = document.querySelector('[data-discord-activity]');
  try {
    const response = await getRemoteJson(`https://api.lanyard.rest/v1/users/${userID}`);
    const data = response.data;
    const user = data.discord_user;
    name.textContent = user.global_name || user.username;
    handle.textContent = `@${user.username}`;
    status.textContent = (data.discord_status || 'offline').toUpperCase();
    guild.textContent = user.primary_guild?.tag || '—';
    if (user.avatar) {
      avatar.src = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256`;
      avatar.alt = `${user.username} avatar`;
      avatar.hidden = false;
    }
    const createdAt = new Date(Number((BigInt(userID) >> 22n) + 1420070400000n));
    created.textContent = createdAt.toISOString().slice(0, 10);
    if ((user.public_flags & 256) === 256) {
      const badge = document.createElement('span');
      badge.className = 'discord-badge';
      badge.textContent = 'HYPESQUAD BALANCE';
      badges.append(badge);
    }
    const activities = (data.activities || []).filter((item) => item.name);
    if (activities.length) {
      activities.forEach((item) => {
        const line = document.createElement('p');
        line.textContent = item.type === 4
          ? [item.state, item.details].filter(Boolean).join(' / ') || 'CUSTOM STATUS'
          : [item.name, item.details, item.state].filter(Boolean).join(' / ');
        activity.append(line);
      });
    } else {
      activity.textContent = 'NO CURRENT ACTIVITY';
    }
  } catch {
    name.textContent = 'Discord profile';
    handle.textContent = `ID ${userID}`;
    activity.textContent = 'PROFILE DETAILS UNAVAILABLE';
  }
}

async function renderContact() {
  await Promise.all([renderHuggingFace(), renderGitHub(), renderDiscord()]);
}

const page = document.body.dataset.page;
if (page === 'ideas') renderIdeas();
if (page === 'books') renderBooks();
if (page === 'status') renderStatus();
if (page === 'contact') renderContact();
