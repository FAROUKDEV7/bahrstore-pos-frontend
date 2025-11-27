let title = document.getElementById("title");
let price = document.getElementById("price");
let taxes = document.getElementById("taxes");
let ads = document.getElementById("ads");
let discount = document.getElementById("discount");
let total = document.getElementById("total");
let count = document.getElementById("count");
let category = document.getElementById("category");
let btnCreate = document.getElementById("btnCreate");


let mood = "create";
let temp;


// loginrequired
if (localStorage.getItem("isLoggedIn") !== "true") {
    window.location.href = "login.html";
}


// get total
function getTotal(){
    if(price.value != ""){
        let result = (Number(price.value) + Number(taxes.value) + Number(ads.value)) - Number(discount.value);
        total.innerHTML = result;
        total.style.backgroundColor = "rgba(3, 161, 3, 1)";
    }else{
        total.innerHTML = "0";
        total.style.backgroundColor = "rgb(196, 7, 7)";
    }
    
}


// create product
let dataPro = [];
if(localStorage.getItem("product")){
  dataPro = JSON.parse(localStorage.getItem("product"));
} else {
  dataPro = [];
}


// create product
btnCreate.onclick = function(){
  // common validation
  if(title.value == "" || price.value == "" || category.value == ""){
    alert("يجــب كتــابة اســم المنتــج والسعـــر والتصنـــيف");
    return;
  }

  // helper to create a product object
  function makeProduct(){
    return {
      id: 'prod_' + Date.now() + '_' + Math.floor(Math.random()*1000), // unique id
      title : title.value.toLowerCase(),
      price : price.value,
      taxes : taxes.value,
      ads : ads.value,
      discount : discount.value,
      total : total.innerHTML,
      count : count.value || 1,
      category : category.value.toLowerCase(),
    }
  }

  let newProduct = makeProduct();

  if (mood === "create") {

    let existingProduct = dataPro.find(
        (p) => p.title === newProduct.title && p.category === newProduct.category
    );

    if (existingProduct) {
      
        existingProduct.count = Number(existingProduct.count) + Number(newProduct.count);
    } else {
     
        dataPro.push(newProduct);
    }

    showToast("تــم انـشــاء المنتــج بنجــاح ✅");
} else {
    // update mode
    newProduct.id = dataPro[temp].id;
    dataPro[temp] = newProduct;
    mood = "create";
    btnCreate.innerHTML = "<h3>انشـــاء المنتــــج</h3>";
    count.style.display = "block";
    showToast("تــم تعــديل المنتــج بنجــاح ✅");
}


  // clear and save
  clearData();
  localStorage.setItem("product", JSON.stringify(dataPro));
  showData();
}



// clear inputs
function clearData(){
    title.value = "";
    price.value = "";
    taxes.value = "";
    ads.value = "";
    discount.value = "";
    total.innerHTML = "0";
    count.value = "";
    category.value = "";

    if(total.innerHTML = "0"){
        total.style.backgroundColor = "rgb(196, 7, 7)"
    }
}


// show data
function showData(){
  let table = "";
  for(let i = 0 ; i < dataPro.length ; i++){
    table += `
      <tr>
        <td>${i+1}</td>
        <td>${dataPro[i].title}</td>
        <td>${dataPro[i].count}</td>
        <td>${dataPro[i].price}</td>
        <td>${dataPro[i].taxes}</td>
        <td>${dataPro[i].ads}</td>
        <td>${dataPro[i].discount}</td>
        <td>${dataPro[i].total}</td>
        <td>${dataPro[i].category}</td>
        <td><button onclick="openQR('${dataPro[i].id}')" type="button" id="qrBtn">QR</button></td>
        <td><button onclick="updateData(${i})" type="button" id="update"><h3>تعــديـل</h3></button></td>
        <td><button onclick="deleteProduct(${i})" type="button" id="delete"><h3>حـــذف</h3></button></td>
      </tr>
    `;
  }
  document.getElementById("tbody").innerHTML = table;
  let btnDelete = document.getElementById("btnDelete");
  if(dataPro.length > 0){
    btnDelete.innerHTML = `<button onclick="deleteAll()"><h3>حــذف جميــع المنتجات (${dataPro.length})</h3></button>`;
  }else{
    btnDelete.innerHTML = "";
  }
}

// generate Qr Code
function openQR(prodId) {
  const p = dataPro.find(x => x.id === prodId);

  // افتح نافذة أفقيّة للطباعة
  const w = window.open('', '_blank', 'width=700,height=400');
  w.document.write(`
  <html dir="rtl" lang="ar">
  <head>
    <title>Barcode - ${p.title}</title>
    <style>
      body {
        font-family: 'Cairo', sans-serif;
        margin: 0;
        padding: 25px;
        background: #fff;
        text-align: center;
      }
      .card {
        width: 100%;
        border: 2px solid #000;
        border-radius: 12px;
        padding: 15px 20px;
        box-sizing: border-box;
      }
      img.logo {
        width: 130px;
        margin-bottom: 5px;
      }
      h2 {
        margin: 8px 0 4px;
        font-size: 22px;
        color: #000;
      }
      h3 {
        margin: 6px 0;
        font-size: 18px;
        color: #333;
      }
      #barcode {
        margin: 20px auto;
        width: 100%;
      }
      .priceBox {
        font-size: 20px;
        font-weight: bold;
        background: #0174a5;
        color: white;
        display: inline-block;
        padding: 8px 20px;
        border-radius: 8px;
        margin-top: 8px;
      }
      button {
        background: #0078d7;
        color: white;
        border: none;
        padding: 10px 22px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
        margin-top: 15px;
        transition: 0.50s;
      }
      button:hover {
        background: #025fa3;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <img src="images/logo.png" class="logo" alt="Bahr Store" />
      <h2>BAHR STORE</h2>
      <h3>${p.title}</h3>
      <svg id="barcode"></svg>
      <div class="priceBox">السعر: ${p.total} ج.م</div>
    </div>
    <button id="printBtn">طباعة الباركود</button>

    <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"></script>
    <script>
      JsBarcode("#barcode", "${p.id}", {
        format: "CODE128",
        width: 2,
        height: 80,
        displayValue: true,
        fontSize: 18,
        text: "ID: ${p.id}"
      });
      document.getElementById('printBtn').onclick = () => window.print();
    <\/script>
  </body>
  </html>
  `);
  w.document.close();
}


