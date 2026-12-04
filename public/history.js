/* ═══════════════════════════════════════════════════════════
   POLICE COMPLAINT SYSTEM — history.js (Complaint History)
   ═══════════════════════════════════════════════════════════ */

'use strict';

let allComplaints = [];
let activeComplaint = null;

// ── DOM Ready ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadComplaints();
  bindSearchEvents();
  bindModalEvents();
});

// ─────────────────────────────────────────────────────────────
// 1. Load Complaints from API
// ─────────────────────────────────────────────────────────────
async function loadComplaints() {
  try {
    const res  = await fetch('/api/complaints');
    const json = await res.json();

    document.getElementById('loadingState').classList.add('hidden');

    if (json.success) {
      allComplaints = json.complaints;
      updateStats(allComplaints);
      renderTable(allComplaints);
    } else {
      showEmpty('Could not load complaints.');
    }
  } catch (err) {
    document.getElementById('loadingState').classList.add('hidden');
    showEmpty('❌ Cannot connect to server. Is the server running?');
    console.error(err);
  }
}

// ─────────────────────────────────────────────────────────────
// 2. Stats
// ─────────────────────────────────────────────────────────────
function updateStats(complaints) {
  const now   = new Date();
  const today = now.toISOString().slice(0, 10);

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const todayCount = complaints.filter(c => c.timestamp.slice(0, 10) === today).length;
  const weekCount  = complaints.filter(c => new Date(c.timestamp) >= startOfWeek).length;

  document.getElementById('statTotal').textContent = complaints.length;
  document.getElementById('statToday').textContent = todayCount;
  document.getElementById('statWeek').textContent  = weekCount;
}

// ─────────────────────────────────────────────────────────────
// 3. Render Table
// ─────────────────────────────────────────────────────────────
function renderTable(complaints) {
  const tbody    = document.getElementById('complaintTbody');
  const tableWrap = document.getElementById('tableWrap');
  const emptyState = document.getElementById('emptyState');

  tbody.innerHTML = '';

  if (!complaints.length) {
    tableWrap.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  tableWrap.classList.remove('hidden');
  emptyState.classList.add('hidden');

  complaints.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="td-id">${escHtml(c.complaintId)}</td>
      <td class="td-name">${escHtml(c.name)}</td>
      <td style="color:var(--text-secondary);">${escHtml(c.age)}</td>
      <td class="td-mobile">+91 ${escHtml(c.mobile)}</td>
      <td class="td-preview">${escHtml(c.complaint.slice(0, 80))}${c.complaint.length > 80 ? '…' : ''}</td>
      <td class="td-date">${escHtml(c.dateDisplay)}</td>
      <td style="text-align:center;">
        <div style="display:flex; gap:6px; justify-content:center;">
          <button class="btn btn-secondary btn-sm btn-view"
                  data-id="${escHtml(c.complaintId)}"
                  title="View complaint details"
                  aria-label="View ${escHtml(c.complaintId)}">
            👁 View
          </button>
          <button class="btn btn-whatsapp btn-sm btn-wa"
                  data-id="${escHtml(c.complaintId)}"
                  title="Send acknowledgement on WhatsApp"
                  aria-label="WhatsApp ${escHtml(c.complaintId)}">
            📱
          </button>
          <button class="btn btn-danger btn-sm btn-del"
                  data-id="${escHtml(c.complaintId)}"
                  title="Delete this complaint"
                  aria-label="Delete ${escHtml(c.complaintId)}">
            🗑
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Row click to view (but not on buttons)
  tbody.querySelectorAll('tr').forEach((tr, idx) => {
    tr.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      openViewModal(complaints[idx]);
    });
  });

  // Button events
  tbody.querySelectorAll('.btn-view').forEach(btn => {
    btn.addEventListener('click', () => {
      const c = findById(btn.dataset.id);
      if (c) openViewModal(c);
    });
  });

  tbody.querySelectorAll('.btn-wa').forEach(btn => {
    btn.addEventListener('click', () => {
      const c = findById(btn.dataset.id);
      if (c) sendWhatsApp(c);
    });
  });

  tbody.querySelectorAll('.btn-del').forEach(btn => {
    btn.addEventListener('click', () => deleteComplaint(btn.dataset.id));
  });
}

