const SUPABASE_URL = 'https://fprpvayqstsnawbmputz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_sXGycE_FBouIbcK-OhTwXA_Y0Vwin10';

const LS_URL_KEY = 'reptile_sb_url';
const LS_KEY_KEY = 'reptile_sb_key';

const STORAGE_BUCKET = 'studio-media';
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const MAX_STORAGE_BYTES = 1024 * 1024 * 1024;

let sb = null;
let authSubscription = null;
let realtimeChannel = null;
let realtimeDebounce = null;
let currentSession = null;
let currentProfile = null;
let activeUserId = null;
let sessionCheckInFlight = false;
let currentView = 'overview';
let draggedTaskId = null;

const db = {
    profiles: [],
    projects: [],
    tasks: [],
    bugs: [],
    builds: [],
    docs: [],
    assets: [],
    asset_folders: [],
    ideas: [],
    idea_votes: [],
    idea_comments: [],
    announcements: [],
    studio_ai_memories: [],
    comments: [],
    allowed_emails: [],
    discord_webhooks: [],
    activity_logs: [],
    storage: { used_bytes: 0, file_count: 0, max_bytes: MAX_STORAGE_BYTES },
};

const filters = {
    projectStatus: 'All',
    projectSearch: '',
    boardProject: 'All',
    boardDiscipline: 'All',
    boardAssignee: 'All',
    boardSearch: '',
    boardPriority: 'All',
    projectView: 'grid',
    bugProject: 'All',
    bugSeverity: 'All',
    bugStatus: 'All',
    bugSearch: '',
    assetProject: 'All',
    assetType: 'All',
    assetStatus: 'All',
    assetSearch: '',
    currentFolderId: null,
    buildsTab: 'builds',
    docsCategory: 'All',
    myTasksShowDone: false,
    ideaProject: 'All',
    ideaCategory: 'All',
    ideaStatus: 'All',
    ideaCreator: 'All',
    ideaSearch: '',
    ideaSort: 'recent',
    ideaView: 'grid',
    ideaPanelId: null,
};

const PROJECT_STATUSES = ['Pre-Production', 'Prototyping', 'Vertical Slice', 'Alpha', 'Beta', 'Released'];
const TASK_STATUSES = ['Backlog', 'In Progress', 'In Review', 'Done'];
const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const TASK_DISCIPLINES = ['Code', '3D / Art', 'Audio', 'Level Design', 'UI / UX', 'QA'];
const BUG_SEVERITIES = ['Blocker', 'High', 'Medium', 'Low'];
const BUG_STATUSES = ['Open', 'In Progress', 'Fixed', 'Closed'];
const BUILD_PLATFORMS = ['Windows', 'Android', 'WebGL', 'Linux', 'macOS'];
const DOC_CATEGORIES = ['GDD', 'GitHub Repo', 'Art / 3D Assets', 'Audio', 'Design Ref', 'Other'];
const ASSET_TYPES = ['3D Model', 'Texture / Shader', 'Audio / SFX', 'Animation', 'UI / Icon', 'Script / Doc', 'VFX / Other'];
const ASSET_STATUSES = ['Concept', 'Greybox', 'WIP', 'In-Engine', 'Final'];
const ANNOUNCEMENT_CATEGORIES = ['General', 'Milestone', 'Urgent', 'Release'];

const IDEA_CATEGORIES = [
    'New Game Concept', 'Gameplay Mechanic', 'Story Idea', 'Horror Event', 'Character Idea',
    'Environment Idea', 'Level Design', 'Visual Improvement', 'Audio Idea', 'UI/UX Idea',
    'Technical Improvement', 'Unity Tool', 'Optimization', 'Marketing Idea',
    'Studio Improvement', 'Experimental Feature', 'Other',
];
const IDEA_STATUSES = ['New', 'Under Discussion', 'Under Review', 'Approved', 'Planned', 'In Development', 'Implemented', 'Rejected', 'Archived'];
const IDEA_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const IDEA_DIFFICULTY = ['Easy', 'Medium', 'Hard', 'Epic'];
const IDEA_IMPACT = ['Small', 'Moderate', 'Major', 'Studio-changing'];
const IDEA_APPROVED_STATUSES = ['Approved', 'Planned', 'In Development'];

