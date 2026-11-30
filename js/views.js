function getProjectProgress(project) {
  const pTasks = db.tasks.filter((t) => t.project_id === project.id);
  if (pTasks.length > 0) {
    return Math.round((pTasks.filter((t) => t.status === 'Done').length / pTasks.length) * 100);
  }
  const ms = Array.isArray(project.milestones) ? project.milestones : [];
  if (ms.length > 0) {
    return Math.round((ms.filter((m) => m.done).length / ms.length) * 100);
  }
  return 0;
}

function enterFolder(folderId) {
  filters.currentFolderId = folderId || null;
  renderCurrentView();
}

function renderCurrentView() {
  const main = document.getElementById('main-content');
  if (!main || !currentProfile) return;

  switch (currentView) {
    case 'announcements':
      main.innerHTML = renderAnnouncementsView();
      bindAnnouncementsEvents();
      break;
    case 'projects':
      main.innerHTML = renderProjectsView();
      bindProjectsEvents();
      break;
    case 'board':
      main.innerHTML = renderBoardView();
      bindBoardEvents();
      break;
    case 'bugs':
      main.innerHTML = renderBugsView();
      bindBugsEvents();
      break;
    case 'builds':
      main.innerHTML = renderBuildsDocsView();
      break;
    case 'assets':
      main.innerHTML = renderAssetsView();
      bindAssetsEvents();
      break;
    case 'ideas':
      main.innerHTML = renderIdeasView();
      bindIdeasEvents();
      break;
    case 'team':
      main.innerHTML = renderTeamView();
      bindTeamEvents();
      break;
    case 'overview':
    default:
      main.innerHTML = renderOverviewView();
      bindOverviewEvents();
      break;
  }
  refreshIcons();
}

// 1. OVERVIEW — dense command center
function renderOverviewView() {
  const myId = currentProfile.id;
  const openTasks = db.tasks.filter((t) => t.status !== 'Done');
  const inReview = db.tasks.filter((t) => t.status === 'In Review');
  const myTasks = db.tasks
    .filter((t) => t.assignee_id === myId && (filters.myTasksShowDone || t.status !== 'Done'))
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'));
  const today = new Date().toISOString().slice(0, 10);
  const overdue = openTasks.filter((t) => t.due_date && t.due_date < today);
  const openBugs = db.bugs.filter((b) => b.status === 'Open' || b.status === 'In Progress');
  const blockers = db.bugs.filter((b) => b.severity === 'Blocker' && b.status !== 'Fixed' && b.status !== 'Closed');
  const pinned = db.announcements.find((a) => a.pinned) || db.announcements[0] || null;
  const ideasOpen = db.ideas.filter((i) => i.status !== 'Archived' && i.status !== 'Rejected');
  const dueSoon = openTasks.filter((t) => t.due_date && t.due_date >= today).sort((a, b) => a.due_date.localeCompare(b.due_date)).slice(0, 6);

  return `
    <div class="space-y-3 animate-in">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" onclick="openTaskModal()" class="rs-btn rs-btn-sm">${icon('plus', 'w-3.5 h-3.5')} Task</button>
          <button type="button" onclick="openAssetModal()" class="rs-btn rs-btn-sm">${icon('upload', 'w-3.5 h-3.5')} Asset</button>
          <button type="button" onclick="openBugModal()" class="rs-btn rs-btn-sm">${icon('bug', 'w-3.5 h-3.5')} Bug</button>
          <button type="button" onclick="openIdeaModal()" class="rs-btn rs-btn-sm">${icon('bulb', 'w-3.5 h-3.5')} Idea</button>
          <button type="button" onclick="openProjectModal()" class="rs-btn rs-btn-sm">${icon('folder', 'w-3.5 h-3.5')} Project</button>
        </div>
        <span class="rs-count">${db.profiles.length} members · ${db.projects.length} projects</span>
      </div>

      <div class="rs-kpi-row">
        <div class="rs-kpi">
          <div class="rs-kpi-label">Open tasks</div>
          <div class="rs-kpi-value">${openTasks.length}</div>
        </div>
        <div class="rs-kpi">
          <div class="rs-kpi-label">Awaiting review</div>
          <div class="rs-kpi-value ${inReview.length ? 'is-accent' : ''}">${inReview.length}</div>
        </div>
        <div class="rs-kpi">
          <div class="rs-kpi-label">Overdue</div>
          <div class="rs-kpi-value ${overdue.length ? 'is-danger' : ''}">${overdue.length}</div>
        </div>
        <div class="rs-kpi">
          <div class="rs-kpi-label">Blockers</div>
          <div class="rs-kpi-value ${blockers.length ? 'is-danger' : ''}">${blockers.length}</div>
        </div>
        <div class="rs-kpi">
          <div class="rs-kpi-label">Open ideas</div>
          <div class="rs-kpi-value">${ideasOpen.length}</div>
        </div>
        <div class="rs-kpi">
          <div class="rs-kpi-label">Storage</div>
          <div class="rs-kpi-value text-[15px] leading-8">${formatBytes(db.storage.used_bytes)}</div>
        </div>
      </div>

      ${pinned
      ? `<div class="rs-panel px-3 py-2 flex items-start sm:items-center gap-2.5">
            ${icon('pin', 'w-3.5 h-3.5 shrink-0')}
            <div class="min-w-0 flex-1">
              <span class="rs-chip rs-chip-accent mr-2">${escapeHtml(pinned.category)}</span>
              <span class="text-[12.5px] font-medium text-zinc-100">${escapeHtml(pinned.title)}</span>
              <p class="text-[11.5px] text-zinc-500 truncate">${escapeHtml(pinned.body || '')}</p>
            </div>
            <button type="button" onclick="navigateTo('announcements')" class="rs-btn rs-btn-sm shrink-0">Open</button>
          </div>`
      : ''}

      <div class="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-3">
        <section class="rs-panel overflow-hidden">
          <div class="rs-panel-head">
            <span class="rs-panel-title">My assigned tasks ${myTasks.length ? `<span class="rs-count">(${myTasks.length})</span>` : ''}</span>
            <label class="flex items-center gap-1.5 text-[11px] text-zinc-400 cursor-pointer">
              <input id="my-tasks-done-toggle" type="checkbox" ${filters.myTasksShowDone ? 'checked' : ''} class="rounded border-zinc-700 bg-zinc-900" />
              Show done
            </label>
          </div>
          ${myTasks.length
      ? `<table class="rs-table">
              <thead><tr><th style="width:26px"></th><th>Task</th><th>Project</th><th>Priority</th><th>Due</th><th>Status</th></tr></thead>
              <tbody>
                ${myTasks.map((t) => {
        const proj = getProjectById(t.project_id);
        const late = t.due_date && t.due_date < today && t.status !== 'Done';
        return `<tr>
                    <td><input type="checkbox" data-quick-task-id="${t.id}" ${t.status === 'Done' ? 'checked' : ''} class="rounded border-zinc-700 bg-zinc-900" aria-label="Toggle done" /></td>
                    <td><button type="button" onclick="openTaskModal('${t.id}')" class="rs-cell-title text-left hover:text-emerald-400 ${t.status === 'Done' ? 'line-through opacity-60' : ''}">${escapeHtml(t.title)}</button></td>
                    <td class="truncate max-w-[120px]">${escapeHtml(proj?.name || 'General')}</td>
                    <td><span class="rs-prio rs-prio-${escapeHtml(t.priority || 'Medium')}"><span class="rs-prio-dot"></span>${escapeHtml(t.priority || 'Medium')}</span></td>
                    <td class="${late ? 'text-red-400' : ''}">${t.due_date ? escapeHtml(t.due_date) : '—'}</td>
                    <td><span class="rs-chip">${escapeHtml(t.status)}</span></td>
                  </tr>`;
      }).join('')}
              </tbody>
            </table>`
      : `<div class="rs-empty">${icon('check', 'w-5 h-5')}<strong>Nothing assigned</strong><span>Tasks assigned to you appear here.</span></div>`}
        </section>

        <div class="space-y-3">
          <section class="rs-panel overflow-hidden">
            <div class="rs-panel-head">
              <span class="rs-panel-title">Active projects</span>
              <button type="button" onclick="navigateTo('projects')" class="text-[11px] text-zinc-400 hover:text-zinc-100">All projects</button>
            </div>
            ${db.projects.length
      ? `<div class="rs-divide">
                ${db.projects.slice(0, 5).map((p) => {
        const pct = getProjectProgress(p);
        const pTasks = db.tasks.filter((t) => t.project_id === p.id);
        return `<div class="px-3 py-2">
                    <div class="flex items-center gap-2">
                      ${RSIcons.techIcon(String(p.engine || 'unity').toLowerCase().includes('unreal') ? 'unrealengine' : String(p.engine || '').toLowerCase().includes('godot') ? 'godotengine' : 'unity', 14, p.engine || 'Unity')}
                      <button type="button" onclick="openProjectModal('${p.id}')" class="text-[12.5px] font-medium text-zinc-100 truncate hover:text-emerald-400 text-left flex-1">${escapeHtml(p.name)}</button>
                      <span class="rs-count">${pTasks.filter((t) => t.status !== 'Done').length} open</span>
                      <span class="text-[11px] font-mono text-zinc-400">${pct}%</span>
                    </div>
                    <div class="rs-progress mt-1.5"><span style="width:${pct}%"></span></div>
                  </div>`;
      }).join('')}
              </div>`
      : `<div class="rs-empty">${icon('folder', 'w-5 h-5')}<strong>No projects yet</strong><span>Create a project to start tracking production.</span></div>`}
          </section>

          <section class="rs-panel overflow-hidden">
            <div class="rs-panel-head"><span class="rs-panel-title">Upcoming deadlines</span><span class="rs-count">next 6</span></div>
            ${dueSoon.length
      ? `<div class="rs-divide">${dueSoon.map((t) => `<div class="px-3 py-1.5 flex items-center gap-2">
                  ${icon('calendar', 'w-3.5 h-3.5')}
                  <button type="button" onclick="openTaskModal('${t.id}')" class="text-[12px] text-zinc-200 truncate flex-1 text-left hover:text-emerald-400">${escapeHtml(t.title)}</button>
                  <span class="rs-count">${escapeHtml(t.due_date)}</span>
                </div>`).join('')}</div>`
      : `<div class="rs-empty">${icon('calendar', 'w-5 h-5')}<span>No scheduled deadlines.</span></div>`}
          </section>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-3">
        <section class="rs-panel overflow-hidden">
          <div class="rs-panel-head"><span class="rs-panel-title">Studio activity</span><button type="button" onclick="fetchAllData(true)" class="rs-icon-btn" title="Refresh">${icon('refresh', 'w-3.5 h-3.5')}</button></div>
          ${db.activity_logs.length
      ? `<div class="rs-divide max-h-[300px] overflow-y-auto">${db.activity_logs.slice(0, 12).map((a) => {
        const actor = getProfileById(a.actor_id) || { display_name: a.actor_name || 'Member' };
        return `<div class="px-3 py-1.5 flex items-center gap-2 text-[11.5px]">
                    ${avatarHtml(actor, 'w-5 h-5 text-[8px]')}
                    <span class="text-zinc-300 font-medium">${escapeHtml(a.actor_name || actor.display_name)}</span>
                    <span class="text-zinc-500">${escapeHtml(a.action)}</span>
                    <span class="text-zinc-400 truncate">${escapeHtml(a.target || '')}</span>
                    <span class="ml-auto rs-count shrink-0">${formatRelativeTime(a.created_at)}</span>
                  </div>`;
      }).join('')}</div>`
      : `<div class="rs-empty">${icon('clock', 'w-5 h-5')}<span>Activity appears as the team updates work.</span></div>`}
        </section>

        <section class="rs-panel overflow-hidden">
          <div class="rs-panel-head"><span class="rs-panel-title">Team workload</span><span class="rs-count">${db.profiles.length} members</span></div>
          <div class="rs-divide">${db.profiles.map((m) => {
        const own = db.tasks.filter((t) => t.assignee_id === m.id);
        const open = own.filter((t) => t.status !== 'Done').length;
        return `<button type="button" onclick="navigateTo('team')" class="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-[#252830] text-left">
                ${avatarHtml(m, 'w-5 h-5 text-[8px]')}
                <span class="text-[12px] text-zinc-200 truncate flex-1">${escapeHtml(m.display_name)}</span>
                <span class="rs-count">${open} open</span>
                <span class="text-[10px] font-mono text-zinc-600 w-16 text-right">${escapeHtml(m.studio_title || '')}</span>
              </button>`;
      }).join('') || `<div class="rs-empty"><span>No members yet.</span></div>`}</div>
        </section>
      </div>
    </div>
  `;
}

