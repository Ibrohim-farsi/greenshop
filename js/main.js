"use strict";

const inPages = window.location.pathname.includes('/pages/') || window.location.pathname.includes('pages\\');
const basePath = inPages ? '' : 'pages/';
const rootPath = inPages ? '../' : '';
let products = [];
function getProductsFromStorage() {
    const data = localStorage.getItem("greenshop-products");
    return data ? JSON.parse(data) : null;
}
function saveProductsToStorage(productsToSave) {
    localStorage.setItem("greenshop-products", JSON.stringify(productsToSave));
}
async function fetchProducts() {
    try {
        let storedProducts = getProductsFromStorage();
        if (!storedProducts) {
            const response = await axios.get('js/products.json');
            storedProducts = response.data;
            saveProductsToStorage(storedProducts);
        }
        products = storedProducts;
    }
    catch (error) {
        console.error("Error fetching products:", error);
        const grid = document.getElementById("productsGrid");
        if (grid) {
            grid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: red;">Error fetching product data.</p>`;
        }
    }
}
function showToast(message) {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
    <span class="toast-icon">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
    </span>
    <span class="toast-message">${message}</span>
  `;
    container.appendChild(toast);
    void toast.offsetWidth;
    toast.classList.add("show");
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
function getCart() {
    const data = localStorage.getItem("greenshop-cart");
    if (data) {
        return JSON.parse(data);
    }
    return [];
}
function saveCart(cart) {
    localStorage.setItem("greenshop-cart", JSON.stringify(cart));
}
function addToCart(productId) {
    const cart = getCart();
    const product = products.find(p => p.id === productId);
    if (!product)
        return;
    const existing = cart.find(item => item.product.id === productId);
    if (existing) {
        existing.quantity += 1;
    }
    else {
        cart.push({ product, quantity: 1 });
    }
    saveCart(cart);
    updateCartCount();
    showToast(`"${product.title}" has been added to the cart!`);
}
function removeFromCart(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.product.id !== productId);
    saveCart(cart);
    updateCartCount();
    renderCart();
}
function updateQuantity(productId, change) {
    const cart = getCart();
    const item = cart.find(i => i.product.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity < 1)
            item.quantity = 1;
        saveCart(cart);
        renderCart();
        updateCartCount();
    }
}
function updateCartCount() {
    const cart = getCart();
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    const badges = document.querySelectorAll("#cartCount");
    badges.forEach(badge => {
        badge.textContent = total.toString();
    });
}
function createProductCard(product) {
    return `
    <div class="product-card" onclick="window.location.href='${basePath}product.html?id=${product.id}'">
      <div class="product-image">
        ${product.discount > 0 ? `<span class="sale-badge">${product.discount}% OFF</span>` : ''}
        <img src="${rootPath}${product.thumbnail}" alt="${product.title}">
        <div class="product-actions">
          <button class="product-action-btn" onclick="event.stopPropagation(); addToCart(${product.id})">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
          </button>
          <button class="product-action-btn" onclick="event.stopPropagation();">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
          </button>
          <button class="product-action-btn" onclick="event.stopPropagation();">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </button>
        </div>
      </div>
      <div class="product-info">
        <h3 class="product-name">${product.title}</h3>
        <p>
          <span class="product-price">$${product.price.toFixed(2)}</span>
          ${product.oldPrice ? `<span class="product-old-price">$${product.oldPrice.toFixed(2)}</span>` : ''}
        </p>
      </div>
    </div>
  `;
}
function applyFilters() {
    const grid = document.getElementById("productsGrid");
    if (!grid)
        return;
    const activeCategory = document.querySelector(".category-item.active")?.getAttribute("data-category") || "all";
    const priceRange = document.getElementById("priceRange");
    const maxPrice = priceRange ? parseInt(priceRange.value) : 1000;
    const activeSize = document.querySelector(".size-item.active")?.getAttribute("data-size") || "all";
    let filteredProducts = products.filter(p => {
        const categoryMatch = activeCategory === "all" || p.category.toLowerCase() === activeCategory.toLowerCase();
        const priceMatch = p.price <= maxPrice;
        const sizeMatch = true;
        return categoryMatch && priceMatch && sizeMatch;
    });
    const activeTab = document.querySelector(".tab-btn.active")?.getAttribute("data-tab") || "all";
    if (activeTab !== "all") {
        filteredProducts = filteredProducts.filter(p => (activeTab === 'sale' && p.discount > 0) || (activeTab === 'new' && p.featured));
    }
    const sortSelect = document.getElementById("sortSelect");
    if (sortSelect) {
        const sortValue = sortSelect.value;
        if (sortValue === "price-asc") {
            filteredProducts.sort((a, b) => a.price - b.price);
        }
        else if (sortValue === "price-desc") {
            filteredProducts.sort((a, b) => b.price - a.price);
        }
        else if (sortValue === "name-asc") {
            filteredProducts.sort((a, b) => a.title.localeCompare(b.title));
        }
    }
    if (filteredProducts.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; padding: 40px 0;">No products found matching your filter.</p>`;
    }
    else {
        grid.innerHTML = filteredProducts.map(p => createProductCard(p)).join("");
    }
}
function renderRelated() {
    const grid = document.getElementById("relatedGrid");
    if (!grid)
        return;
    const shuffled = [...products].sort(() => Math.random() - 0.5).slice(0, 5);
    grid.innerHTML = shuffled.map(p => createProductCard(p)).join("");
}
function renderInterested() {
    const grid = document.getElementById("interestedGrid");
    if (!grid)
        return;
    const shuffled = [...products].sort(() => Math.random() - 0.5).slice(0, 5);
    grid.innerHTML = shuffled.map(p => createProductCard(p)).join("");
}
function renderCart() {
    const list = document.getElementById("cartItemsList");
    if (!list)
        return;
    const cart = getCart();
    if (cart.length === 0) {
        list.innerHTML = `
      <div style="text-align: center; padding: 40px 0; color: var(--gray);">
        <p style="font-size: 40px; margin-bottom: 15px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--gray-light);"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
        </p>
        <p>Your cart is empty</p>
        <a href="${rootPath}index.html" style="color: var(--green); font-weight: 600; margin-top: 10px; display: inline-block;">Return to shop</a>
      </div>
    `;
    }
    else {
        list.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div class="cart-product">
          <img src="${rootPath}${item.product.thumbnail}" alt="${item.product.title}">
          <div class="cart-product-info">
            <h4>${item.product.title}</h4>
            <p>SKU: ${item.product.id}95751877${item.product.id}66</p>
          </div>
        </div>
        <span class="cart-price">$${item.product.price.toFixed(2)}</span>
        <div class="cart-quantity">
          <button class="cart-qty-btn" onclick="updateQuantity(${item.product.id}, -1)">−</button>
          <span class="cart-qty-num">${item.quantity}</span>
          <button class="cart-qty-btn" onclick="updateQuantity(${item.product.id}, 1)">+</button>
        </div>
        <span class="cart-total">$${(item.product.price * item.quantity).toFixed(2)}</span>
        <button class="cart-remove" onclick="removeFromCart(${item.product.id})">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
        </button>
      </div>
    `).join("");
    }
    const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const shipping = 16.00;
    const total = subtotal + shipping;
    const subtotalEl = document.getElementById("subtotal");
    const totalEl = document.getElementById("totalPrice");
    if (subtotalEl)
        subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    if (totalEl)
        totalEl.textContent = `$${total.toFixed(2)}`;
}
function renderCheckoutOrder() {
    const container = document.getElementById("orderItems");
    if (!container)
        return;
    const cart = getCart();
    container.innerHTML = cart.map(item => `
    <div class="order-item">
      <div class="order-item-left">
        <img src="${rootPath}${item.product.thumbnail}" alt="${item.product.title}">
        <div class="order-item-info">
          <h4>${item.product.title}</h4>
          <p>x ${item.quantity}</p>
        </div>
      </div>
      <span class="order-item-price">$${(item.product.price * item.quantity).toFixed(2)}</span>
    </div>
  `).join("");
    const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const total = subtotal + 16.00;
    const subEl = document.getElementById("checkoutSubtotal");
    const totalEl = document.getElementById("checkoutTotal");
    if (subEl)
        subEl.textContent = `$${subtotal.toFixed(2)}`;
    if (totalEl)
        totalEl.textContent = `$${total.toFixed(2)}`;
}
function setupTabs() {
    const tabBtns = document.querySelectorAll(".tab-btn");
    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            tabBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            applyFilters();
        });
    });
    const ptabBtns = document.querySelectorAll(".product-tab-btn");
    ptabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            ptabBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
        });
    });
}
function setupCategories() {
    const items = document.querySelectorAll(".category-item");
    items.forEach(item => {
        item.addEventListener("click", () => {
            items.forEach(i => i.classList.remove("active"));
            item.classList.add("active");
            applyFilters();
        });
    });
    const sizeItems = document.querySelectorAll(".size-item");
    sizeItems.forEach(item => {
        item.addEventListener("click", () => {
            sizeItems.forEach(i => i.classList.remove("active"));
            item.classList.add("active");
            applyFilters();
        });
    });
}
function setupHeroSlider() {
    const dots = document.querySelectorAll(".hero-dot");
    const heroImage = document.getElementById("heroImage");
    if (!heroImage || dots.length === 0)
        return;
    const slides = [
        "images/hero-plant.png",
        "images/plants/plant-4.png",
        "images/plants/plant-9.png"
    ];
    dots.forEach(dot => {
        dot.addEventListener("click", () => {
            dots.forEach(d => d.classList.remove("active"));
            dot.classList.add("active");
            const slideIndex = parseInt(dot.getAttribute("data-slide") || "0");
            heroImage.src = slides[slideIndex];
        });
    });
    let currentSlide = 0;
    setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        dots.forEach(d => d.classList.remove("active"));
        dots[currentSlide].classList.add("active");
        heroImage.src = slides[currentSlide];
    }, 5000);
}
function setupMobileMenu() {
    const toggle = document.getElementById("mobileToggle");
    const nav = document.getElementById("nav");
    if (!toggle || !nav)
        return;
    toggle.addEventListener("click", () => {
        nav.classList.toggle("open");
        toggle.innerHTML = nav.classList.contains("open") ? `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
    });
}
function setupAuth() {
    const loginBtns = document.querySelectorAll("#loginBtn");
    const modal = document.getElementById("loginModal");
    const closeBtn = document.getElementById("modalClose");
    if (loginBtns.length === 0 || !modal)
        return;
    loginBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            modal.classList.add("show");
        });
    });
    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            modal.classList.remove("show");
        });
    }
    modal.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.classList.remove("show");
        }
    });
    const tabBtns = document.querySelectorAll(".modal-tab");
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    tabBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            tabBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            const tab = btn.getAttribute("data-modal-tab");
            if (tab === "login") {
                if (loginForm)
                    loginForm.style.display = "block";
                if (registerForm)
                    registerForm.style.display = "none";
            }
            else {
                if (loginForm)
                    loginForm.style.display = "none";
                if (registerForm)
                    registerForm.style.display = "block";
            }
        });
    });

    const registerFormEl = document.getElementById("registerFormEl");
    if (registerFormEl) {
        registerFormEl.addEventListener("submit", (e) => {
            e.preventDefault();
            const username = document.getElementById("registerUsername").value;
            const email = document.getElementById("registerEmail").value;
            const password = document.getElementById("registerPassword").value;
            const confirmPassword = document.getElementById("registerConfirmPassword").value;
            if (password !== confirmPassword) {
                alert("Passwords do not match!");
                return;
            }
            const users = JSON.parse(localStorage.getItem("greenshop_users") || "[]");
            if (users.some(user => user.email === email)) {
                alert("A user with this email already exists.");
                return;
            }
            const newUser = {
                username,
                email,
                password,
                role: users.length === 0 ? 'admin' : 'user' // The first registered user becomes an admin
            };
            users.push(newUser);
            localStorage.setItem("greenshop_users", JSON.stringify(users));
            showToast(`Welcome, ${username}! You have successfully registered.`);
            registerFormEl.reset();
            document.querySelector('.modal-tab[data-modal-tab="login"]').click();
        });
    }

    const loginFormEl = document.getElementById("loginFormEl");
    if (loginFormEl) {
        loginFormEl.addEventListener("submit", (e) => {
            e.preventDefault();
            const email = document.getElementById("loginEmail").value;
            const password = document.getElementById("loginPassword").value;
            const users = JSON.parse(localStorage.getItem("greenshop_users") || "[]");
            const user = users.find(u => u.email === email && u.password === password);
            if (user) {
                sessionStorage.setItem("greenshop_currentUser", JSON.stringify(user));
                showToast(`Welcome back, ${user.username}!`);
                modal.classList.remove("show");
                updateUserUI();
            }
            else {
                alert("Invalid email or password.");
            }
        });
    }
    updateUserUI();
}
function updateUserUI() {
    const userActionsContainer = document.getElementById("user-actions");
    if (!userActionsContainer)
        return;
    const currentUser = sessionStorage.getItem("greenshop_currentUser");
    if (currentUser) {
        const user = JSON.parse(currentUser);
        userActionsContainer.innerHTML = `
      <div class="user-profile">
        <span>Hi, ${user.username}</span>
        ${user.role === 'admin' ? `<a href="${basePath}admin.html" class="admin-link">Admin Panel</a>` : ''}
        <button id="logoutBtn" class="btn-logout" title="Logout">Logout</button>
      </div>
    `;
        const logoutBtn = document.getElementById("logoutBtn");
        if (logoutBtn) {
            logoutBtn.addEventListener("click", () => {
                sessionStorage.removeItem("greenshop_currentUser");
                updateUserUI();
                showToast("You have been logged out.");
            });
        }
    }
    else {
        userActionsContainer.innerHTML = `
      <button class="btn-login" id="loginBtn">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
          <circle cx="12" cy="7" r="4"></circle>
        </svg>
        <span>Login</span>
      </button>
    `;
        // Re-attach the event listener to the new login button
        const newLoginBtn = userActionsContainer.querySelector("#loginBtn");
        if (newLoginBtn) {
            newLoginBtn.addEventListener("click", () => {
                const modal = document.getElementById("loginModal");
                if (modal) modal.classList.add("show");
            });
        }
    }
}
function setupPriceFilter() {
    const slider = document.getElementById("priceRange");
    const maxDisplay = document.getElementById("priceMax");
    if (!slider || !maxDisplay)
        return;
    slider.addEventListener("input", () => {
        maxDisplay.textContent = `$${slider.value}`;
        applyFilters();
    });
    const filterBtn = document.getElementById("filterBtn");
    if (filterBtn) {
        filterBtn.addEventListener("click", applyFilters);
    }
}
function setupSorting() {
    const sortSelect = document.getElementById("sortSelect");
    if (sortSelect) {
        sortSelect.addEventListener("change", applyFilters);
    }
}
function setupSearch() {
    const searchBtns = document.querySelectorAll("#searchBtn");
    const searchOverlay = document.getElementById("searchOverlay");
    const searchClose = document.getElementById("searchClose");
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");
    if (!searchOverlay || searchBtns.length === 0 || !searchClose || !searchInput || !searchResults) {
        return;
    }
    const openSearch = () => {
        searchOverlay.classList.add("show");
        searchInput.focus();
    };
    const closeSearch = () => {
        searchOverlay.classList.remove("show");
        searchInput.value = "";
        searchResults.innerHTML = "";
    };
    searchBtns.forEach(btn => btn.addEventListener("click", openSearch));
    searchClose.addEventListener("click", closeSearch);
    searchInput.addEventListener("input", () => {
        const query = searchInput.value.toLowerCase().trim();
        if (query.length < 2) {
            searchResults.innerHTML = "";
            return;
        }
        const results = products.filter(p => p.title.toLowerCase().includes(query));
        if (results.length > 0) {
            searchResults.innerHTML = results.map(p => `
        <a href="${basePath}product.html?id=${p.id}" class="search-result-item">
          <img src="${p.thumbnail}" alt="${p.title}">
          <div>
            <h4>${p.title}</h4>
            <p>$${p.price.toFixed(2)}</p>
          </div>
        </a>
      `).join("");
        }
        else {
            searchResults.innerHTML = `<p style="color: var(--gray); text-align: center;">No products found for '${query}'.</p>`;
        }
    });
}
function setupGallery() {
    const thumbsContainer = document.getElementById("galleryThumbs");
    if (!thumbsContainer) return;
    const thumbs = document.querySelectorAll(".gallery-thumb");
    const mainImage = document.getElementById("mainImage");
    if (!mainImage || thumbs.length === 0)
        return;
    thumbs.forEach(thumb => {
        thumb.addEventListener("click", () => {
            thumbs.forEach(t => t.classList.remove("active"));
            thumb.classList.add("active");
            const imgSrc = thumb.getAttribute("data-img") || "";
            mainImage.src = imgSrc;
        });
    });
}
function setupQuantity() {
    const minusBtn = document.getElementById("qtyMinus");
    const plusBtn = document.getElementById("qtyPlus");
    const input = document.getElementById("qtyInput");
    if (!minusBtn || !plusBtn || !input)
        return;
    minusBtn.addEventListener("click", () => {
        let val = parseInt(input.value) || 1;
        if (val > 1)
            val--;
        input.value = val.toString();
    });
    plusBtn.addEventListener("click", () => {
        let val = parseInt(input.value) || 1;
        val++;
        input.value = val.toString();
    });
}
function setupProductPageCart() {
    const addBtn = document.getElementById("addToCartBtn");
    const buyBtn = document.getElementById("buyNowBtn");
    if (addBtn) {
        addBtn.addEventListener("click", () => {
            const params = new URLSearchParams(window.location.search);
            const id = parseInt(params.get("id") || "1");
            const qtyInput = document.getElementById("qtyInput");
            const qty = parseInt(qtyInput?.value || "1");
            const cart = getCart();
            const product = products.find(p => p.id === id);
            if (!product)
                return;
            const existing = cart.find(item => item.product.id === id);
            if (existing) {
                existing.quantity += qty;
            }
            else {
                cart.push({ product, quantity: qty });
            }
            saveCart(cart);
            updateCartCount();
            showToast(`"${product.title}" has been added to the cart!`);
        });
    }
    if (buyBtn) {
        buyBtn.addEventListener("click", () => {
            const params = new URLSearchParams(window.location.search);
            const id = parseInt(params.get("id") || "1");
            const qtyInput = document.getElementById("qtyInput");
            const qty = parseInt(qtyInput?.value || "1");
            const cart = getCart();
            const product = products.find(p => p.id === id);
            if (!product)
                return;
            const existing = cart.find(item => item.product.id === id);
            if (existing) {
                existing.quantity += qty;
            }
            else {
                cart.push({ product, quantity: qty });
            }
            saveCart(cart);
            updateCartCount();
            window.location.href = `${basePath}checkout.html`;
        });
    }
}
function setupPlaceOrder() {
    const btn = document.getElementById("placeOrderBtn");
    if (!btn)
        return;
    btn.addEventListener("click", () => {
        const cart = getCart();
        if (cart.length === 0) {
            alert("Your cart is empty! Please add products first.");
            return;
        }

        const modal = document.getElementById("orderSuccessModal");
        if (modal) {
            const orderNumEl = document.getElementById("successOrderNumber");
            if (orderNumEl) orderNumEl.textContent = Math.floor(Math.random() * 100000000).toString();

            const dateEl = document.getElementById("successOrderDate");
            if (dateEl) {
                const d = new Date();
                const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                dateEl.textContent = `${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
            }

            const listEl = document.getElementById("successOrderList");
            if (listEl) {
                listEl.innerHTML = cart.map(item => `
          <div class="success-item">
            <div class="success-item-left">
              <img src="${rootPath}${item.product.thumbnail}" alt="${item.product.title}">
              <div class="success-item-info">
                <h5>${item.product.title}</h5>
                <p>SKU: 199575187${item.product.id}66</p>
              </div>
            </div>
            <div class="success-item-qty">(x ${item.quantity})</div>
            <div class="success-item-price">$${(item.product.price * item.quantity).toFixed(2)}</div>
          </div>
        `).join("");
            }

            const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
            const total = subtotal + 16.00;

            const totalEl = document.getElementById("successOrderTotal");
            if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

            const finalTotalEl = document.getElementById("successTotalFinal");
            if (finalTotalEl) finalTotalEl.textContent = `$${total.toFixed(2)}`;

            const paymentMethod = document.querySelector('input[name="payment"]:checked');
            const paymentEl = document.getElementById("successPaymentMethod");
            if (paymentEl && paymentMethod) {
                if (paymentMethod.value === "paypal") paymentEl.textContent = "PayPal / Visa / MasterCard";
                else if (paymentMethod.value === "bank") paymentEl.textContent = "Direct bank transfer";
                else paymentEl.textContent = "Cash on delivery";
            }

            modal.classList.add("show");

            const closeBtn = document.getElementById("orderModalClose");
            const trackBtn = document.getElementById("trackOrderBtn");

            const closeHandler = () => {
                modal.classList.remove("show");
                localStorage.removeItem("greenshop-cart");
                updateCartCount();
                window.location.href = "index.html";
            };

            if (closeBtn) closeBtn.onclick = closeHandler;
            if (trackBtn) trackBtn.onclick = closeHandler;
        } else {
            alert("Your order has been placed! Thank you! 🎉🌿");
            localStorage.removeItem("greenshop-cart");
            updateCartCount();
            window.location.href = "index.html";
        }
    });
}
function setupNewsletter() {
    const form = document.getElementById("newsletterForm");
    if (!form)
        return;
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        alert("Thank you! You have been subscribed to our newsletter! 📧🌿");
        form.reset();
    });
}
function setupSizeSelector() {
    const options = document.querySelectorAll(".size-option");
    options.forEach(opt => {
        opt.addEventListener("click", () => {
            options.forEach(o => o.classList.remove("active"));
            opt.classList.add("active");
        });
    });
}
function loadProductFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const id = parseInt(params.get("id") || "0");
    if (id === 0)
        return;
    const product = products.find(p => p.id === id);
    if (!product)
        return;
    const titleEl = document.getElementById("productTitle");
    const priceEl = document.getElementById("productPrice");
    const mainImage = document.getElementById("mainImage");
    const breadcrumb = document.getElementById("breadcrumbName");
    const ratingEl = document.getElementById("productRating");
    const metaEl = document.getElementById("productMeta");
    const descEl = document.getElementById("productDetailDesc");

    if (titleEl)
        titleEl.textContent = product.title;
    if (priceEl)
        priceEl.textContent = `$${product.price.toFixed(2)}`;
    if (mainImage)
        mainImage.src = `${rootPath}${product.thumbnail}`;
    if (breadcrumb)
        breadcrumb.textContent = product.title;
    if (descEl)
        descEl.textContent = product.description;
    if (ratingEl) {
        let starsHTML = '';
        const fullStars = Math.floor(product.rating);
        for (let i = 0; i < fullStars; i++) {
            starsHTML += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`;
        }

        for (let i = fullStars; i < 5; i++) {
            starsHTML += `<svg xmlns="http://www.w3.org/2000/svg" fill="#C1C1C1" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>`;
        }
        ratingEl.innerHTML = `${starsHTML} <span>${product.reviews} Customer Review</span>`;
    }
    if (metaEl) {
        metaEl.innerHTML = `
      <p><strong>SKU:</strong> 1995751877${product.id}</p>
      <p><strong>Categories:</strong> ${product.category}</p>
      <p><strong>Tags:</strong> ${product.tags.join(', ')}</p>`;
    }
    const thumbsContainer = document.getElementById("galleryThumbs");
    if (thumbsContainer && product.images) {
        thumbsContainer.innerHTML = product.images.map((imgSrc, index) => `
      <div class="gallery-thumb ${index === 0 ? 'active' : ''}" data-img="${rootPath}${imgSrc}">
        <img src="${rootPath}${imgSrc}" alt="View ${index + 1}">
      </div>
    `).join('');

        setupGallery();
    }
    document.title = `GreenShop — ${product.title}`;
}

let adminCurrentPage = 1;
const adminItemsPerPage = 10;

function changeAdminPage(page) {
    adminCurrentPage = page;
    renderAdminProducts();
}

function renderAdminPagination() {
    const paginationContainer = document.getElementById("adminPagination");
    if (!paginationContainer) return;

    const totalPages = Math.ceil(products.length / adminItemsPerPage);
    paginationContainer.innerHTML = '';

    if (totalPages <= 1) return;

    for (let i = 1; i <= totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `page-btn ${i === adminCurrentPage ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.onclick = () => changeAdminPage(i);
        paginationContainer.appendChild(pageBtn);
    }
}

function renderAdminProducts() {
    const tableBody = document.querySelector("#productsTable tbody");
    if (!tableBody) return;

    const startIndex = (adminCurrentPage - 1) * adminItemsPerPage;
    const endIndex = startIndex + adminItemsPerPage;
    const paginatedProducts = products.slice(startIndex, endIndex);

    tableBody.innerHTML = paginatedProducts.map(p => `
        <tr>
            <td>${p.id}</td>
            <td>${p.title}</td>
            <td>$${p.price.toFixed(2)}</td>
            <td>
                <button class="action-btn" onclick="populateProductForm(${p.id})">Edit</button> <button class="action-btn delete" onclick="deleteProduct(${p.id})">Delete</button>
            </td>
        </tr>
    `).join('');
    renderAdminPagination();
}
function clearProductForm() {
    document.getElementById("productForm").reset();
    document.getElementById("productId").value = '';
    document.getElementById("form-title").textContent = "Add New Product";
    document.getElementById("saveBtn").textContent = "Save Product";
    document.getElementById("thumbnailPreview").src = "";
    document.getElementById("thumbnailPreview").classList.remove("show");
}
function populateProductForm(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    document.getElementById("productId").value = product.id;
    document.getElementById("productTitle").value = product.title;
    document.getElementById("productPrice").value = product.price;
    document.getElementById("productDiscount").value = product.discount || 0;
    document.getElementById("productOldPrice").value = product.oldPrice || '';
    document.getElementById("productCategory").value = product.category;
    document.getElementById("productThumbnail").value = product.thumbnail;
    document.getElementById("productDescription").value = product.description;
    document.getElementById("form-title").textContent = `Edit Product (ID: ${product.id})`;
    const preview = document.getElementById("thumbnailPreview");
    if (product.thumbnail) {
        preview.src = product.thumbnail;
        preview.classList.add("show");
    }
    document.getElementById("productThumbnailFile").value = ""; // Clear file input
    document.getElementById("saveBtn").textContent = "Update Product";
    window.scrollTo(0, 0);
}
function deleteProduct(productId) {
    if (!confirm(`Are you sure you want to delete product with ID ${productId}?`)) return;
    products = products.filter(p => p.id !== productId);
    saveProductsToStorage(products);

    // After deleting, check if the current page is now empty and go back one page if so
    const totalPages = Math.ceil(products.length / adminItemsPerPage);
    if (adminCurrentPage > totalPages && totalPages > 0) {
        adminCurrentPage = totalPages;
    }

    renderAdminProducts();
}
function setupAdminPage() {
    const productForm = document.getElementById("productForm");
    if (!productForm) return;
    renderAdminProducts();

    const fileInput = document.getElementById("productThumbnailFile");
    const thumbnailInput = document.getElementById("productThumbnail");
    const preview = document.getElementById("thumbnailPreview");

    fileInput.addEventListener("change", () => {
        const file = fileInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.src = e.target.result;
                preview.classList.add("show");
                thumbnailInput.value = e.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    productForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const idValue = document.getElementById("productId").value;
        const id = idValue ? parseInt(idValue) : null;

        // Get data from form
        const newProductData = {
            title: document.getElementById("productTitle").value,
            price: parseFloat(document.getElementById("productPrice").value),
            discount: parseInt(document.getElementById("productDiscount").value) || 0,
            category: document.getElementById("productCategory").value,
            description: document.getElementById("productDescription").value,
        };

        const oldPriceValue = document.getElementById("productOldPrice").value;
        newProductData.oldPrice = oldPriceValue ? parseFloat(oldPriceValue) : null;

        if (id) { // This is an UPDATE
            const index = products.findIndex(p => p.id === id);
            if (index === -1) return; // Should not happen

            const existingProduct = products[index];
            const updatedProduct = { ...existingProduct, ...newProductData, id: id };

            // Only update the image if a new one was selected (it will be a base64 string)
            if (thumbnailInput.value && thumbnailInput.value.startsWith('data:image')) {
                updatedProduct.thumbnail = thumbnailInput.value;
                updatedProduct.images = [thumbnailInput.value];
            }

            products[index] = updatedProduct;

        } else { // This is a NEW product
            const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
            const newProduct = {
                ...newProductData,
                id: newId,
                thumbnail: thumbnailInput.value || "images/placeholder.png", // Use placeholder if no image
                images: [thumbnailInput.value || "images/placeholder.png"],
                // Add default values for a new product
                rating: 5, reviews: 0, featured: false, tags: ["general"]
            };
            products.push(newProduct);
        }

        saveProductsToStorage(products);
        renderAdminProducts();
        clearProductForm();
    });
    document.getElementById("clearBtn").addEventListener("click", clearProductForm);
}
async function initializePage() {
    updateCartCount();
    setupAuth();
    setupMobileMenu();
    setupNewsletter();
    setupSearch();
    await fetchProducts();
    if (document.getElementById("hero")) {
        setupHeroSlider();
    }
    if (document.getElementById("productsGrid")) {
        setupSorting();
        applyFilters();
        setupTabs();
        setupCategories();
        setupPriceFilter();
    }
    if (document.querySelector(".product-view")) {
        loadProductFromUrl();
        setupGallery();
        setupQuantity();
        setupSizeSelector();
        setupProductPageCart();
        renderRelated();
    }
    if (document.querySelector(".cart-section")) {
        renderCart();
        renderInterested();
    }
    if (document.querySelector(".checkout-section")) {
        renderCheckoutOrder();
        setupPlaceOrder();
    }
    if (document.querySelector(".admin-container")) {
        setupAdminPage();
    }
}
document.addEventListener("DOMContentLoaded", initializePage);
