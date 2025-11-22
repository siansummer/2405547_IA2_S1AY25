/* ============================================================
   GlowRoute - Master JavaScript File
   Features:
   - Product Listing
   - Real-time Cart management
   - Checkout summary with Items/Subtotal/Discount/Tax(15%)/Total
   - User Registration/Login with welcome message
   - Logout button appears only when logged in
   ============================================================ */

/* ---------------------------- Product Data ---------------------------- */
const products = [
  { id: 1, title: "Travel Backpack", price: 65.00, img: "../Assets/backpack.png", desc: "Durable and lightweight backpack for trips." },
  { id: 2, title: "Passport Holder", price: 15.00, img: "../Assets/passportholder.png", desc: "Secure holder to protect your passport." },
  { id: 3, title: "Luggage Tags", price: 10.00, img: "../Assets/luggagetag.png", desc: "Style your luggage with ease." },
  { id: 4, title: "Organizer Pouch", price: 20.00, img: "../Assets/techorganizer.jpg", desc: "Perfect for storing small essentials." },
  { id: 5, title: "Travel Pillow", price: 25.00, img: "../Assets/travelpillow.jpeg", desc: "Super soft for long flights." },
  { id: 6, title: "Luggage Set", price: 180.00, img: "../Assets/luggage.png", desc: "Premium set of 3 suitcases." }
];

/* ---------------------------- Config ---------------------------- */
const USERS_KEY = "glowroute_users";
const LOGGED_IN_KEY = "glowroute_logged_in";
const TAX_RATE = 0.15;
const DISCOUNT_THRESHOLD = 100;
const DISCOUNT_RATE = 0.05;

/* ---------------------------- Shortcuts ---------------------------- */
const $ = (sel) => document.querySelector(sel);
const $all = (sel) => Array.from(document.querySelectorAll(sel));

/* ============================================================
   USER FUNCTIONS
   ============================================================ */
function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getLoggedInUser() {
  return JSON.parse(localStorage.getItem(LOGGED_IN_KEY) || "null");
}

function setLoggedInUser(user) {
  localStorage.setItem(LOGGED_IN_KEY, JSON.stringify(user));
}

/* Registration */
function handleRegistration() {
  const form = $("#register-form");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const fullname = $("#fullname").value.trim();
    const dob = $("#dob").value.trim();
    const email = $("#email").value.trim();
    const username = $("#reg-username").value.trim();
    const password = $("#reg-password").value.trim();
    const feedback = $("#register-feedback");

    if (!fullname || !dob || !email || !username || !password) {
      feedback.textContent = "Please fill all fields.";
      return;
    }

    const users = getUsers();
    if (users.some(u => u.username === username)) {
      feedback.textContent = "Username already exists.";
      return;
    }

    users.push({ fullname, dob, email, username, password });
    saveUsers(users);
    setLoggedInUser({ username, fullname });
    feedback.textContent = `Welcome, ${fullname}! Redirecting...`;

    setTimeout(() => { window.location.href = "index.html"; }, 1000);
  });
}

/* Login */
function handleLogin() {
  const form = $("#login-form");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const username = $("#login-username").value.trim();
    const password = $("#login-password").value.trim();
    const feedback = $("#login-feedback");

    if (!username || !password) {
      feedback.textContent = "Please enter username and password.";
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) {
      feedback.textContent = "Invalid username or password.";
      return;
    }

    setLoggedInUser({ username: user.username, fullname: user.fullname });
    feedback.textContent = `Welcome back, ${user.fullname}! Redirecting...`;
    setTimeout(() => { window.location.href = "index.html"; }, 1000);
  });
}

/* Logout */
function addLogoutButton() {
  const user = getLoggedInUser();
  if (!user) return;

  const nav = $(".nav-links");
  if (!nav) return;

  // Remove existing logout if already exists
  const existing = $("#logout-btn");
  if (existing) existing.remove();

  // Insert logout button
  const li = document.createElement("li");
  li.id = "logout-li";
  li.innerHTML = `<button id="logout-btn">Logout</button>`;
  nav.appendChild(li);

  document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem(LOGGED_IN_KEY);
    window.location.reload();
  });

  // Update nav with welcome message
  const welcomeMsg = document.createElement("li");
  welcomeMsg.id = "welcome-msg";
  welcomeMsg.textContent = `Welcome, ${user.fullname}`;
  nav.insertBefore(welcomeMsg, nav.firstChild);
}