function showEmpty(msg) {
  document.getElementById('tableWrap').classList.add('hidden');
  const emptyState = document.getElementById('emptyState');
  emptyState.classList.remove('hidden');
  document.getElementById('emptyMsg').textContent = msg;
}

function findById(id) {
  return allComplaints.find(c => c.complaintId === id) || null;
}

// ─────────────────────────────────────────────────────────────
// 4. Search
// ─────────────────────────────────────────────────────────────
function bindSearchEvents() {
  const searchInput = document.getElementById('searchInput');
  if (!searchInput) return;

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    if (!q) {
      renderTable(allComplaints);
      return;
    }
    const filtered = allComplaints.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.complaintId.toLowerCase().includes(q) ||
      c.mobile.includes(q) ||
      c.complaint.toLowerCase().includes(q)
    );
    renderTable(filtered);
    if (!filtered.length) {
      document.getElementById('emptyMsg').textContent = `No complaints match "${searchInput.value}".`;
    }
  });
}

// ─────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────
// 5. View Complaint Modal
// ─────────────────────────────────────────────────────────────
function openViewModal(c) {
  activeComplaint = c;

  document.getElementById('viewModalTitle').textContent = c.complaintId;
  document.getElementById('viewModalSubtitle').textContent = `Filed by ${c.name} on ${c.dateDisplay}`;

  document.getElementById('view-id').textContent             = c.complaintId;
  document.getElementById('view-datetime').textContent       = c.dateDisplay;
  document.getElementById('view-name').textContent           = c.name;
  document.getElementById('view-age').textContent            = `${c.age} years`;
  document.getElementById('view-mobile').textContent         = `+91 ${c.mobile}`;
  document.getElementById('view-aadhar').textContent         = formatAadhar(c.aadhar);
  document.getElementById('view-address').textContent        = c.address;
  document.getElementById('view-complaint').textContent      = c.complaint;
  document.getElementById('view-statement').textContent      = buildAckStatement(c);
  document.getElementById('view-confirm-mobile').textContent = `+91 ${c.mobile}`;
  document.getElementById('view-confirm-id').textContent     = c.complaintId;
  document.getElementById('view-barcode-text').textContent   = `*${c.complaintId}*`;

  const stampDate = formatStampDate(c.timestamp || new Date());
  document.getElementById('view-stamp-date').textContent     = stampDate;
  document.getElementById('view-sho-date').textContent       = `Date: ${stampDate}`;

  // Update delete button data
  document.getElementById('viewDeleteBtn').dataset.id = c.complaintId;

  openModal('viewModal');
}

function bindModalEvents() {
  const closeBtn = document.getElementById('viewModalClose');
  if (closeBtn) closeBtn.addEventListener('click', () => closeModal('viewModal'));

  const overlay = document.getElementById('viewModal');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal('viewModal');
    });
  }

  // Print button
  const printBtn = document.getElementById('viewPrintBtn');
  if (printBtn) {
    printBtn.addEventListener('click', () => printAckForm('viewAckForm'));
  }

  // Direct Download PDF button
  const dlBtn = document.getElementById('viewDownloadPdfBtn');
  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      const cid = activeComplaint ? activeComplaint.complaintId : 'Complaint';
      downloadAckPdf('viewAckForm', cid);
    });
  }

  const waBtn = document.getElementById('viewWhatsappBtn');
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      if (activeComplaint) sendWhatsApp(activeComplaint);
    });
  }

  const delBtn = document.getElementById('viewDeleteBtn');
  if (delBtn) {
    delBtn.addEventListener('click', async () => {
      if (activeComplaint) {
        closeModal('viewModal');
        await deleteComplaint(activeComplaint.complaintId);
      }
    });
  }
}

