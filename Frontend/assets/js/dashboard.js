/* ============================================================
   StudyShare — Dashboard Page JS
   Fully API-driven. No mock data.
   ============================================================ */

Auth.requireAuth();

document.addEventListener('DOMContentLoaded', async () => {
  Auth.hydrateNavbar();
  Auth.attachLogout('logout-btn');
  Auth.attachLogout('logout-dropdown');
  initSidebarToggle('sidebar-toggle');
  initUserDropdown('nav-avatar', 'user-menu');

  // ── Greeting ──
  const user = Auth.getUser();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = user?.name?.split(' ')[0] || 'Scholar';
  setText('greeting', `${greeting}, ${name}! 👋`);
  const dateEl = document.getElementById('page-date');
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  // ── Navbar search redirect ──
  document.getElementById('navbar-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      window.location.href = `browse.html?q=${encodeURIComponent(e.target.value.trim())}`;
    }
  });

  // ── Load all sections in parallel ──
  showSkeletons();
  await Promise.all([loadStats(), loadRecentUploads(), loadTrending()]);
  await loadChartData('week');
});

/* ── Skeleton helpers ── */
function showSkeletons() {
  const statIds = ['stat-uploads', 'stat-downloads', 'stat-likes', 'stat-bookmarks'];
  statIds.forEach(id => setText(id, '—'));
}

/* ─────────────────────────────────────────────────────── */
/* STATS                                                   */
/* ─────────────────────────────────────────────────────── */
async function loadStats() {
  try {
    const stats = await API.dashboard.stats();
    const map = {
      'stat-uploads':   stats.uploads   ?? 0,
      'stat-downloads': stats.downloads ?? 0,
      'stat-likes':     stats.likes     ?? 0,
      'stat-bookmarks': stats.bookmarks ?? 0,
    };
    for (const [id, val] of Object.entries(map)) {
      animateCounter(document.getElementById(id), val, 1200);
    }
    setText('bookmark-count', String(stats.bookmarks ?? 0));
  } catch (err) {
    console.error('[Dashboard] Stats failed:', err.message);
    showStatsError();
  }
}

function showStatsError() {
  ['stat-uploads', 'stat-downloads', 'stat-likes', 'stat-bookmarks'].forEach(id => setText(id, '—'));
}

/* ─────────────────────────────────────────────────────── */
/* RECENT UPLOADS                                          */
/* ─────────────────────────────────────────────────────── */
async function loadRecentUploads() {
  const container = document.getElementById('recent-uploads');
  if (!container) return;

  container.innerHTML = `<div class="skeleton" style="height:60px;border-radius:var(--radius-md);margin-bottom:8px;"></div>
    <div class="skeleton" style="height:60px;border-radius:var(--radius-md);margin-bottom:8px;"></div>
    <div class="skeleton" style="height:60px;border-radius:var(--radius-md);"></div>`;

  try {
    const data    = await API.resources.list({ page: 0, size: 5, sort: 'newest' });
    const uploads = Array.isArray(data) ? data : (data.content ?? []);

    if (!uploads.length) {
      container.innerHTML = `
        <div class="empty-state" style="padding:var(--sp-8);">
          <div class="empty-icon">📤</div>
          <div class="empty-title">No uploads yet</div>
          <p class="empty-sub">Share your first resource and help your peers.</p>
          <a href="upload.html" class="btn btn-primary btn-sm" style="margin-top:var(--sp-3);">Upload Now</a>
        </div>`;
      return;
    }

    container.innerHTML = uploads.map(r => {
      const id = parseInt(r.id, 10) || 0;
      return `
      <a href="resource.html?id=${id}" class="upload-item">
        <div class="upload-thumb" style="background:${getSubjectGradient(r.subject)}">${getTypeIcon(r.type)}</div>
        <div class="upload-info">
          <div class="upload-title">${escapeHTML(r.title)}</div>
          <div class="upload-meta">
            <span class="upload-stat"><i class="fas fa-download"></i> ${parseInt(r.downloadCount, 10) || 0}</span>
            <span class="upload-stat"><i class="fas fa-heart"></i> ${parseInt(r.likeCount, 10) || 0}</span>
            <span class="upload-stat">${escapeHTML(timeAgo(r.createdAt))}</span>
          </div>
        </div>
        <i class="fas fa-chevron-right" style="color:var(--on-surface-variant);font-size:0.8rem;"></i>
      </a>`;
    }).join('');
  } catch (err) {
    console.error('[Dashboard] Recent uploads failed:', err.message);
    container.innerHTML = `
      <div class="empty-state" style="padding:var(--sp-6);">
        <div class="empty-icon">⚠️</div>
        <div class="empty-title">Could not load uploads</div>
        <p class="empty-sub">${escapeHTML(err.message)}</p>
        <button type="button" class="btn btn-secondary btn-sm" style="margin-top:var(--sp-3);" onclick="loadRecentUploads()">Retry</button>
      </div>`;
  }
}

