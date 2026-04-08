/* ============================================================
   StudyShare UI Utility — JavaScript Helpers
   Toast | Modal | Loader | Scroll Reveal | Tag Input | Dropdown
   DOM Helpers | Escape | Format
   ============================================================ */

/* ── XSS-safe HTML Escaping ─────────────────────────────── */
function escapeHTML(str) {
  if (str == null) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

/* ── Central DOM Helpers ─────────────────────────────────── */
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text ?? '';
}

function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html ?? '';
}

function setFieldVal(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value ?? '';
}

function setHref(id, href) {
  const el = document.getElementById(id);
  if (el) el.href = href ?? '#';
}

function setBadge(id, text, className) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text ?? '';
  el.className = `badge ${className || ''}`;
}

function updateCount(el, delta) {
  if (!el) return;
  const current = parseInt(el.textContent.replace(/,/g, '') || '0', 10);
  el.textContent = Math.max(0, current + delta).toLocaleString();
}

/* ── Reusable Skeleton / Empty / Error State Builders ──── */
function skeletonCards(count, height) {
  return Array(count).fill(0).map(() =>
    `<div class="skeleton-card"><div class="skeleton" style="height:${escapeHTML(height)};border-radius:0;"></div>
    <div style="padding:var(--sp-3);display:flex;flex-direction:column;gap:6px;">
      <div class="skeleton" style="height:14px;width:80%;"></div>
      <div class="skeleton" style="height:10px;width:50%;"></div>
    </div></div>`
  ).join('');
}

function emptyState(icon, title, action = '') {
  return `<div class="empty-state" style="grid-column:1/-1;padding:var(--sp-8);">
    <div class="empty-icon">${escapeHTML(icon)}</div>
    <div class="empty-title">${escapeHTML(title)}</div>
    ${action}
  </div>`;
}

function errorState(message, retryExpr) {
  return `<div class="empty-state" style="grid-column:1/-1;padding:var(--sp-8);">
    <div class="empty-icon">⚠️</div>
    <div class="empty-title">Could not load data</div>
    <p class="empty-sub">${escapeHTML(message)}</p>
    <button type="button" class="btn btn-secondary btn-sm" style="margin-top:var(--sp-3);" onclick="${escapeHTML(retryExpr)}">Retry</button>
  </div>`;
}

/* ── Toast Notifications ─────────────────────────────────── */
const Toast = {
  container: null,

  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', duration = 3000) {
    if (!this.container) this.init();

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'toast-icon';
    iconSpan.textContent = icons[type] || icons.info;

    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;

    toast.appendChild(iconSpan);
    toast.appendChild(msgSpan);
    this.container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideInRight 0.3s ease reverse';
      setTimeout(() => toast.remove(), 280);
    }, duration);
  },

  success(msg) { this.show(msg, 'success'); },
  error(msg)   { this.show(msg, 'error'); },
  info(msg)    { this.show(msg, 'info'); },
  warning(msg) { this.show(msg, 'warning'); },
};

/* ── Modal ───────────────────────────────────────────────── */
const Modal = {
  open(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  close(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  closeAll() {
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    document.body.style.overflow = '';
  },

  confirm(message, title = 'Confirm') {
    return new Promise((resolve) => {
      const id = 'confirm-modal-' + Date.now();
      const html = `
        <div class="modal-overlay" id="${id}">
          <div class="modal animate-scale-in">
            <button type="button" class="modal-close" id="${id}-cancel"><i class="fas fa-times"></i></button>
            <div class="modal-title">${escapeHTML(title)}</div>
            <p class="text-muted text-sm">${escapeHTML(message)}</p>
            <div class="flex gap-3 mt-6">
              <button type="button" class="btn btn-secondary" id="${id}-cancel2">Cancel</button>
              <button type="button" class="btn btn-primary" id="${id}-confirm">Confirm</button>
            </div>
          </div>
        </div>`;
      document.body.insertAdjacentHTML('beforeend', html);
      const overlay = document.getElementById(id);
      requestAnimationFrame(() => overlay.classList.add('active'));

      const cleanup = (result) => {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
        resolve(result);
      };

      document.getElementById(id + '-confirm').onclick = () => cleanup(true);
      document.getElementById(id + '-cancel').onclick  = () => cleanup(false);
      document.getElementById(id + '-cancel2').onclick = () => cleanup(false);
      overlay.onclick = (e) => { if (e.target === overlay) cleanup(false); };
    });
  },
};

/* ── Page Loader ─────────────────────────────────────────── */
const Loader = {
  el: null,

  show() {
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.id = 'page-loader';
      this.el.innerHTML = '<div class="loader-ring"></div>';
      document.body.appendChild(this.el);
    }
    this.el.style.opacity = '1';
    this.el.style.pointerEvents = 'all';
  },

  hide() {
    if (this.el) {
      this.el.style.opacity = '0';
      this.el.style.pointerEvents = 'none';
    }
  },
};

/* ── Scroll Reveal ───────────────────────────────────────── */
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, index * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  elements.forEach(el => observer.observe(el));
}

