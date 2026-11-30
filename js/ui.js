const VIEW_META = {
  overview: { title: 'Overview', subtitle: 'Studio pulse, active work & live feed', action: { label: 'New task', fn: 'openTaskModal()' } },
  announcements: { title: 'Announcements', subtitle: 'Official Reptile Studio updates', action: { label: 'Post announcement', fn: 'openAnnouncementModal()' } },
  projects: { title: 'Projects', subtitle: 'Game titles, milestones & production state', action: { label: 'New project', fn: 'openProjectModal()' } },
  ideas: { title: 'Idea Vault', subtitle: 'Concepts, mechanics & proposals before they become tasks', action: { label: 'New idea', fn: 'openIdeaModal()' } },
  board: { title: 'Task Board', subtitle: 'Sprint board across disciplines', action: { label: 'New task', fn: 'openTaskModal()' } },
  bugs: { title: 'Bug Tracker', subtitle: 'Playtest issues, severity & build context', action: { label: 'Log bug', fn: 'openBugModal()' } },
  builds: { title: 'Builds & Docs', subtitle: 'Playable builds, changelogs & studio documents', action: { label: 'Log build', fn: 'openBuildModal()' } },
  assets: { title: 'Assets', subtitle: 'Folders, previews & storage', action: { label: 'Upload asset', fn: 'openAssetModal()' } },
  team: { title: 'Team & Access', subtitle: 'Roster, permissions & integrations', action: { label: 'My profile', fn: 'openEditProfileModal(currentProfile.id)' } },
};

function navigateTo(viewName) {
  if (!VIEW_META[viewName]) viewName = 'overview';
  currentView = viewName;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    const active = btn.dataset.nav === viewName;
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  const meta = VIEW_META[viewName];
  const titleEl = document.getElementById('topbar-title');
  const subEl = document.getElementById('topbar-subtitle');
  const crumbEl = document.getElementById('breadcrumb-page');
  if (titleEl) titleEl.textContent = meta.title;
  if (subEl) subEl.textContent = meta.subtitle;
  if (crumbEl) crumbEl.textContent = meta.title;
  document.title = `${meta.title} · Reptile Studio`;
  updatePageAction(viewName);

  toggleMobileSidebar(false);
  renderCurrentView();
}

function updatePageAction(viewName = currentView) {
  const btn = document.getElementById('page-action');
  const label = document.getElementById('page-action-label');
  const meta = VIEW_META[viewName];
  if (!btn || !meta?.action) return;
  if (label) label.textContent = meta.action.label;
  btn.setAttribute('onclick', meta.action.fn);
  btn.title = meta.action.label;
}

function toggleMobileSidebar(open) {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  if (!sidebar || !backdrop) return;
  sidebar.classList.toggle('-translate-x-full', !open);
  backdrop.classList.toggle('hidden', !open);
}

function toggleSidebarCollapse() {
  const root = document.documentElement;
  const collapsed = root.classList.toggle('rs-sidebar-collapsed');
  try { localStorage.setItem('rs_sidebar_collapsed', collapsed ? '1' : '0'); } catch (e) { /* ignore */ }
}

// --- Theme ---------------------------------------------------------------
const THEME_KEY = 'rs_theme';

function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function applyTheme(theme, options = {}) {
  const next = theme === 'light' ? 'light' : 'dark';
  const root = document.documentElement;
  root.classList.toggle('light', next === 'light');
  root.classList.toggle('dark', next === 'dark');
  root.dataset.theme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'light' ? '#f6f7f9' : '#101114');
  try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
  syncThemeIcon();
  if (!options.silent) showToast(next === 'light' ? 'Light theme' : 'Dark theme', 'info');
  return next;
}

function toggleTheme() {
  applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
}

function syncThemeIcon() {
  const el = document.getElementById('theme-toggle-icon');
  const btn = document.getElementById('theme-toggle');
  if (!el || typeof RSIcons === 'undefined') return;
  const dark = currentTheme() === 'dark';
  el.innerHTML = RSIcons.icon(dark ? 'sun' : 'moon', 'w-4 h-4');
  if (btn) {
    btn.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
    btn.setAttribute('aria-label', btn.title);
  }
}

// --- Notification centre -------------------------------------------------
const NOTIF_SEEN_KEY = 'rs_notif_seen_at';
const NOTIF_ENABLED_KEY = 'rs_notif_enabled';

function notifEnabled(type) {
  try {
    const stored = JSON.parse(localStorage.getItem(NOTIF_ENABLED_KEY) || '{}');
    return stored[type] !== false;
  } catch (e) { return true; }
}

function setNotifEnabled(type, enabled) {
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(NOTIF_ENABLED_KEY) || '{}'); } catch (e) { stored = {}; }
  stored[type] = enabled;
  try { localStorage.setItem(NOTIF_ENABLED_KEY, JSON.stringify(stored)); } catch (e) { /* ignore */ }
}

function buildNotifications() {
  const me = currentProfile?.id;
  const items = [];
  const push = (item) => { if (notifEnabled(item.type)) items.push(item); };

  db.announcements.slice(0, 6).forEach((a) => push({
    id: `announcement:${a.id}`, type: 'announcements', icon: 'megaphone',
    title: a.title, sub: `Announcement · ${a.category}`, ts: a.created_at,
    action: () => navigateTo('announcements'),
  }));

  db.tasks.filter((t) => t.assignee_id === me && t.status !== 'Done').slice(0, 8).forEach((t) => push({
    id: `task:${t.id}`, type: 'tasks', icon: 'board',
    title: t.title, sub: `Assigned to you · ${t.status}`, ts: t.updated_at || t.created_at,
    action: () => openTaskModal(t.id),
  }));

  db.bugs.filter((b) => b.assignee_id === me && b.status !== 'Closed' && b.status !== 'Fixed').slice(0, 5).forEach((b) => push({
    id: `bug:${b.id}`, type: 'bugs', icon: 'bug',
    title: b.title, sub: `Bug · ${b.severity}`, ts: b.updated_at || b.created_at,
    action: () => openBugModal(b.id),
  }));

  db.ideas.filter((i) => IDEA_APPROVED_STATUSES.includes(i.status)).slice(0, 6).forEach((i) => push({
    id: `idea:${i.id}`, type: 'ideas', icon: 'bulb',
    title: i.title, sub: `Idea · ${i.status}`, ts: i.updated_at || i.created_at,
    action: () => openIdeaDetail(i.id),
  }));

  db.builds.slice(0, 3).forEach((b) => push({
    id: `build:${b.id}`, type: 'builds', icon: 'package',
    title: `Build ${b.version}`, sub: `Build · ${b.platform}`, ts: b.created_at,
    action: () => navigateTo('builds'),
  }));

  return items.filter((i) => i.ts).sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 18);
}

function notifSeenAt() {
  try { return localStorage.getItem(NOTIF_SEEN_KEY) || ''; } catch (e) { return ''; }
}

function unreadNotifications() {
  const seen = notifSeenAt();
  return buildNotifications().filter((n) => !seen || new Date(n.ts) > new Date(seen));
}

function updateNotificationBadge() {
  const badge = document.getElementById('notif-count');
  if (!badge) return;
  const count = unreadNotifications().length;
  badge.textContent = count > 9 ? '9+' : String(count);
  badge.classList.toggle('hidden', count === 0);
}

function renderNotifications() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  const items = buildNotifications();
  const seen = notifSeenAt();
  panel.innerHTML = `
    <div class="rs-popover-head">
      <span>Notifications</span>
      <div class="flex items-center gap-2">
        <button type="button" onclick="markAllNotificationsRead()" class="text-[10.5px] text-zinc-400 hover:text-zinc-100">Mark all read</button>
        <button type="button" onclick="toggleNotifications(false)" class="rs-icon-btn" aria-label="Close notifications">${RSIcons.icon('x', 'w-3.5 h-3.5')}</button>
      </div>
    </div>
    <div class="max-h-[340px] overflow-y-auto">
      ${items.length
      ? items.map((n, idx) => {
        const unread = !seen || new Date(n.ts) > new Date(seen);
        return `<button type="button" data-notif-idx="${idx}" class="rs-notif-item ${unread ? 'unread' : ''}">
              <span class="mt-0.5 text-zinc-500">${RSIcons.icon(n.icon, 'w-3.5 h-3.5')}</span>
              <span class="min-w-0 flex-1">
                <span class="block text-[12px] font-medium text-zinc-200 truncate">${escapeHtml(n.title)}</span>
                <span class="block text-[10.5px] text-zinc-500 truncate">${escapeHtml(n.sub)} · ${formatRelativeTime(n.ts)}</span>
              </span>
            </button>`;
      }).join('')
      : `<div class="rs-empty">${RSIcons.icon('bell', 'w-5 h-5')}<span>No notifications yet.</span></div>`}
    </div>
    <div class="px-3 py-1.5 border-t border-[#2b2e36] text-[10px] text-zinc-600">Assignments, approvals, announcements and builds.</div>
  `;
  panel.querySelectorAll('[data-notif-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      items[Number(btn.dataset.notifIdx)]?.action();
      toggleNotifications(false);
    });
  });
}

function toggleNotifications(force) {
  const panel = document.getElementById('notif-panel');
  const btn = document.getElementById('notif-btn');
  if (!panel) return;
  const open = typeof force === 'boolean' ? force : panel.classList.contains('hidden');
  if (open) renderNotifications();
  panel.classList.toggle('hidden', !open);
  btn?.setAttribute('aria-expanded', String(open));
}

