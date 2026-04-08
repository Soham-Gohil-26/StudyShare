/* ============================================================
   StudyShare — Authentication Module
   JWT helpers | Login | Register | Guard
   ─────────────────────────────────────────────────────────────
   LOAD ORDER: This file must load BEFORE api.js.
   api.js calls Auth.getToken() in its request interceptor.
   This file defers API calls to login/register time, when
   API is guaranteed to be loaded.
   ============================================================ */

const Auth = (() => {
  const TOKEN_KEY = 'ss_token';
  const USER_KEY  = 'ss_user';

  /* ── Storage ── */
  function getToken()  { return localStorage.getItem(TOKEN_KEY); }
  function getUser()   { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; } }
  function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
  function setUser(u)  { localStorage.setItem(USER_KEY, JSON.stringify(u)); }

  /** Clear auth data without redirect — for programmatic use */
  function clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function isLoggedIn() { return !!getToken(); }

  /* ── Route Guards ── */
  function requireAuth() {
    if (!isLoggedIn()) {
      window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname + window.location.search);
    }
  }

  function requireGuest() {
    if (isLoggedIn()) window.location.href = 'dashboard.html';
  }

  /* ── Login ── */
  async function login(email, password) {
    const data = await API.auth.login({ email, password });
    setToken(data.token);
    setUser(data.user);
    return data;
  }

  /* ── Register ── */
  async function register(payload) {
    const data = await API.auth.register(payload);
    setToken(data.token);
    setUser(data.user);
    return data;
  }

  /* ── Logout (clears + redirects to login) ── */
  function logout() {
    clear();
    window.location.href = 'login.html';
  }

  /* ── Populate nav with user info ── */
  function hydrateNavbar() {
    const user = getUser();
    if (!user) return;

    const avatarEl = document.getElementById('nav-avatar');
    const nameEl   = document.getElementById('nav-user-name');
    const emailEl  = document.getElementById('nav-user-email');

    if (avatarEl) {
      if (user.avatarUrl) {
        avatarEl.style.backgroundImage = `url(${user.avatarUrl})`;
        avatarEl.style.backgroundSize  = 'cover';
        avatarEl.textContent = '';
      } else {
        avatarEl.textContent = (user.name || 'U')[0].toUpperCase();
      }
    }
    if (nameEl)  nameEl.textContent  = user.name  || '';
    if (emailEl) emailEl.textContent = user.email || '';
  }

  /* ── Attach logout button ── */
  function attachLogout(btnId = 'logout-btn') {
    const btn = document.getElementById(btnId);
    if (btn) btn.addEventListener('click', logout);
  }

  return {
    getToken, getUser, setToken, setUser, clear,
    isLoggedIn, requireAuth, requireGuest,
    login, register, logout, hydrateNavbar, attachLogout,
  };
})();

window.Auth = Auth;
