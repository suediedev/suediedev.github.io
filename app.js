function initIdeas() {
  const list = document.querySelector('[data-ideas]');
  if (!list) return;
  const rows = [...list.querySelectorAll('.idea-row')];
  const meta = document.querySelector('[data-index-meta]');
  const logDate = meta?.dataset.log || 'UNAVAILABLE';
  const standby = `LOG ${logDate} / STANDBY / SELECT AN ENTRY`;
  const last = String(Math.max(rows.length - 1, 0)).padStart(2, '0');
  let openRow = null;

  const setMeta = (text) => { if (meta) meta.textContent = text; };

  const collapse = () => {
    if (!openRow) return;
    openRow.classList.remove('is-open');
    openRow.querySelector('.idea-trigger').setAttribute('aria-expanded', 'false');
    openRow.querySelector('.idea-description').hidden = true;
    openRow = null;
    rows.forEach((row) => row.classList.remove('is-dimmed'));
    setMeta(standby);
  };

  const expand = (row) => {
    row.classList.add('is-open');
    row.querySelector('.idea-trigger').setAttribute('aria-expanded', 'true');
    row.querySelector('.idea-description').hidden = false;
    rows.forEach((other) => { if (other !== row) other.classList.add('is-dimmed'); });
    openRow = row;
    const number = row.querySelector('.idea-number').textContent;
    setMeta(`LOG ${logDate} / READING ${number} OF ${last} / ESC TO COLLAPSE`);
  };

  rows.forEach((row) => {
    row.querySelector('.idea-trigger').addEventListener('click', () => {
      const wasOpen = openRow === row;
      collapse();
      if (!wasOpen) expand(row);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && openRow) {
      event.preventDefault();
      collapse();
    }
  });
}

function initBooks() {
  const spines = [...document.querySelectorAll('.book-spine')];
  spines.forEach((spine) => {
    spine.addEventListener('click', () => {
      const willExpand = spine.getAttribute('aria-expanded') !== 'true';
      spines.forEach((other) => other.setAttribute('aria-expanded', 'false'));
      spine.setAttribute('aria-expanded', String(willExpand));
    });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') spines.forEach((spine) => spine.setAttribute('aria-expanded', 'false'));
  });
}

const DISCORD_ID = '1259516092255174658';
const DISCORD_BADGE_FLAGS = [
  { flag: 64, label: 'HypeSquad Bravery', icon: '8a88d63823d8a71cd5e390baa45efa02' },
  { flag: 128, label: 'HypeSquad Brilliance', icon: '011940fd013da3f7fb926e4a1cd2e618' },
  { flag: 256, label: 'HypeSquad Balance', icon: '3aa41de486fa12454c3761e8e223442e' }
];
const DISCORD_STATUS_LABELS = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error(`Unable to load ${url}`);
  return response.json();
}

function createImage(src, alt) {
  const image = document.createElement('img');
  image.src = src;
  image.alt = alt;
  image.referrerPolicy = 'no-referrer';
  image.loading = 'lazy';
  return image;
}

function setBlock(root, selector, value) {
  const block = root.querySelector(`[${selector}-block]`);
  const target = root.querySelector(`[${selector}]`);
  if (!block || !target || !value) return;
  target.textContent = value;
  block.hidden = false;
}