/* ── Stat Counter Animation (null-safe) ──────────────────── */
function animateCounter(el, target, duration = 1500, prefix = '', suffix = '') {
  if (!el) return;
  target = Number(target) || 0;
  const start = 0;
  let startTime = null;
  const step = (timestamp) => {
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = prefix + Math.floor(eased * (target - start) + start).toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target  = parseInt(el.dataset.counter, 10);
        const prefix  = el.dataset.prefix || '';
        const suffix  = el.dataset.suffix || '';
        const duration = parseInt(el.dataset.duration || 1500, 10);
        animateCounter(el, target, duration, prefix, suffix);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => observer.observe(c));
}

/* ── Tag Input ───────────────────────────────────────────── */
function initTagInput(wrapperId, inputId, hiddenInputId) {
  const wrapper     = document.getElementById(wrapperId);
  const realInput   = document.getElementById(inputId);
  const hiddenInput = document.getElementById(hiddenInputId);
  if (!wrapper || !realInput) return;

  const tags = new Set();

  function renderTags() {
    wrapper.querySelectorAll('.tag-item').forEach(t => t.remove());
    tags.forEach(tag => {
      const span = document.createElement('span');
      span.className = 'tag-item';

      const textNode = document.createTextNode(tag);
      span.appendChild(textNode);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-remove';
      btn.dataset.tag = tag;
      btn.textContent = '×';
      span.appendChild(btn);

      wrapper.insertBefore(span, realInput);
    });
    if (hiddenInput) hiddenInput.value = [...tags].join(',');
  }

  function addTag(value) {
    const trimmed = value.trim().toLowerCase();
    if (trimmed && !tags.has(trimmed) && tags.size < 8) {
      tags.add(trimmed);
      renderTags();
    }
    realInput.value = '';
  }

  realInput.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ',') && realInput.value) {
      e.preventDefault();
      addTag(realInput.value);
    }
    if (e.key === 'Backspace' && !realInput.value && tags.size > 0) {
      const last = [...tags].pop();
      tags.delete(last);
      renderTags();
    }
  });

  wrapper.addEventListener('click', (e) => {
    if (e.target.classList.contains('tag-remove')) {
      tags.delete(e.target.dataset.tag);
      renderTags();
    } else {
      realInput.focus();
    }
  });
}

/* ── Sidebar Toggle ──────────────────────────────────────── */
function initSidebarToggle(toggleBtnId) {
  const btn     = document.getElementById(toggleBtnId);
  const sidebar = document.querySelector('.app-sidebar');
  if (!btn || !sidebar) return;

  btn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });

  // Close on outside click (mobile)
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 &&
        sidebar.classList.contains('open') &&
        !sidebar.contains(e.target) &&
        !btn.contains(e.target)) {
      sidebar.classList.remove('open');
    }
  });
}

/* ── User Dropdown ───────────────────────────────────────── */
function initUserDropdown(avatarId, menuId) {
  const avatar = document.getElementById(avatarId);
  const menu   = document.getElementById(menuId);
  if (!avatar || !menu) return;

  avatar.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('open');
  });

  document.addEventListener('click', () => menu.classList.remove('open'));
}

/* ── Filter Chip Toggle ──────────────────────────────────── */
function initFilterChips() {
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => chip.classList.toggle('active'));
  });
}

/* ── Drag & Drop Upload Zone ─────────────────────────────── */
function initDropZone(dropZoneId, fileInputId, onFilesSelected) {
  const zone  = document.getElementById(dropZoneId);
  const input = document.getElementById(fileInputId);
  if (!zone) return;

  ['dragenter', 'dragover'].forEach(evt => {
    zone.addEventListener(evt, (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    zone.addEventListener(evt, (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
    });
  });

  zone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length && onFilesSelected) onFilesSelected(files);
  });

  zone.addEventListener('click', () => input && input.click());

  if (input) {
    input.addEventListener('change', () => {
      if (input.files.length && onFilesSelected) onFilesSelected(input.files);
    });
  }
}

/* ── Format File Size ────────────────────────────────────── */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/* ── Time Ago ────────────────────────────────────────────── */
function timeAgo(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  const seconds = Math.floor((Date.now() - date) / 1000);
  const intervals = [
    [31536000, 'year'], [2592000, 'month'], [604800, 'week'],
    [86400, 'day'], [3600, 'hour'], [60, 'minute']
  ];
  for (const [sec, unit] of intervals) {
    const count = Math.floor(seconds / sec);
    if (count >= 1) return `${count} ${unit}${count > 1 ? 's' : ''} ago`;
  }
  return 'Just now';
}

