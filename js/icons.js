/* Reptile Studio — icon registry
 * Interface glyphs are hand-drawn stroke icons (repo-licensed, see ICON_LICENSES.md).
 * Brand / technology marks come from Simple Icons (CC0) served from their CDN with
 * a graceful fallback so a blocked request never leaves a broken image.
 */
(function (global) {
  const UI = {
    overview: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>',
    megaphone: '<path d="M4 10v4a1 1 0 0 0 1 1h2l7 4V5L7 9H5a1 1 0 0 0-1 1Z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    folder: '<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h9A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18Z"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.5.4.8 1 .8 1.6V16h5.6v-.6c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3Z"/>',
    board: '<rect x="3" y="4" width="5" height="16" rx="1.4"/><rect x="9.5" y="4" width="5" height="11" rx="1.4"/><rect x="16" y="4" width="5" height="14" rx="1.4"/>',
    bug: '<path d="M8 6a4 4 0 0 1 8 0"/><rect x="7" y="9" width="10" height="9" rx="4"/><path d="M3 11h3.5M17.5 11H21M3 17h3.5M17.5 17H21M12 18v3"/>',
    package: '<path d="M12 3 21 7.5v9L12 21 3 16.5v-9L12 3Z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    box: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12h8M12 8v8"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1M17.5 14.8c2 .7 3.5 2.4 3.5 4.7"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2 1-1.2 1.8v.3"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
    bell: '<path d="M18 16V11a6 6 0 1 0-12 0v5l-1.5 2.5h15L18 16Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    chevronDown: '<path d="m6 9.5 6 6 6-6"/>',
    chevronRight: '<path d="m9.5 6 6 6-6 6"/>',
    chevronLeft: '<path d="m14.5 6-6 6 6 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    download: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M10 11v6M14 11v6"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="m13.5 5.5 4 4"/>',
    more: '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    external: '<path d="M14 4h6v6"/><path d="m20 4-8.5 8.5"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    file: '<path d="M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M13 3v6h6"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    audio: '<path d="M4 9v6h3l5 4V5L7 9H4Z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3V9Z"/>',
    model: '<path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.3 0 1.8-.9 1.8-1.8 0-1.3-1.1-1.7-1.1-2.7 0-.8.6-1.4 1.4-1.4H16a5 5 0 0 0 5-5C21 6.2 17 3 12 3Z"/><circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="8" r="1.1" fill="currentColor" stroke="none"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l2.6-2.6A4.5 4.5 0 0 0 12.6 4.8L11 6.4"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0L5 12.6a4.5 4.5 0 0 0 6.4 6.4L13 17.6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    alert: '<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
    arrowUp: '<path d="M12 20V4"/><path d="m5.5 10.5 6.5-6.5 6.5 6.5"/>',
    arrowDown: '<path d="M12 4v16"/><path d="m5.5 13.5 6.5 6.5 6.5-6.5"/>',
    comment: '<path d="M20 15.5A2.5 2.5 0 0 1 17.5 18H8l-4 3.5V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5Z"/>',
    tag: '<path d="M12.5 3H20v7.5L11 19.5 4.5 13 12.5 3Z"/><circle cx="16" cy="7" r="1.3"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    rocket: '<path d="M13.5 4.5c3-1.6 6-1 6-1s.6 3-1 6l-4.5 4.5-4-4 3.5-5.5Z"/><path d="m10 14-4 4M8.5 9.5 6 9l-1.5 3 4 1M14.5 15.5 15 18l3 1.5 1-4"/>',
    database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
    sparkles: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z"/><path d="m18.5 15 .9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"/>',
    logout: '<path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"/><path d="M17 8.5 20.5 12 17 15.5M10 12h10"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
    grid: '<rect x="3" y="3" width="8" height="8" rx="1.4"/><rect x="13" y="3" width="8" height="8" rx="1.4"/><rect x="3" y="13" width="8" height="8" rx="1.4"/><rect x="13" y="13" width="8" height="8" rx="1.4"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 15h18M9 9.5V20"/>',
    branch: '<circle cx="6.5" cy="6" r="2.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M6.5 8.5v7M17.5 11.5c0 3-3 4-6.5 4.5"/>',
    layers: '<path d="m12 3 9 4.5-9 4.5L3 7.5 12 3Z"/><path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5"/>',
    power: '<path d="M12 3v9"/><path d="M7 6.5a8 8 0 1 0 10 0"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M15 5H5a2 2 0 0 0-2 2v10"/>',
    star: '<path d="m12 3.5 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.9l6.1-.8L12 3.5Z"/>',
    inbox: '<path d="M4 13.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5.5"/><path d="M3 13.5h5l1 2.5h6l1-2.5h5L18 4.5H6L3 13.5Z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    archive: '<rect x="3" y="4" width="18" height="4.5" rx="1.4"/><path d="M4.5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V8.5"/><path d="M10 12h4"/>',
    pin: '<path d="M9 3h6l-1 6 4 3H6l4-3-1-6Z"/><path d="M12 12v8"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9.5 4v16"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
  };

  const FILE_MAP = {
    cs: { i: 'code', c: '#68217A', slug: 'sharp' },
    cpp: { i: 'code', c: '#00599C', slug: 'cplusplus' },
    cc: { i: 'code', c: '#00599C', slug: 'cplusplus' },
    c: { i: 'code', c: '#A8B9CC', slug: 'c' },
    h: { i: 'code', c: '#9AA6B2' },
    hpp: { i: 'code', c: '#9AA6B2' },
    py: { i: 'code', c: '#3776AB', slug: 'python' },
    java: { i: 'code', c: '#E76F00' },
    js: { i: 'code', c: '#F7DF1E', slug: 'javascript' },
    mjs: { i: 'code', c: '#F7DF1E', slug: 'javascript' },
    ts: { i: 'code', c: '#3178C6', slug: 'typescript' },
    tsx: { i: 'code', c: '#3178C6', slug: 'typescript' },
    jsx: { i: 'code', c: '#61DAFB', slug: 'react' },
    html: { i: 'code', c: '#E34F26', slug: 'html5' },
    css: { i: 'code', c: '#1572B6', slug: 'css3' },
    scss: { i: 'code', c: '#CC6699', slug: 'sass' },
    json: { i: 'file', c: '#CBCB41' },
    xml: { i: 'file', c: '#8FA1B3' },
    yml: { i: 'file', c: '#8FA1B3' },
    yaml: { i: 'file', c: '#8FA1B3' },
    shader: { i: 'sparkles', c: '#9AA6B2' },
    hlsl: { i: 'sparkles', c: '#9AA6B2' },
    shadergraph: { i: 'branch', c: '#F97316' },
    compute: { i: 'sparkles', c: '#A78BFA' },
    unity: { i: 'layers', c: '#F1F2F4', slug: 'unity' },
    unitypackage: { i: 'package', c: '#F1F2F4', slug: 'unity' },
    prefab: { i: 'box', c: '#7CC7FF' },
    asset: { i: 'layers', c: '#9AA6B2' },
    mat: { i: 'palette', c: '#F97316' },
    anim: { i: 'video', c: '#22C55E' },
    controller: { i: 'branch', c: '#22C55E' },
    overridecontroller: { i: 'branch', c: '#22C55E' },
    fbx: { i: 'model', c: '#22C55E' },
    obj: { i: 'model', c: '#22C55E' },
    blend: { i: 'model', c: '#EA7600', slug: 'blender' },
    glb: { i: 'model', c: '#9AA6B2' },
    gltf: { i: 'model', c: '#9AA6B2' },
    png: { i: 'image', c: '#60A5FA' },
    jpg: { i: 'image', c: '#60A5FA' },
    jpeg: { i: 'image', c: '#60A5FA' },
    webp: { i: 'image', c: '#60A5FA' },
    tga: { i: 'image', c: '#C084FC' },
    hdr: { i: 'image', c: '#C084FC' },
    exr: { i: 'image', c: '#C084FC' },
    psd: { i: 'image', c: '#31A8FF', slug: 'adobephotoshop' },
    wav: { i: 'audio', c: '#EAB308' },
    mp3: { i: 'audio', c: '#EAB308' },
    ogg: { i: 'audio', c: '#EAB308' },
    flac: { i: 'audio', c: '#EAB308' },
    mp4: { i: 'video', c: '#F472B6' },
    webm: { i: 'video', c: '#F472B6' },
    mov: { i: 'video', c: '#F472B6' },
    pdf: { i: 'file', c: '#EF4444' },
    docx: { i: 'file', c: '#3B82F6' },
    doc: { i: 'file', c: '#3B82F6' },
    md: { i: 'file', c: '#A5AAB4', slug: 'markdown' },
    markdown: { i: 'file', c: '#A5AAB4', slug: 'markdown' },
    txt: { i: 'file', c: '#A5AAB4' },
    xlsx: { i: 'table', c: '#22C55E' },
    csv: { i: 'table', c: '#22C55E' },
    zip: { i: 'archive', c: '#EAB308' },
    rar: { i: 'archive', c: '#EAB308' },
    '7z': { i: 'archive', c: '#EAB308' },
    exe: { i: 'package', c: '#9AA6B2' },
    dll: { i: 'package', c: '#9AA6B2' },
  };

  const TECH = {
    unity: 'unity', unrealengine: 'unrealengine', godotengine: 'godotengine',
    blender: 'blender', sharp: 'sharp', cplusplus: 'cplusplus', python: 'python',
    java: 'java', javascript: 'javascript', typescript: 'typescript', html5: 'html5',
    css3: 'css3', git: 'git', github: 'github', supabase: 'supabase', discord: 'discord',
    steam: 'steam', itchio: 'itchdotio', visualstudio: 'visualstudio',
    visualstudiocode: 'visualstudiocode', rider: 'rider', adobephotoshop: 'adobephotoshop',
    gimp: 'gimp', krita: 'krita', audacity: 'audacity', flstudio: 'flstudio',
    fmod: 'fmod', wwise: 'wwise', windows: 'windows', linux: 'linux',
    android: 'android', webgl: 'webgl', markdown: 'markdown',
  };

  function icon(name, cls = 'w-4 h-4', extra = '') {
    const path = UI[name] || UI.file;
    return `<svg class="rs-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${path}</svg>`;
  }

  function extOf(name = '') {
    const base = String(name).split(/[?#]/)[0];
    const m = base.match(/\.([A-Za-z0-9]+)$/);
    return m ? m[1].toLowerCase() : '';
  }

  function fileMeta(name = '') {
    const ext = extOf(name);
    return Object.assign({ ext }, FILE_MAP[ext] || { i: 'file', c: '#8B93A1' });
  }

  function fileIcon(name = '', size = 'w-4 h-4') {
    const meta = fileMeta(name);
    const color = meta.c;
    return `<span class="rs-file-icon" style="color:${color}" title=".${meta.ext || 'file'}">${icon(meta.i, size)}</span>`;
  }

  function techIcon(slug, size = 16, label = '') {
    const known = TECH[slug] || slug;
    if (!known) return icon('box', 'w-4 h-4');
    return `<img class="rs-tech-icon" src="https://cdn.simpleicons.org/${encodeURIComponent(known)}" width="${size}" height="${size}" alt="${escapeHtml ? escapeHtml(label || known) : (label || known)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'rs-tech-fallback',textContent:'${(label || known).slice(0, 2).toUpperCase().replace(/'/g, '')}'}))" />`;
  }

  function hydrate(root = document) {
    root.querySelectorAll('[data-rs-icon]').forEach((el) => {
      el.innerHTML = icon(el.dataset.rsIcon, el.dataset.rsIconClass || 'w-4 h-4');
    });
  }

  global.RSIcons = { icon, fileIcon, fileMeta, techIcon, hydrate, extOf, TECH, FILE_MAP };
  global.icon = icon;
})(window);
