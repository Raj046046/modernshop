let currentUser = null;
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let wishlist = [];
let allProducts = [];
let notifications = [];

async function init() {
    await checkAuth();
    await loadProducts();
    await loadWishlist();
    await loadNotifications();
    updateCartBadge();
    updateWishlistBadge();
    updateNotificationBadge();
    updateNavigation();
    navigateTo('home');
    
    setInterval(loadNotifications, 30000);
}

async function checkAuth() {
    try {
        const response = await fetch('/api/current-user', {
            credentials: 'include'
        });
        const data = await response.json();
        if (data.success) {
            currentUser = data.user;
        }
    } catch (error) {
        console.error('Auth check failed:', error);
    }
}

async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        const data = await response.json();
        if (data.success) {
            allProducts = data.products;
            renderFeaturedProducts();
            renderAllProducts();
        }
    } catch (error) {
        console.error('Failed to load products:', error);
    }
}

async function loadWishlist() {
    if (!currentUser) {
        wishlist = [];
        return;
    }
    
    try {
        const response = await fetch('/api/wishlist', { credentials: 'include' });
        const data = await response.json();
        if (data.success) {
            wishlist = data.wishlist;
            updateWishlistBadge();
        }
    } catch (error) {
        console.error('Failed to load wishlist:', error);
    }
}

async function loadNotifications() {
    if (!currentUser) {
        notifications = [];
        return;
    }
    
    try {
        const response = await fetch('/api/notifications', { credentials: 'include' });
        const data = await response.json();
        if (data.success) {
            notifications = data.notifications;
            updateNotificationBadge();
        }
    } catch (error) {
        console.error('Failed to load notifications:', error);
    }
}

function updateCartBadge() {
    const badge = document.getElementById('cart-badge');
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (badge) {
        badge.textContent = count;
        badge.style.display = count > 0 ? 'block' : 'none';
    }
}

function updateWishlistBadge() {
    const badge = document.getElementById('wishlist-badge');
    if (badge) {
        badge.textContent = wishlist.length;
        badge.style.display = wishlist.length > 0 ? 'block' : 'none';
    }
}

function updateNotificationBadge() {
    const badge = document.getElementById('notification-badge');
    if (badge) {
        const unreadCount = notifications.filter(n => !n.read).length;
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? 'block' : 'none';
    }
}

function renderAdminProducts(products) {
    const container = document.getElementById('admin-products-list');
    if (!container) return;

    // Store products for filtering
    window._allAdminProducts = products;

    container.innerHTML = `
        <div class="pm-header">
            <button class="btn btn-primary" style="float:right; margin-bottom:1.5rem;" onclick="showAddProductForm()">Add New Product</button>
            <input type="text" id="admin-product-search" class="pm-search"
                placeholder="Search products by name, category..." 
                oninput="filterAdminProducts()" />
        </div>
        <div id="admin-products-cards">
            ${products.map(product => renderAdminProductCard(product)).join('')}
        </div>
    `;
}

function filterAdminProducts() {
    const query = document.getElementById('admin-product-search').value.trim().toLowerCase();
    const products = window._allAdminProducts || [];
    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );
    document.getElementById('admin-products-cards').innerHTML = filtered.map(renderAdminProductCard).join('');
}

function renderAdminProductCard(product) {
    return `
    <div class="pm-card">
        <div class="pm-info">
            <strong>${product.name}</strong> <span class="pm-category">(${product.category})</span><br>
            <span class="pm-meta">
                ₹${product.price} | Stock: ${product.stock} | Featured: ${product.featured ? "Yes" : "No"}
            </span>
        </div>
        <div class="pm-actions">
            <button class="btn pm-btn-edit" onclick="showEditProductForm(${product.id})">Edit</button>
            <button class="btn pm-btn-delete" onclick="deleteProduct(${product.id})">Delete</button>
            <button class="btn pm-btn-stock" onclick="markOutOfStock(${product.id})">Mark Out of Stock</button>
        </div>
    </div>
    `;
}

// Show add/edit product form
function showAddProductForm() {
    showProductForm();
}
function showEditProductForm(id) {
    fetch(`/api/products/${id}`)
        .then(res => res.json())
        .then(data => {
            if (data.success) showProductForm(data.product);
        });
}

