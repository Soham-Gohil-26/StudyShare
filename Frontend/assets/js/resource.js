/* ============================================================
   StudyShare — Resource Detail Page JS
   Fully API-driven. No mock data.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  if (Auth.isLoggedIn()) {
    Auth.hydrateNavbar();
    Auth.attachLogout('logout-btn');
    Auth.attachLogout('logout-dropdown');
  }

  initSidebarToggle('sidebar-toggle');
  initUserDropdown('nav-avatar', 'user-menu');

  const resourceId = parseInt(new URLSearchParams(window.location.search).get('id'), 10);

  if (!resourceId || isNaN(resourceId)) {
    showPageError('No resource ID specified. Please go back and select a resource.');
    return;
  }

  await loadResource(resourceId);
  await loadComments(resourceId);

  // ── Like ──
  document.getElementById('like-btn')?.addEventListener('click', () => handleLikeToggle(resourceId));

  // ── Bookmark ──
  document.getElementById('bookmark-btn')?.addEventListener('click', () => handleBookmarkToggle(resourceId));

  // ── Share ──
  document.getElementById('share-btn')?.addEventListener('click', () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => Toast.success('Link copied to clipboard!'))
      .catch(() => Toast.error('Could not copy link.'));
  });

  // ── Post Comment ──
  document.getElementById('post-comment-btn')?.addEventListener('click', () => postComment(resourceId));
});

/* ─────────────────────────────────────────────────────── */
/* LOAD RESOURCE                                           */
/* ─────────────────────────────────────────────────────── */
async function loadResource(id) {
  try {
    const resource = await API.resources.getById(id);
    renderResource(resource);
    loadRelated(resource.subject, id);
  } catch (err) {
    console.error('[Resource] getById failed:', err.message);
    showPageError(err.message);
  }
}

function renderResource(resource) {
  const typeClassMap = { PDF: 'badge-type-pdf', NOTE: 'badge-type-note', LINK: 'badge-type-link', IMAGE: 'badge-type-image' };

  // Hide skeleton, show content
  document.getElementById('detail-skeleton')?.classList.add('hidden');
  document.getElementById('detail-content')?.classList.remove('hidden');

  document.title = `StudyShare — ${resource.title || 'Resource'}`;

  setText('detail-title',       resource.title);
  setText('breadcrumb-subject', resource.subject);
  setText('breadcrumb-title',   (resource.title || '').substring(0, 30) + ((resource.title || '').length > 30 ? '…' : ''));
  setText('detail-time',        timeAgo(resource.createdAt));
  setText('detail-description', resource.description || 'No description provided.');
  setText('preview-icon',       getTypeIcon(resource.type));

  setBadge('detail-subject-badge', resource.subject, 'badge-primary');
  setBadge('detail-type-badge',    resource.type,    typeClassMap[resource.type] || '');

  // Stats
  setText('stat-downloads', (resource.downloadCount ?? 0).toLocaleString());
  setText('stat-likes',     (resource.likeCount ?? 0).toLocaleString());
  setText('stat-bookmarks', (resource.bookmarkCount ?? 0).toLocaleString());
  setText('stat-views',     (resource.viewCount ?? 0).toLocaleString());
  setText('like-count',     String(resource.likeCount ?? 0));

  // Uploader
  const uploader = resource.uploader || {};
  const initial  = (uploader.name || 'U')[0].toUpperCase();
  setText('detail-uploader-avatar',   initial);
  setText('sidebar-uploader-avatar',  initial);
  setText('detail-uploader-name',     uploader.name    || 'Unknown');
  setText('sidebar-uploader-name',    uploader.name    || 'Unknown');
  setText('detail-uploader-college',  uploader.college || '');
  setText('sidebar-uploader-college', uploader.college || '');

  const profileLink = `profile.html?userId=${parseInt(uploader.id, 10) || 0}`;
  setHref('detail-uploader-link', profileLink);
  setHref('view-profile-btn',     profileLink);

  // Info card
  setText('info-type',    resource.type);
  setText('info-subject', resource.subject);
  setText('info-year',    resource.year ? `Year ${resource.year}` : '—');
  setText('info-date',    new Date(resource.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }));
  setText('info-college', uploader.college || '—');

  // Download button
  setHref('download-btn', API.resources.downloadUrl(resource.id));

  // Tags
  const tagsList = document.getElementById('tags-list');
  if (tagsList && resource.tags?.length) {
    tagsList.innerHTML = resource.tags.map(t => `<span class="badge badge-primary">#${escapeHTML(t)}</span>`).join('');
  }

  // Comment avatar
  const user = Auth.getUser();
  if (user) setText('comment-avatar', (user.name || 'U')[0].toUpperCase());

  // Mark liked/bookmarked if user is logged in
  if (resource.likedByCurrentUser) {
    document.getElementById('like-btn')?.classList.add('liked');
  }
  if (resource.bookmarkedByCurrentUser) {
    document.getElementById('bookmark-btn')?.classList.add('bookmarked');
  }
}