function ideaCategoryIcon(category = '') {
    const map = {
        'New Game Concept': 'rocket', 'Gameplay Mechanic': 'target', 'Story Idea': 'file',
        'Horror Event': 'alert', 'Character Idea': 'user', 'Environment Idea': 'layers',
        'Level Design': 'grid', 'Visual Improvement': 'palette', 'Audio Idea': 'audio',
        'UI/UX Idea': 'sidebar', 'Technical Improvement': 'code', 'Unity Tool': 'box',
        'Optimization': 'power', 'Marketing Idea': 'megaphone', 'Studio Improvement': 'settings',
        'Experimental Feature': 'sparkles', 'Other': 'bulb',
    };
    return map[category] || 'bulb';
}

function isHardcodedConfig() {
    const url = (SUPABASE_URL || '').trim();
    const key = (SUPABASE_PUBLISHABLE_KEY || '').trim();
    return (
        url.startsWith('https://') &&
        !url.includes('YOUR_SUPABASE_URL') &&
        key.length > 15 &&
        !key.includes('YOUR_SUPABASE_PUBLISHABLE_KEY')
    );
}

function getActiveConfig() {
    if (isHardcodedConfig()) {
        return { url: SUPABASE_URL.trim(), key: SUPABASE_PUBLISHABLE_KEY.trim(), source: 'hardcoded' };
    }
    const lsUrl = (localStorage.getItem(LS_URL_KEY) || '').trim();
    const lsKey = (localStorage.getItem(LS_KEY_KEY) || '').trim();
    if (lsUrl && lsKey) {
        return { url: lsUrl, key: lsKey, source: 'localStorage' };
    }
    return { url: '', key: '', source: 'none' };
}

function initSupabaseClient() {
    const cfg = getActiveConfig();
    if (!cfg.url || !cfg.key) {
        sb = null;
        return false;
    }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
        throw new Error('Supabase CDN script did not load.');
    }
    sb = window.supabase.createClient(cfg.url, cfg.key, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
        },
    });
    return true;
}

function isAdmin() {
    return currentProfile?.access_role === 'Admin';
}