// ─────────────────────────────────────────────────────────────
// 6. Delete Complaint
// ─────────────────────────────────────────────────────────────
async function deleteComplaint(id) {
  if (!confirm(`Delete complaint ${id}? This cannot be undone.`)) return;

  try {
    const res  = await fetch(`/api/complaint/${id}`, { method: 'DELETE' });
    const json = await res.json();

    if (json.success) {
      allComplaints = allComplaints.filter(c => c.complaintId !== id);
      updateStats(allComplaints);
      renderTable(allComplaints);
      showToast(`🗑 Complaint ${id} deleted.`, 'success');
    } else {
      throw new Error(json.message);
    }
  } catch (err) {
    showToast(`❌ Delete failed: ${err.message}`, 'error');
  }
}

// ─────────────────────────────────────────────────────────────
// 7. WhatsApp
// ─────────────────────────────────────────────────────────────
function sendWhatsApp(c) {
  const message =
    `🚔 *POLICE COMPLAINT ACKNOWLEDGEMENT*\n` +
    `City Central Police Station — Law & Order Division\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `📋 *Complaint ID:* ${c.complaintId}\n` +
    `📅 *Date & Time:* ${c.dateDisplay}\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 *Complainant:* ${c.name}\n` +
    `🎂 *Age:* ${c.age} years\n` +
    `📞 *Mobile:* +91 ${c.mobile}\n` +
    `🪪 *Aadhar:* ${maskAadhar(c.aadhar)}\n` +
    `🏠 *Address:* ${c.address}\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `📄 *Complaint Statement:*\n${c.complaint}\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `✅ This is to officially confirm receipt and registration of your complaint into the Police Station Diary. ` +
    `Your complaint is registered under ID: ${c.complaintId}. An Investigating Officer will review the matter.\n\n` +
    `_City Central Police Station — Digitally Certified Receipt_`;

  const url = `https://wa.me/91${c.mobile}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast('📱 WhatsApp opened with pre-filled message. Click Send!', 'info');
}