async function initDiscord() {
  const root = document.querySelector('[data-discord-profile]');
  if (!root) return;
  const pick = (selector) => root.querySelector(selector);

  const [presenceResult, profileResult] = await Promise.allSettled([
    fetchJson(`https://api.lanyard.rest/v1/users/${DISCORD_ID}`),
    fetchJson(`https://dcdn.dstn.to/profile/${DISCORD_ID}`)
  ]);
  const presence = presenceResult.status === 'fulfilled' ? presenceResult.value.data : null;
  const profile = profileResult.status === 'fulfilled' ? profileResult.value : null;
  const user = profile?.user || presence?.discord_user;
  if (!user) return;

  pick('[data-discord-name]').textContent = user.global_name || user.display_name || user.username;
  pick('[data-discord-handle]').textContent = user.username;

  const avatar = pick('[data-discord-avatar]');
  if (user.avatar) {
    const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
    if (/^[a-zA-Z0-9_]+$/.test(user.avatar)) avatar.src = `https://cdn.discordapp.com/avatars/${DISCORD_ID}/${user.avatar}.${ext}?size=256`;
  }
  avatar.alt = `${user.username} avatar`;

  if (user.banner && /^[a-zA-Z0-9_]+$/.test(user.banner)) {
    const ext = user.banner.startsWith('a_') ? 'gif' : 'png';
    const bannerImage = pick('[data-discord-banner-image]');
    bannerImage.src = `https://cdn.discordapp.com/banners/${DISCORD_ID}/${user.banner}.${ext}?size=600`;
    bannerImage.alt = `${user.username} profile banner`;
    bannerImage.hidden = false;
    pick('[data-discord-banner]').classList.add('has-image');
  }

  if (presence) {
    const status = presence.discord_status || 'offline';
    const label = DISCORD_STATUS_LABELS[status] || 'Offline';
    const dot = pick('[data-discord-presence]');
    dot.dataset.status = status;
    dot.setAttribute('aria-label', label);
    pick('[data-discord-status]').textContent = label.toUpperCase();
  }

  const guild = user.primary_guild;
  if (guild?.tag) {
    pick('[data-discord-tag]').hidden = false;
    pick('[data-discord-tag-text]').textContent = guild.tag;
    pick('[data-discord-guild]').textContent = guild.tag;
    if (guild.badge && guild.identity_guild_id) {
      const badge = pick('[data-discord-tag-badge]');
      badge.referrerPolicy = 'no-referrer';
      badge.src = `https://cdn.discordapp.com/clan-badges/${guild.identity_guild_id}/${guild.badge}.png?size=32`;
      badge.hidden = false;
    }
  }

  const createdAt = new Date(Number((BigInt(user.id) >> 22n) + 1420070400000n));
  pick('[data-discord-created]').textContent = createdAt
    .toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    .toUpperCase();

  const badgeList = pick('[data-discord-badges]');
  const badges = profile?.badges?.length
    ? profile.badges.map((badge) => ({ label: badge.description, icon: badge.icon }))
    : DISCORD_BADGE_FLAGS.filter((item) => (user.public_flags & item.flag) === item.flag);
  badges.forEach((badge) => {
    const item = document.createElement('li');
    const icon = createImage(`https://cdn.discordapp.com/badge-icons/${badge.icon}.png`, badge.label);
    icon.title = badge.label;
    item.append(icon);
    badgeList.append(item);
  });
  badgeList.hidden = badges.length === 0;

  setBlock(root, 'data-discord-about', profile?.user_profile?.bio || profile?.user?.bio);
  setBlock(root, 'data-discord-pronouns', profile?.user_profile?.pronouns || profile?.user?.pronouns);
  setBlock(root, 'data-discord-connections', (profile?.connected_accounts || []).map((account) => `${account.type}: ${account.name}`).join(' / '));

  if (presence) {
    const activities = presence.activities || [];
    const custom = activities.find((item) => item.type === 4);
    if (custom && (custom.state || custom.emoji?.name)) {
      const line = pick('[data-discord-custom-status]');
      line.textContent = [custom.emoji?.name, custom.state].filter(Boolean).join(' ');
      line.hidden = false;
    }
    const live = activities.filter((item) => item.type !== 4 && item.name);
    pick('[data-discord-activity]').textContent = live.length
      ? live.map((item) => [item.name, item.details, item.state].filter(Boolean).join(' / ')).join(' — ').toUpperCase()
      : 'NO CURRENT ACTIVITY';
  }
}

const page = document.body.dataset.page;
if (page === 'ideas') initIdeas();
if (page === 'books') initBooks();
if (page === 'contact') initDiscord();
