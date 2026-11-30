function bindStaticUIEvents() {
    // Live avatar preview while completing the studio profile
    const setupNameInput = document.querySelector('#profile-setup-form input[name="display_name"]');
    setupNameInput?.addEventListener('input', () => {
        const preview = document.getElementById('setup-avatar-preview');
        if (!preview) return;
        paintAvatarEl(preview, Object.assign({}, AVATAR_DEFAULT, { emoji: '' }), { display_name: setupNameInput.value.trim() }, 'w-11 h-11 text-sm shrink-0');
    });

    // Complete Studio Profile submit
    document.getElementById('profile-setup-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb || !currentSession) return;
        const btn = document.getElementById('setup-profile-btn');
        const f = e.target;
        if (btn) btn.disabled = true;

        try {
            const { count } = await sb.from('profiles').select('*', { count: 'exact', head: true });
            const payload = {
                id: currentSession.user.id,
                display_name: f.display_name.value.trim(),
                username: f.username.value.trim().toLowerCase(),
                studio_title: f.studio_title.value.trim(),
                access_role: count === 0 ? 'Admin' : 'Member',
            };

            const { error } = await sb.from('profiles').insert(payload);
            if (error) {
                showToast(`Profile creation failed: ${error.message}`, 'error');
                return;
            }

            showToast('Profile created!', 'success');
            activeUserId = null;
            await handleSessionChange(currentSession);
        } finally {
            if (btn) btn.disabled = false;
        }
    });

    // Email + Password Login submit
    document.getElementById('login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb) return setLoginAlert('Connect your Supabase project first.', 'error');
        setLoginAlert('');
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) setLoginAlert(error.message, 'error');
    });

    // Forgot Password submit
    document.getElementById('forgot-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb) return;
        const email = document.getElementById('forgot-email').value.trim();
        const redirectTo = window.location.origin + window.location.pathname;
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) setLoginAlert(error.message, 'error');
        else setLoginAlert('Recovery email sent! Check your inbox.', 'success');
    });

    // Browser-level Supabase Config submit
    document.getElementById('supabase-config-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        localStorage.setItem(LS_URL_KEY, document.getElementById('cfg-sb-url').value.trim());
        localStorage.setItem(LS_KEY_KEY, document.getElementById('cfg-sb-key').value.trim());
        if (initSupabaseClient()) {
            updateLoginConfigUI();
            await bindAuthAndCheckSession();
        }
    });

    // Modals & Command Palette
    document.getElementById('modal-root')?.addEventListener('click', (e) => {
        if (e.target.id === 'modal-root') closeModal();
    });

    document.getElementById('cmd-root')?.addEventListener('click', (e) => {
        if (e.target.id === 'cmd-root') closeCommandPalette();
    });

    document.getElementById('cmd-input')?.addEventListener('input', (e) => {
        renderCommandResults(e.target.value);
    });

    document.addEventListener('keydown', (e) => {
        const paletteOpen = !document.getElementById('cmd-root')?.classList.contains('hidden');
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && currentSession && currentProfile) {
            e.preventDefault();
            openCommandPalette();
        } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j' && currentSession && currentProfile) {
            e.preventDefault();
            toggleAIAgentDrawer();
        } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b' && currentSession && currentProfile) {
            e.preventDefault();
            toggleSidebarCollapse();
        } else if (paletteOpen && e.key === 'ArrowDown') {
            e.preventDefault();
            moveCommandSelection(1);
        } else if (paletteOpen && e.key === 'ArrowUp') {
            e.preventDefault();
            moveCommandSelection(-1);
        } else if (paletteOpen && e.key === 'Enter') {
            e.preventDefault();
            runCommandSelection();
        } else if (e.key === 'Escape') {
            if (paletteOpen) closeCommandPalette();
            else if (!document.getElementById('modal-root')?.classList.contains('hidden')) closeModal();
            else if (!document.getElementById('ai-drawer-root')?.classList.contains('hidden')) closeAIAgentDrawer();
            else if (!document.getElementById('notif-panel')?.classList.contains('hidden')) toggleNotifications(false);
            else if (!document.getElementById('user-menu')?.classList.contains('hidden')) toggleUserMenu(false);
        }
    });

    // Close popovers when clicking elsewhere in the shell.
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#notif-panel') && !e.target.closest('#notif-btn')) toggleNotifications(false);
        if (!e.target.closest('#user-menu') && !e.target.closest('#user-menu-btn')) toggleUserMenu(false);
    });
    // Prevent browser from navigating away when external files are dropped outside a dropzone
    window.addEventListener('dragover', (e) => {
        if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    });
    window.addEventListener('drop', (e) => {
        if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    });

    // Theme + notification chrome (paint before any data arrives).
    if (typeof syncThemeIcon === 'function') syncThemeIcon();
    if (typeof updatePageAction === 'function') updatePageAction('overview');
    if (typeof updateNotificationBadge === 'function') updateNotificationBadge();
}

