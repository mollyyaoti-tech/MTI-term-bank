/* ===== MTI Terminology Manager — Full Application Logic ===== */

const STORAGE_KEY = 'mti_terminology_bank_v2';
const COLUMNS_STORAGE_KEY = 'mti_column_visibility_v2';
const BACKUP_DATE_KEY = 'mti_last_backup_date';
const API_URL_KEY = 'mti_api_url';
const LAST_SYNC_KEY = 'mti_last_sync_time';

const LANG_LABEL_A = 'A (CN)';
const LANG_LABEL_B = 'B (EN)';

const DEFAULT_COLUMN_VISIBILITY = {
  termA: true,
  termB: true,
  domain: true,
  subdomain: true,
  posA: true,
  posB: false,
  definitionA: true,
  definitionB: true,
  contextA: false,
  contextB: false,
  notesA: false,
  notesB: false,
  sourceA: true,
  sourceB: false,
  altTermsA: false,
  altTermsB: false,
  collocations: false,
  register: true,
  status: true,
  dateAdded: false,
  lastReviewedDate: false
};

let entries = [];
let editingId = null;
let reviewIndex = 0;
let reviewQueue = [];
let activeDomainPreset = '';
let batchParsedData = { headers: [], rows: [] };
let columnVisibility = { ...DEFAULT_COLUMN_VISIBILITY };
let isOnline = false;
let connectionStatus = 'not-configured';

let $ = (sel) => document.querySelector(sel);
let $$ = (sel) => document.querySelectorAll(sel);

let els = {};

function cacheDomRefs() {
  els.summaryCards      = $('#summary-cards');
  els.statTotal         = $('#stat-total');
  els.statNew           = $('#stat-new');
  els.statNeedsReview   = $('#stat-needs-review');
  els.statMastered      = $('#stat-mastered');
  els.statDomains       = $('#stat-domains');
  els.searchInput       = $('#search-input');
  els.filterDomain      = $('#filter-domain');
  els.filterStatus      = $('#filter-status');
  els.sortBy            = $('#sort-by');
  els.entriesList       = $('#entries-list');
  els.entriesCount      = $('#entries-count');
  els.emptyState        = $('#empty-state');
  els.modalOverlay      = $('#modal-overlay');
  els.modalTitle        = $('#modal-title');
  els.modalClose        = $('#modal-close');
  els.entryForm         = $('#entry-form');
  els.fieldId           = $('#field-id');
  els.fieldTermA        = $('#field-termA');
  els.fieldTermB        = $('#field-termB');
  els.fieldDomain       = $('#field-domain');
  els.fieldSubdomain    = $('#field-subdomain');
  els.fieldPosA         = $('#field-posA');
  els.fieldPosB         = $('#field-posB');
  els.fieldRegister     = $('#field-register');
  els.fieldStatus       = $('#field-status');
  els.fieldDefA         = $('#field-defA');
  els.fieldDefB         = $('#field-defB');
  els.fieldContextA     = $('#field-contextA');
  els.fieldContextB     = $('#field-contextB');
  els.fieldAltA         = $('#field-altA');
  els.fieldAltB         = $('#field-altB');
  els.fieldCollocations = $('#field-collocations');
  els.fieldSourceA      = $('#field-sourceA');
  els.fieldSourceB      = $('#field-sourceB');
  els.fieldNotesA       = $('#field-notesA');
  els.fieldNotesB       = $('#field-notesB');
  els.btnFormCancel     = $('#btn-form-cancel');
  els.btnAdd            = $('#btn-add');
  els.btnReview         = $('#btn-review');
  els.btnExportCsv      = $('#btn-export-csv');
  els.btnExportJson     = $('#btn-export-json');
  els.btnImportJson     = $('#btn-import-json');
  els.btnClear          = $('#btn-clear');
  els.importFileInput   = $('#import-file-input');
  els.reviewOverlay     = $('#review-overlay');
  els.reviewClose       = $('#review-close');
  els.reviewProgress    = $('#review-progress');
  els.reviewTermA       = $('#review-termA');
  els.reviewTermB       = $('#review-termB');
  els.reviewDefA        = $('#review-defA');
  els.reviewDefB        = $('#review-defB');
  els.reviewDomain      = $('#review-domain');
  els.reviewTermBField  = $('#review-termB-field');
  els.reviewDefAField   = $('#review-defA-field');
  els.reviewDefBField   = $('#review-defB-field');
  els.revealBtn         = $('#review-reveal');
  els.knowBtn           = $('#review-know');
  els.needsReviewBtn    = $('#review-needs-review');
  els.reviewDone        = $('#review-done');
  els.reviewCloseDone   = $('#review-close-done');
  els.domainBtns        = $$('.domain-btn');
  els.miniDomainBtns    = $$('.mini-domain-btn');
  els.reviewCard        = $('#review-card');
  els.reviewActions     = $('#review-actions');
  els.batchOverlay      = $('#batch-overlay');
  els.batchClose        = $('#batch-close');
  els.batchTextarea     = $('#batch-textarea');
  els.batchDelimiter    = $('#batch-delimiter');
  els.batchCustomGroup  = $('#batch-custom-group');
  els.batchCustomDelim  = $('#batch-custom-delimiter');
  els.batchHasHeader    = $('#batch-has-header');
  els.batchParseBtn     = $('#batch-parse');
  els.batchPreview      = $('#batch-preview');
  els.batchMapping      = $('#batch-mapping');
  els.batchPreviewTable = $('#batch-preview-table');
  els.batchCancel       = $('#batch-cancel');
  els.batchImport       = $('#batch-import');
  els.columnsOverlay    = $('#columns-overlay');
  els.columnsClose      = $('#columns-close');
  els.columnsGrid       = $('#columns-grid');
  els.columnsReset      = $('#columns-reset');
  els.columnsDone       = $('#columns-done');
  els.btnColumns        = $('#btn-columns');
  els.backupStatus      = $('#backup-status');
  els.connIndicator     = $('#conn-indicator');
  els.connStatusText    = $('#conn-status-text');
  els.btnSettings       = $('#btn-settings');
  els.settingsOverlay   = $('#settings-overlay');
  els.settingsClose     = $('#settings-close');
  els.settingsCancel    = $('#settings-cancel');
  els.settingsApiUrl    = $('#settings-api-url');
  els.settingsTest      = $('#settings-test');
  els.settingsTestResult = $('#settings-test-result');
  els.settingsSave      = $('#settings-save');
  els.cloudSyncSection  = $('#cloud-sync-section');
  els.cloudSyncBadge    = $('#cloud-sync-badge');
  els.cloudDetailStatus = $('#cloud-sync-detail-status');
  els.cloudDetailTime   = $('#cloud-sync-detail-time');
  els.cloudDetailCount  = $('#cloud-sync-detail-count');
  els.btnSyncNow        = $('#btn-sync-now');
  els.btnSyncSettings   = $('#btn-sync-settings');
  els.btnSyncDisconnect = $('#btn-sync-disconnect');
}

function loadEntriesFromCache() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      entries = JSON.parse(raw);
    } catch (e) {
      entries = [];
    }
  }
}

function cacheToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function getApiUrl() {
  return localStorage.getItem(API_URL_KEY) || '';
}

function setApiUrl(url) {
  localStorage.setItem(API_URL_KEY, url);
}

function hasApiUrl() {
  return !!getApiUrl();
}

function updateConnectionStatus(state) {
  const isConfigured = hasApiUrl();
  let text, className;

  if (!isConfigured) {
    connectionStatus = 'not-configured';
    text = 'Cloud sync not configured';
    className = 'conn-not-configured';
    isOnline = false;
  } else if (state === 'checking') {
    connectionStatus = 'checking';
    text = 'Checking connection...';
    className = 'conn-checking';
  } else if (state === 'connected') {
    connectionStatus = 'connected';
    text = 'Connected to Google Sheets';
    className = 'conn-connected';
    isOnline = true;
  } else {
    connectionStatus = 'offline';
    text = 'Offline — showing cached data';
    className = 'conn-offline';
    isOnline = false;
  }

  els.connStatusText.textContent = text;
  els.connIndicator.className = 'conn-indicator ' + className;
  updateCloudSyncSection();
}