/* ============================================================
   CART FUNCTIONS
   ============================================================ */
function getCart() {
  const user = getLoggedInUser();
  if (!user) return [];
  return JSON.parse(localStorage.getItem(`cart_${user.username}`) || "[]");
}

function saveCart(cart) {
  const user = getLoggedInUser();
  if (!user) return;
  localStorage.setItem(`cart_${user.username}`, JSON.stringify(cart));
  updateCartCount();
}

function addToCart(productId, qty = 1) {
  const cart = getCart();
  const product = products.find(p => p.id === Number(productId));
  if (!product) return alert("Product not found.");

  const existing = cart.find(i => i.id === product.id);
  if (existing) existing.qty += Number(qty);
  else cart.push({ ...product, qty: Number(qty) });

  saveCart(cart);
  renderCart();
  alert(`${product.title} added to cart.`);
}

function removeFromCart(productId) {
  const cart = getCart();
  const item = cart.find(i => i.id === Number(productId));
  if (!item) return;

  const updatedCart = cart.filter(i => i.id !== Number(productId));
  saveCart(updatedCart);
  renderCart();
  alert(`${item.title} removed from cart.`);
}

function changeQty(productId, qty) {
  const cart = getCart();
  const item = cart.find(i => i.id === Number(productId));
  if (!item) return;

  item.qty = Number(qty);
  if (item.qty <= 0) return removeFromCart(productId);

  saveCart(cart);
  renderCart();
}

function clearCart() {
  const user = getLoggedInUser();
  if (!user) return;

  localStorage.setItem(`cart_${user.username}`, "[]");
  renderCart();
  alert("Cart cleared.");
}

/* ============================================================
   CHECKOUT FUNCTIONS
   ============================================================ */
function confirmOrder() {
  const cart = getCart();
  if (cart.length === 0) return alert("Cart is empty, cannot place order.");

  // Shipping info
  const shipName = $("#ship-name").value.trim();
  const shipAddress = $("#ship-address").value.trim();
  const shipEmail = $("#ship-email").value.trim();
  if (!shipName || !shipAddress || !shipEmail) return alert("Please fill all shipping fields.");

  // Payment info
  const cardName = $("#card-name").value.trim();
  const cardNumber = $("#card-number").value.trim();
  const cardExp = $("#card-exp").value.trim();
  const cardCVV = $("#card-cvv").value.trim();
  if (!cardName || !cardNumber || !cardExp || !cardCVV) return alert("Please fill all payment fields.");

  if (!/^\d{16}$/.test(cardNumber)) return alert("Card number must be exactly 16 digits.");
  if (!/^\d{3}$/.test(cardCVV)) return alert("CVV must be exactly 3 digits.");

  alert("Your order has been placed successfully!");
  clearCart();
  window.location.href = "index.html";
}

/* ============================================================
   CALCULATE TOTALS
   ============================================================ */
function calculateTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const discount = subtotal >= DISCOUNT_THRESHOLD ? subtotal * DISCOUNT_RATE : 0;
  const tax = (subtotal - discount) * TAX_RATE;
  const total = subtotal - discount + tax;
  return {
    items: cart.reduce((sum, i) => sum + i.qty, 0),
    subtotal,
    discount,
    tax,
    total
  };
}

/* ============================================================
   RENDER FUNCTIONS
   ============================================================ */
