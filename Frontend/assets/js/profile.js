/* ============================================================
   StudyShare — Profile Page JS
   Fully API-driven. No mock data.
   ============================================================ */

Auth.requireAuth();

document.addEventListener('DOMContentLoaded', async () => {
  Auth.hydrateNavbar();
  Auth.attachLogout('logout-btn');
  Auth.attachLogout('logout-dropdown');
  initSidebarToggle('sidebar-toggle');
  initUserDropdown('nav-avatar', 'user-menu');

  const params = new URLSearchParams(window.location.search);
  const userId = params.get('userId');
  const isSelf = !userId || userId === String(Auth.getUser()?.id);
  const tabParam = params.get('tab');

  await loadProfile(userId, isSelf);
  if (tabParam) switchTab(tabParam);

  document.getElementById('edit-profile-btn')?.addEventListener('click', () => switchTab('settings'));
  document.getElementById('settings-form')?.addEventListener('submit', saveSettings);
  document.getElementById('password-form')?.addEventListener('submit', changePassword);

  document.getElementById('avatar-edit-btn')?.addEventListener('click', () =>
    document.getElementById('avatar-input')?.click()
  );
  document.getElementById('avatar-input')?.addEventListener('change', uploadAvatar);

  document.getElementById('delete-account-btn')?.addEventListener('click', async () => {
    const confirmed = await Modal.confirm(
      'This will permanently delete your account and all your uploads. This action cannot be undone.',
      '⚠️ Delete Account'
    );
    if (!confirmed) return;
    try {
      await API.users.deleteAccount(Auth.getUser().id);
      // Use clear() (no redirect) then manually redirect to index
      Auth.clear();
      window.location.href = 'index.html';
    } catch (err) {
      Toast.error(err.message || 'Could not delete account.');
    }
  });
});

/* ─────────────────────────────────────────────────────── */
/* LOAD PROFILE                                            */
/* ─────────────────────────────────────────────────────── */
async function loadProfile(userId, isSelf) {
  showProfileSkeleton();
  try {
    const user = userId ? await API.users.getById(userId) : await API.auth.me();
    renderProfile(user, isSelf);
    await Promise.all([
      loadUploads(userId || user.id),
      isSelf ? loadBookmarks() : Promise.resolve(),
    ]);
  } catch (err) {
    console.error('[Profile] loadProfile failed:', err.message);
    showProfileError(err.message);
  }
}

function showProfileSkeleton() {
  setText('profile-name', '…');
  ['pstat-uploads', 'pstat-downloads', 'pstat-likes'].forEach(id => setText(id, '—'));
}

function renderProfile(user, isSelf) {
  const initial = (user.name || 'U')[0].toUpperCase();
  setText('profile-avatar',  initial);
  setText('profile-name',    user.name || '—');
  setHTML('profile-college', `<i class="fas fa-university" style="margin-right:6px;color:var(--primary);"></i>${escapeHTML(user.college || '—')} · Year ${escapeHTML(String(user.year || '—'))}`);

  // Stats
  const uploads   = user.uploadCount   ?? user.uploads   ?? 0;
  const downloads = user.downloadCount ?? user.downloads ?? 0;
  const likes     = user.likeCount     ?? user.likes     ?? 0;

  animateCounter(document.getElementById('pstat-uploads'),   uploads,   1000);
  animateCounter(document.getElementById('pstat-downloads'), downloads, 1000);
  animateCounter(document.getElementById('pstat-likes'),     likes,     1000);

  // Member since
  if (user.createdAt) {
    const joined = new Date(user.createdAt);
    setText('member-since', joined.toLocaleDateString('en-US', { year: 'numeric', month: 'long' }));
    setText('member-ago',   timeAgo(user.createdAt) + ' joined');
  }

  // Pre-fill settings (own profile only)
  if (isSelf) {
    setFieldVal('settings-name',    user.name    || '');
    setFieldVal('settings-email',   user.email   || '');
    setFieldVal('settings-college', user.college || '');
    setFieldVal('settings-bio',     user.bio     || '');
    const yearSel = document.getElementById('settings-year');
    if (yearSel) yearSel.value = user.year || '';
  } else {
    document.getElementById('edit-profile-btn')?.remove();
    const settingsTab = document.querySelector('[data-tab="settings"]');
    if (settingsTab) settingsTab.style.display = 'none';
  }
}

/* ─────────────────────────────────────────────────────── */
/* UPLOADS TAB                                             */
/* ─────────────────────────────────────────────────────── */
async function loadUploads(userId) {
  const grid = document.getElementById('uploads-grid');
  if (!grid) return;

  grid.innerHTML = skeletonCards(2, '120px');

  try {
    const resp    = await API.resources.list({ uploaderId: userId, page: 0, size: 12 });
    const uploads = Array.isArray(resp) ? resp : (resp.content ?? []);

    if (!uploads.length) {
      grid.innerHTML = emptyState('📤', 'No uploads yet', `<a href="upload.html" class="btn btn-primary btn-sm" style="margin-top:var(--sp-3);">Upload First Resource</a>`);
      return;
    }
    grid.innerHTML = uploads.map(r => buildResourceCard(r)).join('');
    setTimeout(() => initScrollReveal(), 100);
  } catch (err) {
    console.error('[Profile] loadUploads failed:', err.message);
    grid.innerHTML = emptyState('📤', 'No uploads yet', `<a href="upload.html" class="btn btn-primary btn-sm" style="margin-top:var(--sp-3);">Upload First Resource</a>`);
  }
}