async function apiFetch(action, data) {
  const url = getApiUrl();
  if (!url) throw new Error('API URL not configured');

  const body = new URLSearchParams();
  body.set('action', action);
  if (data !== undefined) body.set('data', JSON.stringify(data));

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body
  });

  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error('Invalid JSON response from server');
  }

  if (parsed.status !== 'ok') {
    throw new Error(parsed.message || 'Unknown API error');
  }
  return parsed;
}

async function apiGetAll() {
  const url = getApiUrl();
  if (!url) throw new Error('API URL not configured');
  const res = await fetch(url);
  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error('Invalid JSON response from server');
  }
  if (parsed.status !== 'ok') {
    throw new Error(parsed.message || 'Unknown API error');
  }
  return parsed.data;
}

async function apiAddEntry(entry) {
  return apiFetch('add', entry);
}

async function apiUpdateEntry(entry) {
  return apiFetch('update', entry);
}

async function apiDeleteEntry(id) {
  return apiFetch('delete', { id });
}

async function apiClearAll() {
  return apiFetch('clear');
}

async function apiImportAll(entries) {
  return apiFetch('import', entries);
}

async function trySyncFromApi() {
  if (!hasApiUrl()) {
    updateConnectionStatus();
    return false;
  }

  updateConnectionStatus('checking');

  try {
    const apiData = await apiGetAll();

    if (apiData.length > 0) {
      entries = apiData;
      cacheToLocalStorage();
      updateConnectionStatus('connected');
      return true;
    }

    if (entries.length > 0) {
      await apiImportAll(entries);
      updateConnectionStatus('connected');
      return true;
    }

    updateConnectionStatus('connected');
    recordSyncTime();
    updateCloudSyncSection();
    return true;
  } catch (e) {
    console.warn('API sync failed:', e.message);
    updateConnectionStatus('offline');
    updateCloudSyncSection();
    return false;
  }
}

function recordSyncTime() {
  localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
}

function getLastSyncTime() {
  return localStorage.getItem(LAST_SYNC_KEY) || null;
}

function updateCloudSyncSection() {
  const configured = hasApiUrl();
  const badge = els.cloudSyncBadge;
  const detailStatus = els.cloudDetailStatus;
  const detailTime = els.cloudDetailTime;
  const detailCount = els.cloudDetailCount;
  const disconnectBtn = els.btnSyncDisconnect;

  if (!configured) {
    badge.textContent = 'Not configured';
    badge.className = 'cloud-sync-badge badge-not-configured';
    detailStatus.textContent = 'Connect to Google Sheets for automatic backup and cross-device access.';
    detailTime.textContent = '';
    detailCount.textContent = '';
    disconnectBtn.classList.add('hidden');
    return;
  }

  if (connectionStatus === 'checking') {
    badge.textContent = 'Checking';
    badge.className = 'cloud-sync-badge badge-checking';
    detailStatus.textContent = 'Testing connection to Google Sheets...';
    disconnectBtn.classList.remove('hidden');
  } else if (connectionStatus === 'connected') {
    badge.textContent = 'Connected';
    badge.className = 'cloud-sync-badge badge-configured';
    detailStatus.textContent = 'Syncing to Google Sheets automatically.';
    disconnectBtn.classList.remove('hidden');
  } else {
    badge.textContent = 'Offline';
    badge.className = 'cloud-sync-badge badge-offline';
    detailStatus.textContent = 'Could not reach Google Sheets. Data is cached locally.';
    disconnectBtn.classList.remove('hidden');
  }

  const lastSync = getLastSyncTime();
  if (lastSync) {
    const d = new Date(lastSync);
    const dateStr = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    detailTime.textContent = 'Last synced: ' + dateStr;
  } else {
    detailTime.textContent = 'Not yet synced';
  }

  detailCount.textContent = entries.length + ' entr' + (entries.length === 1 ? 'y' : 'ies') + ' in local cache';
}

function syncNow() {
  if (!hasApiUrl()) {
    alert('Please configure cloud sync first via Settings.');
    return;
  }
  updateConnectionStatus('checking');
  updateCloudSyncSection();
  trySyncFromApi().then(synced => {
    if (synced) render();
    updateCloudSyncSection();
  });
}

function disconnectCloud() {
  if (!confirm('Disconnect from Google Sheets? Local data will be kept but will no longer sync.')) return;
  setApiUrl('');
  isOnline = false;
  updateConnectionStatus();
  updateCloudSyncSection();
}

function generateId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function formatDate(iso) {
  if (!iso) return '\u2014';
  return iso;
}