// Render modal form for add/edit
function showProductForm(product = {}) {
    const modal = document.getElementById('admin-product-form-modal');
    const form = document.getElementById('admin-product-form');
    form.innerHTML = `
        <div class="form-grid">
            <div class="form-group">
                <label>Name</label>
                <input type="text" name="name" value="${product.name || ''}" required>
            </div>
            <div class="form-group">
                <label>Category</label>
                <input type="text" name="category" value="${product.category || ''}" required>
            </div>
            <div class="form-group">
                <label>Price</label>
                <input type="number" name="price" value="${product.price || ''}" required>
            </div>
            <div class="form-group">
                <label>Stock</label>
                <input type="number" name="stock" value="${product.stock ?? 0}" required>
            </div>
            <div class="form-group">
                <label>Featured</label>
                <select name="featured">
                <option value="false" ${!product.featured ? 'selected' : ''}>No</option>
                <option value="true" ${product.featured ? 'selected' : ''}>Yes</option>
                </select>
            </div>
            <div class="form-group" style="grid-column: span 2;">
                <label>Image URL</label>
                <input type="text" name="image" value="${product.image || ''}" required>
            </div>
            <div class="form-group" style="grid-column: span 2;">
                <label>Description</label>
                <textarea name="description" rows="3" required>${product.description || ''}</textarea>
            </div>
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top:1.5rem;">
            ${product.id ? "Update" : "Add"} Product
        </button>
        <input type="hidden" name="id" value="${product.id || ''}">
    `;
    modal.style.display = 'block';
}
function closeProductForm() {
    document.getElementById('admin-product-form-modal').style.display = 'none';
}
async function submitProductForm(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const id = formData.get('id');
    const data = Object.fromEntries(formData.entries());
    data.featured = data.featured === "true";
    data.stock = parseInt(data.stock);
    data.price = parseFloat(data.price);

    if (id) {
        await fetch(`/api/admin/products/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(data)
        });
    } else {
        await fetch(`/api/admin/products`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(data)
        });
    }
    closeProductForm();
    loadAdminDashboard();
}
async function deleteProduct(id) {
    if (confirm("Delete this product?")) {
        await fetch(`/api/admin/products/${id}`, { method: "DELETE", credentials: "include" });
        loadAdminDashboard();
    }
}
async function markOutOfStock(id) {
    await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ stock: 0 })
    });
    loadAdminDashboard();
}

// Add to your loadAdminDashboard function:
async function loadAdminDashboard() {
    showDashboardSection('overview');
    // ...existing code...
    // Load products for admin section
    const productsRes = await fetch('/api/products');
    const productsData = await productsRes.json();
    if (productsData.success) renderAdminProducts(productsData.products);
}

function updateNavigation() {
    const profileDropdownContainer = document.getElementById('profile-dropdown-container');
    if (!profileDropdownContainer) return;

    if (currentUser) {
        profileDropdownContainer.innerHTML = `
            <div class="profile-dropdown-wrapper">
                <div class="profile-avatar" onclick="toggleProfileDropdown()">
                    <img src="https://api.dicebear.com/7.x/initials/svg?seed=${currentUser.username}" alt="Avatar" />
                </div>
                <div class="profile-dropdown" id="profile-dropdown">
                    <div class="profile-dropdown-header">
                        <span>${currentUser.username}</span>
                        <span style="font-size: 0.85rem; color: var(--gray);">${currentUser.email}</span>
                    </div>
                    <button class="dropdown-btn" onclick="navigateTo('dashboard'); closeProfileDropdown();">
                        <i class="fas fa-shopping-bag"></i> Order History
                    </button>
                    <button class="dropdown-btn" onclick="navigateTo('dashboard'); closeProfileDropdown();">
                        <i class="fas fa-user"></i> Profile
                    </button>
                    ${currentUser.role === 'admin' ? `
                    <button class="dropdown-btn" onclick="navigateTo('dashboard'); showDashboardSection('products'); closeProfileDropdown();">
                        <i class="fas fa-box"></i> Manage Products
                    </button>
                    ` : ''}
                    <button class="dropdown-btn" onclick="toggleTheme(); closeProfileDropdown();">
                        <i class="fas fa-adjust"></i> <span id="theme-switch-label">Dark Mode</span>
                    </button>
                    <button class="dropdown-btn" onclick="logout(); closeProfileDropdown();">
                        <i class="fas fa-sign-out-alt"></i> Logout
                    </button>
                </div>
            </div>
        `;
        updateThemeSwitchLabel();
    } else {
        // When logged out: show a user icon + dropdown for Login/SignUp/Theme
        profileDropdownContainer.innerHTML = `
            <div class="profile-dropdown-wrapper">
                <div class="profile-avatar" onclick="toggleProfileDropdown()">
                    <i class="fas fa-user"></i>
                </div>
                <div class="profile-dropdown" id="profile-dropdown">
                    <button class="dropdown-btn" onclick="navigateTo('login'); closeProfileDropdown();">
                        <i class="fas fa-sign-in-alt"></i> Login
                    </button>
                    <button class="dropdown-btn" onclick="navigateTo('signup'); closeProfileDropdown();">
                        <i class="fas fa-user-plus"></i> Sign Up
                    </button>
                    <button class="dropdown-btn" onclick="toggleTheme(); closeProfileDropdown();">
                        <i class="fas fa-adjust"></i> <span id="theme-switch-label">Dark Mode</span>
                    </button>
                </div>
            </div>
        `;
        updateThemeSwitchLabel();
    }

    // Always clear the utility bar links
    const authLinks = document.getElementById('auth-links');
    if (authLinks) authLinks.innerHTML = '';
}
// Profile dropdown logic
function toggleProfileDropdown() {
    const dropdown = document.getElementById('profile-dropdown');
    if (dropdown) dropdown.classList.toggle('active');
}
function closeProfileDropdown() {
    const dropdown = document.getElementById('profile-dropdown');
    if (dropdown) dropdown.classList.remove('active');
}
document.addEventListener('click', (e) => {
    if (!e.target.closest('.profile-dropdown-wrapper')) {
        closeProfileDropdown();
    }
    // 
});

function toggleTheme() {
    const root = document.documentElement;
    if (root.classList.contains('dark-theme')) {
        root.classList.remove('dark-theme');
        localStorage.setItem('theme', 'light');
    } else {
        root.classList.add('dark-theme');
        localStorage.setItem('theme', 'dark');
    }
    updateThemeSwitchLabel();
}
function updateThemeSwitchLabel() {
    const label = document.getElementById('theme-switch-label');
    if (label) {
        label.textContent = document.documentElement.classList.contains('dark-theme') ? 'Light Mode' : 'Dark Mode';
    }
}
window.addEventListener('DOMContentLoaded', () => {
    init();
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark-theme');
    }
    updateThemeSwitchLabel();
});


function toggleNotifications() {
    const dropdown = document.getElementById('notification-dropdown');
    if (!dropdown) return;
    
    dropdown.classList.toggle('active');
    
    if (dropdown.classList.contains('active')) {
        renderNotifications();
        markNotificationsAsRead();
    }
}

function renderNotifications() {
    const dropdown = document.getElementById('notification-dropdown');
    if (!dropdown) return;
    
    if (notifications.length === 0) {
        dropdown.innerHTML = '<div class="notification-item">No notifications</div>';
        return;
    }
    
    dropdown.innerHTML = notifications.map(notif => `
        <div class="notification-item ${notif.read ? '' : 'unread'}">
            <div><strong>${notif.message}</strong></div>
            <div style="font-size: 0.85rem; color: var(--gray);">${new Date(notif.created_at).toLocaleString()}</div>
        </div>
    `).join('');
}

async function markNotificationsAsRead() {
    if (!currentUser) return;
    
    try {
        await fetch('/api/notifications/mark-read', {
            method: 'POST',
            credentials: 'include'
        });
        await loadNotifications();
    } catch (error) {
        console.error('Failed to mark notifications as read:', error);
    }
}

function renderDashboardSidebar() {
    const sidebar = document.getElementById('dashboard-sidebar');
    if (!sidebar || !currentUser) return;

    let menuHtml = `<h3>Dashboard</h3><ul class="dashboard-menu">`;

    // Only admin can see overview/users
    if (currentUser.role === "admin") {
        menuHtml += `
            <li onclick="showDashboardSection('overview')" class="active">
                <i class="fas fa-chart-line"></i> Overview
            </li>
            <li onclick="showDashboardSection('orders')">
                <i class="fas fa-shopping-bag"></i> Orders
            </li>
            <li onclick="showDashboardSection('users')">
                <i class="fas fa-users"></i> Users
            </li>
            <li onclick="showDashboardSection('products')">
                <i class="fas fa-box"></i> Products
            </li>
        `;
    } else {
        // Only Orders for users
        menuHtml += `
            <li onclick="showDashboardSection('orders')" class="active">
                <i class="fas fa-shopping-bag"></i> Orders
            </li>
        `;
    }
    menuHtml += `</ul>`;
    sidebar.innerHTML = menuHtml;
}

function navigateTo(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const targetPage = document.getElementById(`${page}-page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    if (page === 'products') {
        renderAllProducts();
    } else if (page === 'cart') {
        renderCart();
    } else if (page === 'checkout') {
        renderCheckout();
    } else if (page === 'dashboard') {
        if (!currentUser) {
            navigateTo('login');
            return;
        }
        renderDashboardSidebar(); // <-- Add this here!
        loadDashboard();
    } else if (page === 'wishlist') {
        renderWishlist();
    }
}

function renderFeaturedProducts() {
    const container = document.getElementById('featured-products');
    if (!container) return;
    
    const featured = allProducts.filter(p => p.featured);
    
    container.innerHTML = featured.map(product => `
        <div class="product-card" onclick="showProductDetail(${product.id})">
            <div class="product-image-wrapper">
                <img src="${product.image}" alt="${product.name}" class="product-image">
                <div class="product-badges">
                    ${product.featured ? '<span class="badge featured">Featured</span>' : ''}
                    ${product.stock < 10 ? '<span class="badge low-stock">Low Stock</span>' : ''}
                </div>
                <div class="product-actions">
                    <button class="action-btn ${isInWishlist(product.id) ? 'active' : ''}" 
                            onclick="event.stopPropagation(); toggleWishlist(${product.id})">
                        <i class="fas fa-heart"></i>
                    </button>
                    <button class="action-btn" onclick="event.stopPropagation(); quickAddToCart(${product.id})">
                        <i class="fas fa-shopping-cart"></i>
                    </button>
                </div>
            </div>
            <div class="product-info">
                <div class="product-category">${product.category}</div>
                <h3 class="product-name">${product.name}</h3>
                <div class="product-rating">
                    <span class="stars">${renderStars(product.rating)}</span>
                    <span class="rating-count">(${product.reviews_count})</span>
                </div>
                <div class="product-description">${product.description.substring(0, 80)}...</div>
                <div class="product-footer">
                    <span class="product-price">₹${product.price}</span>
                    <button class="btn btn-primary" onclick="event.stopPropagation(); addToCart(${product.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderAllProducts() {
    const container = document.getElementById('products-list');
    if (!container) return;
    
    const category = document.querySelector('input[name="category"]:checked')?.value || 'all';
    const sortBy = document.getElementById('sort-select')?.value || 'name';
    const priceRange = document.getElementById('price-range')?.value || 10000;
    
    let filtered = allProducts;
    
    if (category && category !== 'all') {
        filtered = filtered.filter(p => p.category === category);
    }
    
    filtered = filtered.filter(p => p.price <= priceRange);
    
    if (sortBy === 'price-low') {
        filtered.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
        filtered.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
        filtered.sort((a, b) => b.rating - a.rating);
    } else {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
    }
    
    const countElement = document.getElementById('products-count');
    if (countElement) {
        countElement.textContent = `${filtered.length} products found`;
    }
    
    container.innerHTML = filtered.map(product => `
        <div class="product-card" onclick="showProductDetail(${product.id})">
            <div class="product-image-wrapper">
                <img src="${product.image}" alt="${product.name}" class="product-image">
                <div class="product-badges">
                    ${product.featured ? '<span class="badge featured">Featured</span>' : ''}
                    ${product.stock < 10 ? '<span class="badge low-stock">Low Stock</span>' : ''}
                </div>
                <div class="product-actions">
                    <button class="action-btn ${isInWishlist(product.id) ? 'active' : ''}" 
                            onclick="event.stopPropagation(); toggleWishlist(${product.id})">
                        <i class="fas fa-heart"></i>
                    </button>
                    <button class="action-btn" onclick="event.stopPropagation(); quickAddToCart(${product.id})">
                        <i class="fas fa-shopping-cart"></i>
                    </button>
                </div>
            </div>
            <div class="product-info">
                <div class="product-category">${product.category}</div>
                <h3 class="product-name">${product.name}</h3>
                <div class="product-rating">
                    <span class="stars">${renderStars(product.rating)}</span>
                    <span class="rating-count">(${product.reviews_count})</span>
                </div>
                <div class="product-description">${product.description.substring(0, 80)}...</div>
                <div class="product-footer">
                    <span class="product-price">₹${product.price}</span>
                    <button class="btn btn-primary" onclick="event.stopPropagation(); addToCart(${product.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderStars(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    let stars = '';
    
    for (let i = 0; i < fullStars; i++) {
        stars += '<i class="fas fa-star"></i>';
    }
    if (halfStar) {
        stars += '<i class="fas fa-star-half-alt"></i>';
    }
    const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
    for (let i = 0; i < emptyStars; i++) {
        stars += '<i class="far fa-star"></i>';
    }
    
    return stars;
}

function isInWishlist(productId) {
    return wishlist.some(p => p.id === productId);
}

async function toggleWishlist(productId) {
    if (!currentUser) {
        showToast('Please login to use wishlist');
        navigateTo('login');
        return;
    }
    
    const inWishlist = isInWishlist(productId);
    
    try {
        const response = await fetch(`/api/wishlist/${productId}`, {
            method: inWishlist ? 'DELETE' : 'POST',
            credentials: 'include'
        });
        const data = await response.json();
        
        if (data.success) {
            await loadWishlist();
            showToast(inWishlist ? 'Removed from wishlist' : 'Added to wishlist');
            renderFeaturedProducts();
            renderAllProducts();
        }
    } catch (error) {
        console.error('Failed to update wishlist:', error);
        showToast('Failed to update wishlist');
    }
}

function renderWishlist() {
    const container = document.getElementById('wishlist-content');
    if (!container) return;
    
    if (!currentUser) {
        container.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-heart"></i>
                <p>Please login to view your wishlist</p>
                <button class="btn btn-primary" onclick="navigateTo('login')">Login</button>
            </div>
        `;
        return;
    }
    
    if (wishlist.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-heart"></i>
                <p>Your wishlist is empty</p>
                <button class="btn btn-primary" onclick="navigateTo('products')">Browse Products</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="products-grid">
            ${wishlist.map(product => `
                <div class="product-card" onclick="showProductDetail(${product.id})">
                    <div class="product-image-wrapper">
                        <img src="${product.image}" alt="${product.name}" class="product-image">
                        <div class="product-actions">
                            <button class="action-btn active" onclick="event.stopPropagation(); toggleWishlist(${product.id})">
                                <i class="fas fa-heart"></i>
                            </button>
                        </div>
                    </div>
                    <div class="product-info">
                        <div class="product-category">${product.category}</div>
                        <h3 class="product-name">${product.name}</h3>
                        <div class="product-rating">
                            <span class="stars">${renderStars(product.rating)}</span>
                            <span class="rating-count">(${product.reviews_count})</span>
                        </div>
                        <div class="product-footer">
                            <span class="product-price">₹${product.price}</span>
                            <button class="btn btn-primary" onclick="event.stopPropagation(); addToCart(${product.id})">
                                Add to Cart
                            </button>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

async function showProductDetail(productId) {
    const modal = document.getElementById('product-detail-modal');
    const modalBody = document.getElementById('product-detail-body');
    
    try {
        const response = await fetch(`/api/products/${productId}`);
        const data = await response.json();
        
        if (data.success) {
            const product = data.product;
            const reviews = data.reviews || [];
            
            modalBody.innerHTML = `
                <div class="modal-body">
                    <div>
                        <img src="${product.image}" alt="${product.name}">
                    </div>
                    <div>
                        <div class="product-category">${product.category}</div>
                        <h2>${product.name}</h2>
                        <div class="product-rating" style="margin: 1rem 0;">
                            <span class="stars">${renderStars(product.rating)}</span>
                            <span class="rating-count">(${product.reviews_count} reviews)</span>
                        </div>
                        <p style="color: var(--gray); margin-bottom: 1.5rem;">${product.description}</p>
                        <h3 class="product-price" style="margin-bottom: 1.5rem;">₹${product.price}</h3>
                        <p style="color: ${product.stock < 10 ? 'var(--danger)' : 'var(--success)'}; margin-bottom: 1.5rem;">
                            ${product.stock < 10 ? 'Only ' + product.stock + ' left!' : 'In Stock'}
                        </p>
                        <div style="display: flex; gap: 1rem;">
                            <button class="btn btn-primary" onclick="addToCart(${product.id}); closeProductDetail();">
                                <i class="fas fa-shopping-cart"></i> Add to Cart
                            </button>
                            <button class="btn btn-secondary" onclick="toggleWishlist(${product.id})">
                                <i class="fas fa-heart"></i> ${isInWishlist(product.id) ? 'Remove from' : 'Add to'} Wishlist
                            </button>
                        </div>
                    </div>
                </div>
                <div class="reviews-section">
                    <h3>Customer Reviews</h3>
                    ${currentUser ? `
                        <button class="btn btn-primary" onclick="showReviewForm(${product.id})" style="margin-bottom: 1rem;">
                            Write a Review
                        </button>
                    ` : ''}
                    <div id="reviews-list">
                        ${reviews.length > 0 ? reviews.map(review => `
                            <div class="review-item">
                                <div class="review-header">
                                    <span class="review-author">${review.username}</span>
                                    <span class="review-date">${new Date(review.created_at).toLocaleDateString()}</span>
                                </div>
                                <div class="product-rating">
                                    <span class="stars">${renderStars(review.rating)}</span>
                                </div>
                                <p style="color: var(--gray); margin-top: 0.5rem;">${review.comment}</p>
                            </div>
                        `).join('') : '<p style="color: var(--gray);">No reviews yet. Be the first to review!</p>'}
                    </div>
                </div>
            `;
            
            modal.classList.add('active');
        }
    } catch (error) {
        console.error('Failed to load product:', error);
        showToast('Failed to load product details');
    }
}

function closeProductDetail() {
    const modal = document.getElementById('product-detail-modal');
    modal.classList.remove('active');
}

function showReviewForm(productId) {
    const modal = document.getElementById('review-modal');
    document.getElementById('review-product-id').value = productId;
    modal.classList.add('active');
}

function closeReviewModal() {
    const modal = document.getElementById('review-modal');
    modal.classList.remove('active');
    document.getElementById('review-form').reset();
}

async function submitReview(event) {
    event.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to submit a review');
        return;
    }
    
    const form = event.target;
    const productId = document.getElementById('review-product-id').value;
    const rating = document.getElementById('review-rating').value;
    const comment = document.getElementById('review-comment').value;
    
    try {
        const response = await fetch(`/api/reviews/${productId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ rating: parseInt(rating), comment })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Review submitted successfully');
            closeReviewModal();
            showProductDetail(parseInt(productId));
        } else {
            showToast(data.message || 'Failed to submit review');
        }
    } catch (error) {
        console.error('Failed to submit review:', error);
        showToast('Failed to submit review');
    }
}

function updatePriceRange(value) {
    document.getElementById('price-range-value').textContent = `₹${value}`;
    renderAllProducts();
}

let searchTimeout;
function handleSearch() {
    const searchInput = document.getElementById('search-input');
    const searchTerm = searchInput.value.toLowerCase().trim();
    const suggestions = document.getElementById('search-suggestions');
    
    clearTimeout(searchTimeout);
    
    if (searchTerm.length < 2) {
        suggestions.classList.remove('active');
        return;
    }
    
    searchTimeout = setTimeout(() => {
        const matches = allProducts.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            p.description.toLowerCase().includes(searchTerm) ||
            p.category.toLowerCase().includes(searchTerm)
        ).slice(0, 5);
        
        if (matches.length > 0) {
            suggestions.innerHTML = matches.map(p => `
                <div class="suggestion-item" onclick="showProductDetail(${p.id}); document.getElementById('search-suggestions').classList.remove('active');">
                    <i class="fas fa-search" style="color: var(--gray);"></i>
                    <div>
                        <div style="font-weight: 600;">${p.name}</div>
                        <div style="font-size: 0.85rem; color: var(--gray);">${p.category} - ₹${p.price}</div>
                    </div>
                </div>
            `).join('');
            suggestions.classList.add('active');
        } else {
            suggestions.classList.remove('active');
        }
    }, 300);
}

function filterByCategory(category) {
    navigateTo('products');
    setTimeout(() => {
        const radio = document.querySelector(`input[name="category"][value="${category}"]`);
        if (radio) {
            radio.checked = true;
            renderAllProducts();
        }
    }, 100);
}

function quickAddToCart(productId) {
    addToCart(productId);
}

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) {
        showToast('Product not found');
        return;
    }
    
    const cartItem = cart.find(item => item.id === productId);
    if (cartItem) {
        if (cartItem.quantity < product.stock) {
            cartItem.quantity++;
        } else {
            showToast('Cannot add more. Stock limit reached.');
            return;
        }
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1,
            stock: product.stock
        });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    showToast('Added to cart!');
}

function renderCart() {
    const cartItems = document.getElementById('cart-items');
    const cartSummary = document.getElementById('cart-summary');
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
                <button class="btn btn-primary" onclick="navigateTo('products')">Start Shopping</button>
            </div>
        `;
        cartSummary.innerHTML = '';
        return;
    }
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal > 2000 ? 0 : 99;
    const total = subtotal + shipping;
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" class="cart-item-image">
            <div class="cart-item-info">
                <h3 class="cart-item-name">${item.name}</h3>
                <div class="cart-item-price">₹${item.price}</div>
                <div class="cart-item-actions">
                    <div class="quantity-control">
                        <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                    </div>
                    <span class="remove-btn" onclick="removeFromCart(${item.id})">
                        <i class="fas fa-trash"></i> Remove
                    </span>
                </div>
            </div>
        </div>
    `).join('');
    
    cartSummary.innerHTML = `
        <h3>Order Summary</h3>
        <div class="summary-row">
            <span>Subtotal</span>
            <span>₹${subtotal}</span>
        </div>
        <div class="summary-row">
            <span>Shipping</span>
            <span>${shipping === 0 ? 'FREE' : '₹' + shipping}</span>
        </div>
        ${shipping > 0 ? `<p style="font-size: 0.85rem; color: var(--gray); margin: 0.5rem 0;">Add ₹${2000 - subtotal} more for free shipping</p>` : ''}
        <div class="summary-row total">
            <span>Total</span>
            <span>₹${total}</span>
        </div>
        <button class="btn btn-primary btn-block" onclick="proceedToCheckout()">
            Proceed to Checkout
        </button>
    `;
}

function updateQuantity(productId, change) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;
    
    const newQuantity = item.quantity + change;
    
    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }
    
    if (newQuantity > item.stock) {
        showToast('Cannot exceed available stock');
        return;
    }
    
    item.quantity = newQuantity;
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    renderCart();
    showToast('Item removed from cart');
}

function proceedToCheckout() {
    if (!currentUser) {
        showToast('Please login to checkout');
        navigateTo('login');
        return;
    }
    navigateTo('checkout');
}

function renderCheckout() {
    const checkoutItems = document.getElementById('checkout-items');
    const checkoutSummary = document.getElementById('checkout-summary');
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal > 2000 ? 0 : 99;
    const total = subtotal + shipping;
    
    checkoutItems.innerHTML = cart.map(item => `
        <div class="checkout-item">
            <span>${item.name} x ${item.quantity}</span>
            <span>₹${item.price * item.quantity}</span>
        </div>
    `).join('');
    
    checkoutSummary.innerHTML = `
        <div class="summary-row">
            <span>Subtotal</span>
            <span>₹${subtotal}</span>
        </div>
        <div class="summary-row">
            <span>Shipping</span>
            <span>${shipping === 0 ? 'FREE' : '₹' + shipping}</span>
        </div>
        <div class="summary-row total">
            <span>Total</span>
            <span>₹${total}</span>
        </div>
    `;
}

async function placeOrder(event) {
    event.preventDefault();
    
    if (!currentUser) {
        showToast('Please login to place order');
        return;
    }
    
    const form = event.target;
    const formData = new FormData(form);
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = subtotal > 2000 ? 0 : 99;
    const total = subtotal + shipping;
    
    const orderData = {
        items: cart,
        total: total,
        shipping_address: {
            name: formData.get('name'),
            email: formData.get('email'),
            address: formData.get('address'),
            city: formData.get('city'),
            state: formData.get('state'),
            zip: formData.get('zip'),
            phone: formData.get('phone')
        }
    };
    
    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(orderData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            cart = [];
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartBadge();
            showToast('Order placed successfully!');
            form.reset();
            navigateTo('dashboard');
        } else {
            showToast(data.message || 'Failed to place order');
        }
    } catch (error) {
        console.error('Failed to place order:', error);
        showToast('Failed to place order');
    }
}

async function handleSignup(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    try {
        const response = await fetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                username: formData.get('username'),
                email: formData.get('email'),
                password: formData.get('password')
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            updateNavigation();
            showToast('Account created successfully!');
            form.reset();
            navigateTo('home');
        } else {
            showToast(data.message || 'Signup failed');
        }
    } catch (error) {
        console.error('Signup failed:', error);
        showToast('Signup failed');
    }
}

async function handleLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                username: formData.get('username'),
                password: formData.get('password')
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            await loadWishlist();
            await loadNotifications();
            updateNavigation();
            showToast('Login successful!');
            form.reset();
            navigateTo('home');
        } else {
            showToast(data.message || 'Login failed');
        }
    } catch (error) {
        console.error('Login failed:', error);
        showToast('Login failed');
    }
}
async function logout() {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST',
            credentials: 'include'
        });
        const data = await response.json();
        if (data.success) {
            currentUser = null;
            wishlist = [];
            notifications = [];
            // CLEAR THE CART ON LOGOUT
            cart = [];
            localStorage.setItem('cart', JSON.stringify(cart));
            updateNavigation();
            updateWishlistBadge();
            updateNotificationBadge();
            updateCartBadge();
            showToast('Logged out successfully');
            navigateTo('home');
        }
    } catch (error) {
        console.error('Logout failed:', error);
        showToast('Logout failed');
    }
}
async function loadDashboard() {
    if (!currentUser) {
        navigateTo('login');
        return;
    }
    
    if (currentUser.role === 'admin') {
        await loadAdminDashboard();
    } else {
        await loadUserDashboard();
    }
}

async function loadAdminDashboard() {
    showDashboardSection('overview');
    
    try {
        const [analyticsRes, ordersRes, usersRes] = await Promise.all([
            fetch('/api/admin/analytics', { credentials: 'include' }),
            fetch('/api/orders', { credentials: 'include' }),
            fetch('/api/admin/users', { credentials: 'include' })
        ]);
        
        const analyticsData = await analyticsRes.json();
        const ordersData = await ordersRes.json();
        const usersData = await usersRes.json();
        
        if (analyticsData.success) {
            renderAdminStats(analyticsData.analytics);
        }
        
        if (ordersData.success) {
            renderAdminOrders(ordersData.orders);
        }
        
        if (usersData.success) {
            renderAdminUsers(usersData.users);
        }
    } catch (error) {
        console.error('Failed to load admin dashboard:', error);
    }
}

function renderAdminStats(analytics) {
    const statsContainer = document.getElementById('admin-stats');
    if (!statsContainer) return;

    statsContainer.innerHTML = `
        <div class="stat-card">
            <i class="fas fa-rupee-sign"></i>
            <h3>₹${analytics.total_revenue}</h3>
            <div class="stat-label">Total Revenue</div>
        </div>
        <div class="stat-card">
            <i class="fas fa-shopping-bag"></i>
            <h3>${analytics.total_orders}</h3>
            <div class="stat-label">Total Orders</div>
        </div>
        <div class="stat-card">
            <i class="fas fa-users"></i>
            <h3>${analytics.total_users}</h3>
            <div class="stat-label">Total Users</div>
        </div>
        <div class="stat-card">
            <i class="fas fa-box"></i>
            <h3>${analytics.total_products}</h3>
            <div class="stat-label">Total Products</div>
        </div>
    `;
}

function renderAdminOrders(orders) {
    const container = document.getElementById('admin-orders-list');
    if (!container) return;

    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>View</th>
                </tr>
            </thead>
            <tbody>
                ${orders.map(order => `
                    <tr>
                        <td>#${order.id}</td>
                        <td>${order.username}</td>
                        <td>${order.items.length}</td>
                        <td>₹${order.total}</td>
                        <td>
                            <select onchange="changeOrderStatus(${order.id}, this.value)">
                                <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                                <option value="on the way" ${order.status === 'on the way' ? 'selected' : ''}>On the way</option>
                                <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                            </select>
                        </td>
                        <td>${new Date(order.created_at).toLocaleDateString()}</td>
                        <td><button class="btn btn-secondary" onclick="showOrderDetails(${order.id})">View</button></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div id="admin-order-details-modal" class="modal" style="display:none;">
            <div class="modal-content" style="max-width:600px;">
                <button class="modal-close" onclick="closeOrderDetails()">×</button>
                <div id="admin-order-details-body"></div>
            </div>
        </div>
    `;
}

async function changeOrderStatus(orderId, status) {
    await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status })
    });
    loadAdminDashboard(); // Refreshes admin view
}

function showOrderDetails(orderId) {
    fetch('/api/orders')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const order = data.orders.find(o => o.id == orderId);
                if (!order) return;
                const body = document.getElementById('admin-order-details-body');
                body.innerHTML = `
                    <h3>Order #${order.id} Details</h3>
                    <div>
                        <strong>Customer:</strong> ${order.username}<br>
                        <strong>Status:</strong> ${order.status}<br>
                        <strong>Placed on:</strong> ${new Date(order.created_at).toLocaleString()}<br>
                        <strong>Total:</strong> ₹${order.total}
                    </div>
                    <hr>
                    <h4>Items:</h4>
                    <ul>
                        ${order.items.map(item => `
                            <li>
                                <strong>${item.name}</strong> × ${item.quantity} — ₹${item.price} each
                            </li>
                        `).join('')}
                    </ul>
                    <hr>
                    <h4>Shipping Address:</h4>
                    <div>
                        ${order.shipping_address.name}<br>
                        ${order.shipping_address.address}<br>
                        ${order.shipping_address.city}, ${order.shipping_address.state || ''} ${order.shipping_address.zip || order.shipping_address.pincode || ''}<br>
                        Phone: ${order.shipping_address.phone || ''}
                        Email: ${order.shipping_address.email || ''}
                    </div>
                `;
                document.getElementById('admin-order-details-modal').style.display = 'flex';
            }
        });
}
function closeOrderDetails() {
    document.getElementById('admin-order-details-modal').style.display = 'none';
}

function renderAdminUsers(users) {
    const container = document.getElementById('admin-users-list');
    if (!container) return;
    
    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                </tr>
            </thead>
            <tbody>
                ${users.map(user => `
                    <tr>
                        <td>${user.username}</td>
                        <td>${user.email}</td>
                        <td><span class="badge">${user.role}</span></td>
                        <td>${new Date(user.created_at).toLocaleDateString()}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

async function loadUserDashboard() {
    showDashboardSection('orders');
    
    try {
        const response = await fetch('/api/orders', { credentials: 'include' });
        const data = await response.json();
        
        if (data.success) {
            renderUserOrders(data.orders);
        }
    } catch (error) {
        console.error('Failed to load user orders:', error);
    }
}

function renderUserOrders(orders) {
    const container = document.getElementById('user-orders-list');
    if (!container) return;
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-bag"></i>
                <p>No orders yet</p>
                <button class="btn btn-primary" onclick="navigateTo('products')">Start Shopping</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = orders.map(order => `
        <div class="cart-item">
            <div style="flex: 1;">
                <h3 style="margin-bottom: 0.5rem;">Order #${order.id}</h3>
                <p style="color: var(--gray); margin-bottom: 0.5rem;">${order.items.length} items - ₹${order.total}</p>
                <p style="color: var(--gray); font-size: 0.9rem;">${new Date(order.created_at).toLocaleString()}</p>
                <span class="badge" style="margin-top: 0.5rem;">${order.status}</span>
            </div>
        </div>
    `).join('');
}

function showDashboardSection(section) {
    document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.dashboard-menu li').forEach(li => li.classList.remove('active'));
    
    const targetSection = document.getElementById(`dashboard-${section}`);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    const menuItem = document.querySelector(`.dashboard-menu li[onclick*="${section}"]`);
    if (menuItem) {
        menuItem.classList.add('active');
    }

    // If section is products, fetch and render products!
    if (section === 'products') {
        fetch('/api/products')
            .then(res => res.json())
            .then(data => {
                if (data.success) renderAdminProducts(data.products);
            });
    }
}

function showToast(message) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.notification-bell')) {
        const dropdown = document.getElementById('notification-dropdown');
        if (dropdown) {
            dropdown.classList.remove('active');
        }
    }
    
    if (!e.target.closest('.nav-search')) {
        const suggestions = document.getElementById('search-suggestions');
        if (suggestions) {
            suggestions.classList.remove('active');
        }
    }
});

window.addEventListener('DOMContentLoaded', init);