// Attach listeners immediately, then boot with a safety fallback timer
bindStaticUIEvents();
function dismissSplash() {
    const el = document.getElementById('rs-splash-overlay');
    if (!el || el.classList.contains('hidden')) return;
    el.style.opacity = '0';
    setTimeout(() => {
        el.classList.add('hidden');
        el.classList.remove('flex');
    }, 350);
}

function playIntroSplash() {
    if (sessionStorage.getItem('rs_splash_seen')) return;
    const el = document.getElementById('rs-splash-overlay');
    const vid = document.getElementById('rs-splash-video');
    if (!el || !vid) return;

    el.style.opacity = '1';
    el.classList.remove('hidden');
    el.classList.add('flex');
    syncIntroSoundUI();
    primeIntroAudio();
    startIntroSound();

    vid.muted = true;
    vid.currentTime = 0;

    vid.onended = dismissSplash;
    vid.onerror = dismissSplash;
    vid.play()
        .then(() => sessionStorage.setItem('rs_splash_seen', '1'))
        .catch(dismissSplash);
    setTimeout(dismissSplash, 4200);
}

// --- Intro sound (synthesized with Web Audio, no asset download) ---
const INTRO_SOUND_KEY = 'rs_intro_sound';
let rsAudioCtx = null;

function introSoundEnabled() {
    try {
        return localStorage.getItem(INTRO_SOUND_KEY) !== 'off';
    } catch (err) {
        return true;
    }
}

function syncIntroSoundUI() {
    const enabled = introSoundEnabled();
    const label = document.getElementById('rs-splash-sound-label');
    if (label) label.textContent = enabled ? 'Sound on' : 'Sound off';
    const btn = document.getElementById('rs-splash-sound');
    if (btn) {
        btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        btn.style.opacity = enabled ? '1' : '0.6';
    }
}

function toggleIntroSound() {
    const next = !introSoundEnabled();
    try {
        localStorage.setItem(INTRO_SOUND_KEY, next ? 'on' : 'off');
    } catch (err) { /* private mode */ }
    syncIntroSoundUI();
    if (next) {
        primeIntroAudio();
        playIntroSound();
        showToast('Intro sound on', 'info');
    } else {
        showToast('Intro sound muted', 'info');
    }
}

function getIntroAudioContext() {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!rsAudioCtx) {
        try {
            rsAudioCtx = new Ctor();
        } catch (err) {
            console.warn('[Reptile Studio] Web Audio unavailable:', err);
            rsAudioCtx = null;
        }
    }
    return rsAudioCtx;
}