/* ─────────────────────────────────────────────────────── */
/* LIKE                                                    */
/* ─────────────────────────────────────────────────────── */
async function handleLikeToggle(resourceId) {
  if (!Auth.isLoggedIn()) { Toast.info('Please log in to like resources.'); return; }

  const btn    = document.getElementById('like-btn');
  const likeEl = document.getElementById('like-count');
  const statEl = document.getElementById('stat-likes');
  if (!btn) return;

  btn.disabled = true;
  try {
    if (btn.classList.contains('liked')) {
      await API.likes.unlike(resourceId);
      btn.classList.remove('liked');
      updateCount(likeEl, -1);
      updateCount(statEl, -1);
    } else {
      await API.likes.like(resourceId);
      btn.classList.add('liked');
      updateCount(likeEl, +1);
      updateCount(statEl, +1);
    }
  } catch (err) {
    Toast.error(err.message || 'Action failed');
  } finally {
    btn.disabled = false;
  }
}

/* ─────────────────────────────────────────────────────── */
/* BOOKMARK                                               */
/* ─────────────────────────────────────────────────────── */
async function handleBookmarkToggle(resourceId) {
  if (!Auth.isLoggedIn()) { Toast.info('Please log in to bookmark resources.'); return; }

  const btn = document.getElementById('bookmark-btn');
  if (!btn) return;

  btn.disabled = true;
  try {
    if (btn.classList.contains('bookmarked')) {
      await API.bookmarks.remove(resourceId);
      btn.classList.remove('bookmarked');
      Toast.info('Bookmark removed.');
    } else {
      await API.bookmarks.add(resourceId);
      btn.classList.add('bookmarked');
      Toast.success('Bookmarked!');
    }
  } catch (err) {
    Toast.error(err.message || 'Action failed');
  } finally {
    btn.disabled = false;
  }
}

/* ─────────────────────────────────────────────────────── */
/* COMMENTS                                               */
/* ─────────────────────────────────────────────────────── */
async function loadComments(resourceId) {
  const list = document.getElementById('comment-list');
  if (!list) return;

  list.innerHTML = `<div class="skeleton" style="height:80px;border-radius:var(--radius-md);"></div>
    <div class="skeleton" style="height:80px;border-radius:var(--radius-md);margin-top:var(--sp-4);"></div>`;

  try {
    const comments = await API.comments.list(resourceId);
    const arr      = Array.isArray(comments) ? comments : (comments.content ?? []);
    renderComments(arr, resourceId);
  } catch (err) {
    console.error('[Resource] loadComments failed:', err.message);
    list.innerHTML = `<p class="text-muted text-sm" style="padding:var(--sp-4);">
      Could not load comments. <button type="button" class="btn btn-secondary btn-sm" onclick="loadComments(${parseInt(resourceId, 10) || 0})">Retry</button>
    </p>`;
  }
}