function formatRelativeTime(value) {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (!then) return '';
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}

function bindOverviewEvents() {
  document.getElementById('my-tasks-done-toggle')?.addEventListener('change', (e) => {
    filters.myTasksShowDone = e.target.checked;
    renderCurrentView();
  });
  document.querySelectorAll('[data-quick-task-id]').forEach((cb) => {
    cb.addEventListener('change', async (e) => {
      await updateTaskStatus(e.target.dataset.quickTaskId, e.target.checked ? 'Done' : 'In Progress');
    });
  });
}

// 2. ANNOUNCEMENTS (ADMIN POSTS ONLY)
function renderAnnouncementsView() {
  const badgeColor = {
    Urgent: 'bg-red-500/15 text-red-400 border-red-500/30',
    Milestone: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    Release: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    General: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  };

  return `
    <div class="space-y-4 animate-in">
      <div class="flex flex-wrap items-center justify-between gap-3 bg-[#0f1014] border border-[#27272a] rounded-xl p-4">
        <div>
          <h3 class="text-sm font-semibold text-zinc-100">Studio Announcement Channel</h3>
          <p class="text-xs text-zinc-500 mt-0.5">Official updates posted by Admins (auto-synced to Discord if enabled).</p>
        </div>
        ${isAdmin()
      ? `<button type="button" onclick="openAnnouncementModal()" class="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">
                + Post Announcement
              </button>`
      : `<span class="text-[11px] font-mono text-zinc-500">Read-only (Admin posts only)</span>`
    }
      </div>

      ${db.announcements.length
      ? `<div class="space-y-3.5">${db.announcements
        .map((an) => {
          const author = getProfileById(an.author_id);
          return `
                  <article class="bg-[#0f1014] border ${an.pinned ? 'border-emerald-500/35' : 'border-[#27272a]'} rounded-xl p-5 space-y-2.5">
                    <div class="flex flex-wrap items-start justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="px-2 py-0.5 rounded text-[11px] font-medium border ${badgeColor[an.category] || badgeColor.General}">${escapeHtml(an.category)}</span>
                        ${an.pinned ? `<span class="px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">PINNED</span>` : ''}
                        <span class="text-xs text-zinc-500">by ${escapeHtml(author?.display_name || 'Admin')} · ${new Date(an.created_at).toLocaleString()}</span>
                      </div>
                      ${isAdmin()
              ? `<div class="flex items-center gap-1.5">
                              <button type="button" onclick="toggleAnnouncementPin('${an.id}', ${Boolean(an.pinned)})" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-[11px] text-zinc-300">${an.pinned ? 'Unpin' : 'Pin'}</button>
                              <button type="button" onclick="openAnnouncementModal('${an.id}')" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-[11px] text-zinc-300">Edit</button>
                              <button type="button" data-del-ann="${an.id}" data-del-ann-title="${escapeHtml(an.title)}" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-[11px] text-red-400">Delete</button>
                            </div>`
              : ''
            }
                    </div>
                    <h4 class="text-base font-semibold text-zinc-100">${escapeHtml(an.title)}</h4>
                    <p class="text-xs sm:text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">${escapeHtml(an.body)}</p>
                  </article>`;
        })
        .join('')}</div>`
      : `<div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-8 text-center text-xs text-zinc-500">No studio announcements yet.</div>`
    }
    </div>
  `;
}

function bindAnnouncementsEvents() {
  document.querySelectorAll('[data-del-ann]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Delete Announcement',
        message: `Remove "${btn.dataset.delAnnTitle}"?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => deleteAnnouncementById(btn.dataset.delAnn),
      });
    });
  });
}


// 3. PROJECTS
function projectEngineSlug(engine = '') {
  const e = String(engine).toLowerCase();
  if (e.includes('unreal')) return 'unrealengine';
  if (e.includes('godot')) return 'godotengine';
  if (e.includes('unity')) return 'unity';
  return 'unity';
}