/* ─────────────────────────────────────────────────────── */
/* TRENDING (uses dashboard endpoint)                      */
/* ─────────────────────────────────────────────────────── */
async function loadTrending() {
  const container = document.getElementById('trending-list');
  if (!container) return;

  container.innerHTML = Array(5).fill(0).map(() =>
    `<div class="skeleton" style="height:50px;border-radius:var(--radius-md);margin-bottom:8px;"></div>`
  ).join('');

  try {
    const items = await API.dashboard.trending();
    const list  = Array.isArray(items) ? items : (items.content ?? []);

    if (!list.length) {
      container.innerHTML = '<p class="text-muted text-sm" style="padding:var(--sp-4);">No trending resources yet.</p>';
      return;
    }

    container.innerHTML = list.slice(0, 5).map((item, i) => {
      const id = parseInt(item.id, 10) || 0;
      const downloads = parseInt(item.downloadCount, 10) || 0;
      return `
      <a href="resource.html?id=${id}" class="trending-item">
        <span class="trending-rank ${i < 3 ? 'top' : ''}">0${i + 1}</span>
        <div class="trending-info">
          <div class="trending-title">${escapeHTML(item.title)}</div>
          <div class="trending-sub">${escapeHTML(item.subject || '')}</div>
        </div>
        <span class="trending-views">
          <i class="fas fa-download"></i>
          ${downloads > 999 ? ((downloads / 1000).toFixed(1) + 'k') : downloads}
        </span>
      </a>`;
    }).join('');
  } catch (err) {
    console.error('[Dashboard] Trending failed:', err.message);
    container.innerHTML = `<p class="text-muted text-sm" style="padding:var(--sp-4);">Could not load trending resources. <button type="button" class="btn btn-secondary btn-sm" onclick="loadTrending()">Retry</button></p>`;
  }
}

/* ─────────────────────────────────────────────────────── */
/* CHART  (fetched from backend, no hardcoded values)      */
/* ─────────────────────────────────────────────────────── */
let chartInstance = null;

async function loadChartData(period) {
  try {
    const data = await API.dashboard.chartData(period);
    renderChart(data, period);
  } catch (err) {
    console.error('[Dashboard] Chart data failed:', err.message);
    renderChartError();
  }
}

function switchChart(period) {
  document.querySelectorAll('[id^="tab-"]').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab-${period}`)?.classList.add('active');
  loadChartData(period);
}

function renderChart(data, period) {
  const ctx = document.getElementById('trends-chart');
  if (!ctx) return;

  const labels    = data.labels    ?? [];
  const uploads   = data.uploads   ?? [];
  const downloads = data.downloads ?? [];

  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Uploads',
          data: uploads,
          backgroundColor: 'rgba(132, 85, 239, 0.7)',
          borderColor: '#8455ef',
          borderWidth: 1,
          borderRadius: 6,
          order: 2,
        },
        {
          label: 'Downloads',
          data: downloads,
          type: 'line',
          fill: true,
          backgroundColor: 'rgba(132, 85, 239, 0.05)',
          borderColor: '#ba9eff',
          pointBackgroundColor: '#8455ef',
          pointRadius: 4,
          tension: 0.4,
          yAxisID: 'y1',
          order: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: '#aca7cc', font: { family: 'Manrope', size: 12 } } },
        tooltip: {
          backgroundColor: '#1e1b4b',
          borderColor: 'rgba(174,141,255,0.2)',
          borderWidth: 1,
          titleColor: '#e2e0f0',
          bodyColor: '#aca7cc',
        },
      },
      scales: {
        x: {
          grid: { color: 'rgba(71,68,100,0.25)' },
          ticks: { color: '#aca7cc', font: { family: 'Manrope' } },
        },
        y: {
          grid: { color: 'rgba(71,68,100,0.25)' },
          ticks: { color: '#aca7cc', font: { family: 'Manrope' } },
          min: 0,
        },
        y1: {
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: { color: '#aca7cc', font: { family: 'Manrope' } },
          min: 0,
        },
      },
    },
  });
}

function renderChartError() {
  const ctx = document.getElementById('trends-chart');
  if (!ctx) return;
  const parent = ctx.parentElement;
  parent.innerHTML = `
    <div class="empty-state" style="height:180px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">
      <div style="font-size:2rem;">📊</div>
      <div class="empty-title" style="font-size:var(--text-sm);">Chart data unavailable</div>
      <button type="button" class="btn btn-secondary btn-sm" onclick="loadChartData('week')">Retry</button>
    </div>`;
}