/* ── Debounce ────────────────────────────────────────────── */
function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/* ── Resource Type Badge ─────────────────────────────────── */
function getTypeBadgeClass(type) {
  const map = { PDF: 'badge-type-pdf', NOTE: 'badge-type-note', LINK: 'badge-type-link', IMAGE: 'badge-type-image' };
  return map[type?.toUpperCase()] || 'badge-type-note';
}

/* ── Subject Gradient ────────────────────────────────────── */
function getSubjectGradient(subject) {
  const map = {
    'mathematics':      'var(--grad-primary)',
    'physics':          'var(--grad-gold)',
    'computer science': 'var(--grad-teal)',
    'chemistry':        'var(--grad-rose)',
    'biology':          'var(--grad-emerald)',
    'economics':        'var(--grad-gold)',
    'engineering':      'var(--grad-teal)',
  };
  return map[subject?.toLowerCase()] || 'var(--grad-primary)';
}

/* ── Resource Type Icon ──────────────────────────────────── */
function getTypeIcon(type) {
  const icons = { PDF: '📄', NOTE: '📝', LINK: '🔗', IMAGE: '🖼️' };
  return icons[type?.toUpperCase()] || '📁';
}

/* ── Build Resource Card HTML (XSS-safe) ─────────────────── */
function buildResourceCard(resource) {
  const gradient = getSubjectGradient(resource.subject);
  const badge    = getTypeBadgeClass(resource.type);
  const id       = parseInt(resource.id, 10) || 0;
  return `
    <div class="resource-card reveal" onclick="location.href='resource.html?id=${id}'">
      <div class="resource-thumbnail" style="background: ${gradient}">
        <span class="resource-thumbnail-icon">${getTypeIcon(resource.type)}</span>
        <span class="badge ${escapeHTML(badge)}" style="position:absolute; top:10px; left:10px;">${escapeHTML(resource.type)}</span>
      </div>
      <div class="resource-body">
        <div class="resource-title">${escapeHTML(resource.title)}</div>
        <div class="resource-meta">
          <span class="badge badge-primary">${escapeHTML(resource.subject)}</span>
        </div>
        <div class="resource-uploader">
          <div class="uploader-avatar">${escapeHTML(resource.uploader?.name?.[0] || '?')}</div>
          <span>${escapeHTML(resource.uploader?.name || 'Unknown')}</span>
        </div>
        <div class="resource-stats">
          <span class="resource-stat-item"><i class="fas fa-download"></i> ${parseInt(resource.downloadCount, 10) || 0}</span>
          <span class="resource-stat-item"><i class="fas fa-heart"></i> ${parseInt(resource.likeCount, 10) || 0}</span>
          <span class="resource-stat-item"><i class="fas fa-bookmark"></i> ${parseInt(resource.bookmarkCount, 10) || 0}</span>
        </div>
      </div>
      <div class="resource-actions">
        <button type="button" class="resource-action-btn" title="Download" onclick="event.stopPropagation(); downloadResource(${id})">
          <i class="fas fa-download"></i>
        </button>
        <button type="button" class="resource-action-btn" title="Bookmark" onclick="event.stopPropagation(); toggleBookmark(${id}, this)">
          <i class="fas fa-bookmark"></i>
        </button>
      </div>
    </div>`;
}

/* ── Download Helper (popup-blocker safe) ────────────────── */
function downloadResource(resourceId) {
  const a = document.createElement('a');
  a.href = API.resources.downloadUrl(resourceId);
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ── Set Active Nav Item ─────────────────────────────────── */
function setActiveNav() {
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.sidebar-nav-item').forEach(item => {
    const href = item.getAttribute('href');
    if (href && href.includes(path)) item.classList.add('active');
  });
}

/* ── Init Global ─────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  Toast.init();
  initScrollReveal();
  initCounters();
  initFilterChips();
  setActiveNav();

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) Modal.close(overlay.id);
    });
  });
});

/* ── Exports (for modules) ───────────────────────────────── */
if (typeof module !== 'undefined') {
  module.exports = {
    escapeHTML, setText, setHTML, setFieldVal, setHref, setBadge, updateCount,
    skeletonCards, emptyState, errorState,
    Toast, Modal, Loader, initScrollReveal, initCounters,
    initTagInput, initSidebarToggle, initUserDropdown, initDropZone,
    buildResourceCard, downloadResource, formatBytes, timeAgo, debounce,
    getSubjectGradient, getTypeBadgeClass, getTypeIcon, animateCounter,
  };
}
