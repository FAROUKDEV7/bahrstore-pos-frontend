const products = JSON.parse(localStorage.getItem('product') || '[]');

// Element Page
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const result = document.getElementById('result');
const input = document.getElementById('manualInput');


const invoiceItems = [];


const lastScanTimestamps = {};
const SCAN_DEBOUNCE_MS = 1200;

// loginrequired
if (localStorage.getItem("isLoggedIn") !== "true") {
  window.location.href = "login.html";
}


function extractId(raw) {
  if (!raw) return '';
  raw = String(raw).trim();
  if ((raw.startsWith('{') && raw.endsWith('}')) || raw.includes('"id"')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id) return String(parsed.id).trim();
    } catch (e) { }
  }
  raw = raw.replace(/^[\s"'\(\[\{<]+|[\s"'\)\]\}<>]+$/g, '');
  const idMatch = raw.match(/(?:id[:=\|]\s*)([A-Za-z0-9_\-]+)/i);
  if (idMatch && idMatch[1]) return idMatch[1];
  return raw.split(/\s+/)[0];
}

function findProductById(id) {
  return products.find(p => String(p.id) === String(id) || String(p.qrCode) === String(id));
}

function getUnitTotal(product) {
  const t = parseFloat(product.total);
  if (!isNaN(t)) return t;
  const p = parseFloat(product.price);
  return isNaN(p) ? 0 : p;
}

function showToast(message) {
  let toast = document.getElementById("toast");
  toast.innerText = message;
  toast.style.display = "block";
  setTimeout(() => { toast.style.display = "none"; }, 3000);
}

function addOrIncrementItem(product) {
  const unitTotal = getUnitTotal(product);
  const existing = invoiceItems.find(x => String(x.id) === String(product.id));
  const allProducts = JSON.parse(localStorage.getItem('product') || '[]');
  const targetIndex = allProducts.findIndex(p => String(p.id) === String(product.id));
  const target = allProducts[targetIndex];

  if (!target) {
    showToast(` المنتج "${product.title}" غير موجود في المخزون.❌`);
    return;
  }

  if (Number(target.count) <= 0) {
    showToast(` لا توجد كمية كافية من "${product.title}" في المخزون.⚠️`);
    return;
  }

  if (existing) {
    existing.qty += 1;
    existing.subtotal = +(existing.qty * unitTotal);
  } else {
    invoiceItems.push({ id: product.id, title: product.title, price: unitTotal, qty: 1, subtotal: +unitTotal });
  }

  target.count = Number(target.count) - 1;

  if (target.count <= 0) {
    allProducts.splice(targetIndex, 1);
  } else {
    allProducts[targetIndex] = target;
  }

  localStorage.setItem('product', JSON.stringify(allProducts));
  if (typeof showData === 'function') { try { showData(); } catch (e) { } }

  const inputEl = document.getElementById('manualInput');
  if (inputEl) inputEl.value = '';

  showToast(`تم إضافة "${product.title}" للفاتورة وخصم وحدة من المخزون.🟢 `);
  renderStatus();
}

function removeLastAdded() {
  if (invoiceItems.length === 0) return;
  const last = invoiceItems[invoiceItems.length - 1];
  const allProducts = JSON.parse(localStorage.getItem('product') || '[]');
  const existingProduct = allProducts.find(p => String(p.id) === String(last.id));

  if (existingProduct) {
    existingProduct.count = Number(existingProduct.count) + 1;
  } else {
    allProducts.push({ id: last.id, title: last.title, price: last.price || 0, total: last.price || 0, count: 1 });
  }

  localStorage.setItem('product', JSON.stringify(allProducts));

  if (last.qty > 1) {
    last.qty -= 1;
    last.subtotal = +(last.qty * last.price);
  } else {
    invoiceItems.pop();
  }

  if (typeof showData === 'function') { try { showData(); } catch (e) { } }
  showToast(` تم حذف "${last.title}" من الفاتورة وإرجاع وحدة للمخزون.🟡`);
  renderStatus();
}


function calcTotal() {
  const subtotal = invoiceItems.reduce((s, it) => s + (Number(it.subtotal) || 0), 0);
  const discountValue = Number(document.getElementById('discountInput')?.value || 0);
  const totalAfterDiscount = subtotal - discountValue;
  return totalAfterDiscount < 0 ? 0 : totalAfterDiscount;
}


function renderStatus() {
  if (invoiceItems.length === 0) {
    result.innerText = 'Waiting for scan...';
    return;
  }

  const lines = invoiceItems.map(i => `${i.title} ×${i.qty} = ${i.subtotal}`).join(' | ');
  const discountValue = Number(document.getElementById('discountInput')?.value || 0);
  const totalBefore = invoiceItems.reduce((s, it) => s + (Number(it.subtotal) || 0), 0);
  const totalAfter = calcTotal();

  result.innerHTML = `
    <h3 style="background-color: #0174a5; padding: 5px; border-radius: 40px; margin:20px 0;">
      المنتجات: ${lines}<br>
      الإجمالي قبل الخصم: ${totalBefore} جنيه<br>
      الخصم: ${discountValue} جنيه<br>
      <strong>الإجمالي بعد الخصم: ${totalAfter} جنيه</strong>
    </h3>
  `;
}


const discountEl = document.getElementById('discountInput');
if (discountEl) discountEl.addEventListener('input', renderStatus);


function handleScannedRaw(rawData) {
  const id = extractId(rawData);
  if (!id) { result.innerText = '❌ لم يتم استخراج id صالح من الكود'; return; }
  input.value = id;
  const now = Date.now();
  const lastTs = lastScanTimestamps[id] || 0;
  if (now - lastTs < SCAN_DEBOUNCE_MS) {
    result.innerText = `⏱️ تم قراءة ${id} مؤخراً، تجاهل القراءة المكررة`;
    return;
  }
  lastScanTimestamps[id] = now;
  const product = findProductById(id);
  if (!product) { result.innerText = `❌ المنتج غير موجود: ${id}`; return; }
  addOrIncrementItem(product);
  renderStatus();
}

// turn on camera
navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  .then(stream => {
    video.srcObject = stream;
    video.play();
    requestAnimationFrame(tick);
  })
  .catch(err => { result.innerText = 'Camera not available: ' + err.message; });

function tick() {
  if (video.readyState === video.HAVE_ENOUGH_DATA) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
      if (code && code.data) { handleScannedRaw(code.data); }
    } catch (e) { }
  }
  requestAnimationFrame(tick);
}

