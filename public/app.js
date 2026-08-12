/* MarketMe Cite — frontend logic */

const API = '/api';

// ─── Navigation ──────────────────────────────────────────────────────────────

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.section).classList.add('active');
  });
});

// ─── Toast ───────────────────────────────────────────────────────────────────

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  setTimeout(() => toast.classList.add('hidden'), 3500);
}

// ─── API helpers ─────────────────────────────────────────────────────────────

async function apiGet(path) {
  const res = await fetch(API + path);
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

async function apiPut(path, body) {
  const res = await fetch(API + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

async function apiDelete(path) {
  const res = await fetch(API + path, { method: 'DELETE' });
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

// ─── Accounts ────────────────────────────────────────────────────────────────

async function loadPlatforms() {
  const platforms = await apiGet('/accounts/platforms/list');
  const select = document.querySelector('#connect-account-form select[name="platform"]');
  platforms.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
    select.appendChild(opt);
  });
}

async function loadAccounts() {
  const accounts = await apiGet('/accounts');
  const list = document.getElementById('accounts-list');
  list.innerHTML = '';

  // Also populate account selects elsewhere
  const targetSelects = document.querySelectorAll('#content-target-accounts, #campaign-target-accounts');
  targetSelects.forEach(sel => {
    const prevSelected = Array.from(sel.selectedOptions).map(o => o.value);
    sel.innerHTML = '';
    accounts.forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = `${a.platform} — ${a.accountName}`;
      if (prevSelected.includes(a.id)) opt.selected = true;
      sel.appendChild(opt);
    });
  });

  if (accounts.length === 0) {
    list.innerHTML = '<p class="card">No accounts connected yet. Add one above.</p>';
    return;
  }

  accounts.forEach(a => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <span class="platform-badge">${a.platform}</span>
      <h4>${escHtml(a.accountName)}</h4>
      <p>Connected: ${new Date(a.connectedAt).toLocaleString()}</p>
      <div class="actions">
        <button class="btn btn-danger btn-sm" onclick="disconnectAccount('${a.id}')">Disconnect</button>
      </div>
    `;
    list.appendChild(card);
  });
}

async function disconnectAccount(id) {
  if (!confirm('Disconnect this account?')) return;
  try {
    await apiDelete(`/accounts/${id}`);
    showToast('Account disconnected');
    loadAccounts();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.getElementById('connect-account-form').addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    await apiPost('/accounts', {
      platform: fd.get('platform'),
      accountName: fd.get('accountName'),
      accessToken: fd.get('accessToken'),
    });
    showToast('Account connected!');
    e.target.reset();
    loadAccounts();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// ─── Content ─────────────────────────────────────────────────────────────────

async function loadContent() {
  const items = await apiGet('/content');
  const list = document.getElementById('content-list');
  list.innerHTML = '';

  // Also populate content select in campaigns
  const contentSelect = document.getElementById('campaign-content-ids');
  const prevSelected = Array.from(contentSelect.selectedOptions).map(o => o.value);
  contentSelect.innerHTML = '';
  items.forEach(item => {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = `[${item.type}] ${item.title}`;
    if (prevSelected.includes(item.id)) opt.selected = true;
    contentSelect.appendChild(opt);
  });

  if (items.length === 0) {
    list.innerHTML = '<p class="card">No content yet. Create some above.</p>';
    return;
  }

  items.forEach(item => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <span class="platform-badge">${item.type}</span>
      <span class="status-badge status-${item.status}">${item.status}</span>
      <h4>${escHtml(item.title)}</h4>
      <p>${escHtml(item.body.substring(0, 80))}${item.body.length > 80 ? '…' : ''}</p>
      ${item.scheduledAt ? `<p>📅 ${new Date(item.scheduledAt).toLocaleString()}</p>` : ''}
      <div class="actions">
        <button class="btn btn-success btn-sm" onclick="publishContentNow('${item.id}')">▶ Publish Now</button>
        <button class="btn btn-danger btn-sm" onclick="deleteContent('${item.id}')">Delete</button>
      </div>
    `;
    list.appendChild(card);
  });
}

async function publishContentNow(id) {
  try {
    const result = await apiPost(`/content/${id}/publish`, {});
    const ok = result.results.filter(r => r.success).length;
    showToast(`Published to ${ok} account(s)`);
    loadContent();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteContent(id) {
  if (!confirm('Delete this content?')) return;
  try {
    await apiDelete(`/content/${id}`);
    showToast('Content deleted');
    loadContent();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.getElementById('create-content-form').addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const targetAccountIds = Array.from(
    document.getElementById('content-target-accounts').selectedOptions
  ).map(o => o.value);

  try {
    await apiPost('/content', {
      title: fd.get('title'),
      type: fd.get('type'),
      body: fd.get('body'),
      mediaUrl: fd.get('mediaUrl') || null,
      scheduledAt: fd.get('scheduledAt') || null,
      targetAccountIds,
    });
    showToast('Content saved!');
    e.target.reset();
    loadContent();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// ─── Campaigns ───────────────────────────────────────────────────────────────

async function loadCampaigns() {
  const campaigns = await apiGet('/campaigns');
  const list = document.getElementById('campaigns-list');
  list.innerHTML = '';

  if (campaigns.length === 0) {
    list.innerHTML = '<p class="card">No campaigns yet. Create one above.</p>';
    return;
  }

  campaigns.forEach(c => {
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <span class="status-badge status-${c.status}">${c.status}</span>
      <h4>${escHtml(c.name)}</h4>
      <p>${escHtml(c.description)}</p>
      ${c.budget ? `<p>💰 Budget: $${c.budget}</p>` : ''}
      <p>📦 ${c.contentIds.length} content item(s) · 📡 ${c.targetAccountIds.length} account(s)</p>
      <div class="actions">
        <button class="btn btn-success btn-sm" onclick="runCampaign('${c.id}')">▶ Run Campaign</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCampaign('${c.id}')">Delete</button>
      </div>
    `;
    list.appendChild(card);
  });
}

async function runCampaign(id) {
  try {
    const result = await apiPost(`/campaigns/${id}/run`, {});
    const ok = result.results.filter(r => r.success).length;
    showToast(`Campaign ${result.status}: ${ok}/${result.results.length} item(s) published`);
    loadCampaigns();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteCampaign(id) {
  if (!confirm('Delete this campaign?')) return;
  try {
    await apiDelete(`/campaigns/${id}`);
    showToast('Campaign deleted');
    loadCampaigns();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

document.getElementById('create-campaign-form').addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const targetAccountIds = Array.from(
    document.getElementById('campaign-target-accounts').selectedOptions
  ).map(o => o.value);
  const contentIds = Array.from(
    document.getElementById('campaign-content-ids').selectedOptions
  ).map(o => o.value);

  try {
    await apiPost('/campaigns', {
      name: fd.get('name'),
      description: fd.get('description'),
      budget: fd.get('budget') ? Number(fd.get('budget')) : null,
      startAt: fd.get('startAt') || null,
      endAt: fd.get('endAt') || null,
      targetAccountIds,
      contentIds,
    });
    showToast('Campaign created!');
    e.target.reset();
    loadCampaigns();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

// ─── Utilities ───────────────────────────────────────────────────────────────

function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ─── Init ────────────────────────────────────────────────────────────────────

(async function init() {
  try {
    await loadPlatforms();
    await loadAccounts();
    await loadContent();
    await loadCampaigns();
  } catch (err) {
    console.error('Init error:', err);
  }
})();