function formatBytes(bytes) {
    const num = Number(bytes) || 0;
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function toNullableDate(val) {
    return val && typeof val === 'string' && val.trim() !== '' ? val.trim() : null;
}

function toNullableUuid(val) {
    return val && typeof val === 'string' && val.trim() !== '' ? val.trim() : null;
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeUrl(url) {
    if (!url) return '';
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
}

function getInitials(name) {
    if (!name) return 'RS';
    const parts = name.trim().split(/\s+/);
    return parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getProfileById(id) {
    return db.profiles.find((p) => p.id === id) || null;
}

function getProjectById(id) {
    return db.projects.find((p) => p.id === id) || null;
}

function getFolderById(id) {
    return db.asset_folders.find((f) => f.id === id) || null;
}

function getFolderBreadcrumbChain(folderId) {
    const chain = [];
    const visited = new Set();
    let cur = folderId ? getFolderById(folderId) : null;
    while (cur && !visited.has(cur.id)) {
        visited.add(cur.id);
        chain.unshift(cur);
        cur = cur.parent_id ? getFolderById(cur.parent_id) : null;
    }
    return chain;
}

function getFolderPathLabel(folderId) {
    const chain = getFolderBreadcrumbChain(folderId);
    if (!chain.length) return 'Root (No Folder)';
    const proj = chain[0].project_id ? getProjectById(chain[0].project_id) : null;
    const prefix = proj ? `${proj.name} / ` : 'General / ';
    return prefix + chain.map((f) => f.name).join(' / ');
}

function refreshIcons() {
    if (window.lucide) lucide.createIcons();
}

// --- Avatar customization ---------------------------------------------------
const AVATAR_GRADIENTS = [
    { id: 'ember', label: 'Ember', from: '#ffa15c', to: '#c85104', fg: '#2a0d02' },
];
const AVATAR_SHAPES = ['squircle', 'circle'];
const AVATAR_FRAMES = ['ring', 'glow', 'none'];
const AVATAR_LOCAL_PREFIX = 'rs_avatar_';
const AVATAR_MAX_BYTES = 8 * 1024 * 1024;
const AVATAR_IMAGE_SIZE = 320;
const AVATAR_DEFAULT = { image: '', emoji: '', gradient: 'ember', shape: 'squircle', frame: 'ring' };

function getAvatarGradient(id) {
    return AVATAR_GRADIENTS.find((g) => g.id === id) || AVATAR_GRADIENTS[0];
}

function getAvatarConfig(profileOrId) {
    const id = typeof profileOrId === 'string' ? profileOrId : profileOrId?.id || null;
    const profile = profileOrId && typeof profileOrId === 'object' ? profileOrId : getProfileById(id);
    let local = null;
    if (id) {
        try {
            local = JSON.parse(localStorage.getItem(AVATAR_LOCAL_PREFIX + id) || 'null');
        } catch (err) {
            local = null;
        }
    }
    const fromProfile = profile && profile.avatar && typeof profile.avatar === 'object' ? profile.avatar : null;
    const cfg = Object.assign({}, AVATAR_DEFAULT, local || {}, fromProfile || {});
    if (!AVATAR_GRADIENTS.some((g) => g.id === cfg.gradient)) cfg.gradient = AVATAR_DEFAULT.gradient;
    if (!AVATAR_SHAPES.includes(cfg.shape)) cfg.shape = AVATAR_DEFAULT.shape;
    if (!AVATAR_FRAMES.includes(cfg.frame)) cfg.frame = AVATAR_DEFAULT.frame;
    cfg.emoji = typeof cfg.emoji === 'string' ? cfg.emoji : '';
    cfg.image = isAvatarImage(cfg.image) ? cfg.image : '';
    return cfg;
}

function isAvatarImage(value) {
    return typeof value === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(value);
}

// Center-crops and downscales an uploaded photo into a small square data URL.
function resizeAvatarImage(file, size = AVATAR_IMAGE_SIZE) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            reject(new Error('Please choose an image file.'));
            return;
        }
        if (file.size > AVATAR_MAX_BYTES) {
            reject(new Error('Image is too large (max 8 MB).'));
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read that image.'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Could not open that image.'));
            img.onload = () => {
                const side = Math.min(img.width, img.height) || 1;
                const sx = (img.width - side) / 2;
                const sy = (img.height - side) / 2;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                try {
                    resolve(canvas.toDataURL('image/jpeg', 0.85));
                } catch (err) {
                    reject(new Error('Could not process that image.'));
                }
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function avatarStyleVars(cfg) {
    const g = getAvatarGradient(cfg.gradient);
    return `--rs-av-from:${g.from};--rs-av-to:${g.to};--rs-av-fg:${g.fg};`;
}

function avatarClassNames(cfg, sizeClasses) {
    return [
        'rs-avatar',
        sizeClasses,
        cfg.shape === 'circle' ? 'rounded-full' : 'rounded-xl',
        cfg.image ? 'rs-avatar--photo' : '',
        cfg.frame === 'glow' ? 'rs-avatar--glow' : '',
        cfg.frame === 'ring' ? 'rs-avatar--ring' : '',
        'flex items-center justify-center font-mono font-semibold',
    ]
        .filter(Boolean)
        .join(' ');
}

function avatarImageMarkup(cfg) {
    // isAvatarImage only accepts browser-generated/base64 image data URLs.
    // Use a real img element instead of a CSS data-URL variable for consistent
    // rendering in roster cards, compact task rows and the top bar.
    return isAvatarImage(cfg.image)
        ? `<img class="rs-avatar__image" src="${cfg.image}" alt="" aria-hidden="true" draggable="false" loading="lazy" decoding="async" />`
        : '';
}

function paintAvatarEl(el, cfg, profile, sizeClasses) {
    if (!el) return;
    el.className = avatarClassNames(cfg, sizeClasses);
    el.setAttribute('style', avatarStyleVars(cfg));
    if (isAvatarImage(cfg.image)) {
        el.innerHTML = avatarImageMarkup(cfg);
    } else {
        el.textContent = cfg.emoji || getInitials(profile?.display_name || '');
    }
    if (profile?.display_name) el.title = profile.display_name;
}

function decorateAvatarEl(el, profile, sizeClasses) {
    paintAvatarEl(el, getAvatarConfig(profile), profile, sizeClasses);
}

function avatarHtml(profile, sizeClasses = 'w-9 h-9 text-xs', extra = '') {
    const cfg = getAvatarConfig(profile);
    const label = escapeHtml(profile?.display_name || 'Member');
    const content = isAvatarImage(cfg.image)
        ? avatarImageMarkup(cfg)
        : escapeHtml(cfg.emoji || getInitials(profile?.display_name || ''));
    return `<span class="${avatarClassNames(cfg, sizeClasses)} ${extra}" style="${avatarStyleVars(cfg)}" title="${label}">${content}</span>`;
}

function renderUserChrome(profile) {
    const me = profile || currentProfile;
    if (!me) return;
    decorateAvatarEl(document.getElementById('topbar-avatar'), me, 'w-8 h-8 text-[10px] shrink-0');
    decorateAvatarEl(document.getElementById('sidebar-avatar'), me, 'w-8 h-8 text-[10px] shrink-0');
    const name = document.getElementById('topbar-user-name');
    if (name) name.textContent = me.display_name || 'Member';
    const handle = document.getElementById('topbar-user-handle');
    if (handle) handle.textContent = '@' + (me.username || 'member');
    const sideName = document.getElementById('sidebar-user-name');
    if (sideName) sideName.textContent = me.display_name || 'Member';
    const sideRole = document.getElementById('sidebar-user-role');
    if (sideRole) sideRole.textContent = `${me.access_role || 'Member'} · ${me.studio_title || 'Studio'}`;
}

async function saveAvatarConfig(config) {
    if (!currentProfile) return { saved: false, reason: 'no-profile' };
    const id = currentProfile.id;

    try {
        localStorage.setItem(AVATAR_LOCAL_PREFIX + id, JSON.stringify(config));
    } catch (err) {
        console.warn('[Reptile Studio] Could not cache avatar locally:', err);
    }

    currentProfile.avatar = config;
    const idx = db.profiles.findIndex((p) => p.id === id);
    if (idx >= 0) db.profiles[idx] = Object.assign({}, db.profiles[idx], { avatar: config });

    renderUserChrome(currentProfile);

    if (!sb) return { saved: false, reason: 'no-client' };

    // Saved straight into Supabase so it follows the account on every device.
    try {
        const { error } = await sb.from('profiles').update({ avatar: config }).eq('id', id);
        if (!error) return { saved: true };

        console.warn('[Reptile Studio] Avatar sync failed:', error.message);
        const missingColumn =
            error.code === '42703' ||
            error.code === 'PGRST204' ||
            (/column/i.test(error.message || '') && /avatar/i.test(error.message || ''));
        showToast(
            missingColumn
                ? 'Avatar saved on this device only — add the profiles.avatar column in Supabase to sync it.'
                : `Avatar sync failed: ${error.message}`,
            'error'
        );
        return { saved: false, reason: missingColumn ? 'missing-column' : 'error' };
    } catch (err) {
        console.warn('[Reptile Studio] Avatar sync failed:', err);
        showToast(`Avatar sync failed: ${err.message || err}`, 'error');
        return { saved: false, reason: 'error' };
    }
}