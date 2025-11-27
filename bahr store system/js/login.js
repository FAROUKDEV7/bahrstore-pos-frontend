const loginBtn = document.getElementById("loginBtn");
const errorMsg = document.getElementById("errorMsg");

loginBtn.onclick = () => {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

// Data Login
const adminUser = "bahr";
const adminPass = "12345";

if (username === adminUser && password === adminPass) {
    localStorage.setItem("isLoggedIn", "true");
    window.location.href = "index.html";
} else {
    errorMsg.textContent = "❌ اسم المستخدم أو كلمة المرور غير صحيحة";
    }

    };