function renderProducts() {
  const grid = $("#products-grid");
  if (!grid) return;

  grid.innerHTML = "";
  products.forEach(p => {
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <img src="${p.img}" alt="${p.title}">
      <h3>${p.title}</h3>
      <p>${p.desc}</p>
      <p class="price">$${p.price.toFixed(2)}</p>
      <input type="number" id="qty-${p.id}" value="1" min="1" style="width:50px;">
      <button onclick="addToCart(${p.id}, Number(document.getElementById('qty-${p.id}').value))">Add to Cart</button>
    `;
    grid.appendChild(card);
  });
}

function renderCart() {
  const container = $("#cart-items");
  const summary = $("#cart-summary");
  if (!container || !summary) return;

  const cart = getCart();
  container.innerHTML = "";
  summary.innerHTML = "";

  if (cart.length === 0) {
    container.innerHTML = "<p>Your cart is empty.</p>";
    summary.innerHTML = `
      <h3>Order Summary</h3>
      <p>Items: 0</p>
      <p>Subtotal: $0.00</p>
      <p>Discount: $0.00</p>
      <p>Tax (15%): $0.00</p>
      <p><strong>Total: $0.00</strong></p>
    `;
    return;
  }

  cart.forEach(item => {
    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <img src="${item.img}" alt="${item.title}">
      <div class="cart-item-details">
        <h4>${item.title}</h4>
        <p>Price: $${item.price.toFixed(2)}</p>
        <div>
          Qty: <button onclick="changeQty(${item.id}, ${item.qty - 1})">-</button>
          <input type="number" value="${item.qty}" min="1" onchange="changeQty(${item.id}, this.value)" style="width:50px;">
          <button onclick="changeQty(${item.id}, ${item.qty + 1})">+</button>
        </div>
        <button onclick="removeFromCart(${item.id})">Remove</button>
      </div>
    `;
    container.appendChild(div);
  });

  const t = calculateTotals();
  summary.innerHTML = `
    <h3>Order Summary</h3>
    <p>Items: ${t.items}</p>
    <p>Subtotal: $${t.subtotal.toFixed(2)}</p>
    <p>Discount: $${t.discount.toFixed(2)}</p>
    <p>Tax (15%): $${t.tax.toFixed(2)}</p>
    <p><strong>Total: $${t.total.toFixed(2)}</strong></p>
  `;
}

function renderCheckoutSummary() {
  const summary = $("#checkout-summary");
  if (!summary) return;

  const t = calculateTotals();
  summary.innerHTML = `
    <h3>Order Summary</h3>
    <p>Items: ${t.items}</p>
    <p>Subtotal: $${t.subtotal.toFixed(2)}</p>
    <p>Discount: $${t.discount.toFixed(2)}</p>
    <p>Tax (15%): $${t.tax.toFixed(2)}</p>
    <p><strong>Total: $${t.total.toFixed(2)}</strong></p>
  `;

  const amtInput = $("#amount-paid");
  if (amtInput) amtInput.value = t.total.toFixed(2);
}

/* ============================================================
   CART COUNT
   ============================================================ */
function updateCartCount() {
  $all("#cart-count").forEach(el => {
    el.textContent = getCart().reduce((sum, i) => sum + i.qty, 0);
  });
}

/* ============================================================
   PAGE PROTECTION
   ============================================================ */
function protectPage() {
  const user = getLoggedInUser();
  const page = window.location.pathname.split("/").pop();
  if (["cart.html", "checkout.html"].includes(page) && !user) {
    alert("Please log in first.");
    window.location.href = "login.html";
  }
}

/* ============================================================
   INITIALIZE
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  handleRegistration();
  handleLogin();
  renderProducts();
  renderCart();
  renderCheckoutSummary();
  updateCartCount();
  protectPage();
  addLogoutButton();

  // Cart Page Clear All
  const cartClearBtn = $("#clear-cart");
  if (cartClearBtn) cartClearBtn.addEventListener("click", clearCart);

  // Checkout Close button
  const closeBtn = $("#close-btn");
  if (closeBtn) closeBtn.addEventListener("click", () => window.location.href = "cart.html");

  // Checkout Clear All button
  const checkoutClearBtn = $("#checkout-clear-btn");
  if (checkoutClearBtn) checkoutClearBtn.addEventListener("click", () => {
    const form = $("#checkout-form");
    if (form) form.reset();
    alert("Checkout information cleared.");
  });

  // Checkout Confirm button
  const checkoutConfirmBtn = $("#checkout-confirm-btn");
  if (checkoutConfirmBtn) checkoutConfirmBtn.addEventListener("click", confirmOrder);
});
