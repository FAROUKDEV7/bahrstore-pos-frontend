// Element Page
const billForm = document.getElementById("billForm");
const traderName = document.getElementById("traderName");
const products = document.getElementById("products");
const deliveryDate = document.getElementById("deliveryDate");
const receiveDate = document.getElementById("receiveDate");
const totalAmount = document.getElementById("totalAmount");
const paidAmount = document.getElementById("paidAmount");
const remainingDisplay = document.getElementById("remainingDisplay");
const invoiceImage = document.getElementById("invoiceImage");
const billsTable = document.getElementById("billsTable").querySelector("tbody");
const clearAllBtn = document.getElementById("clearAll");
const searchInput = document.getElementById("searchInput");
const popup = document.getElementById("popup");
const popupImg = popup.querySelector("img");


const saveBtn = billForm.querySelector("button[type='submit']");

// toast
const toast = document.createElement("div");
toast.id = "toast";
document.body.appendChild(toast);


let bills = JSON.parse(localStorage.getItem("bills") || "[]");
let editIndex = null;


function getRemaining() {
  if (totalAmount.value !== "") {
    let remaining = Number(totalAmount.value) - Number(paidAmount.value);
    remainingDisplay.textContent = `${remaining}`;

    if (remaining > 0) {
      remainingDisplay.style.backgroundColor = "rgba(3, 161, 3, 1)";
    } else {
      remainingDisplay.style.backgroundColor = "rgb(196, 7, 7)";
    }
  } else {
    remainingDisplay.textContent = "0";
    remainingDisplay.style.backgroundColor = "rgb(196, 7, 7)";
  }
}
totalAmount.addEventListener("input", getRemaining);
paidAmount.addEventListener("input", getRemaining);

// Show Message
function showToast(msg) {
  toast.textContent = msg;
  toast.style.display = "block";
  setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}


function renderBills() {
  billsTable.innerHTML = "";
  let totalRemaining = 0;

  bills.forEach((bill, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${bill.traderName}</td>
      <td>${bill.products}</td>
      <td>${bill.deliveryDate}</td>
      <td>${bill.receiveDate}</td>
      <td>${bill.totalAmount}</td>
      <td>${bill.paidAmount}</td>
      <td>${bill.remaining}</td>
      <td><img src="${bill.invoiceImage}" alt="فاتورة" style="width:50px;cursor:pointer"></td>
      <td><button class="editBtn">تــعديل</button></td>
      <td><button class="deleteBtn" style="background-color:rgb(196, 7, 7);">حــذف</button></td>
    `;
    billsTable.appendChild(row);
    totalRemaining += Number(bill.remaining);
  });


  if (bills.length > 0) {
    const totalRow = document.createElement("tr");
    totalRow.innerHTML = `
      <td colspan="6" style="text-align:center;font-weight:bold">إجمالي المتبقي</td>
      <td colspan="4" style="font-weight:bold;color:#0174a5">${totalRemaining}</td>
    `;
    billsTable.appendChild(totalRow);
  }

  clearAllBtn.style.display = bills.length ? "block" : "none";
  localStorage.setItem("bills", JSON.stringify(bills));
}
renderBills();


billForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const billData = {
    traderName: traderName.value,
    products: products.value,
    deliveryDate: deliveryDate.value,
    receiveDate: receiveDate.value,
    totalAmount: totalAmount.value,
    paidAmount: paidAmount.value,
    remaining: Number(totalAmount.value) - Number(paidAmount.value),
    invoiceImage: invoiceImage.files[0]
      ? URL.createObjectURL(invoiceImage.files[0])
      : "",
  };

  if (editIndex === null) {
    bills.push(billData);
    showToast(" تم حفظ الفاتورة بنجاح ✅");
  } else {
    bills[editIndex] = billData;
    editIndex = null;
    saveBtn.textContent = "حفظ الفاتورة 💾";
    showToast("تم تعديل الفاتورة بنجاح ✏️");
  }

  billForm.reset();
  remainingDisplay.textContent = "0";
  remainingDisplay.style.backgroundColor = "rgb(196, 7, 7)";
  renderBills();
});


billsTable.addEventListener("click", (e) => {
  if (e.target.classList.contains("deleteBtn")) {
    const index = e.target.closest("tr").rowIndex - 1;
    bills.splice(index, 1);
    showToast("تم حذف الفاتورة 🗑️");
    renderBills();
  }


  if (e.target.classList.contains("editBtn")) {
    const index = e.target.closest("tr").rowIndex - 1;
    const bill = bills[index];
    traderName.value = bill.traderName;
    products.value = bill.products;
    deliveryDate.value = bill.deliveryDate;
    receiveDate.value = bill.receiveDate;
    totalAmount.value = bill.totalAmount;
    paidAmount.value = bill.paidAmount;
    scroll({
      top:0,
      behavior:"smooth",
    })
    getRemaining();

    editIndex = index;
    saveBtn.textContent = "تعديل الفاتورة ✏️";
  }


  if (e.target.tagName === "IMG") {
    popupImg.src = e.target.src;
    popup.style.display = "flex";
  }
});


popup.addEventListener("click", () => {
  popup.style.display = "none";
});


clearAllBtn.addEventListener("click", () => {
  if (confirm("هل أنت متأكد من حذف جميع الفواتير؟")) {
    bills = [];
    renderBills();
    showToast("تم حذف جميع الفواتير 🗑️");
  }
});


searchInput.addEventListener("input", () => {
  const term = searchInput.value.toLowerCase();
  const rows = billsTable.querySelectorAll("tr");
  rows.forEach((row, index) => {
    if (index < bills.length) {
      const bill = bills[index];
      row.style.display =
        bill.traderName.toLowerCase().includes(term) ||
        bill.products.toLowerCase().includes(term)
          ? ""
          : "none";
    }
  });
});


document.getElementById("downloadPdfBtn").addEventListener("click", () => {
  let newWindow = window.open("", "_blank");
  let htmlContent = `
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <title>فاتورة - Bahr Store</title>
      <style>
        body { font-family: "Cairo", sans-serif; padding: 20px; text-align: center; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #000; padding: 8px; }
        th { background: #0174a5; color: #fff; }
      </style>
    </head>
    <body>
      <h2>فواتير Bahr Store</h2>
      ${document.getElementById("billsTable").outerHTML}
      <script>window.print();<\/script>
    </body>
    </html>
  `;
  newWindow.document.write(htmlContent);
  newWindow.document.close();
});

// menu navbar
function toggleMenu() {
    const links = document.querySelector('.navbar .links ul');
    links.classList.toggle('active');
  }
  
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

// logout
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.onclick = () => {
    localStorage.removeItem("isLoggedIn");
    window.location.href = "login.html";
  };
}