// main button
document.getElementById('manualBtn').addEventListener('click', () => {
  const raw = input.value.trim();
  if (!raw) { alert('Enter scanned id'); return; }
  handleScannedRaw(raw);
  input.value = '';
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('manualBtn').click();
  }
});

const finishBtn = document.getElementById('finishBtn');
if (finishBtn) {
  finishBtn.onclick = () => {
    if (invoiceItems.length === 0) { alert('لم يتم مسح أى منتجات'); return; }

    const allSales = JSON.parse(localStorage.getItem("sales") || "[]");
    const customerName = document.getElementById("customerName").value.trim() || "عميل غير محدد";
    const customerPhone = document.getElementById("customerPhone") ? document.getElementById("customerPhone").value.trim() : "بدون رقم";
    const now = new Date();
    const discountValue = Number(document.getElementById('discountInput')?.value || 0);
    const saleRecord = {
      customerName,
      customerPhone,
      items: [...invoiceItems],
      discount: discountValue,
      total: calcTotal(),
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString()
    };
    allSales.push(saleRecord);
    localStorage.setItem("sales", JSON.stringify(allSales));

    openInvoiceWindow(invoiceItems, discountValue);
    invoiceItems.length = 0;
    result.innerHTML = `<h3 style="background-color: #0174a5; padding: 2px; border-radius: 40px; margin:20px 0;">لم يتم مسح أى منتج بعد</h3>`;
    document.getElementById("customerName").value = "";
    if (document.getElementById("customerPhone")) document.getElementById("customerPhone").value = "";
    document.getElementById("discountInput").value = 0;
  };
}

document.getElementById('undoBtn').addEventListener('click', () => { removeLastAdded(); });


function openInvoiceWindow(items, discountValue) {
  const customerName = document.getElementById('customerName').value.trim() || 'عميل غير محدد';
  const customerPhone = document.getElementById('customerPhone')?.value.trim() || 'غير محدد';
  const now = new Date();
  const date = now.toLocaleDateString();
  const time = now.toLocaleTimeString();
  let totalBefore = 0;
  items.forEach(it => totalBefore += Number(it.subtotal) || 0);
  const totalAfter = calcTotal();


  let footerContent = "";
  if (discountValue > 0) {
    footerContent = `
      الإجمالي قبل الخصم: ${totalBefore} جنيه<br>
      الخصم: ${discountValue} جنيه<br>
      الإجمالي بعد الخصم: ${totalAfter} جنيه
    `;
  } else {
    footerContent = `
      الإجمالي: ${totalBefore} جنيه
    `;
  }

  const w = window.open('', '_blank', 'width=600,height=800');
  let rows = '';
  items.forEach(it => {
    rows += `<tr>
      <td>${it.title}</td>
      <td>${it.price}</td>
      <td>${it.qty}</td>
      <td>${it.subtotal}</td>
    </tr>`;
  });

  w.document.write(`
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="utf-8">
      <title>فاتورة بيع - Bahr Store</title>
      <style>
        body { background: #fff; font-family: 'Cairo', sans-serif; padding: 30px; color: #000; line-height: 1.6; }
        .header { text-align: center; margin-bottom: 20px; }
        .header img { width: 90px; height: 90px; object-fit: contain; }
        .store-name { font-size: 22px; color: #0174a5; margin-top: 5px; font-weight: bold; }
        h2 { text-align: center; background: #0174a5; color: white; padding: 8px; border-radius: 8px; margin-top: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
        th { background: #0174a5; color: #fff; }
        .footer { margin-top: 25px; text-align: center; font-weight: bold; font-size: 18px; }
        button { margin-top: 25px; padding: 10px 20px; background: #0174a5; color: #fff; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; }
        button:hover { background: #025f88; }
      </style>
    </head>
    <body>
      <div class="header">
        <img src="images/logo.png" alt="Logo">
        <div class="store-name">Bahr Store</div>
      </div>
      <h2>فاتورة بيع</h2>
      <div style="text-align:center;">
        <strong>اسم العميل:</strong> ${customerName}<br>
        <strong>رقم العميل:</strong> ${customerPhone}<br>
        <strong>التاريخ:</strong> ${date} — <strong>الوقت:</strong> ${time}
      </div>
      <table>
        <thead>
          <tr>
            <th>المنتج</th>
            <th>سعر الوحدة</th>
            <th>الكمية</th>
            <th>الإجمالي</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="footer">
        ${footerContent}
      </div>
      <div style="text-align:center;">
        <button onclick="window.print()">🧾 طباعة الفاتورة</button>
      </div>
    </body>
    </html>
  `);
  w.document.close();
}


// menu navbar
function toggleMenu() {
    const links = document.querySelector('.navbar .links ul');
    links.classList.toggle('active');
  }
  
renderStatus();

// logout
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.onclick = () => {
    localStorage.removeItem("isLoggedIn");
    window.location.href = "login.html";
  };
}
