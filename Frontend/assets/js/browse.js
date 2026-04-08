/* ============================================================
   StudyShare — Browse Page JS
   Fully API-driven. No mock data.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  if (Auth.isLoggedIn()) {
    Auth.hydrateNavbar();
    Auth.attachLogout('logout-btn');
    Auth.attachLogout('logout-dropdown');
  }

  initSidebarToggle('sidebar-toggle');
  initUserDropdown('nav-avatar', 'user-menu');

  // Pre-fill from URL params
  const params = new URLSearchParams(window.location.search);
  const initialQuery   = params.get('q')       || '';
  const initialSubject = params.get('subject') || '';
  const initialSort    = params.get('sort')    || 'newest';

  if (initialQuery)   setFieldVal('browse-search', initialQuery);
  if (initialSubject) setFieldVal('filter-subject', initialSubject);
  if (initialSort)    setFieldVal('filter-sort',    initialSort);

  loadResources({ q: initialQuery, subject: initialSubject, sort: initialSort });

  // ── Search (debounced) ──
  document.getElementById('browse-search')?.addEventListener('input', debounce(() => {
    currentPage = 0;
    doSearch();
  }, 400));

  // ── Apply / Clear Filters ──
  document.getElementById('apply-filters')?.addEventListener('click', () => {
    currentPage = 0;
    doSearch();
  });

  document.getElementById('clear-filters')?.addEventListener('click', () => {
    setFieldVal('filter-subject', '');
    setFieldVal('filter-sort', 'newest');
    setFieldVal('filter-college', '');
    setFieldVal('browse-search', '');
    document.querySelectorAll('.filter-chip.active').forEach(c => c.classList.remove('active'));
    const firstYear = document.querySelectorAll('[name="year"]')[0];
    if (firstYear) firstYear.checked = true;
    currentPage = 0;
    loadResources({});
  });

  // ── View toggle ──
  document.getElementById('view-grid')?.addEventListener('click', () => {
    document.getElementById('resources-grid').className = 'resources-grid';
    document.getElementById('view-grid').classList.add('active');
    document.getElementById('view-list').classList.remove('active');
  });

  document.getElementById('view-list')?.addEventListener('click', () => {
    document.getElementById('resources-grid').className = 'resources-grid resources-list';
    document.getElementById('view-list').classList.add('active');
    document.getElementById('view-grid').classList.remove('active');
  });

  // ── Navbar search ──
  document.getElementById('navbar-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      setFieldVal('browse-search', e.target.value.trim());
      currentPage = 0;
      doSearch();
    }
  });
});

let currentPage = 0;
let totalPages  = 0;
const PAGE_SIZE = 9;

function doSearch() {
  const q       = document.getElementById('browse-search')?.value.trim()  || '';
  const subject = document.getElementById('filter-subject')?.value         || '';
  const sort    = document.getElementById('filter-sort')?.value            || 'newest';
  const college = document.getElementById('filter-college')?.value.trim() || '';
  const year    = document.querySelector('[name="year"]:checked')?.value   || '';
  const types   = [...document.querySelectorAll('.filter-chip.active')].map(c => c.dataset.type).join(',');
  loadResources({ q, subject, sort, college, year, type: types });
}

async function loadResources(params = {}) {
  const grid  = document.getElementById('resources-grid');
  const count = document.getElementById('results-count');
  if (!grid) return;

  // Show skeletons
  grid.innerHTML = Array(6).fill(0).map(() => `
    <div class="skeleton-card">
      <div class="skeleton" style="height:160px;border-radius:0;"></div>
      <div style="padding:var(--sp-4);display:flex;flex-direction:column;gap:8px;">
        <div class="skeleton" style="height:14px;width:80%;"></div>
        <div class="skeleton" style="height:10px;width:50%;"></div>
      </div>
    </div>`).join('');
  if (count) count.textContent = 'Loading…';

  try {
    const resp = await API.resources.list({
      ...params,
      page: currentPage,
      size: PAGE_SIZE,
    });

    const resources = Array.isArray(resp) ? resp : (resp.content ?? []);
    const total     = resp.totalElements ?? resources.length;
    totalPages      = Math.ceil(total / PAGE_SIZE);

    if (count) count.textContent = `${total.toLocaleString()} resource${total !== 1 ? 's' : ''} found`;

    if (!resources.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;padding:var(--sp-16);">
          <div class="empty-icon">🔍</div>
          <div class="empty-title">No resources found</div>
          <p class="empty-sub">Try adjusting your filters or search query.</p>
        </div>`;
      renderPagination(0, PAGE_SIZE);
      return;
    }

    grid.innerHTML = resources.map(r => buildResourceCard(r)).join('');
    setTimeout(() => initScrollReveal(), 100);
    renderPagination(total, PAGE_SIZE);

  } catch (err) {
    console.error('[Browse] loadResources failed:', err.message);
    if (count) count.textContent = '';
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;padding:var(--sp-16);">
        <div class="empty-icon">⚠️</div>
        <div class="empty-title">Could not load resources</div>
        <p class="empty-sub">${escapeHTML(err.message)}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:var(--sp-4);" onclick="doSearch()">Retry</button>
      </div>`;
    renderPagination(0, PAGE_SIZE);
  }
}

function renderPagination(total, size) {
  const pages = Math.ceil(total / size);
  const pg    = document.getElementById('pagination');
  if (!pg) return;
  if (pages <= 1) { pg.innerHTML = ''; return; }

  let html = `<button type="button" class="page-btn" onclick="goPage(${currentPage - 1})" ${currentPage === 0 ? 'disabled' : ''}>
    <i class="fas fa-chevron-left"></i></button>`;

  for (let i = 0; i < pages; i++) {
    if (pages > 7 && Math.abs(i - currentPage) > 2 && i !== 0 && i !== pages - 1) {
      if (Math.abs(i - currentPage) === 3) html += `<span class="page-btn" style="cursor:default;">…</span>`;
      continue;
    }
    html += `<button type="button" class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goPage(${i})">${i + 1}</button>`;
  }

  html += `<button type="button" class="page-btn" onclick="goPage(${currentPage + 1})" ${currentPage >= pages - 1 ? 'disabled' : ''}>
    <i class="fas fa-chevron-right"></i></button>`;

  pg.innerHTML = html;
}

function goPage(n) {
  // Bounds check: clamp n to valid range
  n = Math.max(0, Math.min(n, totalPages - 1));
  if (n === currentPage) return; // no-op if same page
  currentPage = n;
  doSearch();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── Bookmark toggle (called from card buttons) ── */
async function toggleBookmark(resourceId, btn) {
  if (!Auth.isLoggedIn()) {
    Toast.info('Please log in to bookmark resources.');
    return;
  }
  try {
    if (btn.classList.contains('bookmarked')) {
      await API.bookmarks.remove(resourceId);
      btn.classList.remove('bookmarked');
      btn.title = 'Bookmark';
    } else {
      await API.bookmarks.add(resourceId);
      btn.classList.add('bookmarked');
      btn.title = 'Bookmarked';
    }
  } catch (err) {
    Toast.error(err.message || 'Action failed');
  }
}
