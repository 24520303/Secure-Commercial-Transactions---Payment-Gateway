// FIXED: set these values later
const userId = "019e7e71-3f98-736f-97ff-be4a50d4f4cb"; // e.g. "00000000-0000-0000-0000-000000000000"
const role = "merchant"; // or "merchant"

const apiUrl = 'http://localhost:3001/api/receipts';

const statusEl = document.getElementById('status');
const receiptsEl = document.getElementById('receipts');
const refreshBtn = document.getElementById('refreshBtn');

refreshBtn.addEventListener('click', fetchReceipts);

window.addEventListener('load', fetchReceipts);

async function fetchReceipts() {
  setStatus('Đang lấy receipts...');
  receiptsEl.innerHTML = '';

  try {
    const res = await fetch(`${apiUrl}/get`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId, role })
    });

    if (!res.ok) {
      setStatus(`Lỗi từ server: ${res.status} ${res.statusText}`);
      // Try fallback with POST if GET-with-body rejected by server
      if (res.status === 400 || res.status === 405) {
        setStatus('Thử lại bằng POST (fallback)...');
        return fetchReceiptsViaPost();
      }
      return;
    }

    const data = await res.json();
    console.log(data)
    renderReceipts(data.receipts);
    console.log(data.length)
    setStatus(`Đã tải ${Array.isArray(data) ? data.length : 0} receipts`);
  } catch (err) {
    console.error(err);
    setStatus('Lỗi khi gọi API. Kiểm tra console.');
  }
}

async function fetchReceiptsViaPost() {
  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role })
    });
    if (!res.ok) {
      setStatus(`Lỗi từ server (POST): ${res.status}`);
      return;
    }
    const data = await res.json();
    renderReceipts(data);
    setStatus(`Đã tải ${Array.isArray(data) ? data.length : 0} receipts (POST)`);
  } catch (err) {
    console.error(err);
    setStatus('Lỗi khi gọi API (POST).');
  }
}

function setStatus(text) {
  statusEl.textContent = text;
}

