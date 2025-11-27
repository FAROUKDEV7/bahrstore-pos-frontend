const tableContainer = document.getElementById("tableContainer");
const dropdown = document.getElementById("categorySelect");


    // loginrequired
    if (localStorage.getItem("isLoggedIn") !== "true") {
        window.location.href = "login.html";
    }


    function getProducts() {
      return JSON.parse(localStorage.getItem("product")) || [];
    }


    function displayProducts(category) {
      const allProducts = getProducts();
      const filtered =
        category === "all"
          ? allProducts
          : allProducts.filter((p) => p.category === category);

      if (filtered.length === 0) {
        tableContainer.innerHTML = `<p class="no-products">لا توجد منتجات فى هذا القسم</p>`;
        return;
      }

      let tableHTML = `
        <table>
          <thead>
            <tr>
              <th>اسم المنتج</th>
              <th>القسم</th>
              <th>السعر</th>
              <th>الكمية</th>
            </tr>
          </thead>
          <tbody>
      `;

      filtered.forEach((p) => {
        tableHTML += `
          <tr>
            <td>${p.title || "-"}</td>
            <td>${p.category || "-"}</td>
            <td>${p.total || 0} جنيه</td>
            <td>${p.count || 0}</td>
          </tr>
        `;
      });

      tableHTML += `
          </tbody>
        </table>
      `;

      tableContainer.innerHTML = tableHTML;
    }

    dropdown.addEventListener("change", (e) => {
      displayProducts(e.target.value);
    });

   
    displayProducts("all");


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