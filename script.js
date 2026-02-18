/**
 * SwiftCart Consolidated Logic
 * State, Routing, and Admin Panel
 */

const INITIAL_PRODUCTS = [
    {
        "id": 101,
        "name": "Swift Stealth Pro Wireless Headphones",
        "category": "Electronics",
        "price": 85000,
        "currency": "NGN",
        "stock": 15,
        "description": "High-fidelity wireless headphones with active noise cancellation and 40-hour battery life.",
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1000&auto=format&fit=crop",
        "status": "active",
        "created_at": "2024-02-18T03:30:00Z"
    },
    {
        "id": 102,
        "name": "Oceanic Aqua Smartwatch",
        "category": "Wearables",
        "price": 45000,
        "currency": "NGN",
        "stock": 25,
        "description": "Premium waterproof smartwatch with heart rate monitoring, GPS, and multiple sport modes.",
        "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1000&auto=format&fit=crop",
        "status": "active",
        "created_at": "2024-02-18T03:30:00Z"
    },
    {
        "id": 103,
        "name": "Lumina Ceramic French Press",
        "category": "Home & Kitchen",
        "price": 12500,
        "currency": "NGN",
        "stock": 50,
        "description": "Elegant ceramic french press for the perfect morning brew. Durable and heat-retentive.",
        "image": "https://images.unsplash.com/photo-1545665225-b23b99e4d45e?q=80&w=1000&auto=format&fit=crop",
        "status": "active",
        "created_at": "2024-02-18T03:30:00Z"
    },
    {
        "id": 104,
        "name": "Nova Ergonomic Office Chair",
        "category": "Furniture",
        "price": 120000,
        "currency": "NGN",
        "stock": 10,
        "description": "Breathable mesh back with adjustable lumbar support and 3D armrests for maximum comfort.",
        "image": "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?q=80&w=1000&auto=format&fit=crop",
        "status": "active",
        "created_at": "2024-02-18T03:30:00Z"
    }
];

// --- Global Store ---
const Store = {
    state: {
        products: JSON.parse(localStorage.getItem('swiftcart_products')) || INITIAL_PRODUCTS,
        cart: JSON.parse(localStorage.getItem('swiftcart_cart')) || [],
        user: JSON.parse(localStorage.getItem('swiftcart_user')) || null,
        currency: 'NGN'
    },
    getProducts() { return this.state.products; },
    getProductById(id) { return this.state.products.find(p => p.id === parseInt(id)); },
    addToCart(product, quantity = 1) {
        const item = this.state.cart.find(i => i.id === product.id);
        if (item) item.quantity += quantity;
        else this.state.cart.push({ ...product, quantity });
        this.save();
        this.notify('cartUpdated');
    },
    removeFromCart(id) {
        this.state.cart = this.state.cart.filter(i => i.id !== id);
        this.save();
        this.notify('cartUpdated');
    },
    updateCartQuantity(id, qty) {
        const item = this.state.cart.find(i => i.id === id);
        if (item) {
            item.quantity = qty;
            if (item.quantity <= 0) return this.removeFromCart(id);
            this.save();
            this.notify('cartUpdated');
        }
    },
    getCartTotal() { return this.state.cart.reduce((t, i) => t + (i.price * i.quantity), 0); },
    save() {
        localStorage.setItem('swiftcart_cart', JSON.stringify(this.state.cart));
        localStorage.setItem('swiftcart_products', JSON.stringify(this.state.products));
    },
    saveProducts(products) {
        this.state.products = products;
        this.save();
        this.notify('productsUpdated');
    },
    listeners: {},
    subscribe(event, cb) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(cb);
    },
    notify(event) {
        if (this.listeners[event]) this.listeners[event].forEach(cb => cb(this.state));
    }
};