// ─────────────────────────────────────────────────────────────
// 8. Bulletproof Print & Direct PDF Download
// ─────────────────────────────────────────────────────────────
function getPrintableHtml(elementHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Police Complaint Registration & Acknowledgement</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page {
      size: A4 portrait;
      margin: 8mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #ffffff;
      color: #0f172a;
      padding: 0;
      margin: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-wrapper {
      width: 100%;
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
    }
    .ack-form {
      background: #ffffff;
      color: #0f172a;
      border: 1.5px solid #091a36;
      border-radius: 6px;
      overflow: hidden;
    }
    .ack-letterhead {
      background: #091a36 !important;
      color: #ffffff !important;
      padding: 14px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      border-bottom: 3px solid #c9a227;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ack-letterhead .emblem-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #1e3a5f !important;
      border: 2px solid #c9a227;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .ack-dept-title {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1px;
      color: #e8bc3a !important;
      text-transform: uppercase;
    }
    .ack-letterhead h3 {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.5px;
      color: #ffffff !important;
      margin: 1px 0;
    }
    .ack-letterhead p {
      font-size: 11px;
      color: #cbd5e1 !important;
    }
    .seal-badge {
      background: #c9a227 !important;
      color: #091a36 !important;
      font-size: 9.5px;
      font-weight: 800;
      padding: 3px 6px;
      border-radius: 4px;
      letter-spacing: 0.6px;
    }
    .ack-form-body {
      padding: 16px 20px;
      background: #ffffff;
    }
    .ack-doc-header {
      text-align: center;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px dashed #cbd5e1;
    }
    .ack-doc-header .ack-title {
      font-size: 16px;
      font-weight: 700;
      color: #091a36;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .ack-doc-header .ack-subtitle {
      font-size: 10px;
      color: #64748b;
      font-weight: 600;
    }
    .ack-summary-bar {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: #f8fafc !important;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 8px 12px;
      margin-bottom: 14px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .summary-col {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .summary-col .s-label {
      font-size: 9px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
    }
    .summary-col .s-val {
      font-size: 11.5px;
      color: #0f172a;
      font-weight: 600;
    }
    .summary-col .id-val {
      color: #0d47a1;
      font-weight: 700;
    }
    .ack-status-tag {
      background: #dcfce7 !important;
      color: #15803d !important;
      border: 1px solid #86efac;
      font-size: 9.5px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 3px;
      width: fit-content;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ack-section-block {
      margin-bottom: 12px;
    }
    .ack-section-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      color: #091a36;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 6px;
      padding-bottom: 3px;
      border-bottom: 1.5px solid #091a36;
    }
    .sec-num {
      width: 15px;
      height: 15px;
      background: #091a36 !important;
      color: #ffffff !important;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 9px;
      font-weight: 700;
    }
    .ack-details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px 16px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 8px 12px;
    }
    .ack-detail-row {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .ack-detail-row.full {
      grid-column: 1 / -1;
      border-top: 1px dashed #e2e8f0;
      padding-top: 4px;
      margin-top: 2px;
    }
    .ack-detail-label {
      font-size: 9px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
    }
    .ack-detail-value {
      font-size: 12px;
      color: #1e293b;
    }
    .ack-detail-value.fw-bold {
      font-weight: 600;
    }
    .ack-complaint-box {
      background: #f8fafc !important;
      border: 1px solid #cbd5e1;
      border-left: 4px solid #091a36;
      border-radius: 4px;
      padding: 10px 12px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .complaint-header-meta {
      font-size: 9.5px;
      font-style: italic;
      color: #64748b;
      margin-bottom: 4px;
    }
    .complaint-text {
      font-size: 11.5px;
      line-height: 1.5;
      color: #0f172a;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .ack-acknowledgement-card {
      background: #eff6ff !important;
      border: 1px solid #bfdbfe;
      border-left: 4px solid #2563eb;
      border-radius: 4px;
      padding: 10px 12px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ack-statement-lead {
      font-size: 10.5px;
      font-weight: 700;
      color: #1e40af;
      margin-bottom: 4px;
    }
    .ack-statement-p {
      font-size: 11px;
      line-height: 1.5;
      color: #1e3a8a;
      margin-bottom: 8px;
    }
    .ack-guidelines {
      border-top: 1px dashed #93c5fd;
      padding-top: 6px;
    }
    .guide-title {
      font-size: 10px;
      font-weight: 700;
      color: #1e40af;
      margin-bottom: 3px;
    }
    .ack-guidelines ul {
      padding-left: 16px;
      margin: 0;
    }
    .ack-guidelines li {
      font-size: 10px;
      color: #1e3a8a;
      line-height: 1.4;
      margin-bottom: 2px;
    }
    .ack-verification-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr 1.2fr;
      align-items: center;
      gap: 12px;
      background: #f8fafc !important;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 10px 12px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .barcode-box {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .barcode-lines {
      display: flex;
      gap: 2px;
      height: 22px;
      align-items: flex-end;
    }
    .barcode-lines span {
      width: 2px;
      background: #0f172a !important;
      height: 100%;
    }
    .barcode-lines span:nth-child(2n) { width: 3px; }
    .barcode-lines span:nth-child(3n) { width: 1px; }
    .barcode-lines span:nth-child(5n) { width: 4px; }
    .barcode-text {
      font-family: monospace;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.8px;
      color: #334155;
    }
    .digital-cert-text {
      font-size: 8.5px;
      color: #64748b;
      margin-top: 2px;
      line-height: 1.2;
    }
    .official-stamp {
      display: flex;
      justify-content: center;
    }
    .stamp-inner {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      border: 2px dashed #b91c1c;
      color: #b91c1c;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2px;
      transform: rotate(-6deg);
    }
    .stamp-org { font-size: 6.5px; font-weight: 800; }
    .stamp-star { font-size: 6px; letter-spacing: 1px; }
    .stamp-status {
      font-size: 8px;
      font-weight: 900;
      border-top: 1px solid #b91c1c;
      border-bottom: 1px solid #b91c1c;
      padding: 1px 0;
      width: 100%;
    }
    .stamp-date { font-size: 7px; font-weight: 700; }
    .stamp-sub { font-size: 6px; font-weight: 700; }
    .verif-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      text-align: right;
      gap: 8px;
    }
    .sig-space {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .sig-line {
      width: 120px;
      border-bottom: 1px solid #94a3b8;
      margin-bottom: 2px;
    }
    .sig-title { font-size: 8.5px; color: #64748b; font-style: italic; }
    .officer-sig-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .digital-badge {
      font-size: 7.5px;
      font-weight: 800;
      color: #166534 !important;
      background: #dcfce7 !important;
      border: 1px solid #86efac;
      padding: 1px 4px;
      border-radius: 2px;
      margin-bottom: 2px;
    }
    .officer-sig-box strong { font-size: 11px; color: #0f172a; }
    .officer-sig-box p { font-size: 9.5px; color: #475569; }
    .sho-date { font-size: 9px; color: #64748b; }
  </style>
</head>
<body>
  <div class="print-wrapper">
    ${elementHtml}
  </div>
</body>
</html>`;
}

function printAckForm(containerId) {
  const source = document.getElementById(containerId);
  if (!source) {
    showToast('⚠️ Could not find acknowledgement form to print.', 'error');
    return;
  }

  showToast('🖨 Preparing official print preview...', 'info', 2000);

  // Create iframe for print rendering
  let iframe = document.getElementById('printReceiptFrame');
  if (iframe) iframe.remove();

  iframe = document.createElement('iframe');
  iframe.id = 'printReceiptFrame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const printDoc = iframe.contentWindow.document;
  printDoc.open();
  printDoc.write(getPrintableHtml(source.outerHTML));
  printDoc.close();

  // Ensure DOM is fully formatted before triggering print
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (err) {
      console.warn('Iframe print error, falling back to window.print():', err);
      window.print();
    }
  }, 350);
}

async function downloadAckPdf(containerId, complaintId) {
  const source = document.getElementById(containerId);
  if (!source) return;

  const btn = document.getElementById('viewDownloadPdfBtn');
  const origBtnHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '⏳ Generating PDF...';
  }

  showToast('📄 Generating official PDF file...', 'info');

  const filename = `${complaintId || 'Complaint'}_Acknowledgement.pdf`;

  const clone = source.cloneNode(true);
  clone.style.width = '780px';
  clone.style.margin = '0 auto';
  clone.style.background = '#ffffff';

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = '800px';
  wrapper.style.background = '#ffffff';
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  const opt = {
    margin:       [8, 8, 8, 8],
    filename:     filename,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true, logging: false, scrollY: 0, windowWidth: 800 },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  try {
    if (typeof html2pdf !== 'undefined') {
      await html2pdf().set(opt).from(clone).save();
      showToast(`✅ Saved: ${filename}`, 'success');
    } else {
      printAckForm(containerId);
    }
  } catch (err) {
    console.error('PDF creation error:', err);
    showToast('⚠️ PDF generation failed, opening print dialog instead...', 'warning');
    printAckForm(containerId);
  } finally {
    wrapper.remove();
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origBtnHtml;
    }
  }
}

// ─────────────────────────────────────────────────────────────
// 9. Utilities
// ─────────────────────────────────────────────────────────────
function buildAckStatement(c) {
  return `This is to officially confirm and certify that the complaint submitted by ${c.name} on ${c.dateDisplay} ` +
         `has been formally received and registered in the Digital Complaint Register (DCR) of City Central Police Station ` +
         `under Complaint Reference ID ${c.complaintId}. The complaint has been admitted for preliminary inquiry and forwarded to ` +
         `the Station House Officer (SHO) for allocation to an Investigating Officer (I.O.). ` +
         `This document serves as formal and valid legal proof of complaint registration.`;
}

function formatAadhar(val) {
  if (!val) return '—';
  const clean = String(val).replace(/\D/g, '');
  if (clean.length === 12) {
    return `XXXX-XXXX-${clean.slice(8)} (Verified)`;
  }
  return maskAadhar(val);
}

function formatStampDate(d) {
  const date = new Date(d);
  if (isNaN(date.getTime())) return new Date().toLocaleDateString('en-GB');
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function maskAadhar(aadhar) {
  const clean = (aadhar || '').replace(/\s/g, '');
  if (clean.length !== 12) return aadhar;
  return `XXXX XXXX ${clean.slice(8)}`;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const icons  = { success: '✅', error: '❌', info: 'ℹ️' };
  const toast  = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <span class="toast-text">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}