function renderComments(comments, resourceId) {
  const list    = document.getElementById('comment-list');
  const countEl = document.getElementById('comment-count');

  if (countEl) countEl.textContent = comments.length;

  if (!comments.length) {
    list.innerHTML = '<p class="text-muted text-sm" style="padding:var(--sp-4);">No comments yet. Be the first!</p>';
    return;
  }

  const currentUser = Auth.getUser();
  list.innerHTML = comments.map(c => {
    const authorName = c.uploader?.name || c.user?.name || 'Anonymous';
    const authorId   = c.uploader?.id ?? c.user?.id;
    const commentId  = parseInt(c.id, 10) || 0;
    const resId      = parseInt(resourceId, 10) || 0;
    const canDelete  = currentUser && authorId === currentUser.id;

    return `
    <div class="comment-item" id="comment-${commentId}">
      <div class="comment-avatar">${escapeHTML(authorName[0].toUpperCase())}</div>
      <div class="comment-content">
        <div class="comment-header">
          <span class="comment-author">${escapeHTML(authorName)}</span>
          <div class="flex items-center gap-2">
            <span class="comment-time">${escapeHTML(timeAgo(c.createdAt))}</span>
            ${canDelete
              ? `<button type="button" class="comment-delete" onclick="deleteComment(${resId}, ${commentId})">×</button>`
              : ''}
          </div>
        </div>
        <div class="comment-text">${escapeHTML(c.text || c.content || '')}</div>
      </div>
    </div>`;
  }).join('');
}

async function postComment(resourceId) {
  if (!Auth.isLoggedIn()) { Toast.info('Please log in to comment.'); return; }

  const textEl = document.getElementById('comment-text');
  const text   = textEl?.value.trim();
  if (!text) { Toast.warning('Comment cannot be empty.'); return; }

  const btn = document.getElementById('post-comment-btn');
  if (btn) btn.disabled = true;

  try {
    await API.comments.add(resourceId, text);
    if (textEl) textEl.value = '';
    await loadComments(resourceId);
    Toast.success('Comment posted!');
  } catch (err) {
    Toast.error(err.message || 'Failed to post comment. Please try again.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function deleteComment(resourceId, commentId) {
  if (!(await Modal.confirm('Delete this comment?', 'Delete Comment'))) return;
  try {
    await API.comments.remove(resourceId, commentId);
    document.getElementById(`comment-${commentId}`)?.remove();
    const countEl = document.getElementById('comment-count');
    if (countEl) countEl.textContent = Math.max(0, parseInt(countEl.textContent || 0) - 1);
    Toast.success('Comment deleted.');
  } catch (err) {
    Toast.error(err.message || 'Could not delete comment.');
  }
}

/* ─────────────────────────────────────────────────────── */
/* RELATED RESOURCES                                       */
/* ─────────────────────────────────────────────────────── */
async function loadRelated(subject, excludedId) {
  const list = document.getElementById('related-list');
  if (!list || !subject) return;

  list.innerHTML = `<div class="skeleton" style="height:60px;border-radius:var(--radius-md);"></div>
    <div class="skeleton" style="height:60px;border-radius:var(--radius-md);margin-top:8px;"></div>
    <div class="skeleton" style="height:60px;border-radius:var(--radius-md);margin-top:8px;"></div>`;

  try {
    const resp  = await API.resources.list({ subject, page: 0, size: 6 });
    const items = (Array.isArray(resp) ? resp : (resp.content ?? []))
      .filter(r => r.id !== excludedId)
      .slice(0, 3);

    if (!items.length) {
      list.innerHTML = '<p class="text-muted text-sm" style="padding:var(--sp-3);">No related resources found.</p>';
      return;
    }

    list.innerHTML = items.map(r => {
      const id = parseInt(r.id, 10) || 0;
      return `
      <a href="resource.html?id=${id}" class="trending-item">
        <span style="font-size:1.4rem;">${getTypeIcon(r.type)}</span>
        <div class="trending-info">
          <div class="trending-title">${escapeHTML(r.title)}</div>
          <div class="trending-sub">${escapeHTML(r.subject)}</div>
        </div>
      </a>`;
    }).join('');
  } catch (err) {
    console.error('[Resource] loadRelated failed:', err.message);
    list.innerHTML = '<p class="text-muted text-sm" style="padding:var(--sp-3);">Could not load related resources.</p>';
  }
}

/* ─────────────────────────────────────────────────────── */
/* HELPERS (page-specific — shared ones live in ui.js)     */
/* ─────────────────────────────────────────────────────── */
function showPageError(message) {
  const card = document.getElementById('detail-card');
  if (card) card.innerHTML = `
    <div class="empty-state" style="padding:var(--sp-12);">
      <div class="empty-icon">📄</div>
      <div class="empty-title">Cannot load resource</div>
      <p class="empty-sub">Please check your connection and try again.</p>
      <button type="button" class="btn btn-secondary" style="margin-top:var(--sp-4);" onclick="history.back()">Go Back</button>
    </div>`;
}