// --- Router & App Logic ---
const Router = {
    routes: {
        '/': 'home',
        '/shop': 'shop',
        '/product': 'product',
        '/cart': 'cart',
        '/checkout': 'checkout',
        '/admin/': 'admin'
    },
    init() {
        window.addEventListener('popstate', () => this.handleRoute());
        document.body.addEventListener('click', e => {
            const link = e.target.closest('a');
            if (link && link.getAttribute('href') && link.getAttribute('href').startsWith('/')) {
                const href = link.getAttribute('href');
                e.preventDefault();
                this.navigate(href);
            }
        });
        this.handleRoute();
    },
    navigate(path) {
        window.history.pushState({}, '', path);
        this.handleRoute();
    },
    handleRoute() {
        const path = window.location.pathname;
        const page = this.routes[path] || 'home';

        // Toggle Top Level Views
        if (path.startsWith('/admin')) {
            document.getElementById('shop-view').classList.add('hidden');
            document.getElementById('admin-view').classList.remove('hidden');
            Admin.init();
        } else {
            document.getElementById('shop-view').classList.remove('hidden');
            document.getElementById('admin-view').classList.add('hidden');
            this.renderShop(page);
        }
    },
    renderShop(page) {
        App.renderNavbar();
        App.renderFooter();
        const app = document.getElementById('app');
        app.innerHTML = '<div class="loader-container"><div class="loader"></div></div>';

        setTimeout(() => {
            switch (page) {
                case 'home': app.innerHTML = this.templates.home(); break;
                case 'shop':
                    const params = new URLSearchParams(window.location.search);
                    app.innerHTML = this.templates.shop(params.get('category'));
                    break;
                case 'product':
                    const id = new URLSearchParams(window.location.search).get('id');
                    const p = Store.getProductById(id);
                    app.innerHTML = p ? this.templates.product(p) : '<h2>Product not found</h2>';
                    if (p) this.attachProductEvents(p);
                    break;
                case 'cart': app.innerHTML = this.templates.cart(); this.attachCartEvents(); break;
                case 'checkout': app.innerHTML = this.templates.checkout(); this.attachCheckoutEvents(); break;
            }
            if (window.lucide) lucide.createIcons();
            this.renderGrids(page);
        }, 300);
    },
    renderGrids(page) {
        if (page === 'home') this.renderProductGrid('featured-grid', Store.getProducts().slice(0, 4));
        if (page === 'shop') {
            const cat = new URLSearchParams(window.location.search).get('category');
            let products = Store.getProducts();
            if (cat) products = products.filter(p => p.category === cat);
            this.renderProductGrid('shop-grid', products);
        }
    },
    renderProductGrid(id, products) {
        const grid = document.getElementById(id);
        if (!grid) return;
        grid.innerHTML = products.map(p => `
            <div class="product-card animate-fade-in">
                <a href="/product?id=${p.id}"><img src="${p.image}" alt="${p.name}" class="product-img"></a>
                <div class="product-info">
                    <span class="product-cat">${p.category}</span>
                    <a href="/product?id=${p.id}"><h3 class="product-name">${p.name}</h3></a>
                    <div class="product-footer" style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="product-price">₦${p.price.toLocaleString()}</span>
                        <button class="btn btn-primary btn-sm add-to-cart-btn" data-id="${p.id}"><i data-lucide="plus"></i></button>
                    </div>
                </div>
            </div>
        `).join('');
        grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
            btn.onclick = () => Store.addToCart(Store.getProductById(btn.dataset.id));
        });
        if (window.lucide) lucide.createIcons();
    },
    attachProductEvents(p) {
        document.getElementById('qty-minus').onclick = () => { if (qty.value > 1) qty.value--; };
        document.getElementById('qty-plus').onclick = () => { if (qty.value < p.stock) qty.value++; };
        const qty = document.getElementById('qty-input');
        document.querySelector('.add-to-cart-btn').onclick = () => Store.addToCart(p, parseInt(qty.value));
    },
    attachCartEvents() {
        document.querySelectorAll('.qty-btn.plus').forEach(b => b.onclick = () => Store.updateCartQuantity(parseInt(b.dataset.id), Store.state.cart.find(i => i.id === parseInt(b.dataset.id)).quantity + 1));
        document.querySelectorAll('.qty-btn.minus').forEach(b => b.onclick = () => Store.updateCartQuantity(parseInt(b.dataset.id), Store.state.cart.find(i => i.id === parseInt(b.dataset.id)).quantity - 1));
        document.querySelectorAll('.remove-btn').forEach(b => b.onclick = () => Store.removeFromCart(parseInt(b.dataset.id)));
    },
    attachCheckoutEvents() {
        const form = document.getElementById('checkout-form');
        form?.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = new FormData(form).get('email');
            this.initiatePaystack(email, Store.getCartTotal());
        });
    },
    initiatePaystack(email, amount) {
        alert('Simulating Paystack Payment for ' + email + ' - Amount: ₦' + amount.toLocaleString());
        Store.state.cart = [];
        Store.save();
        this.navigate('/');
    },
    templates: {
        home: () => `
            <section class="hero">
                <div class="container hero-content">
                    <h1>Shop Smart. Pay Securely. Get It Fast.</h1>
                    <p>Discover quality products with fast and secure online payments.</p>
                    <div class="hero-btns"><a href="/shop" class="btn btn-primary">Shop Now</a><a href="/shop" class="btn btn-outline">View Deals</a></div>
                </div>
            </section>
            <section class="container section">
                <h2 class="section-title">Shop by Category</h2>
                <div class="category-grid">${['Electronics', 'Wearables', 'Home & Kitchen', 'Furniture'].map(c => `
                    <div class="category-card"><h3>${c}</h3><a href="/shop?category=${c}" class="btn-text">Explore <i data-lucide="arrow-right"></i></a></div>`).join('')}
                </div>
            </section>
            <section class="container section">
                <h2 class="section-title">Featured Products</h2>
                <div class="product-grid" id="featured-grid"></div>
            </section>
        `,
        shop: (cat) => `<div class="container section"><h1>${cat || 'All Products'}</h1><div class="product-grid" id="shop-grid"></div></div>`,
        product: (p) => `
            <div class="container section">
                <div class="product-details-grid">
                    <div class="product-gallery"><img src="${p.image}" class="main-image"></div>
                    <div class="product-essential">
                        <nav class="breadcrumb"><a href="/shop">Shop</a> / ${p.category}</nav>
                        <h1 class="product-title">${p.name}</h1>
                        <div class="product-price-large">₦${p.price.toLocaleString()}</div>
                        <p>${p.description}</p>
                        <div class="purchase-actions">
                            <div class="quantity-selector">
                                <button class="qty-btn" id="qty-minus">-</button>
                                <input type="number" id="qty-input" value="1" min="1">
                                <button class="qty-btn" id="qty-plus">+</button>
                            </div>
                            <button class="btn btn-primary btn-lg add-to-cart-btn">Add to Cart</button>
                        </div>
                    </div>
                </div>
            </div>
        `,
        cart: () => {
            const items = Store.state.cart;
            const total = Store.getCartTotal().toLocaleString();
            return `
                <div class="container section">
                    <h1>Your Cart</h1>
                    ${items.length === 0 ? '<p>Your cart is empty.</p>' : `
                        <div class="cart-layout">
                            <div class="cart-items">
                                ${items.map(i => `
                                    <div class="cart-item">
                                        <img src="${i.image}">
                                        <div><h3>${i.name}</h3><p>₦${i.price.toLocaleString()}</p></div>
                                        <div class="qty-display">
                                            <button class="qty-btn minus" data-id="${i.id}">-</button>
                                            <span>${i.quantity}</span>
                                            <button class="qty-btn plus" data-id="${i.id}">+</button>
                                        </div>
                                        <button class="remove-btn" data-id="${i.id}"><i data-lucide="trash-2"></i></button>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="cart-summary">
                                <h3>Total: ₦${total}</h3>
                                <a href="/checkout" class="btn btn-primary w-full" style="margin-top:1rem">Checkout</a>
                            </div>
                        </div>
                    `}
                </div>
            `;
        },
        checkout: () => `
            <div class="container section">
                <h1>Checkout</h1>
                <form id="checkout-form" class="checkout-form" style="max-width:500px; margin:auto;">
                    <div class="form-group"><label>Email</label><input name="email" type="email" required></div>
                    <div class="form-group"><label>Address</label><input name="address" required></div>
                    <button type="submit" class="btn btn-primary btn-lg w-full">Pay ₦${Store.getCartTotal().toLocaleString()}</button>
                </form>
            </div>
        `
    }
};

// --- Admin Panel Logic ---
const Admin = {
    init() {
        this.setupAuth();
        if (localStorage.getItem('swiftcart_admin_session')) this.showDashboard();
    },
    setupAuth() {
        document.getElementById('login-form').onclick = (e) => {
            if (e.target.tagName !== 'BUTTON') return;
            e.preventDefault();
            const email = document.getElementById('admin-email').value;
            const pass = document.getElementById('admin-password').value;
            if (email === 'admin@swiftcart.com' && pass === 'admin123') {
                localStorage.setItem('swiftcart_admin_session', 'true');
                this.showDashboard();
            } else alert('Invalid credentials');
        };
        document.getElementById('logout-btn').onclick = () => {
            localStorage.removeItem('swiftcart_admin_session');
            location.reload();
        };
    },
    showDashboard() {
        document.getElementById('admin-login').classList.add('hidden');
        document.getElementById('admin-dashboard').classList.remove('hidden');
        this.setupNavigation();
        this.setupProductForm();
        this.renderView('overview');
    },
    setupNavigation() {
        document.querySelectorAll('.admin-sidebar .nav-item').forEach(btn => {
            btn.onclick = () => {
                if (btn.id === 'logout-btn') return;
                document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
                btn.classList.add('active');
                this.renderView(btn.dataset.view);
            };
        });
    },
    renderView(view) {
        const title = document.getElementById('admin-view-title');
        const content = document.getElementById('admin-view-content');
        if (view === 'overview') {
            title.innerText = 'Dashboard Overview';
            content.innerHTML = this.templates.overview();
        } else if (view === 'products') {
            title.innerText = 'Products';
            content.innerHTML = this.templates.products();
            this.attachListEvents();
        } else {
            title.innerText = 'Orders';
            content.innerHTML = '<p>No orders yet.</p>';
        }
        if (window.lucide) lucide.createIcons();
    },
    templates: {
        overview: () => `
            <div class="stats-grid">
                <div class="stat-card"><div><h4>Products</h4><p>${Store.getProducts().length}</p></div><div class="stat-icon blue"><i data-lucide="package"></i></div></div>
                <div class="stat-card"><div><h4>Stock</h4><p>${Store.getProducts().reduce((a, p) => a + p.stock, 0)}</p></div><div class="stat-icon orange"><i data-lucide="database"></i></div></div>
            </div>
        `,
        products: () => `
            <div class="admin-table-container">
                <div class="table-header"><h3>Inventory</h3><button id="add-product-btn" class="btn btn-primary btn-sm">Add Product</button></div>
                <table>
                    <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
                    <tbody>${Store.getProducts().map(p => `
                        <tr>
                            <td><div class="product-cell"><img src="${p.image}"><span>${p.name}</span></div></td>
                            <td>₦${p.price.toLocaleString()}</td>
                            <td>${p.stock}</td>
                            <td><button class="edit-btn" data-id="${p.id}">Edit</button></td>
                        </tr>`).join('')}
                    </tbody>
                </table>
            </div>
        `
    },
    setupProductForm() {
        document.querySelector('.close-modal').onclick = () => document.getElementById('product-modal').classList.add('hidden');
        document.getElementById('p-image').onchange = (e) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const prev = document.getElementById('image-preview');
                prev.innerHTML = `<img src="${ev.target.result}" style="width:100px">`;
                prev.classList.remove('hidden');
            };
            reader.readAsDataURL(e.target.files[0]);
        };
        document.getElementById('product-form').onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('product-pk').value;
            const file = document.getElementById('p-image').files[0];
            let img = id ? Store.getProductById(id).image : '';
            if (file) {
                img = await new Promise(r => {
                    const reader = new FileReader();
                    reader.onload = (ev) => r(ev.target.result);
                    reader.readAsDataURL(file);
                });
            }
            const p = {
                id: id ? parseInt(id) : Date.now(),
                name: document.getElementById('p-name').value,
                category: document.getElementById('p-category').value,
                price: parseFloat(document.getElementById('p-price').value),
                stock: parseInt(document.getElementById('p-stock').value),
                description: document.getElementById('p-desc').value,
                image: img
            };
            const products = Store.getProducts();
            if (id) products[products.findIndex(pr => pr.id === parseInt(id))] = p;
            else products.unshift(p);
            Store.saveProducts(products);
            document.getElementById('product-modal').classList.add('hidden');
            this.renderView('products');
        };
    },
    attachListEvents() {
        document.getElementById('add-product-btn').onclick = () => {
            document.getElementById('product-form').reset();
            document.getElementById('product-pk').value = '';
            document.getElementById('modal-title').innerText = 'Add Product';
            document.getElementById('product-modal').classList.remove('hidden');
        };
        document.querySelectorAll('.edit-btn').forEach(b => b.onclick = () => {
            const p = Store.getProductById(b.dataset.id);
            document.getElementById('product-pk').value = p.id;
            document.getElementById('p-name').value = p.name;
            document.getElementById('p-category').value = p.category;
            document.getElementById('p-price').value = p.price;
            document.getElementById('p-stock').value = p.stock;
            document.getElementById('p-desc').value = p.description;
            document.getElementById('modal-title').innerText = 'Edit Product';
            document.getElementById('product-modal').classList.remove('hidden');
        });
    }
};

// --- App Shell ---
const App = {
    init() {
        Router.init();
        Store.subscribe('cartUpdated', () => this.renderNavbar());
    },
    renderNavbar() {
        const count = Store.state.cart.reduce((a, i) => a + i.quantity, 0);
        document.getElementById('main-header').innerHTML = `
            <nav class="navbar container">
                <a href="/" class="logo">Swift<span>Cart</span></a>
                <ul class="nav-links">
                    <li><a href="/">Home</a></li>
                    <li><a href="/shop">Shop</a></li>
                </ul>
                <div class="nav-actions">
                    <a href="/cart" class="cart-btn"><i data-lucide="shopping-cart"></i>${count ? `<span class="cart-badge">${count}</span>` : ''}</a>
                    <a href="/admin/" class="btn btn-outline btn-sm">Admin</a>
                </div>
            </nav>
        `;
        if (window.lucide) lucide.createIcons();
    },
    renderFooter() {
        document.getElementById('main-footer').innerHTML = `
            <div class="footer-content container">
                <div><h2 class="logo white">Swift<span>Cart</span></h2><p>Premium quality products, delivered fast.</p></div>
                <div><h3>Quick Links</h3><ul><li><a href="/shop">Shop All</a></li><li><a href="/admin/">Admin Panel</a></li></ul></div>
            </div>
            <div class="footer-bottom container"><p>&copy; 2024 SwiftCart E-Commerce.</p></div>
        `;
        if (window.lucide) lucide.createIcons();
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