function renderProjectsView() {
  const q = filters.projectSearch.toLowerCase();
  const list = db.projects.filter((p) => {
    if (filters.projectStatus !== 'All' && p.status !== filters.projectStatus) return false;
    if (q && !`${p.name} ${p.gdd_summary || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const isList = filters.projectView === 'list';

  return `
    <div class="space-y-3 animate-in">
      <div class="rs-toolbar">
        <input id="proj-search" type="search" value="${escapeHtml(filters.projectSearch)}" placeholder="Filter projects…"
          class="rs-input" style="max-width:220px" />
        <select id="proj-status-filter" class="rs-select" style="max-width:170px">
          <option value="All">All statuses</option>
          ${PROJECT_STATUSES.map((s) => `<option ${filters.projectStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <div class="flex items-center gap-0.5 ml-auto">
          <button type="button" data-proj-view="grid" class="rs-icon-btn ${!isList ? 'bg-[#252830] text-zinc-100' : ''}" title="Grid view" aria-label="Grid view">${icon('grid', 'w-3.5 h-3.5')}</button>
          <button type="button" data-proj-view="list" class="rs-icon-btn ${isList ? 'bg-[#252830] text-zinc-100' : ''}" title="List view" aria-label="List view">${icon('list', 'w-3.5 h-3.5')}</button>
        </div>
        <button type="button" onclick="openProjectModal()" class="rs-btn-primary rs-btn-sm">${icon('plus', 'w-3.5 h-3.5')} New project</button>
      </div>

      ${!list.length
      ? `<div class="rs-panel rs-empty">
            ${icon('folder', 'w-6 h-6')}
            <strong>${db.projects.length ? 'No projects match this filter' : 'No projects yet'}</strong>
            <span>${db.projects.length ? 'Clear the filters to see everything.' : 'Create your first game project to start planning production.'}</span>
          </div>`
      : isList
        ? `<div class="rs-panel overflow-hidden">
            <table class="rs-table">
              <thead><tr><th>Project</th><th>Engine</th><th>Status</th><th>Tasks</th><th>Progress</th><th>Updated</th><th></th></tr></thead>
              <tbody>${list.map((p) => {
          const pTasks = db.tasks.filter((t) => t.project_id === p.id);
          const done = pTasks.filter((t) => t.status === 'Done').length;
          const pct = getProjectProgress(p);
          return `<tr>
                  <td>
                    <button type="button" onclick="openProjectModal('${p.id}')" class="rs-cell-title hover:text-emerald-400 text-left">${escapeHtml(p.name)}</button>
                    ${p.gdd_summary ? `<div class="text-[11px] text-zinc-500 truncate max-w-[320px]">${escapeHtml(p.gdd_summary)}</div>` : ''}
                  </td>
                  <td><span class="inline-flex items-center gap-1.5">${RSIcons.techIcon(projectEngineSlug(p.engine), 13, p.engine || 'Unity')}<span class="text-[11.5px]">${escapeHtml(p.engine || 'Unity')}</span></span></td>
                  <td><span class="rs-chip">${escapeHtml(p.status)}</span></td>
                  <td class="font-mono text-[11px]">${done}/${pTasks.length}</td>
                  <td><div class="flex items-center gap-2"><div class="rs-progress w-20"><span style="width:${pct}%"></span></div><span class="rs-count">${pct}%</span></div></td>
                  <td class="text-[11px] text-zinc-500">${p.updated_at ? formatRelativeTime(p.updated_at) : '—'}</td>
                  <td class="text-right">
                    <button type="button" onclick="openProjectModal('${p.id}')" class="rs-icon-btn" title="Edit project">${icon('edit', 'w-3.5 h-3.5')}</button>
                    ${isAdmin() ? `<button type="button" data-del-proj="${p.id}" data-del-proj-name="${escapeHtml(p.name)}" class="rs-icon-btn hover:text-red-400" title="Delete project">${icon('trash', 'w-3.5 h-3.5')}</button>` : ''}
                  </td>
                </tr>`;
        }).join('')}</tbody>
            </table>
          </div>`
        : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">${list.map((p) => {
          const pTasks = db.tasks.filter((t) => t.project_id === p.id);
          const done = pTasks.filter((t) => t.status === 'Done').length;
          const pct = getProjectProgress(p);
          const ms = Array.isArray(p.milestones) ? p.milestones : [];
          const doneMs = ms.filter((m) => m.done).length;
          const members = [...new Set(pTasks.map((t) => t.assignee_id).filter(Boolean))].map(getProfileById).filter(Boolean).slice(0, 4);
          return `<article class="rs-panel p-3 flex flex-col gap-2.5">
                <div class="flex items-start gap-2">
                  <span class="mt-0.5">${RSIcons.techIcon(projectEngineSlug(p.engine), 16, p.engine || 'Unity')}</span>
                  <div class="min-w-0 flex-1">
                    <button type="button" onclick="openProjectModal('${p.id}')" class="text-[13px] font-semibold text-zinc-100 truncate hover:text-emerald-400 text-left block w-full">${escapeHtml(p.name)}</button>
                    <div class="flex flex-wrap items-center gap-1.5 mt-1">
                      <span class="rs-chip">${escapeHtml(p.status)}</span>
                      <span class="rs-chip">${escapeHtml(p.engine || 'Unity')}</span>
                      ${ms.length ? `<span class="rs-chip">${doneMs}/${ms.length} milestones</span>` : ''}
                    </div>
                  </div>
                  ${isAdmin() ? `<button type="button" data-del-proj="${p.id}" data-del-proj-name="${escapeHtml(p.name)}" class="rs-icon-btn hover:text-red-400" title="Delete project">${icon('trash', 'w-3.5 h-3.5')}</button>` : ''}
                </div>
                ${p.gdd_summary ? `<p class="text-[11.5px] text-zinc-500 leading-relaxed line-clamp-2">${escapeHtml(p.gdd_summary)}</p>` : ''}
                <div>
                  <div class="flex items-center justify-between text-[11px] mb-1"><span class="text-zinc-500">Progress</span><span class="rs-count">${pct}%</span></div>
                  <div class="rs-progress"><span style="width:${pct}%"></span></div>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-[#2b2e36]">
                  <div class="flex items-center gap-1">
                    ${members.length ? members.map((m) => avatarHtml(m, 'w-5 h-5 text-[8px]')).join('') : `<span class="text-[11px] text-zinc-600">No assignees</span>`}
                  </div>
                  <div class="flex items-center gap-2 text-[11px] text-zinc-500">
                    <span>${done}/${pTasks.length} tasks</span>
                    ${p.repo_url ? `<a href="${escapeHtml(safeUrl(p.repo_url))}" target="_blank" rel="noopener noreferrer" class="hover:text-emerald-400 inline-flex items-center gap-1">${icon('external', 'w-3 h-3')} repo</a>` : ''}
                  </div>
                </div>
              </article>`;
        }).join('')}</div>`}
    </div>
  `;
}

function bindProjectsEvents() {
  document.getElementById('proj-search')?.addEventListener('input', (e) => { filters.projectSearch = e.target.value; renderCurrentView(); });
  document.getElementById('proj-status-filter')?.addEventListener('change', (e) => { filters.projectStatus = e.target.value; renderCurrentView(); });
  document.querySelectorAll('[data-proj-view]').forEach((btn) => {
    btn.addEventListener('click', () => { filters.projectView = btn.dataset.projView; renderCurrentView(); });
  });
  document.querySelectorAll('[data-ms-proj]').forEach((cb) => {
    cb.addEventListener('change', async () => { await toggleProjectMilestone(cb.dataset.msProj, Number(cb.dataset.msIdx)); });
  });
  document.querySelectorAll('[data-del-proj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Delete Project',
        message: `Delete "${btn.dataset.delProjName}" and all linked tasks, bugs, builds and assets?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => deleteProject(btn.dataset.delProj, btn.dataset.delProjName),
      });
    });
  });
}