showData()


// delete one product
function deleteProduct(i) {

  const confirmDelete = confirm("هل أنت متأكد أنك تريد حذف هذا المنتج؟");

  if (confirmDelete) {
    dataPro.splice(i, 1);
    localStorage.product = JSON.stringify(dataPro);
    showData();
    showToast("تــم حــذف المــنتج بنجــاح 🗑️");
  } else {
    showToast("تــم إلغــاء عمليــة الحــذف ❌");
  }
}



// delete all product
function deleteAll(){
    let confirmDelete = confirm(" هــل انــت متــأكد مــن حــذف كــل المنتجــات المــوجــوده فـى الســسيــستــم؟ ");

    if(confirmDelete){
        localStorage.clear();
        dataPro.splice(0);
        showData();
        showToast("تــم حــذف جميــع المنتجــات بنجــاح 🧹");
        scroll({
            top:0,
            behavior:"smooth",
        })
    } else {
        showToast("تــم الغــاء حــذف جمــيــــع  المنتجــات  ❎");
    }
}


// update Data
function updateData(i){
    title.value = dataPro[i].title ;
    count.value = dataPro[i].count ;
    price.value = dataPro[i].price ;
    taxes.value = dataPro[i].taxes ;
    ads.value = dataPro[i].ads ;
    discount.value = dataPro[i].discount ;
    getTotal();
    category.value = dataPro[i].category ;
    btnCreate.innerHTML = "<h3>تــعــديــل المـنتــج</h3>";
    
    mood="update";
    temp = i ;

    scroll({
        top:0,
        behavior:"smooth",
    });

}


// search 
let searchMood = "title";

function getSearchMood(id){
    let search = document.getElementById("search");
    if(id == "searchTitle"){
        searchMood = "title";
        search.placeholder = "أبــحـث عــن طــريـق أســـم المنتــــج";
    }else{
        searchMood = "category";
        search.placeholder = "أبــحـث عــن طــريـق التصــــنيــف";
    };
    
    search.focus();
    search.value = "";
    showData();
}


function searchData(value){
    let table = "";
    for(let i = 0 ; i < dataPro.length ; i++){
        if(searchMood === "title"){
            if(dataPro[i].title.includes(value.toLowerCase())){
                table += `
                    <tr>
                        <td>${i+1}</td>
                        <td>${dataPro[i].title}</td>
                        <td>${dataPro[i].count}</td>
                        <td>${dataPro[i].price}</td>
                        <td>${dataPro[i].taxes}</td>
                        <td>${dataPro[i].ads}</td>
                        <td>${dataPro[i].discount}</td>
                        <td>${dataPro[i].total}</td>
                        <td>${dataPro[i].category}</td>
                        <td><button onclick="openQR('${dataPro[i].id}')" type="button" id="qrBtn">QR</button></td>
                        <td><button onclick="updateData(${i})" type="submit" id="update"><h3>تعــديـل</h3></button></td>
                        <td><button onclick = deleteProduct(${i}) type="submit" id="delete"><h3>حـــذف</h3></button></td>
                    </tr> 
                `
            }
        }else{
            if(dataPro[i].category.includes(value.toLowerCase())){
                table += `
                    <tr>
                        <td>${i+1}</td>
                        <td>${dataPro[i].title}</td>
                        <td>${dataPro[i].count}</td>
                        <td>${dataPro[i].price}</td>
                        <td>${dataPro[i].taxes}</td>
                        <td>${dataPro[i].ads}</td>
                        <td>${dataPro[i].discount}</td>
                        <td>${dataPro[i].total}</td>
                        <td>${dataPro[i].category}</td>
                        <td><button onclick="openQR('${dataPro[i].id}')" type="button" id="qrBtn">QR</button></td>
                        <td><button onclick="updateData(${i})" type="submit" id="update"><h3>تعــديـل</h3></button></td>
                        <td><button onclick = deleteProduct(${i}) type="submit" id="delete"><h3>حـــذف</h3></button></td>
                    </tr> 
                `
            }
        }
    };

    document.getElementById("tbody").innerHTML = table ;
}


// toast message
function showToast(message) {
    let toast = document.getElementById("toast");
    toast.innerText = message;
    toast.style.display = "block";
    setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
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

// menu navbar
function toggleMenu() {
    const links = document.querySelector('.navbar .links ul');
    links.classList.toggle('active');
  }

// logout
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
        logoutBtn.onclick = () => {
            localStorage.removeItem("isLoggedIn");
            window.location.href = "login.html";
        };
    }