/* ─────────────────────────────────────────────────────── */
/* BOOKMARKS TAB                                           */
/* ─────────────────────────────────────────────────────── */
async function loadBookmarks() {
  const grid = document.getElementById('bookmarks-grid');
  if (!grid) return;

  grid.innerHTML = skeletonCards(2, '120px');

  try {
    const resp      = await API.bookmarks.list();
    const bookmarks = Array.isArray(resp) ? resp : (resp.content ?? []);

    if (!bookmarks.length) {
      grid.innerHTML = emptyState('🔖', 'No bookmarks yet', `<a href="browse.html" class="btn btn-primary btn-sm" style="margin-top:var(--sp-3);">Browse Resources</a>`);
      return;
    }
    grid.innerHTML = bookmarks.map(r => buildResourceCard(r)).join('');
  } catch (err) {
    console.error('[Profile] loadBookmarks failed:', err.message);
    grid.innerHTML = emptyState('🔖', 'No bookmarks yet', `<a href="browse.html" class="btn btn-primary btn-sm" style="margin-top:var(--sp-3);">Browse Resources</a>`);
  }
}

/* ─────────────────────────────────────────────────────── */
/* TAB SWITCHING                                           */
/* ─────────────────────────────────────────────────────── */
function switchTab(tabName) {
  document.querySelectorAll('[data-tab]').forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');
  ['uploads', 'bookmarks', 'settings'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    if (el) el.classList.toggle('hidden', t !== tabName);
  });
}

/* ─────────────────────────────────────────────────────── */
/* SETTINGS                                               */
/* ─────────────────────────────────────────────────────── */
async function saveSettings(e) {
  e.preventDefault();
  const btn    = document.getElementById('save-settings-btn');
  const text   = document.getElementById('save-text');
  const loader = document.getElementById('save-loader');

  if (btn)    btn.disabled = true;
  if (text)   text.classList.add('hidden');
  if (loader) loader.classList.remove('hidden');

  const payload = {
    name:    document.getElementById('settings-name')?.value.trim(),
    email:   document.getElementById('settings-email')?.value.trim(),
    college: document.getElementById('settings-college')?.value.trim(),
    year:    parseInt(document.getElementById('settings-year')?.value || '1', 10),
    bio:     document.getElementById('settings-bio')?.value.trim(),
  };

  try {
    const updated = await API.users.update(Auth.getUser().id, payload);
    const merged  = { ...Auth.getUser(), ...(updated || payload) };
    Auth.setUser(merged);
    Auth.hydrateNavbar();
    setText('profile-name', merged.name);
    Toast.success('Profile updated successfully!');
  } catch (err) {
    Toast.error(err.message || 'Could not save profile. Please try again.');
  } finally {
    if (btn)    btn.disabled = false;
    if (text)   text.classList.remove('hidden');
    if (loader) loader.classList.add('hidden');
  }
}

/* ─────────────────────────────────────────────────────── */
/* CHANGE PASSWORD                                         */
/* ─────────────────────────────────────────────────────── */
async function changePassword(e) {
  e.preventDefault();
  const currentPass  = document.getElementById('pw-current')?.value;
  const newPass      = document.getElementById('pw-new')?.value;
  const confirmPass  = document.getElementById('pw-confirm')?.value; // renamed: was shadowing window.confirm

  if (!currentPass || !newPass || !confirmPass) { Toast.warning('All fields are required.'); return; }
  if (newPass.length < 8)     { Toast.warning('New password must be at least 8 characters.'); return; }
  if (newPass !== confirmPass) { Toast.warning('Passwords do not match.'); return; }

  const btn = e.target.querySelector('[type="submit"]');
  if (btn) btn.disabled = true;

  try {
    await API.users.changePassword(Auth.getUser().id, { currentPassword: currentPass, newPassword: newPass });
    Toast.success('Password updated successfully!');
    document.getElementById('password-form')?.reset();
  } catch (err) {
    Toast.error(err.message || 'Password change failed. Check your current password.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ─────────────────────────────────────────────────────── */
/* AVATAR UPLOAD                                           */
/* ─────────────────────────────────────────────────────── */
async function uploadAvatar(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { Toast.error('Please select an image file.'); return; }
  if (file.size > 5 * 1024 * 1024)    { Toast.error('Avatar must be smaller than 5 MB.'); return; }

  // Immediate preview
  const reader = new FileReader();
  reader.onload = (ev) => {
    const avatar = document.getElementById('profile-avatar');
    if (avatar) {
      avatar.style.backgroundImage   = `url(${ev.target.result})`;
      avatar.style.backgroundSize    = 'cover';
      avatar.style.backgroundPosition = 'center';
      avatar.textContent = '';
    }
  };
  reader.readAsDataURL(file);

  const fd = new FormData();
  fd.append('avatar', file);

  try {
    await API.users.uploadAvatar(Auth.getUser().id, fd);
    Toast.success('Avatar updated!');
  } catch (err) {
    Toast.error(err.message || 'Failed to upload avatar.');
  }
}

/* ─────────────────────────────────────────────────────── */
/* HELPERS (page-specific error display)                   */
/* ─────────────────────────────────────────────────────── */
function showProfileError(message) {
  const container = document.querySelector('.profile-header') || document.querySelector('.main-content');
  if (container) {
    container.innerHTML = `
      <div class="empty-state" style="padding:var(--sp-12);">
        <div class="empty-icon">👤</div>
        <div class="empty-title">Could not load profile</div>
        <p class="empty-sub">Please check that the backend is running and try refreshing the page.</p>
      </div>`;
  }
}