async function playIntroSound() {
    if (!introSoundEnabled()) return;
    const ctx = getIntroAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
        try {
            await ctx.resume();
        } catch (err) {
            return;
        }
    }
    if (ctx.state !== 'running') return;

    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.5, t0);
    master.connect(ctx.destination);

    // 1. Airy riser — filtered noise sweeping upward
    const riserDur = 0.9;
    const frames = Math.floor(ctx.sampleRate * riserDur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.1;
    band.frequency.setValueAtTime(320, t0);
    band.frequency.exponentialRampToValueAtTime(5400, t0 + riserDur);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, t0);
    noiseGain.gain.exponentialRampToValueAtTime(0.16, t0 + riserDur * 0.8);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + riserDur);
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(t0);
    noise.stop(t0 + riserDur);

    // 2. Impact — low sub drop right as the logo lands
    const hit = t0 + 0.45;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, hit);
    sub.frequency.exponentialRampToValueAtTime(44, hit + 0.55);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, hit);
    subGain.gain.exponentialRampToValueAtTime(0.4, hit + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, hit + 0.8);
    sub.connect(subGain);
    subGain.connect(master);
    sub.start(hit);
    sub.stop(hit + 0.85);

    // 3. Studio chime — falling arpeggio in the brand key
    [523.25, 659.25, 987.77].forEach((freq, index) => {
        const at = hit + index * 0.12;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, at);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.1, at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
        osc.connect(gain);
        gain.connect(master);
        osc.start(at);
        osc.stop(at + 1.15);
    });

    // 4. Soft pad underneath the splash
    const pad = ctx.createOscillator();
    pad.type = 'sine';
    pad.frequency.setValueAtTime(130.81, t0);
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, t0);
    padGain.gain.exponentialRampToValueAtTime(0.07, t0 + 0.3);
    padGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.9);
    pad.connect(padGain);
    padGain.connect(master);
    pad.start(t0);
    pad.stop(t0 + 2);
}

// Attempts to start the context immediately so the intro does not wait for a click.
function primeIntroAudio() {
    const ctx = getIntroAudioContext();
    if (!ctx) return;
    if (ctx.state === 'running') return;
    ctx.resume().catch(() => { /* waits for a user gesture */ });
}

let introSoundPlayed = false;

function startIntroSound() {
    if (!introSoundEnabled() || introSoundPlayed) return;
    const ctx = getIntroAudioContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
        introSoundPlayed = true;
        playIntroSound();
        return;
    }
    // Try to resume right away (works when the browser already trusts the site).
    ctx.resume().then(() => {
        if (ctx.state === 'running' && !introSoundPlayed) {
            introSoundPlayed = true;
            playIntroSound();
        }
    }).catch(() => { /* still locked */ });

    // Otherwise play the moment the first interaction unlocks audio.
    const unlock = () => {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
        if (introSoundPlayed) return;
        introSoundPlayed = true;
        playIntroSound();
    };
    window.addEventListener('pointerdown', unlock, { once: true, capture: true });
    window.addEventListener('keydown', unlock, { once: true, capture: true });
    window.addEventListener('touchstart', unlock, { once: true, capture: true });
}

playIntroSplash();

(async function bootApp() {
    const statusEl = document.getElementById('boot-status');
    const fallbackTimer = setTimeout(() => {
        const bootEl = document.getElementById('boot-view');
        if (bootEl && !bootEl.classList.contains('hidden')) {
            showScreen('login-view');
            updateLoginConfigUI();
            setLoginAlert('Startup timed out. Please sign in again.', 'error');
        }
    }, 6000);

    try {
        const initialized = initSupabaseClient();
        const hadOAuthError = checkOAuthRedirectErrors();
        if (hadOAuthError) return;

        if (!initialized) {
            showScreen('login-view');
            updateLoginConfigUI();
            return;
        }

        if (statusEl) statusEl.textContent = 'Checking studio session...';
        await bindAuthAndCheckSession();
    } catch (err) {
        console.error('[Reptile Studio] Boot error:', err);
        showScreen('login-view');
        updateLoginConfigUI();
        setLoginAlert(`Initialization error: ${err.message || err}`, 'error');
    } finally {
        clearTimeout(fallbackTimer);
    }
})();