function markAllNotificationsRead() {
  try { localStorage.setItem(NOTIF_SEEN_KEY, new Date().toISOString()); } catch (e) { /* ignore */ }
  updateNotificationBadge();
  renderNotifications();
}

// --- Account menu --------------------------------------------------------
function toggleUserMenu(force) {
  const menu = document.getElementById('user-menu');
  const btn = document.getElementById('user-menu-btn');
  if (!menu) return;
  const open = typeof force === 'boolean' ? force : menu.classList.contains('hidden');
  if (open) {
    menu.innerHTML = `
      <div class="px-3 py-2 border-b border-[#2b2e36]">
        <div class="text-[12px] font-medium text-zinc-100 truncate">${escapeHtml(currentProfile?.display_name || 'Member')}</div>
        <div class="text-[10.5px] font-mono text-zinc-500 truncate">@${escapeHtml(currentProfile?.username || 'member')}</div>
      </div>
      ${[
        { label: 'Customize avatar', fn: 'openAvatarStudio()', icon: 'user' },
        { label: 'Edit profile', fn: 'openEditProfileModal(currentProfile.id)', icon: 'edit' },
        { label: 'Studio settings', fn: 'openStudioSettingsModal()', icon: 'settings' },
        { label: `Switch to ${currentTheme() === 'dark' ? 'light' : 'dark'} theme`, fn: 'toggleTheme()', icon: currentTheme() === 'dark' ? 'sun' : 'moon' },
        { label: 'Help & about', fn: 'openAboutModal()', icon: 'help' },
      ].map((item) => `<button type="button" onclick="${item.fn.replace(/"/g, '&quot;')};toggleUserMenu(false)" class="w-full flex items-center gap-2 px-3 py-1.5 text-[11.5px] text-zinc-300 hover:bg-[#252830] text-left">${RSIcons.icon(item.icon, 'w-3.5 h-3.5 text-zinc-500')}${escapeHtml(item.label)}</button>`).join('')}
      <button type="button" onclick="handleSignOut()" class="w-full flex items-center gap-2 px-3 py-1.5 text-[11.5px] text-red-400 hover:bg-[#252830] text-left border-t border-[#2b2e36]">${RSIcons.icon('logout', 'w-3.5 h-3.5')}Sign out</button>
    `;
  }
  menu.classList.toggle('hidden', !open);
  btn?.setAttribute('aria-expanded', String(open));
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const tone =
    type === 'error'
      ? 'border-red-500/40 text-red-400'
      : type === 'info'
        ? 'border-[#3a3e48] text-zinc-200'
        : 'border-emerald-500/35 text-emerald-400';
  el.className = `pointer-events-auto bg-[#181a1f] border ${tone} rounded-md px-3 py-2 shadow-xl text-[11.5px] font-medium flex items-center justify-between gap-3 animate-in`;
  el.innerHTML = `<span class="min-w-0">${escapeHtml(message)}</span><button type="button" onclick="this.parentElement.remove()" class="text-zinc-500 hover:text-zinc-200 shrink-0" aria-label="Dismiss">✕</button>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), type === 'error' ? 4500 : 2800);
}

function openModal(html, maxWidth = 'max-w-lg') {
  const root = document.getElementById('modal-root');
  const panel = document.getElementById('modal-panel');
  panel.className = `rs-modal-panel relative w-full ${maxWidth} overflow-hidden my-auto animate-in max-h-[92vh] overflow-y-auto`;
  panel.innerHTML = html;
  root.classList.remove('hidden');
  root.classList.add('flex');
  refreshIcons();
}

function closeModal() {
  const root = document.getElementById('modal-root');
  root.classList.add('hidden');
  root.classList.remove('flex');
  document.getElementById('modal-panel').innerHTML = '';
}

function openConfirmModal({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  openModal(`
    <div class="p-4">
      <h3 class="text-[13px] font-semibold text-zinc-100">${escapeHtml(title)}</h3>
      <p class="text-[11.5px] text-zinc-400 mt-1.5 leading-relaxed">${escapeHtml(message)}</p>
      <div class="flex justify-end gap-2 mt-4 pt-3 border-t border-[#2b2e36]">
        <button type="button" onclick="closeModal()" class="rs-btn">Cancel</button>
        <button type="button" id="confirm-yes-btn" class="rs-btn ${danger ? 'rs-btn-danger' : 'rs-btn-primary'}">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `, 'max-w-md');

  document.getElementById('confirm-yes-btn').addEventListener('click', async () => {
    closeModal();
    await onConfirm();
  });
}

function copyBuildUrl(buildId) {
  const b = db.builds.find((x) => x.id === buildId);
  if (!b) return;
  navigator.clipboard?.writeText(b.download_url).then(
    () => showToast('Build link copied', 'success'),
    () => showToast('Could not copy link', 'error')
  );
}

// --- Comments Thread Block ---
function renderCommentsSection(entityType, entityId) {
  const list = db.comments.filter((c) => c.entity_type === entityType && c.entity_id === entityId);
  return `
    <div class="mt-4 pt-4 border-t border-[#27272a] space-y-2.5">
      <div class="text-[11px] font-mono uppercase text-zinc-400">Comments (${list.length})</div>
      <div id="ticket-comments-list" class="space-y-2 max-h-40 overflow-y-auto pr-1">
        ${list.length
      ? list
        .map((c) => {
          const author = getProfileById(c.author_id);
          return `
                    <div class="p-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-xs">
                      <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="font-medium text-emerald-400">${escapeHtml(author?.display_name || 'Member')}</span>
                        <span class="text-[10px] font-mono text-zinc-500">${new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <p class="text-zinc-300 whitespace-pre-wrap">${escapeHtml(c.body)}</p>
                    </div>`;
        })
        .join('')
      : `<p class="text-xs text-zinc-500">No comments yet.</p>`
    }
      </div>
      <div class="flex gap-2">
        <input id="new-comment-input" type="text" placeholder="Add a note, commit hash, or feedback..."
          class="flex-1 bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none" />
        <button type="button" id="post-comment-btn" class="px-3 py-1.5 rounded-lg bg-[#14151a] hover:bg-zinc-800 border border-[#27272a] text-xs font-medium text-emerald-400">
          Post
        </button>
      </div>
    </div>
  `;
}

function bindCommentEvents(entityType, entityId) {
  const btn = document.getElementById('post-comment-btn');
  const input = document.getElementById('new-comment-input');
  if (!btn || !input) return;

  const submitComment = async () => {
    const body = input.value.trim();
    if (!body) return;
    btn.disabled = true;
    const ok = await addComment(entityType, entityId, body);
    btn.disabled = false;
    if (ok) {
      input.value = '';
      const listEl = document.getElementById('ticket-comments-list');
      if (listEl) {
        const updated = db.comments.filter((c) => c.entity_type === entityType && c.entity_id === entityId);
        listEl.innerHTML = updated
          .map((c) => {
            const author = getProfileById(c.author_id);
            return `
              <div class="p-2.5 rounded-lg bg-[#09090b] border border-[#27272a] text-xs">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span class="font-medium text-emerald-400">${escapeHtml(author?.display_name || 'Member')}</span>
                  <span class="text-[10px] font-mono text-zinc-500">${new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p class="text-zinc-300 whitespace-pre-wrap">${escapeHtml(c.body)}</p>
              </div>`;
          })
          .join('');
        listEl.scrollTop = listEl.scrollHeight;
      }
    }
  };

  btn.addEventListener('click', submitComment);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitComment();
    }
  });
}

// --- Command Palette ---

// --- Command Palette ---
let cmdItems = [];
let cmdActiveIndex = 0;

function openCommandPalette() {
  const root = document.getElementById('cmd-root');
  const input = document.getElementById('cmd-input');
  if (!root) return;
  root.classList.remove('hidden');
  root.classList.add('flex');
  input.value = '';
  renderCommandResults('');
  setTimeout(() => input.focus(), 20);
  refreshIcons();
}

function closeCommandPalette() {
  const root = document.getElementById('cmd-root');
  root.classList.add('hidden');
  root.classList.remove('flex');
  cmdItems = [];
  cmdActiveIndex = 0;
}

function renderCommandResults(query) {
  const q = query.trim().toLowerCase();
  const container = document.getElementById('cmd-results');
  if (!container) return;
  const items = [];
  const match = (text) => !q || String(text).toLowerCase().includes(q);
  const push = (item) => { if (match(item.label) || match(item.sub)) items.push(item); };

  db.ideas.forEach((i) => push({
    label: i.title, sub: `Idea · ${i.category}`,
    icon: RSIcons.icon(ideaCategoryIcon(i.category), 'w-3.5 h-3.5'),
    action: () => openIdeaDetail(i.id),
  }));
  db.projects.forEach((p) => push({
    label: p.name, sub: `Project · ${p.status}`, icon: RSIcons.icon('folder', 'w-3.5 h-3.5'),
    action: () => openProjectModal(p.id),
  }));
  db.tasks.forEach((t) => push({
    label: t.title, sub: `Task · ${t.status}`, icon: RSIcons.icon('board', 'w-3.5 h-3.5'),
    action: () => openTaskModal(t.id),
  }));
  db.bugs.forEach((b) => push({
    label: b.title, sub: `Bug · ${b.severity}`, icon: RSIcons.icon('bug', 'w-3.5 h-3.5'),
    action: () => openBugModal(b.id),
  }));
  db.assets.forEach((a) => push({
    label: a.name, sub: `Asset · ${a.asset_type}`, icon: RSIcons.fileIcon(a.file_name || a.name, 'w-3.5 h-3.5'),
    action: () => openAssetViewer(a.id),
  }));
  db.docs.forEach((d) => push({
    label: d.title, sub: `Document · ${d.category}`, icon: RSIcons.icon('file', 'w-3.5 h-3.5'),
    action: () => navigateTo('builds'),
  }));
  db.builds.forEach((b) => push({
    label: `Build ${b.version}`, sub: `Build · ${b.platform}`, icon: RSIcons.icon('package', 'w-3.5 h-3.5'),
    action: () => navigateTo('builds'),
  }));
  db.announcements.forEach((a) => push({
    label: a.title, sub: `Announcement · ${a.category}`, icon: RSIcons.icon('megaphone', 'w-3.5 h-3.5'),
    action: () => navigateTo('announcements'),
  }));
  db.profiles.forEach((m) => push({
    label: m.display_name, sub: `Member · @${m.username || 'member'}`, icon: RSIcons.icon('user', 'w-3.5 h-3.5'),
    action: () => navigateTo('team'),
  }));

  const actions = [
    { label: 'New idea', sub: 'Action', icon: RSIcons.icon('bulb', 'w-3.5 h-3.5'), action: () => openIdeaModal() },
    { label: 'New task', sub: 'Action', icon: RSIcons.icon('plus', 'w-3.5 h-3.5'), action: () => openTaskModal() },
    { label: 'Upload asset', sub: 'Action', icon: RSIcons.icon('upload', 'w-3.5 h-3.5'), action: () => openAssetModal() },
    { label: 'Toggle theme', sub: 'Action', icon: RSIcons.icon(currentTheme() === 'dark' ? 'sun' : 'moon', 'w-3.5 h-3.5'), action: () => toggleTheme() },
  ];
  if (!q) actions.forEach((a) => items.unshift(a));
  else actions.forEach(push);

  cmdItems = items.slice(0, 40);
  cmdActiveIndex = Math.min(cmdActiveIndex, Math.max(0, cmdItems.length - 1));

  if (!cmdItems.length) {
    container.innerHTML = `<div class="rs-empty">${RSIcons.icon('search', 'w-5 h-5')}<strong>No results</strong><span>Nothing matches “${escapeHtml(query)}”.</span></div>`;
    return;
  }

  container.innerHTML = cmdItems
    .map((item, i) => `
      <button type="button" data-cmd-idx="${i}" class="w-full text-left px-2 py-1.5 rounded-md flex items-center gap-2 ${i === cmdActiveIndex ? 'bg-[#252830]' : 'hover:bg-[#252830]'}">
        <span class="text-zinc-500 shrink-0">${item.icon}</span>
        <span class="text-[12px] font-medium text-zinc-200 truncate flex-1">${escapeHtml(item.label)}</span>
        <span class="text-[10.5px] font-mono text-zinc-500 shrink-0">${escapeHtml(item.sub)}</span>
      </button>`)
    .join('');

  container.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = cmdItems[Number(btn.dataset.cmdIdx)];
      closeCommandPalette();
      item?.action();
    });
    btn.addEventListener('mousemove', () => {
      cmdActiveIndex = Number(btn.dataset.cmdIdx);
      container.querySelectorAll('[data-cmd-idx]').forEach((b, i) => b.classList.toggle('bg-[#252830]', i === cmdActiveIndex));
    });
  });
}

function moveCommandSelection(delta) {
  if (!cmdItems.length) return;
  cmdActiveIndex = (cmdActiveIndex + delta + cmdItems.length) % cmdItems.length;
  const container = document.getElementById('cmd-results');
  container.querySelectorAll('[data-cmd-idx]').forEach((b, i) => {
    b.classList.toggle('bg-[#252830]', i === cmdActiveIndex);
    if (i === cmdActiveIndex) b.scrollIntoView({ block: 'nearest' });
  });
}

function runCommandSelection() {
  const item = cmdItems[cmdActiveIndex];
  if (!item) return;
  closeCommandPalette();
  item.action();
}

// --- Announcement Modal (Admin Only) ---
function openAnnouncementModal(announcementId = null) {
  if (!isAdmin()) return showToast('Only Admins can publish announcements.', 'error');
  const an = announcementId ? db.announcements.find((x) => x.id === announcementId) : null;

  openModal(`
    <form id="announcement-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">${an ? 'Edit Announcement' : 'New Studio Announcement'}</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Title *</label>
        <input name="title" required value="${escapeHtml(an?.title || '')}" placeholder="e.g., Alpha Lock this Sunday 10 PM"
          class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
      </div>
      <div class="grid grid-cols-2 gap-3 items-center">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Category</label>
          <select name="category" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
            ${ANNOUNCEMENT_CATEGORIES.map((c) => `<option ${(an?.category || 'General') === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <label class="flex items-center gap-2 text-xs text-zinc-300 pt-4 cursor-pointer">
          <input type="checkbox" name="pinned" ${an?.pinned ? 'checked' : ''} class="rounded border-zinc-700 bg-zinc-900" />
          Pin to top &amp; Overview banner
        </label>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Message *</label>
        <textarea name="body" required rows="4" placeholder="Write studio update..."
          class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none">${escapeHtml(an?.body || '')}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">${an ? 'Save Changes' : 'Publish Announcement'}</button>
      </div>
    </form>
  `);

  document.getElementById('announcement-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    closeModal();
    await saveAnnouncement(
      {
        title: f.title.value.trim(),
        category: f.category.value,
        pinned: f.pinned.checked,
        body: f.body.value.trim(),
      },
      an?.id || null
    );
  });
}

// --- Nested Folder Modal ---
function openFolderModal(parentId = null, editFolderId = null) {
  const existing = editFolderId ? getFolderById(editFolderId) : null;
  const parentFolder = parentId ? getFolderById(parentId) : null;
  const defaultProjId = parentFolder?.project_id || (filters.assetProject !== 'All' ? filters.assetProject : '');

  openModal(`
    <form id="folder-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">${existing ? 'Rename Folder' : 'New Asset Folder'}</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Folder Name *</label>
        <input name="name" required value="${escapeHtml(existing?.name || '')}" placeholder="e.g., 3D Props, Kitchen, Shaders"
          class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
      </div>
      ${!existing
      ? `
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Project Scope</label>
          <select name="project_id" ${parentFolder ? 'disabled' : ''} class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 disabled:opacity-60">
            <option value="">General Studio</option>
            ${db.projects.map((p) => `<option value="${p.id}" ${defaultProjId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
          ${parentFolder ? `<p class="text-[11px] font-mono text-zinc-500 mt-1">Inside: ${escapeHtml(getFolderPathLabel(parentFolder.id))}</p>` : ''}
        </div>`
      : ''
    }
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">${existing ? 'Rename' : 'Create Folder'}</button>
      </div>
    </form>
  `, 'max-w-md');

  document.getElementById('folder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    closeModal();
    if (existing) {
      await saveAssetFolder({ name: f.name.value.trim() }, existing.id);
    } else {
      await saveAssetFolder({
        name: f.name.value.trim(),
        project_id: parentFolder ? parentFolder.project_id : toNullableUuid(f.project_id.value),
        parent_id: parentId || null,
      });
    }
  });
}

// --- Project, Task, Bug, Asset, Build, Doc, Profile Modals ---
function openProjectModal(projectId = null) {
  const p = projectId ? getProjectById(projectId) : null;
  const milestonesText = Array.isArray(p?.milestones)
    ? p.milestones.map((m) => m.title).join('\n')
    : 'Core prototype loop\nVertical slice build\nPlaytest milestone';

  openModal(`
    <form id="project-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">${p ? 'Edit Project' : 'New Project'}</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Project Name *</label>
        <input name="name" required value="${escapeHtml(p?.name || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Status</label>
          <select name="status" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
            ${PROJECT_STATUSES.map((s) => `<option ${p?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Engine</label>
          <input name="engine" value="${escapeHtml(p?.engine || 'Unity')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Target Date</label>
          <input type="date" name="target_date" value="${escapeHtml(p?.target_date || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Repo / Store URL</label>
          <input name="repo_url" value="${escapeHtml(p?.repo_url || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
        </div>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">GDD Summary</label>
        <textarea name="gdd_summary" rows="2" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none">${escapeHtml(p?.gdd_summary || '')}</textarea>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Milestones (one per line)</label>
        <textarea name="milestones_raw" rows="3" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 outline-none">${escapeHtml(milestonesText)}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Project</button>
      </div>
    </form>
  `);

  document.getElementById('project-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const prevMap = new Map((Array.isArray(p?.milestones) ? p.milestones : []).map((m) => [m.title, Boolean(m.done)]));
    const milestones = f.milestones_raw.value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((title) => ({ title, done: prevMap.get(title) || false }));

    closeModal();
    await saveProject(
      {
        name: f.name.value.trim(),
        status: f.status.value,
        engine: f.engine.value.trim() || 'Unity',
        target_date: toNullableDate(f.target_date.value),
        repo_url: f.repo_url.value.trim(),
        gdd_summary: f.gdd_summary.value.trim(),
        milestones,
      },
      p?.id || null
    );
  });
}

function openTaskModal(taskId = null, defaultStatus = 'Backlog') {
  const t = taskId ? db.tasks.find((x) => x.id === taskId) : null;
  openModal(`
    <div class="p-5">
      <form id="task-form" class="space-y-3.5">
        <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
          <h3 class="text-sm font-semibold text-zinc-100">${t ? 'Edit Task' : 'New Task'}</h3>
          <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Task Title *</label>
          <input name="title" required value="${escapeHtml(t?.title || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Project</label>
            <select name="project_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
              <option value="">General Studio</option>
              ${db.projects.map((p) => `<option value="${p.id}" ${(t?.project_id || (filters.boardProject !== 'All' ? filters.boardProject : '')) === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Assignee</label>
            <select name="assignee_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
              <option value="">Unassigned</option>
              ${db.profiles.map((m) => `<option value="${m.id}" ${(t?.assignee_id || currentProfile?.id) === m.id ? 'selected' : ''}>${escapeHtml(m.display_name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Status</label>
            <select name="status" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
              ${TASK_STATUSES.map((s) => `<option ${(t?.status || defaultStatus) === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Priority</label>
            <select name="priority" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
              ${TASK_PRIORITIES.map((pr) => `<option ${(t?.priority || 'Medium') === pr ? 'selected' : ''}>${pr}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Discipline</label>
            <select name="discipline" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
              ${TASK_DISCIPLINES.map((d) => `<option ${(t?.discipline || 'Code') === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Due Date</label>
            <input type="date" name="due_date" value="${escapeHtml(t?.due_date || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
          </div>
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Notes</label>
            <input name="description" value="${escapeHtml(t?.description || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
          </div>
        </div>
        <div class="flex items-center justify-between pt-3 border-t border-[#27272a]">
          ${t ? `<button type="button" id="delete-task-btn" class="px-3 py-2 rounded-lg text-xs text-red-400 hover:bg-red-500/10">Delete</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Task</button>
          </div>
        </div>
      </form>
      ${t ? renderCommentsSection('task', t.id) : ''}
    </div>
  `);

  if (t) {
    bindCommentEvents('task', t.id);
    document.getElementById('delete-task-btn').addEventListener('click', () => {
      openConfirmModal({
        title: 'Delete Task',
        message: `Remove "${t.title}" from the board?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => deleteTask(t.id, t.title),
      });
    });
  }

  document.getElementById('task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    closeModal();
    await saveTask(
      {
        title: f.title.value.trim(),
        project_id: toNullableUuid(f.project_id.value),
        assignee_id: toNullableUuid(f.assignee_id.value),
        status: f.status.value,
        priority: f.priority.value,
        discipline: f.discipline.value,
        due_date: toNullableDate(f.due_date.value),
        description: f.description.value.trim(),
      },
      t?.id || null
    );
  });
}

function openBugModal(bugId = null) {
  const b = bugId ? db.bugs.find((x) => x.id === bugId) : null;
  openModal(`
    <div class="p-5">
      <form id="bug-form" class="space-y-3.5">
        <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
          <h3 class="text-sm font-semibold text-zinc-100">${b ? 'Inspect / Edit Bug' : 'Log Bug'}</h3>
          <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Summary *</label>
          <input name="title" required value="${escapeHtml(b?.title || '')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Project</label>
            <select name="project_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
              <option value="">General Studio</option>
              ${db.projects.map((p) => `<option value="${p.id}" ${b?.project_id === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Build Version</label>
            <input name="build_version" value="${escapeHtml(b?.build_version || 'v0.1.0')}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 outline-none" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Severity</label>
            <select name="severity" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
              ${BUG_SEVERITIES.map((s) => `<option ${(b?.severity || 'Medium') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs text-zinc-400 mb-1">Status</label>
            <select name="status" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
              ${BUG_STATUSES.map((st) => `<option ${(b?.status || 'Open') === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Screenshot / Clip (Max 50 MB)</label>
          <input id="bug-media-file" type="file" accept="image/*,video/mp4,video/webm"
            class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-300 file:mr-3 file:px-2.5 file:py-1 file:rounded file:border-0 file:bg-emerald-500/15 file:text-emerald-300 file:text-xs" />
          ${b?.media_path ? `<div id="bug-media-preview" class="mt-2 p-2 rounded-lg bg-[#09090b] border border-[#27272a] text-xs text-zinc-400">Loading attached media...</div>` : ''}
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Reproduction Steps</label>
          <textarea name="repro_steps" rows="2" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none">${escapeHtml(b?.repro_steps || '')}</textarea>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Engineering Notes</label>
          <textarea name="notes" rows="2" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none">${escapeHtml(b?.notes || '')}</textarea>
        </div>
        <div class="flex items-center justify-between pt-3 border-t border-[#27272a]">
          ${b ? `<button type="button" id="delete-bug-btn" class="px-3 py-2 rounded-lg text-xs text-red-400 hover:bg-red-500/10">Delete</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
            <button id="bug-save-btn" type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Bug</button>
          </div>
        </div>
      </form>
      ${b ? renderCommentsSection('bug', b.id) : ''}
    </div>
  `, 'max-w-xl');

  if (b?.media_path) {
    getSignedMediaUrl(b.media_path).then((url) => {
      const box = document.getElementById('bug-media-preview');
      if (!box || !url) return;
      const isVideo = (b.media_type || '').startsWith('video/') || /\.(mp4|webm)$/i.test(b.media_path);
      box.innerHTML = isVideo
        ? `<video controls src="${url}" class="w-full max-h-56 rounded-lg bg-black"></video>
           <div class="mt-1.5 flex items-center justify-between text-[11px] font-mono text-zinc-500"><span>${escapeHtml(b.media_name)} (${formatBytes(b.media_size)})</span><a href="${url}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:underline">Open ↗</a></div>`
        : `<img src="${url}" alt="Bug screenshot" class="w-full max-h-56 object-contain rounded-lg bg-black" />
           <div class="mt-1.5 flex items-center justify-between text-[11px] font-mono text-zinc-500"><span>${escapeHtml(b.media_name)} (${formatBytes(b.media_size)})</span><a href="${url}" target="_blank" rel="noopener noreferrer" class="text-emerald-400 hover:underline">Open ↗</a></div>`;
    });
  }

  document.getElementById('bug-media-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.ok) {
      showToast(check.message, 'error');
      e.target.value = '';
    }
  });

  if (b) {
    bindCommentEvents('bug', b.id);
    document.getElementById('delete-bug-btn').addEventListener('click', () => {
      openConfirmModal({
        title: 'Delete Bug',
        message: `Remove "${b.title}" and any attached screenshot/clip?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => deleteBug(b.id, b.title),
      });
    });
  }

  document.getElementById('bug-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const saveBtn = document.getElementById('bug-save-btn');
    const file = document.getElementById('bug-media-file')?.files?.[0] || null;

    let mediaPayload = {};
    if (file) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Uploading...';
      const uploaded = await uploadStudioFile(file, 'bugs');
      if (!uploaded) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Bug';
        return;
      }
      if (b?.media_path) await removeStudioFile(b.media_path);
      mediaPayload = {
        media_path: uploaded.path,
        media_name: uploaded.name,
        media_type: uploaded.type,
        media_size: uploaded.size,
      };
    }

    closeModal();
    await saveBug(
      {
        title: f.title.value.trim(),
        project_id: toNullableUuid(f.project_id.value),
        build_version: f.build_version.value.trim() || 'v0.1.0',
        severity: f.severity.value,
        status: f.status.value,
        repro_steps: f.repro_steps.value.trim(),
        notes: f.notes.value.trim(),
        ...mediaPayload,
      },
      b?.id || null
    );
  });
}

function openAssetModal(assetId = null) {
  const a = assetId ? db.assets.find((x) => x.id === assetId) : null;
  const activeFolder = filters.currentFolderId ? getFolderById(filters.currentFolderId) : null;
  const selectedFolderId = a ? (a.folder_id || '') : (filters.currentFolderId || '');
  const selectedProjectId = a
    ? (a.project_id || '')
    : (activeFolder?.project_id || (filters.assetProject !== 'All' ? filters.assetProject : ''));

  const sortedFolders = [...db.asset_folders].sort((x, y) =>
    getFolderPathLabel(x.id).localeCompare(getFolderPathLabel(y.id))
  );

  openModal(`
    <form id="asset-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">${a ? 'Edit / Move Asset' : 'Upload / Add Asset'}</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Asset Name *</label>
        <input name="name" required value="${escapeHtml(a?.name || '')}" placeholder="e.g., Ramen_Bowl.glb or WaterShader.hlsl"
          class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Project</label>
          <select name="project_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
            <option value="">General Studio</option>
            ${db.projects.map((p) => `<option value="${p.id}" ${selectedProjectId === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Folder</label>
          <select name="folder_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
            <option value="">Root (No Folder)</option>
            ${sortedFolders.map((fl) => `<option value="${fl.id}" ${selectedFolderId === fl.id ? 'selected' : ''}>${escapeHtml(getFolderPathLabel(fl.id))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Type</label>
          <select name="asset_type" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
            ${ASSET_TYPES.map((t) => `<option ${(a?.asset_type || '3D Model') === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Pipeline Stage</label>
          <select name="status" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-2 text-xs text-zinc-100">
            ${ASSET_STATUSES.map((s) => `<option ${(a?.status || 'WIP') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Upload File (Max 50 MB · .glb, images, audio, PDF, scripts preview inline)</label>
        <input id="asset-file-input" type="file"
          class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-300 file:mr-3 file:px-2.5 file:py-1 file:rounded file:border-0 file:bg-emerald-500/15 file:text-emerald-300 file:text-xs" />
        ${a?.file_path ? `<p class="text-[11px] font-mono text-zinc-500 mt-1">Current file: ${escapeHtml(a.file_name)} (${formatBytes(a.file_size)})</p>` : ''}
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">OR External Link (for packs > 50 MB)</label>
        <input name="external_url" value="${escapeHtml(a?.external_url || '')}" placeholder="https://drive.google.com/..."
          class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Notes</label>
        <textarea name="notes" rows="2" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none">${escapeHtml(a?.notes || '')}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button id="asset-save-btn" type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Asset</button>
      </div>
    </form>
  `);

  document.getElementById('asset-file-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.ok) {
      showToast(check.message, 'error');
      e.target.value = '';
      return;
    }
    const nameInput = document.querySelector('#asset-form input[name="name"]');
    if (nameInput && !nameInput.value.trim()) nameInput.value = file.name;
  });

  document.getElementById('asset-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const saveBtn = document.getElementById('asset-save-btn');
    const file = document.getElementById('asset-file-input')?.files?.[0] || null;

    let filePayload = {};
    if (file) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Uploading...';
      const uploaded = await uploadStudioFile(file, 'assets');
      if (!uploaded) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Asset';
        return;
      }
      if (a?.file_path) await removeStudioFile(a.file_path);
      filePayload = {
        file_path: uploaded.path,
        file_name: uploaded.name,
        file_size: uploaded.size,
      };
    }

    const chosenFolderId = toNullableUuid(f.folder_id.value);
    const chosenFolder = chosenFolderId ? getFolderById(chosenFolderId) : null;
    const finalProjectId = chosenFolder ? chosenFolder.project_id : toNullableUuid(f.project_id.value);

    closeModal();
    await saveAsset(
      {
        name: f.name.value.trim(),
        project_id: finalProjectId,
        folder_id: chosenFolderId,
        asset_type: f.asset_type.value,
        status: f.status.value,
        external_url: f.external_url.value.trim(),
        notes: f.notes.value.trim(),
        ...filePayload,
      },
      a?.id || null
    );
  });
}

function openBuildModal() {
  openModal(`
    <form id="build-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">Log Playable Build</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Project</label>
          <select name="project_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
            <option value="">General Studio</option>
            ${db.projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Version *</label>
          <input name="version" required placeholder="v0.2.1-alpha" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 outline-none" />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Platform</label>
          <select name="platform" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
            ${BUILD_PLATFORMS.map((pl) => `<option>${pl}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Download URL *</label>
          <input name="download_url" required placeholder="https://..." class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
        </div>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Changelog</label>
        <textarea name="changelog" rows="3" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none"></textarea>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Build</button>
      </div>
    </form>
  `);

  document.getElementById('build-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    closeModal();
    await saveBuild({
      project_id: toNullableUuid(f.project_id.value),
      version: f.version.value.trim(),
      platform: f.platform.value,
      download_url: f.download_url.value.trim(),
      changelog: f.changelog.value.trim(),
    });
  });
}

function openDocModal() {
  openModal(`
    <form id="doc-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">Add Studio Doc / Link</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Title *</label>
        <input name="title" required class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Category</label>
          <select name="category" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
            ${DOC_CATEGORIES.map((c) => `<option>${c}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Project</label>
          <select name="project_id" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100">
            <option value="">General Studio</option>
            ${db.projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">URL *</label>
        <input name="url" required placeholder="https://..." class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Notes</label>
        <textarea name="notes" rows="2" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none"></textarea>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Doc</button>
      </div>
    </form>
  `);

  document.getElementById('doc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    closeModal();
    await saveDoc({
      title: f.title.value.trim(),
      category: f.category.value,
      project_id: toNullableUuid(f.project_id.value),
      url: f.url.value.trim(),
      notes: f.notes.value.trim(),
    });
  });
}

function openEditProfileModal(memberId) {
  const m = getProfileById(memberId) || currentProfile;
  if (!m) return;
  openModal(`
    <form id="profile-edit-form" class="p-5 space-y-3.5">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <h3 class="text-sm font-semibold text-zinc-100">Edit Member Profile</h3>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>
      <div class="flex items-center gap-3 p-3 rounded-xl bg-[#09090b] border border-[#27272a]">
        ${avatarHtml(m, 'w-11 h-11 text-sm')}
        <div class="min-w-0 flex-1">
          <div class="text-xs font-medium text-zinc-200 truncate">${escapeHtml(m.display_name)}</div>
          <div class="text-[10px] font-mono text-zinc-500 truncate">@${escapeHtml(m.username)}</div>
        </div>
        ${m.id === currentProfile?.id
      ? `<button type="button" id="edit-avatar-btn" class="px-2.5 py-1.5 rounded-lg bg-[#14151a] border border-[#27272a] text-[11px] text-zinc-300 hover:border-emerald-500/40">Customize</button>`
      : ''
    }
      </div>
      <div>
        <label class="block text-xs text-zinc-400 mb-1">Display Name *</label>
        <input name="display_name" required value="${escapeHtml(m.display_name)}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-zinc-100 outline-none" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Handle *</label>
          <input name="username" required value="${escapeHtml(m.username)}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 outline-none" />
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1">Studio Role *</label>
          <input name="studio_title" required value="${escapeHtml(m.studio_title)}" class="w-full bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#27272a]">
        <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
        <button type="submit" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save</button>
      </div>
    </form>
  `, 'max-w-md');

  document.getElementById('profile-edit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    closeModal();
    await updateMemberProfile(m.id, {
      display_name: f.display_name.value.trim(),
      username: f.username.value.trim().toLowerCase(),
      studio_title: f.studio_title.value.trim(),
    });
  });

  document.getElementById('edit-avatar-btn')?.addEventListener('click', () => {
    closeModal();
    openAvatarStudio();
  });
}

// --- Avatar Studio ---
function openAvatarStudio() {
  if (!currentProfile) return;
  const member = getProfileById(currentProfile.id) || currentProfile;
  let draft = Object.assign({}, getAvatarConfig(member));

  openModal(`
    <div class="p-5 space-y-4">
      <div class="flex items-center justify-between pb-2 border-b border-[#27272a]">
        <div>
          <h3 class="text-sm font-semibold text-zinc-100">Customize Avatar</h3>
          <p class="text-[11px] text-zinc-500 mt-0.5">${escapeHtml(member.display_name)} · @${escapeHtml(member.username || 'member')}</p>
        </div>
        <button type="button" onclick="closeModal()" class="text-zinc-500 hover:text-zinc-200">✕</button>
      </div>

      ${Object.prototype.hasOwnProperty.call(member, 'avatar')
      ? ''
      : `<div class="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[10px] leading-relaxed text-amber-300/90">
            Supabase sync is off: the <span class="font-mono">profiles.avatar</span> column is missing. Run
            <span class="font-mono">supabase/avatar.sql</span> in the Supabase SQL editor once, then save again.
          </div>`}

      <div class="flex items-center gap-4 p-4 rounded-xl bg-[#09090b] border border-[#27272a]">
        <span id="avatar-preview-el"></span>
        <div class="min-w-0">
          <div class="text-sm font-medium text-zinc-100 truncate">${escapeHtml(member.display_name)}</div>
          <div class="text-[11px] font-mono text-zinc-500 truncate">${escapeHtml(member.studio_title || 'Studio')}</div>
          <div class="text-[10px] text-zinc-600 mt-1">Upload a photo, then pick a shape and frame.</div>
        </div>
      </div>

      <div>
        <label class="block text-xs text-zinc-400 mb-1.5">Photo</label>
        <div class="flex items-center gap-2">
          <input type="file" id="avatar-image-input" accept="image/*" class="hidden" />
          <button type="button" id="avatar-upload-btn"
            class="flex-1 px-3 py-2 rounded-lg bg-[#14151a] border border-[#27272a] text-xs text-zinc-200 transition hover:border-emerald-500/40">Upload image</button>
          <button type="button" id="avatar-remove-image-btn"
            class="px-3 py-2 rounded-lg bg-[#09090b] border border-[#27272a] text-xs text-zinc-400 transition hover:text-red-400 ${draft.image ? '' : 'hidden'}">Remove</button>
        </div>
        <p class="text-[10px] text-zinc-600 mt-1.5">PNG, JPG or WebP up to 8 MB. It is cropped to a square.</p>
      </div>

      <div>
        <label class="block text-xs text-zinc-400 mb-1.5">Username</label>
        <div class="flex items-center rounded-lg bg-[#09090b] border border-[#27272a]">
          <span class="pl-3 text-xs font-mono text-zinc-500">@</span>
          <input id="avatar-username-input" value="${escapeHtml(member.username || '')}" maxlength="32" spellcheck="false" autocomplete="off"
            class="w-full bg-transparent px-2 py-2 text-xs font-mono text-zinc-100 outline-none" />
        </div>
        <p class="text-[10px] text-zinc-600 mt-1.5">3–32 characters: lowercase letters, numbers, dot, dash or underscore.</p>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-zinc-400 mb-1.5">Shape</label>
          <div class="flex gap-2">
            ${AVATAR_SHAPES.map(
    (s) => `<button type="button" data-avatar-shape="${s}"
              class="rs-shape-pick flex-1 py-1.5 rounded-lg bg-[#09090b] border border-[#27272a] text-[11px] capitalize text-zinc-300 transition hover:border-emerald-500/40">${s}</button>`
  ).join('')}
          </div>
        </div>
        <div>
          <label class="block text-xs text-zinc-400 mb-1.5">Frame</label>
          <div class="flex gap-2">
            ${AVATAR_FRAMES.map(
    (f) => `<button type="button" data-avatar-frame="${f}"
              class="rs-frame-pick flex-1 py-1.5 rounded-lg bg-[#09090b] border border-[#27272a] text-[11px] capitalize text-zinc-300 transition hover:border-emerald-500/40">${f}</button>`
  ).join('')}
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between pt-3 border-t border-[#27272a]">
        <button type="button" id="avatar-reset-btn" class="text-[11px] text-zinc-500 hover:text-red-400">Reset to default</button>
        <div class="flex gap-2">
          <button type="button" onclick="closeModal()" class="px-3.5 py-2 rounded-lg text-xs bg-[#14151a] border border-[#27272a] text-zinc-300">Cancel</button>
          <button type="button" id="avatar-save-btn" class="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-zinc-950">Save Avatar</button>
        </div>
      </div>
    </div>
  `, 'max-w-lg');

  const previewEl = document.getElementById('avatar-preview-el');
  const syncPicks = () => {
    document.querySelectorAll('[data-avatar-shape]').forEach((btn) => {
      const on = btn.dataset.avatarShape === draft.shape;
      btn.classList.toggle('border-emerald-400', on);
      btn.classList.toggle('text-emerald-300', on);
    });
    document.querySelectorAll('[data-avatar-frame]').forEach((btn) => {
      const on = btn.dataset.avatarFrame === draft.frame;
      btn.classList.toggle('border-emerald-400', on);
      btn.classList.toggle('text-emerald-300', on);
    });
  };
  const paint = () => {
    paintAvatarEl(previewEl, draft, member, 'w-16 h-16 text-xl');
    syncPicks();
  };

  const imageInput = document.getElementById('avatar-image-input');
  const removeImageBtn = document.getElementById('avatar-remove-image-btn');
  document.getElementById('avatar-upload-btn').addEventListener('click', () => imageInput.click());
  imageInput.addEventListener('change', async () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) return;
    try {
      draft.image = await resizeAvatarImage(file);
      draft.emoji = '';
      removeImageBtn?.classList.remove('hidden');
      paint();
    } catch (err) {
      showToast(err.message || 'Could not load that image', 'error');
    } finally {
      imageInput.value = '';
    }
  });
  removeImageBtn.addEventListener('click', () => {
    draft.image = '';
    removeImageBtn.classList.add('hidden');
    paint();
  });
  document.querySelectorAll('[data-avatar-shape]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.shape = btn.dataset.avatarShape;
      paint();
    });
  });
  document.querySelectorAll('[data-avatar-frame]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.frame = btn.dataset.avatarFrame;
      paint();
    });
  });
  document.getElementById('avatar-reset-btn').addEventListener('click', () => {
    draft = Object.assign({}, AVATAR_DEFAULT);
    removeImageBtn?.classList.add('hidden');
    paint();
  });
  document.getElementById('avatar-save-btn').addEventListener('click', async () => {
    const btn = document.getElementById('avatar-save-btn');
    const usernameInput = document.getElementById('avatar-username-input');
    const nextUsername = (usernameInput?.value || '').trim().toLowerCase();
    const usernameChanged = nextUsername && nextUsername !== (member.username || '');
    if (usernameChanged && !/^[a-z0-9._-]{3,32}$/.test(nextUsername)) {
      showToast('Username must be 3-32 characters: a-z, 0-9, dot, dash or underscore.', 'error');
      return;
    }
    if (btn) btn.disabled = true;

    if (usernameChanged) {
      if (sb) {
        const { error } = await sb.from('profiles').update({ username: nextUsername }).eq('id', member.id);
        if (error) {
          if (btn) btn.disabled = false;
          showToast(`Username not saved: ${error.message}`, 'error');
          return;
        }
      }
      member.username = nextUsername;
      const target = db.profiles.find((p) => p.id === member.id);
      if (target) target.username = nextUsername;
      if (currentProfile?.id === member.id) currentProfile.username = nextUsername;
    }

    closeModal();
    const result = await saveAvatarConfig(Object.assign({}, draft));
    if (result.saved) {
      showToast(usernameChanged ? 'Profile updated' : 'Avatar updated', 'success');
    } else if (result.reason === 'missing-column') {
      showToast('Saved on this device. Run supabase/avatar.sql in Supabase to sync it everywhere.', 'info');
    }
    renderCurrentView();
  });

  paint();
}
// --- Idea Vault: editor, detail & conversion ------------------------------
function openIdeaModal(ideaId = null) {
  const idea = ideaId ? getIdeaById(ideaId) : null;
  const canEdit = !idea || idea.creator_id === currentProfile.id || isAdmin();
  if (!canEdit) return showToast('Only the author or an admin can edit this idea.', 'error');

  openModal(`
    <div class="p-4">
      <form id="idea-form" class="space-y-3">
        <div class="flex items-center justify-between pb-2 border-b border-[#2b2e36]">
          <div>
            <h3 class="text-[13px] font-semibold text-zinc-100">${idea ? 'Edit idea' : 'Capture new idea'}</h3>
            <p class="text-[10.5px] text-zinc-500">${idea ? `Created by ${escapeHtml(getProfileById(idea.creator_id)?.display_name || 'member')}` : 'Ideas are visible to the whole studio.'}</p>
          </div>
          <button type="button" onclick="closeModal()" class="rs-icon-btn" aria-label="Close">${RSIcons.icon('x', 'w-4 h-4')}</button>
        </div>

        <div>
          <label class="block text-[10.5px] text-zinc-400 mb-1">Title *</label>
          <input name="title" required maxlength="140" value="${escapeHtml(idea?.title || '')}" placeholder="e.g. Bioluminescent cave lighting system" class="rs-input" />
        </div>
        <div>
          <label class="block text-[10.5px] text-zinc-400 mb-1">Short summary</label>
          <input name="summary" maxlength="240" value="${escapeHtml(idea?.summary || '')}" placeholder="One line the team can scan" class="rs-input" />
        </div>
        <div>
          <label class="block text-[10.5px] text-zinc-400 mb-1">Full description</label>
          <textarea name="description" rows="4" placeholder="Context, references, how it would work…" class="rs-input">${escapeHtml(idea?.description || '')}</textarea>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Category</label>
            <select name="category" class="rs-select">
              ${IDEA_CATEGORIES.map((c) => `<option ${(idea?.category || 'Gameplay Mechanic') === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Project</label>
            <select name="project_id" class="rs-select">
              <option value="">Studio-wide</option>
              ${db.projects.map((p) => `<option value="${p.id}" ${idea?.project_id === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Priority</label>
            <select name="priority" class="rs-select">${IDEA_PRIORITIES.map((p) => `<option ${(idea?.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Status</label>
            <select name="status" class="rs-select">${IDEA_STATUSES.map((s) => `<option ${(idea?.status || 'New') === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Difficulty</label>
            <select name="difficulty" class="rs-select">${IDEA_DIFFICULTY.map((d) => `<option ${(idea?.difficulty || 'Medium') === d ? 'selected' : ''}>${d}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Impact</label>
            <select name="impact" class="rs-select">${IDEA_IMPACT.map((v) => `<option ${(idea?.impact || 'Moderate') === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Tags (comma separated)</label>
            <input name="tags" value="${escapeHtml((idea?.tags || []).join(', '))}" placeholder="horror, lighting, prototype" class="rs-input" />
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Reference links (one per line)</label>
            <input name="links" value="${escapeHtml((idea?.reference_links || []).join(', '))}" placeholder="https://…" class="rs-input" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-[#2b2e36]">
          <button type="button" onclick="closeModal()" class="rs-btn">Cancel</button>
          <button type="submit" class="rs-btn-primary">${idea ? 'Save changes' : 'Add to vault'}</button>
        </div>
      </form>
    </div>
  `, 'max-w-2xl');

  document.getElementById('idea-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const tags = f.tags.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8);
    const links = f.links.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 6);
    const payload = {
      title: f.title.value.trim(),
      summary: f.summary.value.trim(),
      description: f.description.value.trim(),
      category: f.category.value,
      project_id: toNullableUuid(f.project_id.value),
      priority: f.priority.value,
      status: f.status.value,
      difficulty: f.difficulty.value,
      impact: f.impact.value,
      tags,
      reference_links: links,
    };
    if (!payload.title) return;
    closeModal();
    await saveIdea(payload, idea?.id || null);
  });
}

function openIdeaDetail(ideaId) {
  const idea = getIdeaById(ideaId);
  if (!idea) return showToast('This idea no longer exists.', 'error');
  const creator = getProfileById(idea.creator_id);
  const project = getProjectById(idea.project_id);
  const votes = db.idea_votes.filter((v) => v.idea_id === idea.id);
  const voted = hasVotedIdea(idea.id);
  const comments = db.idea_comments.filter((c) => c.idea_id === idea.id);
  const canEdit = idea.creator_id === currentProfile.id || isAdmin();
  const linkedTask = idea.linked_task_id ? db.tasks.find((t) => t.id === idea.linked_task_id) : null;

  openModal(`
    <div class="p-4 space-y-3">
      <div class="flex items-start gap-3 pb-3 border-b border-[#2b2e36]">
        <button type="button" data-idea-vote="${idea.id}" class="flex flex-col items-center justify-center w-10 py-1 rounded-md border ${voted ? 'border-[#f97316] bg-[#f97316]/10 text-[#fb923c]' : 'border-[#2b2e36] text-zinc-400 hover:border-zinc-500'}">
          ${RSIcons.icon('arrowUp', 'w-4 h-4')}
          <span class="text-[11px] font-mono leading-tight">${votes.length}</span>
        </button>
        <div class="min-w-0 flex-1">
          <h3 class="text-[15px] font-semibold text-zinc-100 leading-snug">${escapeHtml(idea.title)}</h3>
          <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span class="rs-chip ${IDEA_STATUS_CHIP[idea.status] || ''}">${escapeHtml(idea.status)}</span>
            <span class="rs-chip">${RSIcons.icon(ideaCategoryIcon(idea.category), 'w-3 h-3')}${escapeHtml(idea.category)}</span>
            <span class="rs-prio rs-prio-${escapeHtml(idea.priority || 'Medium')}"><span class="rs-prio-dot"></span>${escapeHtml(idea.priority || 'Medium')}</span>
            ${project ? `<span class="rs-chip">${escapeHtml(project.name)}</span>` : ''}
          </div>
        </div>
        <button type="button" onclick="closeModal()" class="rs-icon-btn" aria-label="Close">${RSIcons.icon('x', 'w-4 h-4')}</button>
      </div>

      <div class="flex items-center gap-2 text-[11px] text-zinc-500">
        ${creator ? avatarHtml(creator, 'w-5 h-5 text-[8px]') : ''}
        <span>${escapeHtml(creator?.display_name || 'Studio')} · @${escapeHtml(creator?.username || 'member')}</span>
        <span>·</span><span>${new Date(idea.created_at).toLocaleDateString()}</span>
        <span class="ml-auto">Updated ${formatRelativeTime(idea.updated_at || idea.created_at)}</span>
      </div>

      ${idea.summary ? `<p class="text-[12px] text-zinc-300 leading-relaxed">${escapeHtml(idea.summary)}</p>` : ''}
      ${idea.description ? `<div class="rs-prose max-h-[220px] overflow-y-auto pr-1 whitespace-pre-wrap">${escapeHtml(idea.description)}</div>` : ''}

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${[['Difficulty', idea.difficulty], ['Impact', idea.impact], ['Votes', String(votes.length)], ['Comments', String(comments.length)]].map(([k, v]) => `
          <div class="rounded-md border border-[#2b2e36] bg-[#15161a] px-2 py-1.5">
            <div class="text-[9.5px] uppercase tracking-wide text-zinc-600">${k}</div>
            <div class="text-[12px] text-zinc-200">${escapeHtml(v || '—')}</div>
          </div>`).join('')}
      </div>

      ${(idea.tags || []).length || (idea.reference_links || []).length
      ? `<div class="flex flex-wrap items-center gap-1.5">
          ${(idea.tags || []).map((t) => `<span class="rs-chip">#${escapeHtml(t)}</span>`).join('')}
          ${(idea.reference_links || []).map((l) => `<a href="${escapeHtml(safeUrl(l))}" target="_blank" rel="noopener noreferrer" class="rs-chip rs-chip-accent">${RSIcons.icon('link', 'w-3 h-3')} reference</a>`).join('')}
        </div>` : ''}

      <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#2b2e36]">
        ${canEdit ? `<select data-idea-status-id="${idea.id}" class="rs-select" style="max-width:160px">
          ${IDEA_STATUSES.map((s) => `<option ${idea.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>` : ''}
        ${IDEA_APPROVED_STATUSES.includes(idea.status) || idea.status === 'New'
      ? `<button type="button" onclick="openIdeaConvertTaskModal('${idea.id}')" class="rs-btn rs-btn-sm">${RSIcons.icon('board', 'w-3.5 h-3.5')} Convert to task</button>
             <button type="button" onclick="openIdeaConvertProjectModal('${idea.id}')" class="rs-btn rs-btn-sm">${RSIcons.icon('folder', 'w-3.5 h-3.5')} Convert to project</button>`
      : ''}
        ${linkedTask ? `<button type="button" onclick="closeModal();openTaskModal('${linkedTask.id}')" class="rs-chip rs-chip-success">${RSIcons.icon('check', 'w-3 h-3')} ${escapeHtml(linkedTask.title)}</button>` : ''}
        ${canEdit ? `<button type="button" onclick="closeModal();openIdeaModal('${idea.id}')" class="rs-btn rs-btn-sm ml-auto">${RSIcons.icon('edit', 'w-3.5 h-3.5')} Edit</button>
          <button type="button" data-idea-delete="${idea.id}" data-idea-title="${escapeHtml(idea.title)}" class="rs-btn rs-btn-sm rs-btn-danger">${RSIcons.icon('trash', 'w-3.5 h-3.5')} Delete</button>` : ''}
      </div>

      <div class="pt-2 border-t border-[#2b2e36] space-y-2">
        <div class="text-[10.5px] uppercase tracking-wide text-zinc-500">Discussion (${comments.length})</div>
        <div id="idea-comments" class="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
          ${comments.length
      ? comments.map((c) => {
        const author = getProfileById(c.author_id);
        const mine = c.author_id === currentProfile.id || isAdmin();
        return `<div class="rounded-md border border-[#2b2e36] bg-[#15161a] px-2.5 py-1.5">
                  <div class="flex items-center gap-1.5 text-[10.5px] text-zinc-500">
                    ${author ? avatarHtml(author, 'w-4 h-4 text-[7px]') : ''}
                    <span class="text-zinc-300 font-medium">${escapeHtml(author?.display_name || 'Member')}</span>
                    <span>${formatRelativeTime(c.created_at)}</span>
                    ${mine ? `<button type="button" data-idea-comment-del="${c.id}" class="ml-auto text-zinc-600 hover:text-red-400" title="Delete comment">${RSIcons.icon('trash', 'w-3 h-3')}</button>` : ''}
                  </div>
                  <p class="text-[11.5px] text-zinc-300 whitespace-pre-wrap mt-0.5">${escapeHtml(c.body)}</p>
                </div>`;
      }).join('')
      : `<p class="text-[11px] text-zinc-600">No comments yet — talk it through.</p>`}
        </div>
        <form id="idea-comment-form" class="flex gap-2">
          <input id="idea-comment-input" placeholder="Add a comment…" class="rs-input" maxlength="1000" />
          <button type="submit" class="rs-btn-primary rs-btn-sm">Post</button>
        </form>
      </div>
    </div>
  `, 'max-w-3xl');

  document.querySelectorAll('[data-idea-vote]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await toggleIdeaVote(idea.id);
      openIdeaDetail(idea.id);
    });
  });
  document.querySelectorAll('[data-idea-comment-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await deleteIdeaComment(btn.dataset.ideaCommentDel);
      openIdeaDetail(idea.id);
    });
  });
  document.getElementById('idea-comment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('idea-comment-input');
    const body = input.value.trim();
    if (!body) return;
    input.value = '';
    await addIdeaComment(idea.id, body);
    openIdeaDetail(idea.id);
  });
  document.querySelectorAll('[data-idea-status-id]').forEach((sel) => {
    sel.addEventListener('change', async (e) => {
      await updateIdeaStatus(sel.dataset.ideaStatusId, e.target.value);
      openIdeaDetail(idea.id);
    });
  });
  document.querySelector('[data-idea-delete]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    closeModal();
    openConfirmModal({
      title: 'Delete idea',
      message: `Remove "${btn.dataset.ideaTitle}" and its votes/comments from the vault?`,
      confirmLabel: 'Delete idea',
      danger: true,
      onConfirm: () => deleteIdeaById(btn.dataset.ideaDelete, btn.dataset.ideaTitle),
    });
  });
}

function openIdeaConvertTaskModal(ideaId) {
  const idea = getIdeaById(ideaId);
  if (!idea) return;
  if (idea.linked_task_id) return showToast('This idea already has a linked task.', 'info');

  openModal(`
    <div class="p-4">
      <form id="idea-convert-task" class="space-y-3">
        <div class="flex items-center justify-between pb-2 border-b border-[#2b2e36]">
          <div>
            <h3 class="text-[13px] font-semibold text-zinc-100">Convert idea to task</h3>
            <p class="text-[10.5px] text-zinc-500">${escapeHtml(idea.title)}</p>
          </div>
          <button type="button" onclick="closeModal()" class="rs-icon-btn" aria-label="Close">${RSIcons.icon('x', 'w-4 h-4')}</button>
        </div>
        <div>
          <label class="block text-[10.5px] text-zinc-400 mb-1">Task title</label>
          <input name="title" required value="${escapeHtml(idea.title)}" class="rs-input" />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Project</label>
            <select name="project_id" class="rs-select">
              <option value="">General studio</option>
              ${db.projects.map((p) => `<option value="${p.id}" ${idea.project_id === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Assignee</label>
            <select name="assignee_id" class="rs-select">
              <option value="">Unassigned</option>
              ${db.profiles.map((m) => `<option value="${m.id}" ${m.id === idea.creator_id ? 'selected' : ''}>${escapeHtml(m.display_name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Priority</label>
            <select name="priority" class="rs-select">${TASK_PRIORITIES.map((p) => `<option ${(idea.priority || 'Medium') === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Discipline</label>
            <select name="discipline" class="rs-select">${TASK_DISCIPLINES.map((d) => `<option ${d === 'Code' ? 'selected' : ''}>${d}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-[10.5px] text-zinc-400 mb-1">Status</label>
            <select name="status" class="rs-select">${TASK_STATUSES.map((s) => `<option>${s}</option>`).join('')}</select>
          </div>
        </div>
        <p class="text-[10.5px] text-zinc-500">The idea description is copied into the task and the idea is linked back to it.</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-[#2b2e36]">
          <button type="button" onclick="closeModal()" class="rs-btn">Cancel</button>
          <button type="submit" class="rs-btn-primary">Confirm conversion</button>
        </div>
      </form>
    </div>
  `, 'max-w-xl');

  document.getElementById('idea-convert-task').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const opts = {
      title: f.title.value.trim(),
      project_id: f.project_id.value,
      assignee_id: f.assignee_id.value,
      priority: f.priority.value,
      discipline: f.discipline.value,
      status: f.status.value,
    };
    closeModal();
    openConfirmModal({
      title: 'Create task from idea',
      message: `Create "${opts.title}" in ${db.projects.find((p) => p.id === opts.project_id)?.name || 'General studio'}? The idea will be linked to the new task.`,
      confirmLabel: 'Create task',
      onConfirm: () => convertIdeaToTask(idea, opts),
    });
  });
}

function openIdeaConvertProjectModal(ideaId) {
  const idea = getIdeaById(ideaId);
  if (!idea) return;
  if (idea.linked_project_id) return showToast('This idea already has a linked project.', 'info');

  openModal(`
    <div class="p-4">
      <form id="idea-convert-project" class="space-y-3">
        <div class="flex items-center justify-between pb-2 border-b border-[#2b2e36]">
          <h3 class="text-[13px] font-semibold text-zinc-100">Convert idea to project</h3>
          <button type="button" onclick="closeModal()" class="rs-icon-btn" aria-label="Close">${RSIcons.icon('x', 'w-4 h-4')}</button>
        </div>
        <div>
          <label class="block text-[10.5px] text-zinc-400 mb-1">Project name</label>
          <input name="name" required value="${escapeHtml(idea.title)}" class="rs-input" />
        </div>
        <div>
          <label class="block text-[10.5px] text-zinc-400 mb-1">Engine</label>
          <select name="engine" class="rs-select">${['Unity', 'Unreal Engine', 'Godot', 'Custom'].map((e) => `<option>${e}</option>`).join('')}</select>
        </div>
        <p class="text-[10.5px] text-zinc-500">Creates a Pre-Production project with this idea's summary and links it back.</p>
        <div class="flex justify-end gap-2 pt-2 border-t border-[#2b2e36]">
          <button type="button" onclick="closeModal()" class="rs-btn">Cancel</button>
          <button type="submit" class="rs-btn-primary">Confirm project</button>
        </div>
      </form>
    </div>
  `, 'max-w-lg');

  document.getElementById('idea-convert-project').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const opts = { name: f.name.value.trim(), engine: f.engine.value };
    closeModal();
    openConfirmModal({
      title: 'Create project from idea',
      message: `Create the project "${opts.name}" on ${opts.engine}? This does not touch existing projects.`,
      confirmLabel: 'Create project',
      onConfirm: () => convertIdeaToProject(idea, opts),
    });
  });
}

// --- Studio settings & about ---------------------------------------------
function openStudioSettingsModal() {
  const theme = currentTheme();
  openModal(`
    <div class="p-4 space-y-4">
      <div class="flex items-center justify-between pb-2 border-b border-[#2b2e36]">
        <div>
          <h3 class="text-[13px] font-semibold text-zinc-100">Studio settings</h3>
          <p class="text-[10.5px] text-zinc-500">Applies to this browser on this device.</p>
        </div>
        <button type="button" onclick="closeModal()" class="rs-icon-btn" aria-label="Close">${RSIcons.icon('x', 'w-4 h-4')}</button>
      </div>

      <div>
        <div class="text-[10.5px] uppercase tracking-wide text-zinc-500 mb-1.5">Appearance</div>
        <div class="grid grid-cols-2 gap-2">
          ${[['dark', 'Dark', 'moon'], ['light', 'Light', 'sun']].map(([key, label, ico]) => `
            <button type="button" data-theme-choice="${key}" class="flex items-center gap-2 px-3 py-2 rounded-md border ${theme === key ? 'border-[#f97316] bg-[#f97316]/10 text-zinc-100' : 'border-[#2b2e36] text-zinc-400 hover:border-zinc-600'}">
              ${RSIcons.icon(ico, 'w-4 h-4')}<span class="text-[12px] font-medium">${label}</span>
              ${theme === key ? `<span class="ml-auto text-[10px] font-mono text-[#fb923c]">active</span>` : ''}
            </button>`).join('')}
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="text-[10.5px] uppercase tracking-wide text-zinc-500">Workspace</div>
        <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-[#2b2e36]">
          <span class="text-[11.5px] text-zinc-300">Intro sound on sign-in</span>
          <button type="button" onclick="toggleIntroSound();openStudioSettingsModal()" class="rs-btn rs-btn-sm">${typeof introSoundEnabled === 'function' && introSoundEnabled() ? 'On' : 'Off'}</button>
        </label>
        <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-[#2b2e36]">
          <span class="text-[11.5px] text-zinc-300">Collapse sidebar</span>
          <button type="button" onclick="toggleSidebarCollapse()" class="rs-btn rs-btn-sm">${document.documentElement.classList.contains('rs-sidebar-collapsed') ? 'Collapsed' : 'Expanded'}</button>
        </label>
        <label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-[#2b2e36]">
          <span class="text-[11.5px] text-zinc-300">Force data refresh</span>
          <button type="button" onclick="closeModal();fetchAllData(true)" class="rs-btn rs-btn-sm">${RSIcons.icon('refresh', 'w-3 h-3')} Refresh</button>
        </label>
      </div>

      <div class="pt-2 border-t border-[#2b2e36] flex items-center justify-between text-[11px] text-zinc-500">
        <span>Signed in as <span class="text-zinc-300">${escapeHtml(currentProfile?.display_name || 'Member')}</span></span>
        <button type="button" onclick="openAvatarStudio()" class="rs-btn rs-btn-sm">Avatar &amp; handle</button>
      </div>
    </div>
  `, 'max-w-lg');

  document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(btn.dataset.themeChoice, { silent: true });
      openStudioSettingsModal();
    });
  });
}

function openAboutModal() {
  openModal(`
    <div class="p-4 space-y-3">
      <div class="flex items-start justify-between pb-2 border-b border-[#2b2e36]">
        <div class="flex items-center gap-2.5">
          <div class="rs-brand-tile w-8 h-8"><img src="assets/brand/logo.svg" alt="Reptile Studio" class="w-full h-full object-contain" /></div>
          <div>
            <h3 class="text-[13px] font-semibold text-zinc-100">Reptile Studio Dev Portal</h3>
            <p class="text-[10.5px] font-mono text-zinc-500">Version 2.0 · internal build</p>
          </div>
        </div>
        <button type="button" onclick="closeModal()" class="rs-icon-btn" aria-label="Close">${RSIcons.icon('x', 'w-4 h-4')}</button>
      </div>

      <div class="grid grid-cols-2 gap-2 text-[11.5px]">
        ${[
      ['Ctrl K', 'Global search'], ['Ctrl J', 'Studio AI'], ['Ctrl B', 'Collapse sidebar'], ['Esc', 'Close overlays'],
    ].map(([k, v]) => `<div class="flex items-center justify-between px-2.5 py-1.5 rounded-md border border-[#2b2e36]"><span class="text-zinc-400">${v}</span><kbd class="rs-kbd">${k}</kbd></div>`).join('')}
      </div>

      <div class="text-[11.5px] text-zinc-400 leading-relaxed">
        <p><strong class="text-zinc-200">Stack.</strong> Static HTML/CSS/JS on GitHub Pages, Supabase auth, Postgres, storage and realtime. No build step.</p>
        <p class="mt-1.5"><strong class="text-zinc-200">Icons.</strong> Interface glyphs are bespoke SVG (see ICON_LICENSES.md) inspired by the Icons8 and Fluent families. Brand marks come from <a href="https://simpleicons.org" target="_blank" rel="noopener noreferrer" class="text-[#fb923c]">Simple Icons</a> (CC0). Icons8 is credited as the icon design reference; no paid Icons8 assets are redistributed.</p>
        <p class="mt-1.5"><strong class="text-zinc-200">Data.</strong> All numbers come from Supabase — no sample statistics.</p>
      </div>

      <div class="flex items-center justify-between pt-2 border-t border-[#2b2e36]">
        <span class="text-[10.5px] text-zinc-600">Reptile Studio · internal tooling</span>
        <button type="button" onclick="closeModal()" class="rs-btn">Close</button>
      </div>
    </div>
  `, 'max-w-xl');
}