function renderReceipts(receipts) {
  if (!Array.isArray(receipts) || receipts.length === 0) {
    receiptsEl.innerHTML = '<div class="empty">Không tìm thấy receipt nào</div>';
    return;
  }

  const nodes = receipts.map(r => {
    const wrapper = document.createElement('div');
    wrapper.className = 'receipt';

    const header = document.createElement('div');
    header.className = 'receipt-header';

    const meta = document.createElement('div');
    meta.className = 'receipt-meta';
    meta.innerHTML = `<div>ID: ${r.id || ''}</div>
                      <div>Transaction: ${r.transaction_id || ''}</div>
                      <div>Buyer: ${r.buyer_id || ''}</div>
                      <div>Created: ${r.created_at || ''}</div>`;

    header.appendChild(meta);

    wrapper.appendChild(header);

    const payload = document.createElement('pre');
    payload.className = 'payload';
    try {
      payload.textContent = JSON.stringify(r.payload, null, 2);
    } catch (e) {
      payload.textContent = String(r.payload || '');
    }

    wrapper.appendChild(payload);

    // Signatures
    const sigsWrap = document.createElement('div');
    sigsWrap.className = 'signatures';
    const sigTitle = document.createElement('div');
    sigTitle.textContent = 'Signatures:';
    sigsWrap.appendChild(sigTitle);

    const sigs = Array.isArray(r.signatures) ? r.signatures : [];
    if (sigs.length === 0) {
      const none = document.createElement('div');
      none.className = 'empty';
      none.textContent = 'Chưa có chữ ký.';
      sigsWrap.appendChild(none);
    } else {
      sigs.forEach(s => {
        const sEl = document.createElement('div');
        sEl.className = 'signature';
        const who = document.createElement('div');
        who.className = 'who';
        who.textContent = `Đã ký bởi: ${s.signer_id || s.signer || 'unknown'} (${s.role || ''})`;
        const details = document.createElement('div');
        details.className = 'details';
        details.innerHTML = `Serial: ${s.serial_number || ''} — Alg: ${s.algorithm || ''} — At: ${s.created_at || ''}`;
        sEl.appendChild(who);
        sEl.appendChild(details);
        sigsWrap.appendChild(sEl);
      });
    }

    wrapper.appendChild(sigsWrap);

    // If current user hasn't signed, show Sign button
    const hasSigned = sigs.some(s => s.signer_id === userId || s.role === role);
    if (!hasSigned) {
      const actions = document.createElement('div');
      actions.style.marginTop = '8px';
      const signBtn = document.createElement('button');
      signBtn.textContent = 'Sign receipt';
      signBtn.addEventListener('click', async () => {
        signBtn.disabled = true;
        setStatus('Đang ký receipt...');
        try {
          const privateKey = await loadPrivateKey("alice.key");

          const data = new TextEncoder().encode("Hello");

          const signature = await crypto.subtle.sign(
              { name: "ML-DSA-65" },
              privateKey,
              data
          );
          // const sigB64 = arrayBufferToBase64(sig);

          // const signUrl = `http://localhost:3001/api/receipt/${r.id}/sign`;
          // const body = {
          //   receipt: r,
          //   signedData: sigB64,
          //   userId,
          //   role,
          //   serialNumber: sn.trim()
          // };

          // const resp = await fetch(signUrl, {
          //   method: 'POST',
          //   headers: { 'Content-Type': 'application/json' },
          //   body: JSON.stringify(body)
          // });

          // if (!resp.ok) {
          //   const txt = await resp.text();
          //   setStatus(`Lỗi khi sign: ${resp.status} ${txt}`);
          //   signBtn.disabled = false;
          //   return;
          // }

          // setStatus('Ký thành công, làm mới danh sách...');
          // await fetchReceipts();
        } catch (err) {
          console.error(err);
          setStatus('Lỗi khi ký. Kiểm tra console.');
          signBtn.disabled = false;
        }
      });
      actions.appendChild(signBtn);
      wrapper.appendChild(actions);
    }

    return wrapper;
  });

  receiptsEl.innerHTML = '';
  nodes.forEach(n => receiptsEl.appendChild(n));
}

async function loadPrivateKey(path) {
    // Đọc PEM
    const pem = fs.readFileSync(path, "utf8");

    // Lấy phần Base64
    const base64 = pem
        .replace(/-----BEGIN PRIVATE KEY-----/g, "")
        .replace(/-----END PRIVATE KEY-----/g, "")
        .replace(/\s+/g, "");

    // Chuyển sang DER
    const der = Buffer.from(base64, "base64");

    // Import thành CryptoKey
    return await crypto.subtle.importKey(
        "pkcs8",
        der,
        {
            name: "ML-DSA-65"
        },
        false,
        ["sign"]
    );
}

// --- Crypto helpers (PEM -> WebCrypto sign using RSASSA-PKCS1-v1_5 SHA-256)
function pemToArrayBuffer(pem) {
  // remove header/footer and newlines
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

async function signWithPem(pem, dataStr) {
  const keyBuf = pemToArrayBuffer(pem);
  const enc = new TextEncoder();
  const data = enc.encode(dataStr);

  // Try ML-DSA first (browser/runtime may support it), then fall back to RSA-SHA256
  const algCandidates = [
    { name: 'ML-DSA-65' },
    { name: 'RSASSA-PKCS1-v1_5', hash: { name: 'SHA-256' } }
  ];

  let lastError = null;
  for (const alg of algCandidates) {
    try {
      const key = await window.crypto.subtle.importKey('pkcs8', keyBuf, alg, false, ['sign']);
      const sig = await window.crypto.subtle.sign(alg, key, data);
      return sig;
    } catch (err) {
      lastError = err;
      // continue to next candidate
    }
  }

  // If we reach here, no algorithm worked
  throw new Error('Unable to import/sign with provided key: ' + (lastError?.message || String(lastError)));
}
