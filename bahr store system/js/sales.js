document.addEventListener('DOMContentLoaded', () => {

  if (localStorage.getItem("isLoggedIn") !== "true") {
    window.location.href = "login.html";
    return;
  }

  // Elements
  const tbody = document.querySelector('#salesTable tbody');
  const totalSalesBox = document.getElementById('totalSales');
  const searchInput = document.getElementById('searchInput');
  const clearSalesBtn = document.getElementById('clearSalesBtn');

  const editModal = document.getElementById('editModal');
  const editCustomerName = document.getElementById('editCustomerName');
  const editCustomerPhone = document.getElementById('editCustomerPhone');
  const editItemsContainer = document.getElementById('editItemsContainer');
  const addProductSelect = document.getElementById('addProductSelect');
  const addProductQty = document.getElementById('addProductQty');
  const addProductBtn = document.getElementById('addProductBtn');
  const totalPreview = document.getElementById('totalPreview');
  const saveEditBtn = document.getElementById('saveEditBtn');
  const closeEditBtn = document.getElementById('closeEditBtn');
  const printEditBtn = document.getElementById('printEditBtn');
  const printArea = document.getElementById('printArea');

  let currentIndex = null;  

  const readProducts = () => JSON.parse(localStorage.getItem('product') || '[]');
  const writeProducts = (list) => localStorage.setItem('product', JSON.stringify(list));

  const readSales = () => JSON.parse(localStorage.getItem('sales') || '[]');
  const writeSales = (list) => localStorage.setItem('sales', JSON.stringify(list));

  // load and show sales
  function loadSales(filter = '') {
    const sales = readSales();
    tbody.innerHTML = '';
    let grand = 0;

    sales.forEach((sale, i) => {
  const matchText = `${sale.customerName || ''} ${sale.customerPhone || ''} ${sale.items.map(x => x.title).join(' ')}`.toLowerCase();
  if (filter && !matchText.includes(filter.toLowerCase())) return;

  grand += Number(sale.total) || 0;
  const productsHtml = sale.items.map(it => `${it.title} ×${it.qty} = ${it.subtotal}`).join('<br>');
  const discount = Number(sale.discount || 0);     

  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td>${sale.customerName || ''}</td>
    <td>${sale.customerPhone || ''}</td>
    <td>${sale.date || ''}</td>
    <td>${sale.time || ''}</td>
    <td class="product-list">${productsHtml}</td>
    <td>${discount > 0 ? discount + ' جنيه' : '—'}</td> 
    <td>${sale.total || 0} جنيه</td>
    <td>
      <button class="editBtn btn" data-i="${i}">تعديل</button>
      <button class="printBtn btn btn-print" data-i="${i}">طباعة</button>
      <button class="deleteBtn btn btn-del" data-i="${i}">حذف</button>
    </td>
  `;
  tbody.appendChild(tr);
});


    totalSalesBox.textContent = `إجمالي المبيعات: ${grand} جنيه`;
  }

  // ---  Open Modal For Editing  ---
  tbody.addEventListener('click', (e) => {
    const el = e.target;
    if (el.classList.contains('editBtn')) {
      openEditModal(Number(el.dataset.i));
    } else if (el.classList.contains('deleteBtn')) {
      deleteInvoice(Number(el.dataset.i));
    } else if (el.classList.contains('printBtn')) {
      printInvoice(Number(el.dataset.i));
    }
  });

  function openEditModal(index) {
    const sales = readSales();
    const products = readProducts();
    const sale = sales[index];
    if (!sale) return;

    currentIndex = index;
    editCustomerName.value = sale.customerName || '';
    editCustomerPhone.value = sale.customerPhone || '';

    
    editItemsContainer.innerHTML = '';
    sale.items.forEach((it, idx) => {
      // determine unit price (prefer item.price then calc)
      const unitPrice = (typeof it.price !== 'undefined' && it.price !== null && it.price !== '') ? Number(it.price) : (Number(it.subtotal) / Number(it.qty || 1));
      // available stock for this product is current product.count + current qty in this invoice
      const productObj = it.id ? products.find(p => String(p.id) === String(it.id)) : products.find(p => p.title === it.title);
      const available = (productObj ? Number(productObj.count) : 0) + Number(it.qty);

      const row = document.createElement('div');
      row.className = 'edit-row';
      row.dataset.idx = idx;
      row.innerHTML = `
        <div class="product-title" style="flex:1; color:#555; font-weight:bold;">${it.title || 'منتج غير معروف'}</div>
        <input type="number" class="edit-price" value="${unitPrice}" min="0" step="0.01" data-idx="${idx}" />
        <input type="number" class="edit-qty" value="${it.qty}" min="1" data-idx="${idx}" />
        <button class="btn btn-del btn-del-item" data-idx="${idx}" style="width: 20%;padding: 5px 20px ; margin:5px">حذف </button>
                <div style="width:500px; text-align:center; color: #555" class="edit-sub" data-idx="${idx}">الإجمالي: ${it.subtotal}</div>
        <div style="display:block; width:100%; font-size:12px; color:#666;padding:0 20px 0 0" class="available" data-idx="${idx}">متاح: ${available}</div>

      `;
      editItemsContainer.appendChild(row);
    });


    refreshAddProductSelect();


    updateModalTotalPreview();


    bindModalEvents();

    editModal.style.display = 'block';
  }


  function escapeHtml(text) {
    return String(text || '').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  function refreshAddProductSelect() {
    const products = readProducts();
    addProductSelect.innerHTML = '<option value="">اختر منتجاً...</option>';
    products.filter(p => Number(p.count) > 0).forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.title} (متاح: ${p.count}) — السعر: ${p.price || p.total || 0}`;
      addProductSelect.appendChild(opt);
    });
  }


  function bindModalEvents() {

    editItemsContainer.querySelectorAll('.edit-qty').forEach(input => {
      input.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        const newQty = Number(e.target.value) || 0;
        if (newQty < 1) { e.target.value = 1; return; }

        const sales = readSales();
        const products = readProducts();
        const sale = sales[currentIndex];
        const item = sale.items[idx];

        // find product in inventory by id or title
        const prod = item.id ? products.find(p => String(p.id) === String(item.id)) : products.find(p => p.title === item.title);

        // available = prod.count + currentQty (since currentQty is reserved)
        const currentQty = Number(item.qty);
        const available = (prod ? Number(prod.count) : 0) + currentQty;

        if (newQty > available) {
          alert(`لا يوجد كمية كافية في المخزون. المتاح حالياً: ${available}`);
          // reset to max available
          e.target.value = currentQty;
          return;
        }

        // adjust inventory: diff = newQty - oldQty (positive => reduce inventory, negative => return)
        const diff = newQty - currentQty;
        if (prod) {
          prod.count = Number(prod.count) - diff;
          if (prod.count <= 0) {
            // if zero or less, remove product from inventory
            if (prod.count <= 0) {
              // set to 0 then remove later in cleanup
              prod.count = 0;
            }
          }
        }

        // update item qty & subtotal using unit price
        const priceEl = editItemsContainer.querySelector(`.edit-price[data-idx="${idx}"]`);
        const unitPrice = Number(priceEl.value) || 0;
        item.qty = newQty;
        item.price = unitPrice;
        item.subtotal = unitPrice * newQty;

        // save immediate to storage (so other operations see it)
        writeProducts(products);
        writeSales(sales);

        // update DOM
        const subEl = editItemsContainer.querySelector(`.edit-sub[data-idx="${idx}"]`);
        if (subEl) subEl.textContent = `الإجمالي: ${item.subtotal}`;

        // update available display
        const avEl = editItemsContainer.querySelector(`.available[data-idx="${idx}"]`);
        if (avEl) {
          const newAvailable = (prod ? Number(prod.count) : 0) + item.qty;
          avEl.textContent = `متاح: ${newAvailable}`;
        }

        updateModalTotalPreview();
        cleanupZeroProducts();
        refreshAddProductSelect();
        loadSales(searchInput.value || '');
      };
    });


    editItemsContainer.querySelectorAll('.edit-price').forEach(input => {
      input.oninput = (e) => {
        const idx = Number(e.target.dataset.idx);
        const unitPrice = Number(e.target.value) || 0;
        const sales = readSales();
        const sale = sales[currentIndex];
        const item = sale.items[idx];
        const oldQty = Number(item.qty) || 0;
        item.price = unitPrice;
        item.subtotal = unitPrice * oldQty;
        writeSales(sales);

        // update DOM subtotal & total
        const subEl = editItemsContainer.querySelector(`.edit-sub[data-idx="${idx}"]`);
        if (subEl) subEl.textContent = `الإجمالي: ${item.subtotal}`;
        updateModalTotalPreview();
        loadSales(searchInput.value || '');
      };
    });

    //  Dlete element 
    editItemsContainer.querySelectorAll('.btn-del-item').forEach(btn => {
      btn.onclick = (e) => {
        const idx = Number(btn.dataset.idx);
        const sales = readSales();
        const products = readProducts();
        const sale = sales[currentIndex];
        const removed = sale.items.splice(idx, 1)[0];
        if (removed) {
    
          const prod = removed.id ? products.find(p => String(p.id) === String(removed.id)) : products.find(p => p.title === removed.title);
          if (prod) {
            prod.count = Number(prod.count) + Number(removed.qty);
          } else {
            
            products.push({
              id: removed.id || ('re_' + Date.now()),
              title: removed.title,
              price: removed.price || (removed.subtotal / (removed.qty || 1)),
              taxes: 0,
              ads: 0,
              discount: 0,
              total: removed.price || (removed.subtotal / (removed.qty || 1)),
              count: Number(removed.qty),
              category: ''
            });
          }
        }

        writeProducts(products);
        writeSales(sales);

        if (!sale.items || sale.items.length === 0) {
          sales.splice(currentIndex, 1);
          writeSales(sales);
          editModal.style.display = 'none';
          currentIndex = null;
          cleanupZeroProducts();
          loadSales();
          alert('تم حذف المنتج. الفاتورة أصبحت فارغة فتم حذفها من السجل.');
          return;
        }

        openEditModal(currentIndex);
        cleanupZeroProducts();
        refreshAddProductSelect();
        loadSales(searchInput.value || '');
      };
    });
  }

  addProductBtn.onclick = () => {
    const pid = addProductSelect.value;
    const qty = Number(addProductQty.value) || 1;
    if (!pid) return alert('اختار منتج من القائمة');
    const products = readProducts();
    const prod = products.find(p => String(p.id) === String(pid));
    if (!prod || Number(prod.count) <= 0) return alert('المنتج غير متاح بالمخزون');
    if (qty <= 0) return alert('الكمية يجب أن تكون 1 على الأقل');
    if (qty > prod.count) return alert(`الكمية المطلوبة أكبر من المتاح (${prod.count})`);

    const sales = readSales();
    const sale = sales[currentIndex];


    prod.count = Number(prod.count) - qty;
    if (prod.count <= 0) prod.count = 0;


    const exist = sale.items.find(it => (it.id && String(it.id) === String(prod.id)) || it.title === prod.title);
    const unitPrice = Number(prod.price || prod.total || 0);
    if (exist) {
      exist.qty = Number(exist.qty) + qty;
      exist.price = unitPrice;
      exist.subtotal = exist.price * exist.qty;
    } else {
      sale.items.push({ id: prod.id, title: prod.title, price: unitPrice, qty: qty, subtotal: unitPrice * qty });
    }

    writeProducts(products);
    writeSales(sales);


    openEditModal(currentIndex);
    cleanupZeroProducts();
    refreshAddProductSelect();
    loadSales(searchInput.value || '');
  };


  function updateModalTotalPreview() {
    const sales = readSales();
    if (currentIndex === null) { totalPreview.textContent = 'إجمالي الفاتورة: 0'; return; }
    const sale = sales[currentIndex];
    sale.total = sale.items.reduce((s, it) => s + (Number(it.subtotal) || 0), 0);
    totalPreview.textContent = `إجمالي الفاتورة: ${sale.total}`;
    writeSales(sales);
    loadSales(searchInput.value || '');
  }


  saveEditBtn.onclick = () => {
    if (currentIndex === null) return alert('لا يوجد فاتورة مفتوحة للتعديل');
    const sales = readSales();
    const products = readProducts();
    const sale = sales[currentIndex];


    sale.customerName = (editCustomerName.value || '').trim();
    sale.customerPhone = (editCustomerPhone.value || '').trim();

    sale.items = sale.items.filter(it => Number(it.qty) > 0);

    sale.total = sale.items.reduce((s, it) => s + (Number(it.subtotal) || 0), 0);


    if (!sale.items || sale.items.length === 0) {
      sales.splice(currentIndex, 1);
      writeSales(sales);
      writeProducts(products);
      editModal.style.display = 'none';
      currentIndex = null;
      loadSales();
      alert('تم الحفظ. الفاتورة كانت فارغة فتم حذفها.');
      return;
    }


    writeSales(sales);

    const cleaned = products.filter(p => Number(p.count) > 0);
    writeProducts(cleaned);

    editModal.style.display = 'none';
    currentIndex = null;
    loadSales();
    alert(' تم حفظ التعديلات وتحديث المخزون ✅');
  };

  // Close Btn
  closeEditBtn.onclick = () => {

    editModal.style.display = 'none';
    currentIndex = null;
    loadSales(searchInput.value || '');
  };


  function deleteInvoice(index) {
    if (!confirm('هل أنت متأكد من حذف هذه الفاتورة؟')) return;
    const sales = readSales();
    const products = readProducts();
    const sale = sales[index];
    if (!sale) return;

    sale.items.forEach(it => {
      const prod = it.id ? products.find(p => String(p.id) === String(it.id)) : products.find(p => p.title === it.title);
      if (prod) {
        prod.count = Number(prod.count) + Number(it.qty);
      } else {
        products.push({
          id: it.id || ('re_' + Date.now()),
          title: it.title,
          price: it.price || (it.subtotal / (it.qty || 1)),
          taxes: 0, ads: 0, discount: 0,
          total: it.price || (it.subtotal / (it.qty || 1)),
          count: Number(it.qty),
          category: ''
        });
      }
    });


    sales.splice(index, 1);
    writeProducts(products);
    writeSales(sales);
    cleanupZeroProducts();
    loadSales();
    alert('تم حذف الفاتورة واسترجاع المنتجات للمخزون');
  }


  function printInvoice(index) {
  const sales = readSales();
  const sale = sales[index];
  if (!sale) return alert('الفاتورة غير موجودة');


  const discount = Number(sale.discount || 0);
  const totalBefore = sale.items.reduce((sum, i) => sum + Number(i.subtotal || 0), 0);
  const totalAfter = totalBefore - discount;

  const itemsHtml = sale.items.map(i => `
    <tr>
      <td>${i.title}</td>
      <td style="text-align:center;">${i.price}</td>
      <td style="text-align:center;">${i.qty}</td>
      <td style="text-align:center;">${i.subtotal}</td>
    </tr>
  `).join('');


  const discountHtml = discount > 0 ? `
    <p>الإجمالي قبل الخصم: ${totalBefore} جنيه</p>
    <p>الخصم: ${discount} جنيه</p>
  ` : '';

  const doc = `
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="utf-8">
      <title>فاتورة بيع - Bahr Store</title>
      <style>
        body { font-family: 'Cairo', sans-serif; padding: 25px; color: #000; }
        h2 { color: #0174a5; text-align: center; margin-bottom: 10px; }
        .header { text-align: center; margin-bottom: 20px; }
        .header img { width: 90px; height: 90px; object-fit: contain; }
        .store-name { font-size: 22px; color: #0174a5; margin-top: 5px; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
        th { background: #f5f5f5; }
        .total { font-weight: bold; color: #0174a5; text-align: center; margin-top: 15px; }
        .info { margin-bottom: 10px; }
      </style>
    </head>
    <body>
      <h2>فاتورة بيع - Bahr Store</h2>
      <div class="header">
        <img src="images/logo.png" alt="Logo">
        <div class="store-name">Bahr Store</div>
      </div>
      <div class="info">
        <p><strong>العميل:</strong> ${sale.customerName || ''} — <strong>الهاتف:</strong> ${sale.customerPhone || ''}</p>
        <p><strong>التاريخ:</strong> ${sale.date || ''} — <strong>الوقت:</strong> ${sale.time || ''}</p>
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
        <tbody>${itemsHtml}</tbody>
      </table>
      <div class="total">
        ${discountHtml}
        الإجمالي الكلي: ${totalAfter} جنيه
      </div>
    </body>
    </html>
  `;

  const w = window.open('', '_blank', 'width=700,height=800');
  w.document.write(doc);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 400);
}



  function cleanupZeroProducts() {
    const products = readProducts();
    const cleaned = products.filter(p => Number(p.count) > 0);
    if (cleaned.length !== products.length) writeProducts(cleaned);
  }


  searchInput.oninput = (e) => loadSales(e.target.value);


  clearSalesBtn.onclick = () => {
    if (!confirm('هل أنت متأكد من حذف سجل المبيعات بالكامل؟')) return;
    localStorage.removeItem('sales');
    loadSales();
    alert('تم مسح سجل المبيعات');
  };


  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.onclick = () => { localStorage.removeItem('isLoggedIn'); window.location.href = 'login.html'; };

  printEditBtn.onclick = () => {
    if (currentIndex === null) return alert('لا يوجد فاتورة للطباعة');
    printInvoice(currentIndex);
  };


  cleanupZeroProducts();
  loadSales();
});


// scroll btn
let btnScroll = document.getElementById("btnScroll");

onscroll=function(){
    if(scrollY >=400){
        btnScroll.style.display="block";
    }else{
        btnScroll.style.display="none";
    }
}


btnScroll.onclick=function(){
    scroll({
        left:0,
        top:0,
        behavior:"smooth",
    })
}