function getStatusLabel(s) {
  const labels = { 'new': 'New', 'learning': 'Learning', 'mastered': 'Mastered', 'needs-review': 'Needs Review' };
  return labels[s] || s || 'New';
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function addEntry(data) {
  const entry = {
    id: generateId(),
    termA: data.termA.trim(),
    termB: data.termB.trim(),
    posA: data.posA.trim(),
    posB: data.posB.trim(),
    definitionA: data.definitionA.trim(),
    definitionB: data.definitionB.trim(),
    contextA: data.contextA.trim(),
    contextB: data.contextB.trim(),
    notesA: data.notesA.trim(),
    notesB: data.notesB.trim(),
    sourceA: data.sourceA.trim(),
    sourceB: data.sourceB.trim(),
    altTermsA: data.altTermsA.trim(),
    altTermsB: data.altTermsB.trim(),
    domain: data.domain.trim(),
    subdomain: data.subdomain.trim(),
    register: data.register,
    status: data.status,
    collocations: data.collocations.trim(),
    dateAdded: todayISO(),
    lastReviewedDate: null
  };
  entries.unshift(entry);
  cacheToLocalStorage();
  if (isOnline && hasApiUrl()) {
    apiAddEntry(entry).catch(() => updateConnectionStatus('offline'));
  }
  return entry;
}

function updateEntry(id, data) {
  const idx = entries.findIndex(e => e.id === id);
  if (idx === -1) return null;
  const entry = entries[idx];
  entry.termA = data.termA.trim();
  entry.termB = data.termB.trim();
  entry.posA = data.posA.trim();
  entry.posB = data.posB.trim();
  entry.definitionA = data.definitionA.trim();
  entry.definitionB = data.definitionB.trim();
  entry.contextA = data.contextA.trim();
  entry.contextB = data.contextB.trim();
  entry.notesA = data.notesA.trim();
  entry.notesB = data.notesB.trim();
  entry.sourceA = data.sourceA.trim();
  entry.sourceB = data.sourceB.trim();
  entry.altTermsA = data.altTermsA.trim();
  entry.altTermsB = data.altTermsB.trim();
  entry.domain = data.domain.trim();
  entry.subdomain = data.subdomain.trim();
  entry.register = data.register;
  entry.status = data.status;
  entry.collocations = data.collocations.trim();
  cacheToLocalStorage();
  if (isOnline && hasApiUrl()) {
    apiUpdateEntry(entry).catch(() => updateConnectionStatus('offline'));
  }
  return entry;
}

function deleteEntry(id) {
  const deletedEntry = getEntry(id);
  entries = entries.filter(e => e.id !== id);
  cacheToLocalStorage();
  if (isOnline && hasApiUrl() && deletedEntry) {
    apiDeleteEntry(id).catch(() => updateConnectionStatus('offline'));
  }
}

function getEntry(id) {
  return entries.find(e => e.id === id);
}

function findDuplicate(termA, excludeId) {
  const t = termA.trim().toLowerCase();
  return entries.find(e => e.id !== excludeId && e.termA.toLowerCase() === t) || null;
}

function getFilteredEntries() {
  const query = els.searchInput.value.trim().toLowerCase();
  const domain = els.filterDomain.value;
  const status = els.filterStatus.value;
  const sortVal = els.sortBy.value;

  let filtered = entries.filter(entry => {
    if (query) {
      const searchable = [
        entry.termA, entry.termB, entry.domain,
        entry.subdomain, entry.notesA, entry.notesB,
        entry.definitionA, entry.definitionB,
        entry.contextA, entry.contextB,
        entry.altTermsA, entry.altTermsB,
        entry.collocations, entry.sourceA, entry.sourceB,
        entry.posA, entry.posB
      ].join(' ').toLowerCase();
      if (!searchable.includes(query)) return false;
    }
    if (domain && entry.domain !== domain) return false;
    if (status && entry.status !== status) return false;
    return true;
  });

  const [sortKey, sortDir] = sortVal.split('-');
  filtered.sort((a, b) => {
    let valA, valB;
    if (sortKey === 'dateAdded') {
      valA = a.dateAdded || '';
      valB = b.dateAdded || '';
    } else {
      valA = (a[sortKey] || '').toLowerCase();
      valB = (b[sortKey] || '').toLowerCase();
    }
    if (valA < valB) return sortDir === 'asc' ? -1 : 1;
    if (valA > valB) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  return filtered;
}

function getStats() {
  const total = entries.length;
  const newCount = entries.filter(e => e.status === 'new').length;
  const needsReview = entries.filter(e => e.status === 'needs-review').length;
  const mastered = entries.filter(e => e.status === 'mastered').length;
  const domains = new Set(entries.map(e => e.domain).filter(Boolean)).size;
  return { total, newCount, needsReview, mastered, domains };
}

function render() {
  renderSummaryCards();
  renderDomainFilterOptions();
  renderEntries();
  updateBackupStatus();
  updateCloudSyncSection();
}

function renderSummaryCards() {
  const stats = getStats();
  els.statTotal.textContent = stats.total;
  els.statNew.textContent = stats.newCount;
  els.statNeedsReview.textContent = stats.needsReview;
  els.statMastered.textContent = stats.mastered;
  els.statDomains.textContent = stats.domains;
}

function renderDomainFilterOptions() {
  const domains = [...new Set(entries.map(e => e.domain).filter(Boolean))].sort();
  const currentVal = els.filterDomain.value;
  els.filterDomain.innerHTML = '<option value="">All Domains</option>';
  domains.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    if (d === currentVal) opt.selected = true;
    els.filterDomain.appendChild(opt);
  });
}

function renderEntries() {
  const filtered = getFilteredEntries();
  els.entriesCount.textContent = `Showing ${filtered.length} of ${entries.length} entr${filtered.length === 1 ? 'y' : 'ies'}`;

  if (filtered.length === 0) {
    els.entriesList.innerHTML = `
      <div class="empty-state">
        <p>${entries.length === 0 ? 'No terminology entries yet.' : 'No entries match your filters.'}</p>
        <p>${entries.length === 0 ? 'Click <strong>+ Add New Term</strong> to get started, or import a JSON backup.' : 'Try adjusting your search or filter criteria.'}</p>
      </div>`;
    return;
  }

  els.entriesList.innerHTML = filtered.map(entry => buildEntryCard(entry)).join('');
}

function buildEntryCard(entry) {
  const vis = columnVisibility;

  const badges = [];
  if (vis.domain && entry.domain) badges.push(`<span class="badge badge-domain">${escapeHtml(entry.domain)}</span>`);
  if (vis.status) badges.push(`<span class="badge badge-${entry.status}">${getStatusLabel(entry.status)}</span>`);

  const termA = vis.termA ? `<span class="entry-source-term">${escapeHtml(entry.termA)}</span>` : '';
  const arrow = vis.termA && vis.termB ? `<span class="entry-arrow">&rarr;</span>` : '';
  const termB = vis.termB ? `<span class="entry-target-term">${escapeHtml(entry.termB)}</span>` : '';

  const metaParts = [];
  if (vis.subdomain && entry.subdomain) metaParts.push(`Subdomain: ${escapeHtml(entry.subdomain)}`);
  if (vis.register && entry.register) metaParts.push(`Register: ${escapeHtml(entry.register)}`);

  const details = [];

  if (vis.definitionA && entry.definitionA) details.push(`<p><strong>Def ${LANG_LABEL_A}:</strong> ${escapeHtml(entry.definitionA)}</p>`);
  if (vis.definitionB && entry.definitionB) details.push(`<p><strong>Def ${LANG_LABEL_B}:</strong> ${escapeHtml(entry.definitionB)}</p>`);
  if (vis.contextA && entry.contextA) details.push(`<p class="context-text">[${LANG_LABEL_A}] &ldquo;${escapeHtml(entry.contextA)}&rdquo;</p>`);
  if (vis.contextB && entry.contextB) details.push(`<p class="context-text">[${LANG_LABEL_B}] &ldquo;${escapeHtml(entry.contextB)}&rdquo;</p>`);
  if (vis.altTermsA && entry.altTermsA) details.push(`<p><strong>Alt ${LANG_LABEL_A}:</strong> ${escapeHtml(entry.altTermsA)}</p>`);
  if (vis.altTermsB && entry.altTermsB) details.push(`<p><strong>Alt ${LANG_LABEL_B}:</strong> ${escapeHtml(entry.altTermsB)}</p>`);
  if (vis.collocations && entry.collocations) details.push(`<p><strong>Collocations:</strong> ${escapeHtml(entry.collocations)}</p>`);
  if (vis.posA && entry.posA) metaParts.push(`POS ${LANG_LABEL_A}: ${escapeHtml(entry.posA)}`);
  if (vis.posB && entry.posB) metaParts.push(`POS ${LANG_LABEL_B}: ${escapeHtml(entry.posB)}`);
  if (vis.sourceA && entry.sourceA) metaParts.push(`Src ${LANG_LABEL_A}: ${escapeHtml(entry.sourceA)}`);
  if (vis.sourceB && entry.sourceB) metaParts.push(`Src ${LANG_LABEL_B}: ${escapeHtml(entry.sourceB)}`);
  if (vis.notesA && entry.notesA) details.push(`<p><strong>Notes ${LANG_LABEL_A}:</strong> ${escapeHtml(entry.notesA)}</p>`);
  if (vis.notesB && entry.notesB) details.push(`<p><strong>Notes ${LANG_LABEL_B}:</strong> ${escapeHtml(entry.notesB)}</p>`);

  const dateParts = [];
  if (vis.dateAdded) dateParts.push(`Added: ${formatDate(entry.dateAdded)}`);
  if (vis.lastReviewedDate) dateParts.push(`Reviewed: ${formatDate(entry.lastReviewedDate)}`);
  if (dateParts.length) details.push(`<p class="entry-dates">${dateParts.join(' &middot; ')}</p>`);

  return `
    <div class="entry-card" data-id="${entry.id}">
      <div class="entry-header">
        ${badges.join('')}
      </div>
      <div class="entry-terms">
        ${termA}${arrow}${termB}
      </div>
      ${metaParts.length ? `<div class="entry-meta"><span class="entry-details">${metaParts.join(' &middot; ')}</span></div>` : ''}
      ${details.length ? `<div class="entry-details">${details.join('')}</div>` : ''}
      <div class="entry-actions">
        <button class="btn btn-outline btn-edit" data-id="${entry.id}">Edit</button>
        <button class="btn btn-danger-outline btn-delete" data-id="${entry.id}">Delete</button>
      </div>
    </div>`;
}

function openAddModal() {
  editingId = null;
  els.modalTitle.textContent = 'Add New Term';
  els.entryForm.reset();
  els.fieldId.value = '';
  els.fieldStatus.value = 'new';
  els.modalOverlay.classList.remove('hidden');
  els.fieldTermA.focus();
}

function openEditModal(id) {
  const entry = getEntry(id);
  if (!entry) return;
  editingId = id;
  els.modalTitle.textContent = 'Edit Term';
  els.fieldId.value = id;
  els.fieldTermA.value = entry.termA;
  els.fieldTermB.value = entry.termB;
  els.fieldPosA.value = entry.posA;
  els.fieldPosB.value = entry.posB;
  els.fieldDomain.value = entry.domain;
  els.fieldSubdomain.value = entry.subdomain;
  els.fieldRegister.value = entry.register;
  els.fieldStatus.value = entry.status;
  els.fieldDefA.value = entry.definitionA;
  els.fieldDefB.value = entry.definitionB;
  els.fieldContextA.value = entry.contextA;
  els.fieldContextB.value = entry.contextB;
  els.fieldAltA.value = entry.altTermsA;
  els.fieldAltB.value = entry.altTermsB;
  els.fieldCollocations.value = entry.collocations;
  els.fieldSourceA.value = entry.sourceA;
  els.fieldSourceB.value = entry.sourceB;
  els.fieldNotesA.value = entry.notesA;
  els.fieldNotesB.value = entry.notesB;
  els.modalOverlay.classList.remove('hidden');
  els.fieldTermA.focus();
}

function closeModal() {
  els.modalOverlay.classList.add('hidden');
  editingId = null;
}

function getFormData() {
  return {
    termA: els.fieldTermA.value,
    termB: els.fieldTermB.value,
    posA: els.fieldPosA.value,
    posB: els.fieldPosB.value,
    definitionA: els.fieldDefA.value,
    definitionB: els.fieldDefB.value,
    contextA: els.fieldContextA.value,
    contextB: els.fieldContextB.value,
    notesA: els.fieldNotesA.value,
    notesB: els.fieldNotesB.value,
    sourceA: els.fieldSourceA.value,
    sourceB: els.fieldSourceB.value,
    altTermsA: els.fieldAltA.value,
    altTermsB: els.fieldAltB.value,
    domain: els.fieldDomain.value,
    subdomain: els.fieldSubdomain.value,
    register: els.fieldRegister.value,
    status: els.fieldStatus.value,
    collocations: els.fieldCollocations.value
  };
}

function handleFormSubmit(e) {
  e.preventDefault();
  const data = getFormData();
  if (!data.termA.trim() || !data.termB.trim()) {
    alert(`Term ${LANG_LABEL_A} and Term ${LANG_LABEL_B} are required.`);
    return;
  }

  const dup = findDuplicate(data.termA, editingId);
  if (dup) {
    const msg = `"${data.termA}" (${LANG_LABEL_A}) already exists as paired with "${dup.termB}" (${LANG_LABEL_B}) (${dup.domain || 'no domain'}, ${getStatusLabel(dup.status)}). Add it anyway?`;
    if (!confirm(msg)) return;
  }

  if (editingId) {
    updateEntry(editingId, data);
  } else {
    addEntry(data);
  }
  closeModal();
  render();
}

function openReview() {
  const filtered = getFilteredEntries();
  if (filtered.length === 0) {
    alert('No entries to review. Add some terms first or adjust your filters.');
    return;
  }
  reviewQueue = [...filtered];
  reviewIndex = 0;
  els.reviewOverlay.classList.remove('hidden');
  showReviewCard();
}

function closeReview() {
  els.reviewOverlay.classList.add('hidden');
  reviewQueue = [];
  reviewIndex = 0;
}

function showReviewCard() {
  if (reviewIndex >= reviewQueue.length) {
    els.reviewCard.classList.add('hidden');
    els.reviewActions.classList.add('hidden');
    els.reviewDone.classList.remove('hidden');
    els.reviewProgress.textContent = 'Review complete!';
    return;
  }

  const entry = reviewQueue[reviewIndex];

  els.reviewProgress.textContent = `Term ${reviewIndex + 1} of ${reviewQueue.length}`;
  els.reviewTermA.textContent = entry.termA;
  els.reviewTermB.textContent = entry.termB || '\u2014';
  els.reviewDefA.textContent = entry.definitionA || '\u2014';
  els.reviewDefB.textContent = entry.definitionB || '\u2014';
  els.reviewDomain.textContent = entry.domain ? entry.domain : '\u2014';

  els.reviewTermBField.classList.add('hidden');
  els.reviewDefAField.classList.add('hidden');
  els.reviewDefBField.classList.add('hidden');

  els.revealBtn.classList.remove('hidden');
  els.knowBtn.classList.add('hidden');
  els.needsReviewBtn.classList.add('hidden');

  els.reviewDone.classList.add('hidden');
  els.reviewCard.classList.remove('hidden');
  els.reviewActions.classList.remove('hidden');
}

function revealAnswer() {
  els.reviewTermBField.classList.remove('hidden');
  els.reviewDefAField.classList.remove('hidden');
  els.reviewDefBField.classList.remove('hidden');
  els.revealBtn.classList.add('hidden');
  els.knowBtn.classList.remove('hidden');
  els.needsReviewBtn.classList.remove('hidden');
}

function handleReviewAnswer(knows) {
  const entry = reviewQueue[reviewIndex];
  entry.lastReviewedDate = todayISO();
  if (knows) {
    entry.status = 'mastered';
  } else {
    entry.status = 'needs-review';
  }
  cacheToLocalStorage();
  reviewIndex++;
  showReviewCard();
  renderSummaryCards();
}

function openBatchAdd() {
  batchParsedData = { headers: [], rows: [] };
  els.batchTextarea.value = '';
  els.batchDelimiter.value = 'tab';
  els.batchCustomGroup.classList.add('hidden');
  els.batchHasHeader.checked = true;
  els.batchPreview.classList.add('hidden');
  els.batchImport.classList.add('hidden');
  els.batchMapping.innerHTML = '';
  els.batchPreviewTable.innerHTML = '';
  els.batchOverlay.classList.remove('hidden');
  els.batchTextarea.focus();
}

function closeBatchAdd() {
  els.batchOverlay.classList.add('hidden');
}

function getBatchDelimiter() {
  const type = els.batchDelimiter.value;
  if (type === 'tab') return '\t';
  if (type === 'comma') return ',';
  if (type === 'pipe') return '|';
  if (type === 'semicolon') return ';';
  if (type === 'custom') return els.batchCustomDelim.value || '\t';
  return '\t';
}

function parseCSVLine(line, sep) {
  const fields = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseBatchData() {
  const text = els.batchTextarea.value.trim();
  if (!text) {
    alert('Please paste some data first.');
    return;
  }

  const sep = getBatchDelimiter();
  const hasHeader = els.batchHasHeader.checked;

  const rawLines = text.split('\n').filter(line => line.trim() !== '');
  if (rawLines.length === 0) {
    alert('No data found to parse.');
    return;
  }

  const parsedLines = rawLines.map(line => parseCSVLine(line, sep));

  let headers = [];
  let rows = parsedLines;

  if (hasHeader && parsedLines.length > 0) {
    headers = parsedLines[0];
    rows = parsedLines.slice(1);
  }

  const maxCols = Math.max(headers.length, ...rows.map(r => r.length));

  rows = rows.map(r => {
    while (r.length < maxCols) r.push('');
    return r;
  });

  if (headers.length === 0 || !hasHeader) {
    headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
  } else {
    while (headers.length < maxCols) headers.push(`Column ${headers.length + 1}`);
  }

  batchParsedData = { headers, rows };
  renderBatchMapping();
  renderBatchPreview();
  els.batchPreview.classList.remove('hidden');
  els.batchImport.classList.remove('hidden');
}

function detectFieldFromHeader(header) {
  const h = header.toLowerCase().trim();
  const map = {
    'term a': 'termA',
    'term a (cn)': 'termA',
    'term (cn)': 'termA',
    'a': 'termA',
    'cn': 'termA',
    'chinese': 'termA',
    'chinese term': 'termA',
    '源术语': 'termA',
    '中文术语': 'termA',
    'term b': 'termB',
    'term b (en)': 'termB',
    'term (en)': 'termB',
    'b': 'termB',
    'en': 'termB',
    'english': 'termB',
    'english term': 'termB',
    '目标术语': 'termB',
    '英文术语': 'termB',
    'source': 'termA',
    'source term': 'termA',
    'target': 'termB',
    'target term': 'termB',
    'domain': 'domain',
    '领域': 'domain',
    'subdomain': 'subdomain',
    '子领域': 'subdomain',
    'pos a': 'posA',
    'pos (cn)': 'posA',
    '词性': 'posA',
    'pos b': 'posB',
    'pos (en)': 'posB',
    'definition a': 'definitionA',
    'definition (cn)': 'definitionA',
    'definition': 'definitionA',
    '定义': 'definitionA',
    'definition b': 'definitionB',
    'definition (en)': 'definitionB',
    'context a': 'contextA',
    'context (cn)': 'contextA',
    'context': 'contextA',
    '语境': 'contextA',
    'context b': 'contextB',
    'context (en)': 'contextB',
    'collocation': 'collocations',
    'collocations': 'collocations',
    '搭配': 'collocations',
    'register': 'register',
    '语域': 'register',
    'status': 'status',
    '状态': 'status',
    'source a': 'sourceA',
    'source (cn)': 'sourceA',
    '来源': 'sourceA',
    'source b': 'sourceB',
    'source (en)': 'sourceB',
    'notes a': 'notesA',
    'notes (cn)': 'notesA',
    '备注': 'notesA',
    'notes b': 'notesB',
    'notes (en)': 'notesB',
    'alt a': 'altTermsA',
    'alt terms a': 'altTermsA',
    'alt terms (cn)': 'altTermsA',
    'alt b': 'altTermsB',
    'alt terms b': 'altTermsB',
    'alt terms (en)': 'altTermsB'
  };
  return map[h] || '';
}

function getFieldOptions(selectedField) {
  const fields = [
    { value: '', label: '\u2014 Skip column \u2014' },
    { value: '__div__', label: '\u2500\u2500 Required \u2500\u2500' },
    { value: 'termA', label: `Term ${LANG_LABEL_A} *` },
    { value: 'termB', label: `Term ${LANG_LABEL_B} *` },
    { value: '__div__', label: '\u2500\u2500 Side A \u2500\u2500' },
    { value: 'posA', label: `POS ${LANG_LABEL_A}` },
    { value: 'definitionA', label: `Definition ${LANG_LABEL_A}` },
    { value: 'contextA', label: `Context ${LANG_LABEL_A}` },
    { value: 'sourceA', label: `Source ${LANG_LABEL_A}` },
    { value: 'notesA', label: `Notes ${LANG_LABEL_A}` },
    { value: 'altTermsA', label: `Alt Terms ${LANG_LABEL_A}` },
    { value: '__div__', label: '\u2500\u2500 Side B \u2500\u2500' },
    { value: 'posB', label: `POS ${LANG_LABEL_B}` },
    { value: 'definitionB', label: `Definition ${LANG_LABEL_B}` },
    { value: 'contextB', label: `Context ${LANG_LABEL_B}` },
    { value: 'sourceB', label: `Source ${LANG_LABEL_B}` },
    { value: 'notesB', label: `Notes ${LANG_LABEL_B}` },
    { value: 'altTermsB', label: `Alt Terms ${LANG_LABEL_B}` },
    { value: '__div__', label: '\u2500\u2500 Shared \u2500\u2500' },
    { value: 'domain', label: 'Domain' },
    { value: 'subdomain', label: 'Subdomain' },
    { value: 'collocations', label: 'Collocations' },
    { value: 'register', label: 'Register' },
    { value: 'status', label: 'Status' }
  ];
  return fields.map(f => {
    if (f.value === '__div__') return `<option disabled>${f.label}</option>`;
    const selected = f.value === selectedField ? ' selected' : '';
    return `<option value="${f.value}"${selected}>${escapeHtml(f.label)}</option>`;
  }).join('');
}

function renderBatchMapping() {
  const { headers } = batchParsedData;
  let html = '';
  headers.forEach((header, i) => {
    const detected = detectFieldFromHeader(header);
    html += `
      <div class="batch-mapping-item">
        <label title="${escapeHtml(header)}">${escapeHtml(header)}</label>
        <select class="batch-col-map" data-col="${i}">
          ${getFieldOptions(detected)}
        </select>
      </div>`;
  });
  els.batchMapping.innerHTML = html;
}

function renderBatchPreview() {
  const { headers, rows } = batchParsedData;
  const previewRows = rows.slice(0, 6);

  if (rows.length === 0) {
    els.batchPreviewTable.innerHTML = `<p class="batch-count">No data rows found after parsing the header.</p>`;
    els.batchImport.classList.add('hidden');
    return;
  }

  let html = '<div class="batch-table-wrapper"><table class="batch-table"><thead><tr>';
  headers.forEach(h => {
    html += `<th>${escapeHtml(h)}</th>`;
  });
  html += '</tr></thead><tbody>';

  previewRows.forEach((row) => {
    html += '<tr>';
    row.forEach(cell => {
      const truncated = cell.length > 60 ? cell.slice(0, 60) + '\u2026' : cell;
      html += `<td title="${escapeHtml(cell)}">${escapeHtml(truncated)}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody></table></div>';

  const total = rows.length;
  const shown = previewRows.length;
  if (total > shown) {
    html += `<p class="batch-count">Showing ${shown} of ${total} row${total === 1 ? '' : 's'} (${total} entr${total === 1 ? 'y' : 'ies'} total)</p>`;
  } else {
    html += `<p class="batch-count">${total} entr${total === 1 ? 'y' : 'ies'} found</p>`;
  }

  els.batchPreviewTable.innerHTML = html;
  els.batchImport.textContent = `Import ${total} Entr${total === 1 ? 'y' : 'ies'}`;
}

function importBatchData() {
  const { rows } = batchParsedData;
  if (!rows || rows.length === 0) {
    alert('No data to import. Parse your data first.');
    return;
  }

  const selects = els.batchMapping.querySelectorAll('.batch-col-map');
  const mappings = Array.from(selects).map(sel => sel.value);

  const termACol = mappings.indexOf('termA');
  const termBCol = mappings.indexOf('termB');

  if (termACol === -1) {
    alert(`Please map one column to Term ${LANG_LABEL_A} (required).`);
    return;
  }
  if (termBCol === -1) {
    alert(`Please map one column to Term ${LANG_LABEL_B} (required).`);
    return;
  }

  if (!confirm(`Import ${rows.length} entr${rows.length === 1 ? 'y' : 'ies'}?`)) return;

  let imported = 0;
  let skipped = 0;
  let duplicateSkipped = 0;
  const newEntries = [];

  rows.forEach(row => {
    const data = {
      termA: (row[termACol] || '').trim(),
      termB: (row[termBCol] || '').trim(),
      posA: '', posB: '',
      definitionA: '', definitionB: '',
      contextA: '', contextB: '',
      notesA: '', notesB: '',
      sourceA: '', sourceB: '',
      altTermsA: '', altTermsB: '',
      domain: '', subdomain: '',
      register: '', status: '',
      collocations: ''
    };

    if (!data.termA || !data.termB) {
      skipped++;
      return;
    }

    if (findDuplicate(data.termA)) {
      duplicateSkipped++;
      return;
    }

    mappings.forEach((field, col) => {
      if (!field || col >= row.length) return;
      if (field === 'termA' || field === 'termB') return;
      if (data.hasOwnProperty(field)) {
        data[field] = row[col].trim();
      }
    });

    const entry = {
      id: generateId(),
      termA: data.termA,
      termB: data.termB,
      posA: data.posA,
      posB: data.posB,
      definitionA: data.definitionA,
      definitionB: data.definitionB,
      contextA: data.contextA,
      contextB: data.contextB,
      notesA: data.notesA,
      notesB: data.notesB,
      sourceA: data.sourceA,
      sourceB: data.sourceB,
      altTermsA: data.altTermsA,
      altTermsB: data.altTermsB,
      domain: data.domain,
      subdomain: data.subdomain,
      register: data.register,
      status: data.status,
      collocations: data.collocations,
      dateAdded: todayISO(),
      lastReviewedDate: null
    };

    entries.unshift(entry);
    newEntries.push(entry);
    imported++;
  });

  cacheToLocalStorage();

  if (isOnline && hasApiUrl() && newEntries.length > 0) {
    apiImportAll(newEntries).catch(() => updateConnectionStatus('offline'));
  }

  closeBatchAdd();
  render();

  const parts = [`Imported ${imported} entr${imported === 1 ? 'y' : 'ies'}`];
  if (duplicateSkipped > 0) parts.push(`${duplicateSkipped} duplicate${duplicateSkipped === 1 ? '' : 's'} skipped`);
  if (skipped > 0) parts.push(`${skipped} row${skipped === 1 ? '' : 's'} skipped (missing fields)`);
  alert(parts.join('. ') + '.');
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportCSV() {
  if (entries.length === 0) {
    alert('No entries to export.');
    return;
  }
  const headers = [
    `Term ${LANG_LABEL_A}`, `Term ${LANG_LABEL_B}`,
    `POS ${LANG_LABEL_A}`, `POS ${LANG_LABEL_B}`,
    `Definition ${LANG_LABEL_A}`, `Definition ${LANG_LABEL_B}`,
    `Context ${LANG_LABEL_A}`, `Context ${LANG_LABEL_B}`,
    `Alt Terms ${LANG_LABEL_A}`, `Alt Terms ${LANG_LABEL_B}`,
    `Source ${LANG_LABEL_A}`, `Source ${LANG_LABEL_B}`,
    `Notes ${LANG_LABEL_A}`, `Notes ${LANG_LABEL_B}`,
    'Domain', 'Subdomain', 'Collocations',
    'Register', 'Status',
    'Date Added', 'Last Reviewed'
  ];
  const rows = entries.map(e => [
    e.termA, e.termB,
    e.posA, e.posB,
    e.definitionA, e.definitionB,
    e.contextA, e.contextB,
    e.altTermsA, e.altTermsB,
    e.sourceA, e.sourceB,
    e.notesA, e.notesB,
    e.domain, e.subdomain, e.collocations,
    e.register, e.status,
    e.dateAdded, e.lastReviewedDate || ''
  ].map(val => {
    if (val == null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }).join(','));

  const csv = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
  downloadFile(csv, `mti_terms_${todayISO()}.csv`, 'text/csv;charset=utf-8');
}

function getLastBackupDate() {
  return localStorage.getItem(BACKUP_DATE_KEY) || null;
}

function updateBackupStatus() {
  const date = getLastBackupDate();
  if (date && els.backupStatus) {
    els.backupStatus.textContent = `Last backup: ${date}`;
  } else if (els.backupStatus) {
    els.backupStatus.textContent = 'No backup yet';
  }
}

function exportJSON() {
  if (entries.length === 0) {
    alert('No entries to export.');
    return;
  }
  const json = JSON.stringify(entries, null, 2);
  downloadFile(json, `mti_terms_backup_${todayISO()}.json`, 'application/json');
  const now = todayISO();
  localStorage.setItem(BACKUP_DATE_KEY, now);
  updateBackupStatus();
}

function triggerImport() {
  els.importFileInput.value = '';
  els.importFileInput.click();
}

function handleImportFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(event) {
    try {
      const imported = JSON.parse(event.target.result);
      if (!Array.isArray(imported)) throw new Error('Not an array');
      if (imported.length === 0) { alert('The JSON file contains no entries.'); return; }
      if (!confirm(`This will replace all ${entries.length} existing entr${entries.length === 1 ? 'y' : 'ies'} with ${imported.length} entr${imported.length === 1 ? 'y' : 'ies'} from the backup. Continue?`)) return;
      entries = imported;
      cacheToLocalStorage();
      if (isOnline && hasApiUrl()) {
        apiImportAll(entries).catch(() => updateConnectionStatus('offline'));
      }
      render();
      alert(`Successfully imported ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}.`);
    } catch (err) {
      alert('Invalid JSON file. Please select a valid MTI Terminology backup.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function clearAllData() {
  if (entries.length === 0) {
    alert('No data to clear.');
    return;
  }
  if (!confirm(`Are you sure you want to delete ALL ${entries.length} terminology entr${entries.length === 1 ? 'y' : 'ies'}? This cannot be undone.`)) return;
  if (!confirm('Last chance! Click OK to permanently delete everything.')) return;
  entries = [];
  cacheToLocalStorage();
  if (isOnline && hasApiUrl()) {
    apiClearAll().catch(() => updateConnectionStatus('offline'));
  }
  render();
  alert('All data has been cleared.');
}

function loadColumnVisibility() {
  const raw = localStorage.getItem(COLUMNS_STORAGE_KEY);
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      columnVisibility = { ...DEFAULT_COLUMN_VISIBILITY, ...saved };
    } catch (e) {
      columnVisibility = { ...DEFAULT_COLUMN_VISIBILITY };
    }
  }
}

function saveColumnVisibility() {
  localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(columnVisibility));
}

function openColumnPanel() {
  renderColumnPanel();
  els.columnsOverlay.classList.remove('hidden');
}

function closeColumnPanel() {
  els.columnsOverlay.classList.add('hidden');
}

function renderColumnPanel() {
  const groups = [
    {
      label: `Side ${LANG_LABEL_A}`,
      fields: [
        { key: 'termA', label: `Term ${LANG_LABEL_A}` },
        { key: 'posA', label: `POS ${LANG_LABEL_A}` },
        { key: 'definitionA', label: `Definition ${LANG_LABEL_A}` },
        { key: 'contextA', label: `Context ${LANG_LABEL_A}` },
        { key: 'altTermsA', label: `Alt Terms ${LANG_LABEL_A}` },
        { key: 'sourceA', label: `Source ${LANG_LABEL_A}` },
        { key: 'notesA', label: `Notes ${LANG_LABEL_A}` }
      ]
    },
    {
      label: `Side ${LANG_LABEL_B}`,
      fields: [
        { key: 'termB', label: `Term ${LANG_LABEL_B}` },
        { key: 'posB', label: `POS ${LANG_LABEL_B}` },
        { key: 'definitionB', label: `Definition ${LANG_LABEL_B}` },
        { key: 'contextB', label: `Context ${LANG_LABEL_B}` },
        { key: 'altTermsB', label: `Alt Terms ${LANG_LABEL_B}` },
        { key: 'sourceB', label: `Source ${LANG_LABEL_B}` },
        { key: 'notesB', label: `Notes ${LANG_LABEL_B}` }
      ]
    },
    {
      label: 'Shared',
      fields: [
        { key: 'domain', label: 'Domain' },
        { key: 'subdomain', label: 'Subdomain' },
        { key: 'register', label: 'Register' },
        { key: 'collocations', label: 'Collocations' },
        { key: 'status', label: 'Status' },
        { key: 'dateAdded', label: 'Date Added' },
        { key: 'lastReviewedDate', label: 'Last Reviewed' }
      ]
    }
  ];

  let html = '';
  groups.forEach(group => {
    html += `<div class="columns-group"><h4>${group.label}</h4>`;
    group.fields.forEach(f => {
      const checked = columnVisibility[f.key] ? 'checked' : '';
      html += `<label class="columns-checkbox"><input type="checkbox" data-key="${f.key}" ${checked}>${escapeHtml(f.label)}</label>`;
    });
    html += '</div>';
  });
  els.columnsGrid.innerHTML = html;
}

function resetColumnVisibility() {
  if (!confirm('Reset all fields to their default visibility?')) return;
  columnVisibility = { ...DEFAULT_COLUMN_VISIBILITY };
  saveColumnVisibility();
  renderColumnPanel();
  renderEntries();
}

function openSettings() {
  els.settingsApiUrl.value = getApiUrl();
  els.settingsTestResult.textContent = '';
  els.settingsTestResult.className = 'settings-test-result';
  els.settingsOverlay.classList.remove('hidden');
  els.settingsApiUrl.focus();
}

function closeSettings() {
  els.settingsOverlay.classList.add('hidden');
}

function testApiConnection() {
  const url = els.settingsApiUrl.value.trim();
  if (!url) {
    els.settingsTestResult.textContent = 'Please enter a URL first.';
    els.settingsTestResult.className = 'settings-test-result error';
    return;
  }
  els.settingsTestResult.textContent = 'Testing...';
  els.settingsTestResult.className = 'settings-test-result checking';

  fetch(url)
    .then(res => res.text())
    .then(text => {
      let data;
      try { data = JSON.parse(text); } catch (e) { throw new Error('Response is not JSON. Raw response (first 500 chars):\n' + text.slice(0, 500)); }
      if (data.status === 'ok') {
        const count = Array.isArray(data.data) ? data.data.length : '?';
        els.settingsTestResult.textContent = `Connected! ${count} entr${count === 1 ? 'y' : 'ies'} found on sheet.`;
        els.settingsTestResult.className = 'settings-test-result success';
      } else {
        throw new Error(data.message || 'Unknown error');
      }
    })
    .catch(err => {
      els.settingsTestResult.textContent = 'Connection failed: ' + err.message;
      els.settingsTestResult.className = 'settings-test-result error';
    });
}

function saveApiSettings() {
  const url = els.settingsApiUrl.value.trim();
  setApiUrl(url);
  closeSettings();

  if (!url) {
    updateConnectionStatus();
    return;
  }

  updateConnectionStatus('checking');
  trySyncFromApi().then(synced => {
    if (synced) render();
    else updateConnectionStatus('offline');
  });
}

function loadSampleData() {
  const samples = [
    {
      id: generateId(),
      termA: '\u6cd5\u5f8b\u63f4\u52a9',
      termB: 'Legal Aid',
      posA: '\u540d\u8bcd',
      posB: 'noun',
      definitionA: '\u653f\u5e9c\u4e3a\u65e0\u6cd5\u627f\u62c5\u5f8b\u5e08\u8d39\u7528\u7684\u4eba\u63d0\u4f9b\u7684\u514d\u8d39\u6cd5\u5f8b\u670d\u52a1\u3002',
      definitionB: 'Government-funded legal assistance provided to people who cannot afford legal representation.',
      contextA: '\u88ab\u544a\u4eba\u7533\u8bf7\u4e86\u6cd5\u5f8b\u63f4\u52a9\uff0c\u4f46\u88ab\u62d2\u7edd\u4e86\u3002',
      contextB: 'The defendant applied for legal aid but was turned down.',
      notesA: '',
      notesB: 'Frequently appears in court interpreting. Know the application procedure.',
      sourceA: '\u53f8\u6cd5\u90e8\u3001\u6cd5\u5f8b\u63f4\u52a9\u6761\u4f8b',
      sourceB: 'Ministry of Justice, Legal Aid Ordinance',
      altTermsA: '',
      altTermsB: 'Legal assistance, pro bono legal services',
      domain: 'Legal',
      subdomain: 'Access to Justice',
      register: 'legal',
      status: 'new',
      collocations: 'apply for legal aid, legal aid lawyer, legal aid scheme, eligibility for legal aid',
      dateAdded: '2026-05-20',
      lastReviewedDate: null
    },
    {
      id: generateId(),
      termA: '\u5c3d\u804c\u8c03\u67e5',
      termB: 'Due Diligence',
      posA: '\u540d\u8bcd',
      posB: 'noun',
      definitionA: '\u7b7e\u7f72\u5408\u540c\u4e4b\u524d\u5bf9\u4f01\u4e1a\u6216\u4e2a\u4eba\u8fdb\u884c\u7684\u5168\u9762\u8bc4\u4f30\uff0c\u6216\u5c65\u884c\u67d0\u79cd\u6807\u51c6\u7684\u7167\u6599\u4e49\u52a1\u3002',
      definitionB: 'A comprehensive appraisal of a business or individual prior to signing a contract, or an act of performing a certain standard of care.',
      contextA: '',
      contextB: 'The investor conducted thorough due diligence before acquiring the company.',
      notesA: '',
      notesB: 'Common in commercial and financial interpreting. Also used in legal contexts.',
      sourceA: '\u516c\u53f8\u6cd5\u76f8\u5173\u6587\u4ef6',
      sourceB: "Black's Law Dictionary",
      altTermsA: '\u5ba1\u614e\u8c03\u67e5',
      altTermsB: '',
      domain: 'Finance',
      subdomain: 'Corporate',
      register: 'formal'
      status: 'learning',
      collocations: 'due diligence report, conduct due diligence, due diligence process, legal due diligence',
      dateAdded: '2026-05-18',
      lastReviewedDate: '2026-05-22'
    },
    {
      id: generateId(),
      termA: '\u9694\u79bb',
      termB: 'Quarantine',
      posA: '\u540d\u8bcd/\u52a8\u8bcd',
      posB: 'noun/verb',
      definitionA: '\u4e3a\u9632\u6b62\u75be\u75c5\u4f20\u64ad\u800c\u5b9e\u65bd\u7684\u5f3a\u5236\u9694\u79bb\u671f\u6216\u72b6\u6001\u3002',
      definitionB: 'A state or period of enforced isolation designed to prevent the spread of disease.',
      contextA: '\u6240\u6709\u5165\u5883\u65c5\u5ba2\u5fc5\u987b\u63a5\u53d7\u5341\u56db\u5929\u7684\u9694\u79bb\u3002',
      contextB: '',
      notesA: '\u533a\u5206\u201c\u9694\u79bb\u5065\u5eb7\u8005\u201d\uff08quarantine\uff09\u548c\u201c\u9694\u79bb\u75c5\u60a3\u201d\uff08isolation\uff09\u3002',
      notesB: '',
      sourceA: '\u536b\u751f\u7f72\u516c\u544a',
      sourceB: 'WHO Guidelines',
      altTermsA: '',
      altTermsB: 'Isolation, confinement',
      domain: 'Public Health',
      subdomain: 'Infectious Disease Control',
      register: 'government'
      status: 'mastered',
      collocations: 'quarantine period, mandatory quarantine, quarantine facility, self-quarantine, be placed in quarantine',
      dateAdded: '2026-05-15',
      lastReviewedDate: '2026-05-25'
    },
    {
      id: generateId(),
      termA: '\u96be\u6c11\u8eab\u4efd\u8ba4\u5b9a',
      termB: 'Refugee Status Determination',
      posA: '\u540d\u8bcd\u77ed\u8bed',
      posB: 'noun phrase',
      definitionA: '\u653f\u5e9c\u786e\u5b9a\u4e2a\u4eba\u662f\u5426\u7b26\u5408\u96be\u6c11\u4fdd\u62a4\u8d44\u683c\u7684\u6cd5\u5f8b\u6216\u884c\u653f\u7a0b\u5e8f\u3002',
      definitionB: 'The legal or administrative process by which a government determines whether an individual qualifies for refugee protection.',
      contextA: '',
      contextB: 'The Refugee Status Determination process can take several months to complete.',
      notesA: '',
      notesB: 'Key term for immigration tribunals and refugee protection interviews. Remember the acronym RSD.',
      sourceA: '\u5165\u5883\u4e8b\u52a1\u5904',
      sourceB: 'UNHCR Handbook on Procedures',
      altTermsA: '',
      altTermsB: 'RSD, refugee status assessment',
      domain: 'Migration',
      subdomain: 'Asylum Procedure',
      register: 'legal'
      status: 'needs-review',
      collocations: 'RSD process, RSD interview, refugee status determination procedure, asylum seeker',
      dateAdded: '2026-05-10',
      lastReviewedDate: '2026-05-20'
    },
    {
      id: generateId(),
      termA: '\u4fdd\u91ca\u8046\u8baf',
      termB: 'Bail Hearing',
      posA: '\u540d\u8bcd',
      posB: 'noun',
      definitionA: '\u6cd5\u5b98\u786e\u5b9a\u88ab\u544a\u662f\u5426\u53ef\u4ee5\u5728\u7b49\u5f85\u5ba1\u5224\u671f\u95f4\u83b7\u5f97\u91ca\u653e\u7684\u6cd5\u5ead\u7a0b\u5e8f\u3002',
      definitionB: 'A court proceeding where a judge determines whether a defendant should be released from custody while awaiting trial.',
      contextA: '\u4fdd\u91ca\u8046\u8baf\u5c06\u5728\u660e\u5929\u4e0a\u5348\u4e5d\u65f6\u5728\u5730\u65b9\u6cd5\u9662\u8fdb\u884c\u3002',
      contextB: '',
      notesA: '',
      notesB: 'Very common in court interpreting. Understand bail conditions and surety.',
      sourceA: '\u9999\u6e2f\u53f8\u6cd5\u673a\u6784',
      sourceB: "Magistrates' Court practice",
      altTermsA: '',
      altTermsB: 'Bail application',
      domain: 'Court',
      subdomain: 'Criminal Procedure',
      register: 'legal'
      status: 'new',
      collocations: 'bail hearing adjourned, apply for bail, grant bail, refuse bail, bail conditions',
      dateAdded: '2026-05-22',
      lastReviewedDate: null
    },
    {
      id: generateId(),
      termA: '\u623f\u5c4b\u79df\u8d41\u5408\u540c',
      termB: 'Tenancy Agreement',
      posA: '\u540d\u8bcd',
      posB: 'noun',
      definitionA: '\u623f\u4e1c\u4e0e\u623f\u5ba2\u4e4b\u95f4\u786e\u5b9a\u79df\u623f\u6761\u6b3e\u7684\u5177\u6709\u6cd5\u5f8b\u7ea6\u675f\u529b\u7684\u5408\u540c\u3002',
      definitionB: 'A legally binding contract between a landlord and a tenant outlining the terms of renting a property.',
      contextA: '\u7b7e\u7f72\u623f\u5c4b\u79df\u8d41\u5408\u540c\u524d\u5e94\u4ed4\u7ec6\u9605\u8bfb\u6240\u6709\u6761\u6b3e\u3002',
      contextB: '',
      notesA: '',
      notesB: 'Appears in both community interpreting and legal settings.',
      sourceA: '\u79df\u8d41\u6761\u4f8b',
      sourceB: 'Landlord and Tenant (Consolidation) Ordinance (Cap. 7)',
      altTermsA: '',
      altTermsB: 'Lease agreement, rental contract, lease',
      domain: 'Housing/Tenancy',
      subdomain: 'Residential Leases',
      register: 'legal'
      status: 'learning',
      collocations: 'sign a tenancy agreement, breach of tenancy, tenancy period, terminate the tenancy',
      dateAdded: '2026-05-12',
      lastReviewedDate: '2026-05-19'
    }
  ];

  entries = samples;
  cacheToLocalStorage();
}

function bindEvents() {
  els.btnAdd.addEventListener('click', openAddModal);
  els.modalClose.addEventListener('click', closeModal);
  els.btnFormCancel.addEventListener('click', closeModal);
  els.modalOverlay.addEventListener('click', (e) => {
    if (e.target === els.modalOverlay) closeModal();
  });
  els.entryForm.addEventListener('submit', handleFormSubmit);

  els.entriesList.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.classList.contains('btn-edit') && id) {
      openEditModal(id);
    } else if (btn.classList.contains('btn-delete') && id) {
      const entry = getEntry(id);
      if (entry && confirm(`Delete "${entry.termA} \u2192 ${entry.termB}"?`)) {
        deleteEntry(id);
        render();
      }
    }
  });

  els.searchInput.addEventListener('input', renderEntries);
  els.filterDomain.addEventListener('change', () => { activeDomainPreset = ''; updateDomainPresetActive(); renderEntries(); });
  els.filterStatus.addEventListener('change', renderEntries);
  els.sortBy.addEventListener('change', renderEntries);

  els.domainBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const domain = btn.dataset.domain;
      activeDomainPreset = domain;
      els.filterDomain.value = domain;
      updateDomainPresetActive();
      renderEntries();
    });
  });

  function updateDomainPresetActive() {
    els.domainBtns.forEach(b => {
      b.classList.toggle('active', b.dataset.domain === activeDomainPreset);
    });
  }

  els.miniDomainBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      els.fieldDomain.value = btn.dataset.domain;
    });
  });

  els.btnBatch = $('#btn-batch');
  els.btnBatch.addEventListener('click', openBatchAdd);

  els.batchClose.addEventListener('click', closeBatchAdd);
  els.batchCancel.addEventListener('click', closeBatchAdd);
  els.batchOverlay.addEventListener('click', (e) => {
    if (e.target === els.batchOverlay) closeBatchAdd();
  });

  els.batchDelimiter.addEventListener('change', () => {
    els.batchCustomGroup.classList.toggle('hidden', els.batchDelimiter.value !== 'custom');
  });

  els.batchParseBtn.addEventListener('click', parseBatchData);
  els.batchImport.addEventListener('click', importBatchData);

  els.btnColumns.addEventListener('click', openColumnPanel);
  els.columnsClose.addEventListener('click', closeColumnPanel);
  els.columnsDone.addEventListener('click', closeColumnPanel);
  els.columnsOverlay.addEventListener('click', (e) => {
    if (e.target === els.columnsOverlay) closeColumnPanel();
  });
  els.columnsReset.addEventListener('click', resetColumnVisibility);
  els.columnsGrid.addEventListener('change', (e) => {
    if (e.target.type === 'checkbox') {
      columnVisibility[e.target.dataset.key] = e.target.checked;
      saveColumnVisibility();
      renderEntries();
    }
  });

  els.btnSettings.addEventListener('click', openSettings);
  els.settingsClose.addEventListener('click', closeSettings);
  els.settingsCancel.addEventListener('click', closeSettings);
  els.settingsOverlay.addEventListener('click', (e) => {
    if (e.target === els.settingsOverlay) closeSettings();
  });
  els.settingsTest.addEventListener('click', testApiConnection);
  els.settingsSave.addEventListener('click', saveApiSettings);
  els.settingsApiUrl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveApiSettings();
  });

  els.btnSyncNow.addEventListener('click', syncNow);
  els.btnSyncSettings.addEventListener('click', openSettings);
  els.btnSyncDisconnect.addEventListener('click', disconnectCloud);

  els.btnReview.addEventListener('click', openReview);
  els.reviewClose.addEventListener('click', closeReview);
  els.reviewOverlay.addEventListener('click', (e) => {
    if (e.target === els.reviewOverlay) closeReview();
  });
  els.revealBtn.addEventListener('click', revealAnswer);
  els.knowBtn.addEventListener('click', () => handleReviewAnswer(true));
  els.needsReviewBtn.addEventListener('click', () => handleReviewAnswer(false));
  els.reviewCloseDone.addEventListener('click', closeReview);

  els.btnExportCsv.addEventListener('click', exportCSV);
  els.btnExportJson.addEventListener('click', exportJSON);
  els.btnImportJson.addEventListener('click', triggerImport);
  els.importFileInput.addEventListener('change', handleImportFile);
  els.btnClear.addEventListener('click', clearAllData);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.modalOverlay.classList.contains('hidden')) closeModal();
      if (!els.reviewOverlay.classList.contains('hidden')) closeReview();
      if (!els.batchOverlay.classList.contains('hidden')) closeBatchAdd();
      if (!els.columnsOverlay.classList.contains('hidden')) closeColumnPanel();
      if (!els.settingsOverlay.classList.contains('hidden')) closeSettings();
    }
  });
}

function init() {
  cacheDomRefs();
  loadEntriesFromCache();
  loadColumnVisibility();
  if (entries.length === 0) {
    loadSampleData();
    cacheToLocalStorage();
  }
  updateConnectionStatus();
  render();
  bindEvents();
  trySyncFromApi().then(synced => {
    if (synced) render();
  });
}

document.addEventListener('DOMContentLoaded', init);
