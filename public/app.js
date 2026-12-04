/* ═══════════════════════════════════════════════════════════
   POLICE COMPLAINT SYSTEM — app.js (New Complaint Form)
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ── Globals ──────────────────────────────────────────────────
let currentComplaint = null;

// ── DOM Ready ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initComplaintId();
  bindFormEvents();
  bindModalEvents();
});

// ─────────────────────────────────────────────────────────────
// 1. Complaint ID Generator
// ─────────────────────────────────────────────────────────────
function generateComplaintId() {
  const now   = new Date();
  const ymd   = now.toISOString().slice(0, 10).replace(/-/g, '');
  // Sequential counter stored per calendar day in localStorage
  const key   = `cmp_counter_${ymd}`;
  const count = (parseInt(localStorage.getItem(key) || '0', 10)) + 1;
  localStorage.setItem(key, count);
  return `CMP-${ymd}-${String(count).padStart(4, '0')}`;
}

function initComplaintId() {
  const id = generateComplaintId();
  document.getElementById('complaintIdText').textContent = id;
  // Store for later use when submitting
  window._pendingComplaintId = id;
}

// ─────────────────────────────────────────────────────────────
// 2. Aadhar Masking
// ─────────────────────────────────────────────────────────────
function maskAadhar(aadhar) {
  const clean = aadhar.replace(/\s/g, '');
  if (clean.length !== 12) return aadhar;
  return `XXXX XXXX ${clean.slice(8)}`;
}

// ─────────────────────────────────────────────────────────────
// 3. Form Validation
// ─────────────────────────────────────────────────────────────
function validateForm(data) {
  const errors = {};

  if (!data.name.trim() || data.name.trim().length < 2) {
    errors.name = 'Full name is required.';
  }
  const age = parseInt(data.age, 10);
  if (!data.age || isNaN(age) || age < 1 || age > 120) {
    errors.age = 'Enter a valid age (1–120).';
  }
  const mobileClean = data.mobile.replace(/\D/g, '');
  if (mobileClean.length !== 10) {
    errors.mobile = 'Enter a valid 10-digit mobile number.';
  }
  const aadharClean = data.aadhar.replace(/\D/g, '');
  if (aadharClean.length !== 12) {
    errors.aadhar = 'Enter a valid 12-digit Aadhar number.';
  }
  if (!data.address.trim() || data.address.trim().length < 5) {
    errors.address = 'Address is required.';
  }
  if (!data.complaint.trim() || data.complaint.trim().length < 20) {
    errors.complaint = 'Complaint description must be at least 20 characters.';
  }

  return errors;
}

function showFieldErrors(errors) {
  // Clear all first
  document.querySelectorAll('.field input, .field textarea').forEach(el => el.classList.remove('error'));
  document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));

  Object.entries(errors).forEach(([field, msg]) => {
    const el  = document.getElementById(field);
    const err = document.getElementById(`${field}-error`);
    if (el)  el.classList.add('error');
    if (err) { err.textContent = `⚠ ${msg}`; err.classList.add('show'); }
  });
}

function clearFieldErrors() {
  document.querySelectorAll('.field input, .field textarea').forEach(el => el.classList.remove('error'));
  document.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));
}

// ─────────────────────────────────────────────────────────────
// 4. Character Counter
// ─────────────────────────────────────────────────────────────
function bindFormEvents() {
  const complaintField = document.getElementById('complaint');
  const charCount      = document.getElementById('charCount');
  const aadharField    = document.getElementById('aadhar');
  const mobileField    = document.getElementById('mobile');

  if (complaintField && charCount) {
    complaintField.addEventListener('input', () => {
      charCount.textContent = `${complaintField.value.length} / 3000`;
    });
  }

  // Auto-format Aadhar with spaces every 4 digits
  if (aadharField) {
    aadharField.addEventListener('input', () => {
      let v = aadharField.value.replace(/\D/g, '').slice(0, 12);
      aadharField.value = v.replace(/(.{4})/g, '$1 ').trim();
    });
  }

  // Only allow digits for mobile
  if (mobileField) {
    mobileField.addEventListener('input', () => {
      mobileField.value = mobileField.value.replace(/\D/g, '').slice(0, 10);
    });
  }

  // Clear button
  const clearBtn = document.getElementById('clearBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Clear all fields? This cannot be undone.')) {
        document.getElementById('complaintForm').reset();
        clearFieldErrors();
        if (charCount) charCount.textContent = '0 / 3000';
      }
    });
  }

  // Form submit
  const form = document.getElementById('complaintForm');
  if (form) {
    form.addEventListener('submit', handleFormSubmit);
  }
}

// ─────────────────────────────────────────────────────────────
// 5. Form Submission
// ─────────────────────────────────────────────────────────────
async function handleFormSubmit(e) {
  e.preventDefault();

  const data = {
    name:      document.getElementById('name').value.trim(),
    age:       document.getElementById('age').value.trim(),
    mobile:    document.getElementById('mobile').value.replace(/\D/g, '').trim(),
    aadhar:    document.getElementById('aadhar').value.replace(/\s/g, '').trim(),
    address:   document.getElementById('address').value.trim(),
    complaint: document.getElementById('complaint').value.trim(),
  };

  // Validate
  const errors = validateForm(data);
  if (Object.keys(errors).length > 0) {
    showFieldErrors(errors);
    showToast('⚠ Please fix the highlighted errors.', 'error');
    return;
  }

  clearFieldErrors();

  // Build full complaint object
  const now = new Date();
  const complaintRecord = {
    complaintId: window._pendingComplaintId,
    timestamp:   now.toISOString(),
    dateDisplay: formatDateTime(now),
    name:        data.name,
    age:         data.age,
    mobile:      data.mobile,
    aadhar:      data.aadhar,
    address:     data.address,
    complaint:   data.complaint,
  };

  // Submit to backend
  const submitBtn = document.getElementById('submitBtn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="spinner" style="border-color:rgba(0,0,0,0.2); border-top-color:#000;"></span> Saving…';

  try {
    const res  = await fetch('/api/complaint', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(complaintRecord),
    });
    const json = await res.json();

    if (json.success) {
      currentComplaint = complaintRecord;
      populateAckModal(complaintRecord);
      openModal('ackModal');
      showToast(`✅ Complaint ${complaintRecord.complaintId} registered!`, 'success');

      // Reset form and generate new ID for next complaint
      document.getElementById('complaintForm').reset();
      document.getElementById('charCount').textContent = '0 / 3000';
      clearFieldErrors();
      window._pendingComplaintId = generateComplaintId();
      document.getElementById('complaintIdText').textContent = window._pendingComplaintId;
    } else {
      throw new Error(json.message || 'Unknown error');
    }
  } catch (err) {
    showToast(`❌ Failed to save: ${err.message}. Is the server running?`, 'error');
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '✅ Register Complaint';
  }
}

// ─────────────────────────────────────────────────────────────
// 6. Acknowledgement Modal Population
// ─────────────────────────────────────────────────────────────
function populateAckModal(c) {
  setText('ack-id',             c.complaintId);
  setText('ack-datetime',       c.dateDisplay);
  setText('ack-name',           c.name);
  setText('ack-age',            `${c.age} years`);
  setText('ack-mobile',         `+91 ${c.mobile}`);
  setText('ack-aadhar',         formatAadhar(c.aadhar));
  setText('ack-address',        c.address);
  setText('ack-complaint',      c.complaint);
  setText('ack-statement',      buildAckStatement(c));
  setText('ack-confirm-mobile', `+91 ${c.mobile}`);
  setText('ack-confirm-id',     c.complaintId);
  setText('ack-barcode-text',   `*${c.complaintId}*`);

  const stampDate = formatStampDate(c.timestamp || new Date());
  setText('ack-stamp-date',     stampDate);
  setText('ack-sho-date',       `Date: ${stampDate}`);
}

function buildAckStatement(c) {
  return `This is to officially confirm and certify that the complaint submitted by ${c.name} on ${c.dateDisplay} ` +
         `has been formally received and registered in the Digital Complaint Register (DCR) of City Central Police Station ` +
         `under Complaint Reference ID ${c.complaintId}. The complaint has been admitted for preliminary inquiry and forwarded to ` +
         `the Station House Officer (SHO) for allocation to an Investigating Officer (I.O.). ` +
         `This document serves as formal and valid legal proof of complaint registration.`;
}

function formatAadhar(val) {
  if (!val) return '—';
  const clean = val.replace(/\D/g, '');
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

// ─────────────────────────────────────────────────────────────
// 7. Modal Controls
// ─────────────────────────────────────────────────────────────
function bindModalEvents() {
  // Close button
  const closeBtn = document.getElementById('modalCloseBtn');
  if (closeBtn) closeBtn.addEventListener('click', () => closeModal('ackModal'));

  // Overlay click to close
  const overlay = document.getElementById('ackModal');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal('ackModal');
    });
  }

  // Print / Save PDF button
  const printBtn = document.getElementById('printBtn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      printAckForm('ackFormContent');
    });
  }

  // Direct Download PDF button
  const dlBtn = document.getElementById('downloadPdfBtn');
  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      const cid = currentComplaint ? currentComplaint.complaintId : 'Complaint';
      downloadAckPdf('ackFormContent', cid);
    });
  }

  // WhatsApp
  const waBtn = document.getElementById('whatsappBtn');
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      if (currentComplaint) sendWhatsApp(currentComplaint);
    });
  }
}

function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ─────────────────────────────────────────────────────────────
// 8. WhatsApp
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
    `✅ This is to officially confirm receipt and entry of your complaint into the Police Station Diary. ` +
    `Your complaint is registered under ID: ${c.complaintId}. An Investigating Officer will review the matter.\n\n` +
    `_City Central Police Station — Digitally Certified Receipt_`;

  const url = `https://wa.me/91${c.mobile}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast('📱 WhatsApp opened with pre-filled message. Click Send!', 'info');
}

// ─────────────────────────────────────────────────────────────
// 9. Bulletproof Print & Direct PDF Download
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
      margin: 5mm 6mm;
    }
    html, body {
      background: #ffffff;
      color: #0f172a;
      padding: 0;
      margin: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-wrapper {
      width: 100%;
      max-width: 740px;
      margin: 0 auto;
      background: #ffffff;
    }
    .ack-form {
      background: #ffffff;
      color: #0f172a;
      border: 1.5px solid #091a36;
      border-radius: 5px;
      overflow: hidden;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    .ack-letterhead {
      background: #091a36 !important;
      color: #ffffff !important;
      padding: 10px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 2.5px solid #c9a227;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ack-letterhead .emblem-circle {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: #1e3a5f !important;
      border: 1.5px solid #c9a227;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .ack-letterhead .emblem-circle svg { width: 22px; height: 22px; }
    .ack-dept-title {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.8px;
      color: #e8bc3a !important;
      text-transform: uppercase;
    }
    .ack-letterhead h3 {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.5px;
      color: #ffffff !important;
      margin: 0;
    }
    .ack-letterhead p {
      font-size: 10px;
      color: #cbd5e1 !important;
    }
    .seal-badge {
      background: #c9a227 !important;
      color: #091a36 !important;
      font-size: 8.5px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 3px;
      letter-spacing: 0.5px;
    }
    .ack-form-body {
      padding: 10px 16px 12px;
      background: #ffffff;
    }
    .ack-doc-header {
      text-align: center;
      margin-bottom: 8px;
      padding-bottom: 4px;
      border-bottom: 1px dashed #cbd5e1;
    }
    .ack-doc-header .ack-title {
      font-size: 14px;
      font-weight: 700;
      color: #091a36;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin-bottom: 1px;
    }
    .ack-doc-header .ack-subtitle {
      font-size: 9.5px;
      color: #64748b;
      font-weight: 600;
    }
    .ack-summary-bar {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      background: #f8fafc !important;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 5px 8px;
      margin-bottom: 8px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .summary-col {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .summary-col .s-label {
      font-size: 8px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
    }
    .summary-col .s-val {
      font-size: 11px;
      color: #0f172a;
      font-weight: 600;
    }
    .summary-col .id-val {
      color: #0d47a1;
      font-weight: 700;
      font-size: 12px;
    }
    .ack-status-tag {
      background: #dcfce7 !important;
      color: #15803d !important;
      border: 1px solid #86efac;
      font-size: 8.5px;
      font-weight: 700;
      padding: 1px 4px;
      border-radius: 3px;
      width: fit-content;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ack-section-block {
      margin-bottom: 8px;
    }
    .ack-section-title {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 10px;
      font-weight: 700;
      color: #091a36;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
      padding-bottom: 2px;
      border-bottom: 1.2px solid #091a36;
    }
    .sec-num {
      width: 14px;
      height: 14px;
      background: #091a36 !important;
      color: #ffffff !important;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 8px;
      font-weight: 700;
    }
    .ack-details-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 3px 14px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 5px 8px;
    }
    .ack-detail-row {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .ack-detail-row.full {
      grid-column: 1 / -1;
      border-top: 1px dashed #e2e8f0;
      padding-top: 3px;
      margin-top: 1px;
    }
    .ack-detail-label {
      font-size: 8px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
    }
    .ack-detail-value {
      font-size: 11px;
      color: #1e293b;
    }
    .ack-detail-value.fw-bold {
      font-weight: 600;
    }
    .ack-complaint-box {
      background: #f8fafc !important;
      border: 1px solid #cbd5e1;
      border-left: 3px solid #091a36;
      border-radius: 4px;
      padding: 6px 8px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .complaint-header-meta {
      font-size: 8.5px;
      font-style: italic;
      color: #64748b;
      margin-bottom: 2px;
    }
    .complaint-text {
      font-size: 11px;
      line-height: 1.4;
      color: #0f172a;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .ack-acknowledgement-card {
      background: #eff6ff !important;
      border: 1px solid #bfdbfe;
      border-left: 3px solid #2563eb;
      border-radius: 4px;
      padding: 6px 8px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .ack-statement-lead {
      font-size: 9.5px;
      font-weight: 700;
      color: #1e40af;
      margin-bottom: 2px;
    }
    .ack-statement-p {
      font-size: 10.5px;
      line-height: 1.4;
      color: #1e3a8a;
      margin-bottom: 4px;
    }
    .ack-guidelines {
      border-top: 1px dashed #93c5fd;
      padding-top: 3px;
    }
    .guide-title {
      font-size: 9px;
      font-weight: 700;
      color: #1e40af;
      margin-bottom: 2px;
    }
    .ack-guidelines ul {
      padding-left: 14px;
      margin: 0;
    }
    .ack-guidelines li {
      font-size: 9.5px;
      color: #1e3a8a;
      line-height: 1.35;
      margin-bottom: 1px;
    }
    .ack-verification-grid {
      display: grid;
      grid-template-columns: 1.2fr 1fr 1.2fr;
      align-items: center;
      gap: 8px;
      background: #f8fafc !important;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 6px 8px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .barcode-box {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .barcode-lines {
      display: flex;
      gap: 2px;
      height: 18px;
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
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.8px;
      color: #334155;
    }
    .digital-cert-text {
      font-size: 8px;
      color: #64748b;
      margin-top: 1px;
      line-height: 1.2;
    }
    .official-stamp {
      display: flex;
      justify-content: center;
    }
    .stamp-inner {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      border: 1.5px dashed #b91c1c;
      color: #b91c1c;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 2px;
      transform: rotate(-6deg);
    }
    .stamp-org { font-size: 5.5px; font-weight: 800; }
    .stamp-star { font-size: 5px; letter-spacing: 1px; }
    .stamp-status {
      font-size: 7px;
      font-weight: 900;
      border-top: 1px solid #b91c1c;
      border-bottom: 1px solid #b91c1c;
      padding: 1px 0;
      width: 100%;
    }
    .stamp-date { font-size: 6px; font-weight: 700; }
    .stamp-sub { font-size: 5.5px; font-weight: 700; }
    .verif-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      text-align: right;
      gap: 5px;
    }
    .sig-space {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .sig-line {
      width: 100px;
      border-bottom: 1px solid #94a3b8;
      margin-bottom: 1px;
    }
    .sig-title { font-size: 8px; color: #64748b; font-style: italic; }
    .officer-sig-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .digital-badge {
      font-size: 7px;
      font-weight: 800;
      color: #166534 !important;
      background: #dcfce7 !important;
      border: 1px solid #86efac;
      padding: 1px 4px;
      border-radius: 2px;
      margin-bottom: 1px;
    }
    .officer-sig-box strong { font-size: 10px; color: #0f172a; }
    .officer-sig-box p { font-size: 8.5px; color: #475569; }
    .sho-date { font-size: 8px; color: #64748b; }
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

  const btn = document.getElementById('downloadPdfBtn');
  const origBtnHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '⏳ Generating PDF...';
  }

  showToast('📄 Generating single-page official PDF...', 'info');

  const filename = `${complaintId || 'Complaint'}_Acknowledgement.pdf`;

  // Standard A4 aspect ratio calculations
  // A4: 210mm x 297mm. With margins 5mm top/bottom, 6mm sides:
  // Printable area: 198mm width x 287mm height.
  // Printable aspect ratio (Height / Width): 287 / 198 ≈ 1.4495
  const baseWidth = 720;
  const maxAllowableHeight = Math.floor(baseWidth * (287 / 198)); // ~1043px

  const clone = source.cloneNode(true);
  clone.style.width = `${baseWidth}px`;
  clone.style.margin = '0 auto';
  clone.style.background = '#ffffff';
  clone.style.boxSizing = 'border-box';

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = `${baseWidth}px`;
  wrapper.style.background = '#ffffff';
  wrapper.style.padding = '0';
  wrapper.style.margin = '0';
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  // Measure rendered height
  const renderedHeight = clone.offsetHeight;
  if (renderedHeight > maxAllowableHeight) {
    // If it's taller than 1 A4 page (e.g. lengthy complaint), scale it down slightly so it fits perfectly on 1 page
    const scaleFactor = (maxAllowableHeight - 8) / renderedHeight;
    clone.style.transform = `scale(${scaleFactor})`;
    clone.style.transformOrigin = 'top left';
    wrapper.style.height = `${Math.ceil(renderedHeight * scaleFactor)}px`;
    wrapper.style.overflow = 'hidden';
  }

  const opt = {
    margin:       [5, 6, 5, 6],
    filename:     filename,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true, logging: false, scrollY: 0, windowWidth: baseWidth },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak:    { mode: 'avoid-all' }
  };

  try {
    if (typeof html2pdf !== 'undefined') {
      await html2pdf().set(opt).from(wrapper).save();
      showToast(`✅ Saved on 1 page: ${filename}`, 'success');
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
// 10. Utilities
// ─────────────────────────────────────────────────────────────
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function formatDateTime(date) {
  return date.toLocaleString('en-IN', {
    day:    '2-digit',
    month:  'long',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// ─────────────────────────────────────────────────────────────
// 11. Toast Notifications
// ─────────────────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <span class="toast-text">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;

  container.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}
