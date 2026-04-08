/* ============================================================
   StudyShare — Upload Page JS
   Drag-and-drop, file preview, tag input, form validation, submit
   ============================================================ */

Auth.requireAuth();

document.addEventListener('DOMContentLoaded', () => {
  Auth.hydrateNavbar();
  Auth.attachLogout('logout-btn');
  Auth.attachLogout('logout-dropdown');
  initSidebarToggle('sidebar-toggle');
  initUserDropdown('nav-avatar', 'user-menu');
  initTagInput('tag-wrapper', 'tag-input', 'tags-hidden');

  // ── Drop Zone ──
  initDropZone('drop-zone', 'file-input', handleFiles);

  // ── Live Preview ──
  document.getElementById('resource-title')?.addEventListener('input', updatePreview);
  document.getElementById('resource-type')?.addEventListener('change', updatePreview);
  document.getElementById('resource-subject')?.addEventListener('change', updatePreview);

  // ── Remove File ──
  document.getElementById('remove-file')?.addEventListener('click', () => {
    selectedFile = null;
    const fileInput = document.getElementById('file-input');
    if (fileInput) fileInput.value = '';
    document.getElementById('file-preview-area')?.classList.add('hidden');
    document.getElementById('drop-zone')?.classList.remove('hidden');
  });

  // ── Form Submit ──
  document.getElementById('upload-form')?.addEventListener('submit', handleSubmit);
});

let selectedFile = null;

function handleFiles(files) {
  const file = files[0];
  if (!file) return;

  if (file.size > 50 * 1024 * 1024) {
    Toast.error('File too large. Max size is 50 MB.');
    return;
  }

  selectedFile = file;

  // Show preview
  const iconMap = { 'application/pdf': '📄', 'application/msword': '📝', 'application/vnd.ms-powerpoint': '📊', 'image/png': '🖼️', 'image/jpeg': '🖼️' };
  const icon = iconMap[file.type] || '📁';

  setText('file-icon', icon);
  setText('file-name', file.name);
  setText('file-size', formatBytes(file.size));

  document.getElementById('file-preview-area')?.classList.remove('hidden');
  document.getElementById('drop-zone')?.classList.add('hidden');

  // Auto-detect type
  const typeSelect = document.getElementById('resource-type');
  if (typeSelect && !typeSelect.value) {
    if (file.type === 'application/pdf') typeSelect.value = 'PDF';
    else if (file.type.startsWith('image/')) typeSelect.value = 'IMAGE';
    else typeSelect.value = 'NOTE';
  }

  // Auto-set title from filename
  const titleInput = document.getElementById('resource-title');
  if (titleInput && !titleInput.value) {
    titleInput.value = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
  }

  updatePreview();
}

function updatePreview() {
  const title   = document.getElementById('resource-title')?.value || 'Your resource title';
  const type    = document.getElementById('resource-type')?.value   || 'PDF';
  const subject = document.getElementById('resource-subject')?.value || '';

  const typeClassMap = {
    PDF: 'badge-type-pdf', NOTE: 'badge-type-note',
    LINK: 'badge-type-link', IMAGE: 'badge-type-image'
  };

  setText('preview-resource-title', title || 'Resource title');
  setText('preview-thumb', getTypeIcon(type));

  const sb = document.getElementById('preview-subject-badge');
  if (sb) {
    sb.textContent = subject || 'Subject';
    sb.style.display = subject ? '' : 'none';
  }

  const tb = document.getElementById('preview-type-badge');
  if (tb) {
    tb.textContent = type;
    tb.className = `badge ${typeClassMap[type] || 'badge-type-note'}`;
  }

  if (subject) {
    const grad = getSubjectGradient(subject);
    const thumbEl = document.getElementById('preview-thumb');
    if (thumbEl) thumbEl.style.background = grad;
  }
}

function validate() {
  let ok = true;
  const fields = [
    { id: 'resource-title',   group: 'group-title',   check: v => v.trim().length >= 3 },
    { id: 'resource-type',    group: 'group-type',    check: v => !!v },
    { id: 'resource-subject', group: 'group-subject', check: v => !!v },
  ];
  fields.forEach(f => {
    const el = document.getElementById(f.id);
    const g  = document.getElementById(f.group);
    if (g) g.classList.remove('has-error');
    if (el && !f.check(el.value)) {
      if (g) g.classList.add('has-error');
      ok = false;
    }
  });

  const url  = document.getElementById('resource-url')?.value.trim();
  const type = document.getElementById('resource-type')?.value;
  if (type === 'LINK' && !url) {
    Toast.warning('Please provide a URL for link-type resources.');
    ok = false;
  } else if (type !== 'LINK' && !selectedFile && !url) {
    Toast.warning('Please upload a file or provide a URL.');
    ok = false;
  }

  return ok;
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!validate()) return;

  const btn    = document.getElementById('upload-btn');
  const text   = document.getElementById('upload-btn-text');
  const loader = document.getElementById('upload-btn-loader');

  if (btn)    btn.disabled = true;
  if (text)   text.classList.add('hidden');
  if (loader) loader.classList.remove('hidden');

  const formData = new FormData();
  if (selectedFile) formData.append('file', selectedFile);

  formData.append('title',       document.getElementById('resource-title')?.value.trim() || '');
  formData.append('type',        document.getElementById('resource-type')?.value || '');
  formData.append('subject',     document.getElementById('resource-subject')?.value || '');
  formData.append('description', document.getElementById('resource-desc')?.value.trim() || '');
  formData.append('year',        document.getElementById('resource-year')?.value || '');
  formData.append('tags',        document.getElementById('tags-hidden')?.value || '');
  formData.append('url',         document.getElementById('resource-url')?.value.trim() || '');

  try {
    const result = await API.resources.upload(formData);
    Toast.success('Resource uploaded successfully!');
    setTimeout(() => {
      window.location.href = `resource.html?id=${parseInt(result.id, 10) || 0}`;
    }, 900);
  } catch (err) {
    Toast.error(err.message || 'Upload failed. Please try again.');
    if (btn)    btn.disabled = false;
    if (text)   text.classList.remove('hidden');
    if (loader) loader.classList.add('hidden');
  }
}