// 4. TASK BOARD
function renderBoardView() {
  const filtered = db.tasks.filter((t) => {
    if (filters.boardProject !== 'All' && t.project_id !== filters.boardProject) return false;
    if (filters.boardDiscipline !== 'All' && t.discipline !== filters.boardDiscipline) return false;
    if (filters.boardAssignee !== 'All' && t.assignee_id !== filters.boardAssignee) return false;
    if (filters.boardPriority !== 'All' && t.priority !== filters.boardPriority) return false;
    if (filters.boardSearch && !`${t.title} ${t.description || ''}`.toLowerCase().includes(filters.boardSearch.toLowerCase())) return false;
    return true;
  });
  const myId = currentProfile.id;

  return `
    <div class="space-y-3 animate-in">
      <div class="rs-toolbar">
        <input id="board-search" type="search" value="${escapeHtml(filters.boardSearch)}" placeholder="Search tasks…" class="rs-input" style="max-width:200px" />
        <select id="board-proj" class="rs-select" style="max-width:170px">
          <option value="All">All projects</option>
          ${db.projects.map((p) => `<option value="${p.id}" ${filters.boardProject === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
        <select id="board-disc" class="rs-select" style="max-width:150px">
          <option value="All">All disciplines</option>
          ${TASK_DISCIPLINES.map((d) => `<option ${filters.boardDiscipline === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
        <select id="board-user" class="rs-select" style="max-width:160px">
          <option value="All">All assignees</option>
          ${db.profiles.map((m) => `<option value="${m.id}" ${filters.boardAssignee === m.id ? 'selected' : ''}>${escapeHtml(m.display_name)}</option>`).join('')}
        </select>
        <select id="board-prio" class="rs-select" style="max-width:130px">
          <option value="All">Any priority</option>
          ${TASK_PRIORITIES.map((p) => `<option ${filters.boardPriority === p ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
        <button type="button" id="board-my-tasks" class="rs-btn rs-btn-sm ${filters.boardAssignee === myId ? 'bg-[#252830]' : ''}" aria-pressed="${filters.boardAssignee === myId}">
          ${icon('user', 'w-3.5 h-3.5')} My tasks
        </button>
        <button type="button" onclick="openTaskModal()" class="rs-btn-primary rs-btn-sm ml-auto">${icon('plus', 'w-3.5 h-3.5')} New task</button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5 items-start">
        ${TASK_STATUSES.map((col) => {
    const colTasks = filtered.filter((t) => t.status === col);
    return `
            <section data-drop-col="${col}" class="rs-panel min-h-[260px] flex flex-col">
              <header class="rs-panel-head py-2">
                <span class="rs-panel-title flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full ${col === 'Done' ? 'bg-[#22c55e]' : col === 'In Review' ? 'bg-[#eab308]' : col === 'In Progress' ? 'bg-[#f97316]' : 'bg-[#777e8b]'}"></span>
                  ${col}
                </span>
                <span class="rs-count">${colTasks.length}</span>
              </header>
              <div class="p-1.5 space-y-1.5 flex-1">
                ${colTasks.map((t) => {
      const proj = getProjectById(t.project_id);
      const assignee = getProfileById(t.assignee_id);
      const commentCount = db.comments.filter((c) => c.entity_type === 'task' && c.entity_id === t.id).length;
      const late = t.due_date && t.due_date < new Date().toISOString().slice(0, 10) && t.status !== 'Done';
      return `<div draggable="true" data-task-id="${t.id}" tabindex="0"
                      class="group rounded-md border border-[#2b2e36] bg-[#15161a] hover:border-[#3a3e48] p-2 cursor-pointer transition">
                      <div class="flex items-center gap-1.5 mb-1">
                        <span class="rs-prio rs-prio-${escapeHtml(t.priority || 'Medium')} text-[10px]"><span class="rs-prio-dot"></span>${escapeHtml(t.priority || 'Medium')}</span>
                        <span class="rs-count ml-auto">${escapeHtml(t.discipline || 'Code')}</span>
                      </div>
                      <div class="text-[12px] font-medium text-zinc-100 leading-snug line-clamp-2">${escapeHtml(t.title)}</div>
                      <div class="flex items-center gap-1.5 mt-1.5 text-[10.5px] text-zinc-500">
                        <span class="truncate flex-1">${escapeHtml(proj?.name || 'General')}</span>
                        ${commentCount ? `<span class="inline-flex items-center gap-0.5">${icon('comment', 'w-3 h-3')}${commentCount}</span>` : ''}
                        ${late ? `<span class="text-red-400">${escapeHtml(t.due_date)}</span>` : ''}
                        ${assignee ? avatarHtml(assignee, 'w-4 h-4 text-[7px]') : `<span class="w-4 h-4 rounded-full border border-dashed border-[#3a3e48]"></span>`}
                      </div>
                    </div>`;
    }).join('') || `<div class="px-2 py-6 text-center text-[11px] text-zinc-600">No tasks</div>`}
              </div>
            </section>`;
  }).join('')}
      </div>
      <p class="text-[10.5px] text-zinc-600">Drag a card between columns to change its status. Click a card to edit it.</p>
    </div>
  `;
}

function bindBoardEvents() {
  document.getElementById('board-search')?.addEventListener('input', (e) => { filters.boardSearch = e.target.value; renderCurrentView(); });
  document.getElementById('board-proj')?.addEventListener('change', (e) => { filters.boardProject = e.target.value; renderCurrentView(); });
  document.getElementById('board-disc')?.addEventListener('change', (e) => { filters.boardDiscipline = e.target.value; renderCurrentView(); });
  document.getElementById('board-user')?.addEventListener('change', (e) => { filters.boardAssignee = e.target.value; renderCurrentView(); });
  document.getElementById('board-prio')?.addEventListener('change', (e) => { filters.boardPriority = e.target.value; renderCurrentView(); });
  document.getElementById('board-my-tasks')?.addEventListener('click', () => {
    filters.boardAssignee = filters.boardAssignee === currentProfile.id ? 'All' : currentProfile.id;
    renderCurrentView();
  });

  document.querySelectorAll('[data-task-id]').forEach((card) => {
    card.addEventListener('dragstart', () => { draggedTaskId = card.dataset.taskId; card.classList.add('kanban-card-dragging'); });
    card.addEventListener('dragend', () => {
      draggedTaskId = null;
      card.classList.remove('kanban-card-dragging');
      document.querySelectorAll('[data-drop-col]').forEach((c) => c.classList.remove('kanban-drop-active'));
    });
    card.addEventListener('click', () => openTaskModal(card.dataset.taskId));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openTaskModal(card.dataset.taskId); });
  });

  document.querySelectorAll('[data-drop-col]').forEach((colEl) => {
    colEl.addEventListener('dragover', (e) => { e.preventDefault(); colEl.classList.add('kanban-drop-active'); });
    colEl.addEventListener('dragleave', () => colEl.classList.remove('kanban-drop-active'));
    colEl.addEventListener('drop', async (e) => {
      e.preventDefault();
      colEl.classList.remove('kanban-drop-active');
      if (draggedTaskId) await updateTaskStatus(draggedTaskId, colEl.dataset.dropCol);
    });
  });
}

// 5. BUG TRACKER
const BUG_SEVERITY_CHIP = { Blocker: 'rs-chip-danger', High: 'rs-chip-warning', Medium: 'rs-chip-info', Low: '' };

function renderBugsView() {
  const list = db.bugs.filter((b) => {
    if (filters.bugProject !== 'All' && b.project_id !== filters.bugProject) return false;
    if (filters.bugSeverity !== 'All' && b.severity !== filters.bugSeverity) return false;
    if (filters.bugStatus !== 'All' && b.status !== filters.bugStatus) return false;
    if (filters.bugSearch && !`${b.title} ${b.description || ''}`.toLowerCase().includes(filters.bugSearch.toLowerCase())) return false;
    return true;
  });
  const openCount = db.bugs.filter((b) => b.status === 'Open' || b.status === 'In Progress').length;

  return `
    <div class="space-y-3 animate-in">
      <div class="rs-toolbar">
        <input id="bug-search" type="search" value="${escapeHtml(filters.bugSearch)}" placeholder="Search bugs…" class="rs-input" style="max-width:200px" />
        <select id="bug-proj" class="rs-select" style="max-width:170px">
          <option value="All">All projects</option>
          ${db.projects.map((p) => `<option value="${p.id}" ${filters.bugProject === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
        <select id="bug-sev" class="rs-select" style="max-width:140px">
          <option value="All">Any severity</option>
          ${BUG_SEVERITIES.map((s) => `<option ${filters.bugSeverity === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <select id="bug-status" class="rs-select" style="max-width:140px">
          <option value="All">Any status</option>
          ${BUG_STATUSES.map((st) => `<option ${filters.bugStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
        <span class="rs-count ml-auto hidden sm:inline">${openCount} open · ${db.bugs.length} total</span>
        <button type="button" onclick="openBugModal()" class="rs-btn-primary rs-btn-sm">${icon('bug', 'w-3.5 h-3.5')} Log bug</button>
      </div>

      <div class="rs-panel overflow-x-auto">
        <table class="rs-table">
          <thead>
            <tr><th>ID</th><th>Bug</th><th>Project</th><th>Severity</th><th>Build</th><th>Assignee</th><th>Reported</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${list.length
      ? list.map((b) => {
        const proj = getProjectById(b.project_id);
        const assignee = getProfileById(b.assignee_id);
        const cCount = db.comments.filter((c) => c.entity_type === 'bug' && c.entity_id === b.id).length;
        return `<tr>
                  <td class="font-mono text-[10.5px] text-zinc-500">${escapeHtml(String(b.id).slice(0, 6))}</td>
                  <td>
                    <button type="button" onclick="openBugModal('${b.id}')" class="rs-cell-title text-left hover:text-emerald-400">${escapeHtml(b.title)}</button>
                    <div class="flex items-center gap-1.5 mt-0.5">
                      ${b.media_path ? `<span class="rs-chip">${icon('image', 'w-3 h-3')} media</span>` : ''}
                      ${cCount ? `<span class="rs-count">${cCount} comments</span>` : ''}
                    </div>
                  </td>
                  <td class="truncate max-w-[140px]">${escapeHtml(proj?.name || 'General')}</td>
                  <td><span class="rs-chip ${BUG_SEVERITY_CHIP[b.severity] || ''}">${escapeHtml(b.severity)}</span></td>
                  <td class="font-mono text-[11px]">${escapeHtml(b.build_version || '—')}</td>
                  <td>${assignee ? `<span class="inline-flex items-center gap-1.5">${avatarHtml(assignee, 'w-5 h-5 text-[8px]')}<span class="text-[11.5px]">${escapeHtml(assignee.display_name)}</span></span>` : '<span class="text-zinc-600">Unassigned</span>'}</td>
                  <td class="text-[11px] text-zinc-500">${b.created_at ? formatRelativeTime(b.created_at) : '—'}</td>
                  <td>
                    <select data-bug-status-id="${b.id}" class="rs-select text-[11px]" style="min-width:110px">
                      ${BUG_STATUSES.map((st) => `<option ${b.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                </tr>`;
      }).join('')
      : `<tr><td colspan="8">
                <div class="rs-empty">
                  ${icon('bug', 'w-6 h-6')}
                  <strong>No bugs logged</strong>
                  <span>Bugs reported during playtests land here with severity, build and media.</span>
                  <button type="button" onclick="openBugModal()" class="rs-btn rs-btn-sm mt-1">${icon('plus', 'w-3.5 h-3.5')} Log the first bug</button>
                </div>
              </td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function bindBugsEvents() {
  document.getElementById('bug-search')?.addEventListener('input', (e) => { filters.bugSearch = e.target.value; renderCurrentView(); });
  document.getElementById('bug-proj')?.addEventListener('change', (e) => { filters.bugProject = e.target.value; renderCurrentView(); });
  document.getElementById('bug-sev')?.addEventListener('change', (e) => { filters.bugSeverity = e.target.value; renderCurrentView(); });
  document.getElementById('bug-status')?.addEventListener('change', (e) => { filters.bugStatus = e.target.value; renderCurrentView(); });
  document.querySelectorAll('[data-bug-status-id]').forEach((sel) => {
    sel.addEventListener('change', async (e) => { await updateBugStatus(e.target.dataset.bugStatusId, e.target.value); });
  });
}

// 6. BUILDS & DOCS
function renderBuildsDocsView() {
  const isBuilds = filters.buildsTab === 'builds';
  return `
    <div class="space-y-5 animate-in">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <button type="button" onclick="filters.buildsTab='builds';renderCurrentView()"
            class="px-3.5 py-1.5 rounded-lg text-xs font-medium border ${isBuilds ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-[#0f1014] border-[#27272a] text-zinc-400'}">
            Playable Builds (${db.builds.length})
          </button>
          <button type="button" onclick="filters.buildsTab='docs';renderCurrentView()"
            class="px-3.5 py-1.5 rounded-lg text-xs font-medium border ${!isBuilds ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-[#0f1014] border-[#27272a] text-zinc-400'}">
            Docs &amp; Links (${db.docs.length})
          </button>
        </div>
        <button type="button" onclick="${isBuilds ? 'openBuildModal()' : 'openDocModal()'}"
          class="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">
          ${isBuilds ? '+ Log Build' : '+ Add Doc'}
        </button>
      </div>

      ${isBuilds
      ? db.builds.length
        ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${db.builds
          .map((b) => {
            const proj = getProjectById(b.project_id);
            return `
                    <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-4 space-y-2.5">
                      <div class="flex items-center justify-between gap-2">
                        <div>
                          <span class="text-sm font-mono font-semibold text-emerald-400">${escapeHtml(b.version)}</span>
                          <span class="text-xs text-zinc-400 ml-2">${escapeHtml(proj?.name || 'General')} · ${escapeHtml(b.platform)}</span>
                        </div>
                        <div class="flex items-center gap-1.5">
                          <button type="button" onclick="copyBuildUrl('${b.id}')" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-[11px] text-zinc-300">Copy Link</button>
                          <button type="button" onclick="deleteBuildById('${b.id}')" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-[11px] text-red-400">Delete</button>
                        </div>
                      </div>
                      ${b.changelog ? `<p class="text-xs text-zinc-400 leading-relaxed">${escapeHtml(b.changelog)}</p>` : ''}
                      <a href="${escapeHtml(safeUrl(b.download_url))}" target="_blank" rel="noopener noreferrer" class="inline-block text-xs text-emerald-400 hover:underline">Download Build ↗</a>
                    </div>`;
          })
          .join('')}</div>`
        : `<div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-8 text-center text-xs text-zinc-500">No builds logged yet.</div>`
      : db.docs.length
        ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${db.docs
          .map((d) => {
            const proj = getProjectById(d.project_id);
            return `
                  <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-4 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-mono text-emerald-400">${escapeHtml(d.category)} · ${escapeHtml(proj?.name || 'Studio')}</span>
                      <button type="button" onclick="deleteDocById('${d.id}')" class="text-[11px] text-red-400 hover:underline">Delete</button>
                    </div>
                    <div class="text-sm font-semibold text-zinc-100">${escapeHtml(d.title)}</div>
                    ${d.notes ? `<p class="text-xs text-zinc-400">${escapeHtml(d.notes)}</p>` : ''}
                    <a href="${escapeHtml(safeUrl(d.url))}" target="_blank" rel="noopener noreferrer" class="inline-block text-xs text-emerald-400 hover:underline">Open Resource ↗</a>
                  </div>`;
          })
          .join('')}</div>`
        : `<div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-8 text-center text-xs text-zinc-500">No docs or links added yet.</div>`
    }
    </div>
  `;
}

// Helper: extract dropped files synchronously before any await (Edge/Chrome requirement)
function extractDroppedFiles(dataTransfer) {
  const files = [];
  let skippedFolders = 0;

  if (dataTransfer?.items && dataTransfer.items.length) {
    for (const item of Array.from(dataTransfer.items)) {
      if (item.kind !== 'file') continue;
      const entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;
      if (entry && entry.isDirectory) {
        skippedFolders++;
        continue;
      }
      const f = item.getAsFile();
      if (f) files.push(f);
    }
  } else if (dataTransfer?.files) {
    files.push(...Array.from(dataTransfer.files));
  }

  return { files, skippedFolders };
}

// 7. ASSETS PIPELINE (NESTED FOLDERS + MULTI-FILE DRAG & DROP + INLINE PREVIEWER)
function renderAssetsView() {
  const used = Number(db.storage?.used_bytes) || 0;
  const max = Number(db.storage?.max_bytes) || MAX_STORAGE_BYTES;
  const pct = Math.min(100, Math.round((used / max) * 1000) / 10);
  const barColor = pct >= 90 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-400' : 'bg-emerald-500';

  const isSearching = Boolean(filters.assetSearch.trim() || filters.assetType !== 'All' || filters.assetStatus !== 'All');
  const breadcrumbs = getFolderBreadcrumbChain(filters.currentFolderId);
  const currentFolder = filters.currentFolderId ? getFolderById(filters.currentFolderId) : null;
  const targetLabel = currentFolder
    ? getFolderPathLabel(currentFolder.id)
    : filters.assetProject !== 'All'
      ? `${getProjectById(filters.assetProject)?.name || 'Project'} / Root`
      : 'Studio Root';

  const visibleFolders = isSearching
    ? []
    : db.asset_folders.filter((f) => {
      if (filters.currentFolderId) return f.parent_id === filters.currentFolderId;
      if (f.parent_id !== null) return false;
      if (filters.assetProject !== 'All' && f.project_id !== filters.assetProject) return false;
      return true;
    });

  const visibleAssets = db.assets.filter((a) => {
    if (filters.assetProject !== 'All' && a.project_id !== filters.assetProject) return false;
    if (filters.assetType !== 'All' && a.asset_type !== filters.assetType) return false;
    if (filters.assetStatus !== 'All' && a.status !== filters.assetStatus) return false;
    if (filters.assetSearch && !a.name.toLowerCase().includes(filters.assetSearch.toLowerCase())) return false;
    if (!isSearching) {
      return (a.folder_id || null) === (filters.currentFolderId || null);
    }
    return true;
  });

  return `
    <div class="space-y-4 animate-in">
      <!-- Storage Meter & Actions -->
      <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1 flex-1">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-zinc-100">Supabase Studio Storage (${db.storage.file_count} files)</span>
            <span class="font-mono text-emerald-400">${formatBytes(used)} / ${formatBytes(max)} (${pct}%)</span>
          </div>
          <div class="w-full h-2 rounded-full bg-zinc-900 overflow-hidden"><div class="h-full ${barColor} rounded-full transition-all" style="width:${pct}%"></div></div>
          <p class="text-[11px] text-zinc-500">Preview .glb/.gltf 3D models, images, audio, PDFs &amp; scripts inline. Max upload: 50 MB per file.</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" onclick="openFolderModal(${filters.currentFolderId ? `'${filters.currentFolderId}'` : 'null'})"
            class="px-3 py-2 rounded-lg bg-[#14151a] hover:bg-zinc-800 border border-[#27272a] text-zinc-200 font-medium text-xs">
            + New Folder
          </button>
          <button type="button" onclick="openAssetModal()"
            class="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">
            + Add Single / Link
          </button>
        </div>
      </div>

      <!-- Filters & Breadcrumbs -->
      <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-3 space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <input id="asset-search" type="text" value="${escapeHtml(filters.assetSearch)}" placeholder="Search all assets..."
            class="bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none" />
          <select id="asset-proj" class="bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200">
            <option value="All">All Projects</option>
            ${db.projects.map((p) => `<option value="${p.id}" ${filters.assetProject === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
          <select id="asset-type" class="bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200">
            <option value="All">All Types</option>
            ${ASSET_TYPES.map((t) => `<option ${filters.assetType === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
          <select id="asset-status" class="bg-[#09090b] border border-[#27272a] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200">
            <option value="All">All Stages</option>
            ${ASSET_STATUSES.map((s) => `<option ${filters.assetStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-1.5 text-xs pt-2 border-t border-[#27272a]">
          ${currentFolder
      ? `<button type="button" onclick="enterFolder(${currentFolder.parent_id ? `'${currentFolder.parent_id}'` : 'null'})" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-zinc-300 hover:text-white mr-1">↑ Up</button>`
      : ''
    }
          <button type="button" onclick="enterFolder(null)" class="px-2 py-0.5 rounded hover:bg-[#14151a] ${!filters.currentFolderId ? 'text-emerald-400 font-semibold' : 'text-zinc-400'}">
            Root
          </button>
          ${breadcrumbs
      .map(
        (f, idx) => `
              <span class="text-zinc-600">/</span>
              <button type="button" onclick="enterFolder('${f.id}')" class="px-2 py-0.5 rounded hover:bg-[#14151a] ${idx === breadcrumbs.length - 1 ? 'text-emerald-400 font-semibold' : 'text-zinc-300'}">
                ${escapeHtml(f.name)}
              </button>`
      )
      .join('')}
          ${isSearching ? `<span class="ml-auto text-[11px] font-mono text-amber-400">Showing filtered matches across all folders</span>` : ''}
        </div>
      </div>

      <!-- Multi-File Drag & Drop Upload Zone -->
      <div id="asset-dropzone"
        class="bg-[#0f1014] border-2 border-dashed border-[#27272a] hover:border-emerald-500/45 rounded-xl p-5 text-center transition cursor-pointer">
        <input id="asset-multi-input" type="file" multiple class="hidden" />
        <div class="flex flex-col items-center justify-center gap-1.5 pointer-events-none">
          <div class="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
            <i data-lucide="upload-cloud" class="w-4 h-4"></i>
          </div>
          <div class="text-xs sm:text-sm font-medium text-zinc-200">
            Drag &amp; drop multiple files here, or <span class="text-emerald-400 underline">browse files</span>
          </div>
          <div class="text-[11px] font-mono text-zinc-500">
            Uploading to: <span class="text-zinc-300">${escapeHtml(targetLabel)}</span> · Max 50 MB each · Auto-detects 3D, Audio, Texture &amp; Script types
          </div>
        </div>
        <div id="asset-upload-progress-slot">${renderUploadProgressBanner()}</div>
      </div>

      <!-- Nested Folders Grid (Each Folder Accepts Direct File Drops) -->
      ${visibleFolders.length
      ? `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">${visibleFolders
        .map((fl) => {
          const proj = getProjectById(fl.project_id);
          const childFolderCount = db.asset_folders.filter((x) => x.parent_id === fl.id).length;
          const fileCount = db.assets.filter((x) => x.folder_id === fl.id).length;
          return `
                  <div data-drop-folder-id="${fl.id}"
                    class="group bg-[#0f1014] hover:bg-[#14151a] border border-[#27272a] hover:border-emerald-500/40 rounded-xl p-3.5 transition flex flex-col justify-between gap-2.5">
                    <button type="button" onclick="enterFolder('${fl.id}')" class="text-left flex items-start gap-2.5 w-full">
                      <i data-lucide="folder" class="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"></i>
                      <div class="min-w-0">
                        <div class="text-sm font-medium text-zinc-100 truncate group-hover:text-emerald-300">${escapeHtml(fl.name)}</div>
                        <div class="text-[11px] font-mono text-zinc-500 truncate">${escapeHtml(proj?.name || 'General')} · ${childFolderCount}d / ${fileCount}f</div>
                      </div>
                    </button>
                    <div class="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-[#27272a]/70">
                      <span class="text-[10px] font-mono text-zinc-600">Drop files here</span>
                      <div class="flex items-center gap-2">
                        <button type="button" onclick="openFolderModal(null, '${fl.id}')" class="text-zinc-400 hover:text-zinc-200">Rename</button>
                        <button type="button" data-del-folder="${fl.id}" data-del-folder-name="${escapeHtml(fl.name)}" class="text-red-400 hover:underline">Delete</button>
                      </div>
                    </div>
                  </div>`;
        })
        .join('')}</div>`
      : ''
    }

      <!-- Asset Cards Grid -->
      ${visibleAssets.length
      ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${visibleAssets
        .map((a) => {
          const proj = getProjectById(a.project_id);
          const uploader = getProfileById(a.uploader_id);
          const previewable = a.file_path && canPreviewFile(a.file_name || a.name);
          return `
                  <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <div class="text-xs font-mono text-emerald-400 flex items-center gap-1.5">${RSIcons.fileIcon(a.file_name || a.name, 'w-3.5 h-3.5')}<span>${escapeHtml(a.asset_type)}</span><span class="text-zinc-600">·</span><span class="text-zinc-500 truncate">${escapeHtml(proj?.name || 'General')}</span></div>
                          <div class="text-sm font-semibold text-zinc-100 truncate mt-0.5">${escapeHtml(a.name)}</div>
                          ${isSearching && a.folder_id ? `<div class="text-[10px] font-mono text-zinc-500 truncate mt-0.5">📁 ${escapeHtml(getFolderPathLabel(a.folder_id))}</div>` : ''}
                        </div>
                        <select data-asset-status-id="${a.id}" class="bg-[#09090b] border border-[#27272a] rounded px-2 py-1 text-[11px] text-zinc-200">
                          ${ASSET_STATUSES.map((st) => `<option ${a.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                      </div>
                      ${a.notes ? `<p class="text-xs text-zinc-400 mt-2 leading-relaxed">${escapeHtml(a.notes)}</p>` : ''}
                    </div>
                    <div class="pt-3 border-t border-[#27272a] flex items-center justify-between gap-2 text-[11px]">
                      <span class="font-mono text-zinc-500 truncate">${a.file_path ? formatBytes(a.file_size) : a.external_url ? 'External Link' : 'Metadata'} · ${escapeHtml(uploader?.display_name || '')}</span>
                      <div class="flex items-center gap-1.5 shrink-0">
                        ${a.file_path
              ? `<button type="button" onclick="openAssetViewer('${a.id}')" class="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 font-medium">${previewable ? 'Preview' : 'Inspect'}</button>`
              : a.external_url
                ? `<button type="button" onclick="downloadAssetById('${a.id}')" class="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25">Open ↗</button>`
                : ''
            }
                        <button type="button" onclick="openAssetModal('${a.id}')" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-zinc-300">Edit</button>
                        <button type="button" data-del-asset="${a.id}" data-del-asset-name="${escapeHtml(a.name)}" class="px-2 py-1 rounded bg-[#14151a] border border-[#27272a] text-red-400">Delete</button>
                      </div>
                    </div>
                  </div>`;
        })
        .join('')}</div>`
      : !visibleFolders.length
        ? `<div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-8 text-center text-xs text-zinc-500">This folder is empty. Drop files above or create a subfolder.</div>`
        : ''
    }
    </div>
  `;
}

function bindAssetsEvents() {
  document.getElementById('asset-search')?.addEventListener('input', (e) => { filters.assetSearch = e.target.value; renderCurrentView(); });
  document.getElementById('asset-proj')?.addEventListener('change', (e) => {
    filters.assetProject = e.target.value;
    filters.currentFolderId = null;
    renderCurrentView();
  });
  document.getElementById('asset-type')?.addEventListener('change', (e) => { filters.assetType = e.target.value; renderCurrentView(); });
  document.getElementById('asset-status')?.addEventListener('change', (e) => { filters.assetStatus = e.target.value; renderCurrentView(); });

  // Main multi-file dropzone + click-to-select
  const dropzone = document.getElementById('asset-dropzone');
  const multiInput = document.getElementById('asset-multi-input');

  if (dropzone && multiInput) {
    dropzone.addEventListener('click', (e) => {
      if (e.target.closest('#asset-upload-progress')) return;
      multiInput.click();
    });

    multiInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (files.length) await uploadMultipleAssets(files);
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      dropzone.classList.add('asset-drop-active');
    });

    dropzone.addEventListener('dragleave', (e) => {
      if (!dropzone.contains(e.relatedTarget)) {
        dropzone.classList.remove('asset-drop-active');
      }
    });

    dropzone.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('asset-drop-active');
      const { files, skippedFolders } = extractDroppedFiles(e.dataTransfer);
      if (skippedFolders > 0) {
        showToast('Skipped OS folder drop — create folders here and drop files inside.', 'info');
      }
      if (files.length) await uploadMultipleAssets(files);
    });
  }

  // Direct file drop onto individual subfolder cards
  document.querySelectorAll('[data-drop-folder-id]').forEach((card) => {
    card.addEventListener('dragover', (e) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'copy';
      card.classList.add('folder-drop-active');
    });

    card.addEventListener('dragleave', (e) => {
      if (!card.contains(e.relatedTarget)) {
        card.classList.remove('folder-drop-active');
      }
    });

    card.addEventListener('drop', async (e) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      e.stopPropagation();
      card.classList.remove('folder-drop-active');
      const targetFolderId = card.dataset.dropFolderId;
      const { files, skippedFolders } = extractDroppedFiles(e.dataTransfer);
      if (skippedFolders > 0) {
        showToast('Skipped OS folder drop — drop files directly instead.', 'info');
      }
      if (files.length) await uploadMultipleAssets(files, targetFolderId);
    });
  });

  document.querySelectorAll('[data-asset-status-id]').forEach((sel) => {
    sel.addEventListener('change', async (e) => { await updateAssetStatus(e.target.dataset.assetStatusId, e.target.value); });
  });
  document.querySelectorAll('[data-del-folder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Delete Folder',
        message: `Delete folder "${btn.dataset.delFolderName}" and any empty subfolders? Uploaded assets inside will stay safe at Root.`,
        confirmLabel: 'Delete Folder',
        danger: true,
        onConfirm: () => deleteAssetFolder(btn.dataset.delFolder),
      });
    });
  });
  document.querySelectorAll('[data-del-asset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmModal({
        title: 'Delete Asset',
        message: `Delete "${btn.dataset.delAssetName}" and remove its file from storage?`,
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => deleteAssetById(btn.dataset.delAsset),
      });
    });
  });
}

// 8. TEAM & ACCESS (ROSTER + WHITELIST + DISCORD CHANNELS)
function renderTeamView() {
  return `
    <div class="space-y-5 animate-in">
      <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-5">
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="text-sm font-semibold text-zinc-100">Reptile Studio Roster (${db.profiles.length})</h3>
            <p class="text-xs text-zinc-500 mt-0.5">Active members with portal access.</p>
          </div>
          <button type="button" onclick="openEditProfileModal(currentProfile.id)" class="px-3 py-1.5 rounded-lg bg-[#14151a] border border-[#27272a] text-xs text-zinc-200 hover:bg-zinc-800">
            Edit My Profile
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          ${db.profiles
      .map(
        (m) => `
              <div class="p-4 rounded-xl bg-[#09090b] border border-[#27272a] flex flex-col justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  ${avatarHtml(m, 'w-9 h-9 text-xs')}
                  <div class="min-w-0">
                    <div class="text-sm font-medium text-zinc-100 truncate">
                      ${escapeHtml(m.display_name)}
                      <span class="ml-1 text-[10px] font-mono ${m.access_role === 'Admin' ? 'text-emerald-400' : 'text-zinc-500'}">${escapeHtml(m.access_role)}</span>
                    </div>
                    <div class="text-xs text-zinc-500 truncate">${escapeHtml(m.studio_title)} · @${escapeHtml(m.username)}</div>
                  </div>
                </div>
                <div class="pt-2.5 border-t border-[#27272a] flex items-center justify-between gap-2">
                  <button type="button" onclick="openEditProfileModal('${m.id}')" class="text-xs text-zinc-400 hover:text-emerald-400">Edit</button>
                  ${isAdmin() && m.id !== currentProfile.id
            ? `<button type="button"
                          data-role-member-id="${m.id}"
                          data-role-member-name="${escapeHtml(m.display_name)}"
                          data-role-next="${m.access_role === 'Admin' ? 'Member' : 'Admin'}"
                          class="px-2.5 py-1 rounded-md text-[11px] font-medium border transition ${m.access_role === 'Admin'
              ? 'bg-[#14151a] border-[#27272a] text-zinc-400 hover:text-red-400'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
            }">
                          ${m.access_role === 'Admin' ? 'Remove Admin' : 'Make Admin'}
                        </button>`
            : m.id === currentProfile.id
              ? `<span class="text-[10px] font-mono text-zinc-600">You</span>`
              : ''
          }
                </div>
              </div>`
      )
      .join('')}
        </div>
      </div>

      ${isAdmin()
      ? `
          <!-- Discord Multi-Channel Webhook Manager -->
          <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-5 space-y-4">
            <div>
              <h3 class="text-sm font-semibold text-zinc-100">Discord Channel Notifications (Admin Only)</h3>
              <p class="text-xs text-zinc-500 mt-0.5">
                Paste a separate Discord Webhook URL for each channel. URLs stay encrypted in Supabase and fire automatically on updates.
              </p>
            </div>
            <div class="space-y-3">
              ${db.discord_webhooks
        .map(
          (wh) => `
                  <form data-wh-form="${escapeHtml(wh.channel_key)}" class="p-3.5 rounded-lg bg-[#09090b] border border-[#27272a] space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <div class="text-xs font-semibold text-zinc-200">${escapeHtml(wh.label)} <span class="font-mono text-[10px] text-zinc-500">(${escapeHtml(wh.channel_key)})</span></div>
                      <label class="flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                        <input type="checkbox" name="enabled" ${wh.enabled ? 'checked' : ''} class="rounded border-zinc-700 bg-zinc-900" />
                        Enabled
                      </label>
                    </div>
                    <div class="flex flex-col sm:flex-row gap-2">
                      <input type="password" name="webhook_url" value="" autocomplete="off"
                        placeholder="${wh.webhook_url ? `Saved · ${escapeHtml(String(wh.webhook_url).slice(-6))} — paste a new URL to replace` : 'https://discord.com/api/webhooks/…'}"
                        class="flex-1 bg-[#0f1014] border border-[#27272a] rounded-lg px-3 py-1.5 text-xs font-mono text-zinc-100 outline-none" />
                      <div class="flex gap-2 shrink-0">
                        <button type="submit" class="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">Save</button>
                        <button type="button" onclick="runTestDiscordWebhook('${escapeHtml(wh.channel_key)}')" class="px-3 py-1.5 rounded-lg bg-[#14151a] hover:bg-zinc-800 border border-[#27272a] text-xs text-zinc-300">Test</button>
                      </div>
                    </div>
                  </form>`
        )
        .join('')}
            </div>
          </div>

          <!-- Allowed Emails Whitelist -->
          <div class="bg-[#0f1014] border border-[#27272a] rounded-xl p-5 space-y-4">
            <div>
              <h3 class="text-sm font-semibold text-zinc-100">Allowed Emails Whitelist (Admin Only)</h3>
              <p class="text-xs text-zinc-500 mt-0.5">Only Google/Discord emails listed here can sign in for the first time.</p>
            </div>
            <form id="whitelist-add-form" class="flex gap-2">
              <input id="whitelist-email-input" type="email" required placeholder="teammate@gmail.com"
                class="flex-1 bg-[#09090b] border border-[#27272a] rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none" />
              <button type="submit" class="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs">Add Email</button>
            </form>
            <div class="divide-y divide-[#27272a] border border-[#27272a] rounded-lg overflow-hidden">
              ${db.allowed_emails
        .map(
          (row) => `
                  <div class="px-3.5 py-2.5 bg-[#09090b] flex items-center justify-between text-xs">
                    <span class="font-mono text-zinc-200">${escapeHtml(row.email)}</span>
                    <button type="button" data-remove-wl="${escapeHtml(row.email)}" class="text-red-400 hover:underline text-[11px]">Remove</button>
                  </div>`
        )
        .join('')}
            </div>
          </div>`
      : ''
    }
    </div>
  `;
}

function bindTeamEvents() {
  document.querySelectorAll('[data-role-member-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const memberId = btn.dataset.roleMemberId;
      const memberName = btn.dataset.roleMemberName;
      const nextRole = btn.dataset.roleNext;
      const promoting = nextRole === 'Admin';
      openConfirmModal({
        title: promoting ? 'Grant Admin Access' : 'Remove Admin Access',
        message: promoting
          ? `Make ${memberName} an Admin? They will get access to announcements, Discord webhooks, email whitelist, and member roles.`
          : `Change ${memberName} back to Member?`,
        confirmLabel: promoting ? 'Make Admin' : 'Change to Member',
        danger: !promoting,
        onConfirm: () => setMemberAccessRole(memberId, nextRole),
      });
    });
  });
  document.querySelectorAll('[data-wh-form]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const typed = form.webhook_url.value.trim();
      const existing = db.discord_webhooks.find((w) => w.channel_key === form.dataset.whForm);
      if (!typed && !existing?.webhook_url) {
        return showToast('Paste a Discord webhook URL first.', 'error');
      }
      // Only send a URL when one was explicitly typed or cleared.
      await saveDiscordWebhook(form.dataset.whForm, typed || existing.webhook_url, form.enabled.checked);
      form.webhook_url.value = '';
    });
  });

  document.getElementById('whitelist-add-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('whitelist-email-input');
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    await addWhitelistEmail(val);
  });

  document.querySelectorAll('[data-remove-wl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const email = btn.dataset.removeWl;
      openConfirmModal({
        title: 'Remove Whitelisted Email',
        message: `Remove ${email} from allowed_emails?`,
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => removeWhitelistEmail(email),
      });
    });
  });
}
// 9. IDEA VAULT
const IDEA_STATUS_CHIP = {
  New: '',
  'Under Discussion': 'rs-chip-info',
  'Under Review': 'rs-chip-warning',
  Approved: 'rs-chip-success',
  Planned: 'rs-chip-accent',
  'In Development': 'rs-chip-accent',
  Implemented: 'rs-chip-success',
  Rejected: 'rs-chip-danger',
  Archived: '',
};

function ideaVoteCount(ideaId) {
  return db.idea_votes.filter((v) => v.idea_id === ideaId).length;
}

function ideaCommentCount(ideaId) {
  return db.idea_comments.filter((c) => c.idea_id === ideaId).length;
}

function filteredIdeas() {
  const q = filters.ideaSearch.trim().toLowerCase();
  let list = db.ideas.filter((i) => {
    if (filters.ideaProject !== 'All' && i.project_id !== filters.ideaProject) return false;
    if (filters.ideaCategory !== 'All' && i.category !== filters.ideaCategory) return false;
    if (filters.ideaStatus === 'Archived') { if (i.status !== 'Archived') return false; }
    else if (filters.ideaStatus !== 'All' && i.status !== filters.ideaStatus) return false;
    if (filters.ideaCreator === 'mine' && i.creator_id !== currentProfile.id) return false;
    if (q) {
      const haystack = `${i.title} ${i.summary || ''} ${i.description || ''} ${(i.tags || []).join(' ')}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (filters.ideaSort === 'votes') list.sort((a, b) => ideaVoteCount(b.id) - ideaVoteCount(a.id));
  else if (filters.ideaSort === 'oldest') list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  else list.sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
  return list;
}

function ideaCard(idea) {
  const votes = ideaVoteCount(idea.id);
  const voted = hasVotedIdea(idea.id);
  const creator = getProfileById(idea.creator_id);
  const project = getProjectById(idea.project_id);
  const comments = ideaCommentCount(idea.id);
  return `<article class="rs-panel p-3 flex flex-col gap-2 hover:border-[#3a3e48] transition">
    <div class="flex items-start gap-2.5">
      <button type="button" data-idea-vote="${idea.id}" title="${voted ? 'Remove your vote' : 'Upvote this idea'}"
        class="flex flex-col items-center justify-center w-9 py-1 rounded-md border ${voted ? 'border-[#f97316] bg-[#f97316]/10 text-[#fb923c]' : 'border-[#2b2e36] text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'}">
        ${icon('arrowUp', 'w-3.5 h-3.5')}
        <span class="text-[11px] font-mono leading-tight">${votes}</span>
      </button>
      <div class="min-w-0 flex-1">
        <button type="button" data-idea-open="${idea.id}" class="text-[13px] font-semibold text-zinc-100 text-left leading-snug hover:text-emerald-400 line-clamp-2">${escapeHtml(idea.title)}</button>
        <div class="flex flex-wrap items-center gap-1.5 mt-1">
          <span class="rs-chip ${IDEA_STATUS_CHIP[idea.status] || ''}">${escapeHtml(idea.status)}</span>
          <span class="rs-chip">${icon(ideaCategoryIcon(idea.category), 'w-3 h-3')} ${escapeHtml(idea.category)}</span>
          <span class="rs-prio rs-prio-${escapeHtml(idea.priority || 'Medium')}"><span class="rs-prio-dot"></span>${escapeHtml(idea.priority || 'Medium')}</span>
        </div>
      </div>
    </div>
    ${idea.summary ? `<p class="text-[11.5px] text-zinc-500 leading-relaxed line-clamp-2">${escapeHtml(idea.summary)}</p>` : ''}
    <div class="flex items-center gap-1.5 flex-wrap">${(idea.tags || []).slice(0, 3).map((t) => `<span class="rs-chip">#${escapeHtml(t)}</span>`).join('')}</div>
    <div class="flex items-center gap-2 pt-2 border-t border-[#2b2e36] text-[10.5px] text-zinc-500">
      ${creator ? avatarHtml(creator, 'w-4 h-4 text-[7px]') : ''}
      <span class="truncate">${escapeHtml(creator?.display_name || 'Studio')}</span>
      ${project ? `<span class="truncate">· ${escapeHtml(project.name)}</span>` : ''}
      ${comments ? `<span class="inline-flex items-center gap-0.5">${icon('comment', 'w-3 h-3')}${comments}</span>` : ''}
      ${idea.linked_task_id ? `<span class="rs-chip rs-chip-success ml-auto">${icon('check', 'w-3 h-3')} task</span>` : ''}
      ${idea.linked_project_id ? `<span class="rs-chip rs-chip-accent ml-auto">project</span>` : ''}
      <span class="ml-auto shrink-0">${formatRelativeTime(idea.updated_at || idea.created_at)}</span>
    </div>
  </article>`;
}

function renderIdeasView() {
  const list = filteredIdeas();
  const isList = filters.ideaView === 'list';
  const isBoard = filters.ideaView === 'board';
  const quickTabs = [
    { key: 'all', label: 'All ideas', active: filters.ideaStatus === 'All' && filters.ideaCreator === 'All' && filters.ideaSort === 'recent' },
    { key: 'mine', label: 'My ideas', active: filters.ideaCreator === 'mine' },
    { key: 'voted', label: 'Most voted', active: filters.ideaSort === 'votes' },
    { key: 'approved', label: 'Approved', active: filters.ideaStatus === 'Approved' },
    { key: 'archived', label: 'Archived', active: filters.ideaStatus === 'Archived' },
  ];

  return `
    <div class="space-y-3 animate-in">
      ${!ideasAvailable && ideasLoadError ? `<div class="rs-panel px-3 py-3 text-[11.5px] text-zinc-400 flex items-start gap-2">${icon('alert', 'w-4 h-4 text-[#eab308] shrink-0 mt-0.5')}<div><div class="font-semibold text-zinc-200">Idea Vault could not read public.ideas</div><div class="mt-1 leading-relaxed">${escapeHtml(describeIdeaVaultError(ideasLoadError))}</div><div class="mt-1 text-zinc-500">The rest of the portal remains available.</div></div></div>` : ''}

      <div class="flex flex-wrap items-center gap-1">
        ${quickTabs.map((t) => `<button type="button" data-idea-tab="${t.key}" class="rs-btn rs-btn-sm ${t.active ? 'bg-[#252830] border-[#3a3e48]' : 'border-transparent bg-transparent text-zinc-400'}">${t.label}</button>`).join('')}
        <div class="ml-auto flex items-center gap-1">
          <div class="flex items-center gap-0.5">
            <button type="button" data-idea-view="grid" class="rs-icon-btn ${!isList && !isBoard ? 'bg-[#252830] text-zinc-100' : ''}" title="Card view">${icon('grid', 'w-3.5 h-3.5')}</button>
            <button type="button" data-idea-view="list" class="rs-icon-btn ${isList ? 'bg-[#252830] text-zinc-100' : ''}" title="List view">${icon('list', 'w-3.5 h-3.5')}</button>
            <button type="button" data-idea-view="board" class="rs-icon-btn ${isBoard ? 'bg-[#252830] text-zinc-100' : ''}" title="Kanban view">${icon('board', 'w-3.5 h-3.5')}</button>
          </div>
          <button type="button" onclick="openIdeaModal()" class="rs-btn-primary rs-btn-sm">${icon('plus', 'w-3.5 h-3.5')} New idea</button>
        </div>
      </div>

      <div class="rs-toolbar">
        <input id="idea-search" type="search" value="${escapeHtml(filters.ideaSearch)}" placeholder="Search ideas, tags…" class="rs-input" style="max-width:220px" />
        <select id="idea-project" class="rs-select" style="max-width:160px">
          <option value="All">All projects</option>
          ${db.projects.map((p) => `<option value="${p.id}" ${filters.ideaProject === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
        </select>
        <select id="idea-category" class="rs-select" style="max-width:190px">
          <option value="All">All categories</option>
          ${IDEA_CATEGORIES.map((c) => `<option ${filters.ideaCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
        <select id="idea-status" class="rs-select" style="max-width:160px">
          <option value="All">Any status</option>
          ${IDEA_STATUSES.map((s) => `<option ${filters.ideaStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <select id="idea-sort" class="rs-select" style="max-width:150px">
          <option value="recent" ${filters.ideaSort === 'recent' ? 'selected' : ''}>Recently updated</option>
          <option value="votes" ${filters.ideaSort === 'votes' ? 'selected' : ''}>Most voted</option>
          <option value="oldest" ${filters.ideaSort === 'oldest' ? 'selected' : ''}>Oldest first</option>
        </select>
        <span class="rs-count ml-auto">${list.length} idea${list.length === 1 ? '' : 's'}</span>
      </div>

      ${!list.length
      ? `<div class="rs-panel rs-empty">
            ${icon('bulb', 'w-6 h-6')}
            <strong>${db.ideas.length ? 'No ideas match these filters' : 'The vault is empty'}</strong>
            <span>${db.ideas.length ? 'Try clearing the filters.' : 'Capture concepts, mechanics, horror beats and tools before they become tasks.'}</span>
            ${!db.ideas.length ? `<button type="button" onclick="openIdeaModal()" class="rs-btn-primary rs-btn-sm mt-1">${icon('plus', 'w-3.5 h-3.5')} Capture an idea</button>` : ''}
          </div>`
      : isList
        ? `<div class="rs-panel overflow-x-auto">
            <table class="rs-table">
              <thead><tr><th>Idea</th><th>Category</th><th>Status</th><th>Priority</th><th>Votes</th><th>Creator</th><th>Updated</th></tr></thead>
              <tbody>${list.map((idea) => {
          const creator = getProfileById(idea.creator_id);
          return `<tr>
                  <td><button type="button" data-idea-open="${idea.id}" class="rs-cell-title text-left hover:text-emerald-400">${escapeHtml(idea.title)}</button>
                    <div class="text-[11px] text-zinc-500 truncate max-w-[360px]">${escapeHtml(idea.summary || '')}</div></td>
                  <td><span class="rs-chip">${icon(ideaCategoryIcon(idea.category), 'w-3 h-3')} ${escapeHtml(idea.category)}</span></td>
                  <td><span class="rs-chip ${IDEA_STATUS_CHIP[idea.status] || ''}">${escapeHtml(idea.status)}</span></td>
                  <td><span class="rs-prio rs-prio-${escapeHtml(idea.priority || 'Medium')}"><span class="rs-prio-dot"></span>${escapeHtml(idea.priority || 'Medium')}</span></td>
                  <td><button type="button" data-idea-vote="${idea.id}" class="inline-flex items-center gap-1 ${hasVotedIdea(idea.id) ? 'text-[#fb923c]' : 'text-zinc-400 hover:text-zinc-200'}">${icon('arrowUp', 'w-3 h-3')}<span class="font-mono text-[11px]">${ideaVoteCount(idea.id)}</span></button></td>
                  <td>${creator ? `<span class="inline-flex items-center gap-1.5">${avatarHtml(creator, 'w-5 h-5 text-[8px]')}${escapeHtml(creator.display_name)}</span>` : '—'}</td>
                  <td class="text-[11px] text-zinc-500">${formatRelativeTime(idea.updated_at || idea.created_at)}</td>
                </tr>`;
        }).join('')}</tbody>
            </table>
          </div>`
        : isBoard
          ? `<div class="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 items-start">
              ${['New', 'Under Discussion', 'Under Review', 'Approved', 'Planned'].map((status) => {
            const colItems = list.filter((i) => i.status === status || (status === 'Planned' && i.status === 'In Development'));
            return `<section class="rs-panel min-h-[220px]">
                  <header class="rs-panel-head py-2"><span class="rs-panel-title">${status}</span><span class="rs-count">${colItems.length}</span></header>
                  <div class="p-1.5 space-y-1.5">
                    ${colItems.map((idea) => `<button type="button" data-idea-open="${idea.id}" class="w-full text-left rounded-md border border-[#2b2e36] bg-[#15161a] hover:border-[#3a3e48] p-2">
                        <div class="text-[11.5px] font-medium text-zinc-100 line-clamp-2">${escapeHtml(idea.title)}</div>
                        <div class="flex items-center gap-1.5 mt-1 text-[10px] text-zinc-500">
                          <span class="inline-flex items-center gap-0.5">${icon('arrowUp', 'w-2.5 h-2.5')}${ideaVoteCount(idea.id)}</span>
                          <span class="truncate">${escapeHtml(idea.category)}</span>
                        </div>
                      </button>`).join('') || `<div class="px-2 py-5 text-center text-[11px] text-zinc-600">Empty</div>`}
                  </div>
                </section>`;
          }).join('')}
            </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">${list.map(ideaCard).join('')}</div>`}
    </div>
  `;
}

function bindIdeasEvents() {
  document.getElementById('idea-search')?.addEventListener('input', (e) => { filters.ideaSearch = e.target.value; renderCurrentView(); });
  document.getElementById('idea-project')?.addEventListener('change', (e) => { filters.ideaProject = e.target.value; renderCurrentView(); });
  document.getElementById('idea-category')?.addEventListener('change', (e) => { filters.ideaCategory = e.target.value; renderCurrentView(); });
  document.getElementById('idea-status')?.addEventListener('change', (e) => { filters.ideaStatus = e.target.value; renderCurrentView(); });
  document.getElementById('idea-sort')?.addEventListener('change', (e) => { filters.ideaSort = e.target.value; renderCurrentView(); });

  document.querySelectorAll('[data-idea-view]').forEach((btn) => {
    btn.addEventListener('click', () => { filters.ideaView = btn.dataset.ideaView; renderCurrentView(); });
  });

  document.querySelectorAll('[data-idea-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.ideaTab;
      filters.ideaStatus = 'All';
      filters.ideaCreator = 'All';
      filters.ideaSort = 'recent';
      if (key === 'mine') filters.ideaCreator = 'mine';
      if (key === 'voted') filters.ideaSort = 'votes';
      if (key === 'approved') filters.ideaStatus = 'Approved';
      if (key === 'archived') filters.ideaStatus = 'Archived';
      renderCurrentView();
    });
  });

  document.querySelectorAll('[data-idea-open]').forEach((btn) => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); openIdeaDetail(btn.dataset.ideaOpen); });
  });

  document.querySelectorAll('[data-idea-vote]').forEach((btn) => {
    btn.addEventListener('click', async (e) => { e.stopPropagation(); await toggleIdeaVote(btn.dataset.ideaVote); });
  });
}
