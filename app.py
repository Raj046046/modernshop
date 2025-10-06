from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import json
import os
from datetime import datetime, timedelta
import secrets

app = Flask(__name__, static_folder='.')
app.secret_key = os.environ.get('SESSION_SECRET', secrets.token_hex(32))
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=7)
CORS(app, supports_credentials=True)

DATA_FILE = 'data.json'

PRODUCTS = [
    {'id': 1, 'name': 'Premium Cotton T-Shirt', 'category': 'Clothing', 'price': 799, 'description': 'Soft premium cotton t-shirt available in multiple colors. Perfect for daily wear with breathable fabric.', 'image': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400', 'stock': 50, 'featured': True, 'rating': 4.5, 'reviews_count': 128},
    {'id': 2, 'name': 'Formal Dress Shirt', 'category': 'Clothing', 'price': 1499, 'description': 'Classic formal shirt perfect for office wear. Wrinkle-free fabric ensures you look sharp all day.', 'image': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400', 'stock': 55, 'featured': True, 'rating': 4.7, 'reviews_count': 95},
    {'id': 3, 'name': 'Casual Polo Shirt', 'category': 'Clothing', 'price': 1199, 'description': 'Comfortable polo shirt for casual outings. Features a modern fit and stylish design.', 'image': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400', 'stock': 60, 'featured': True, 'rating': 4.3, 'reviews_count': 76},
    {'id': 4, 'name': 'Graphic Print T-Shirt', 'category': 'Clothing', 'price': 899, 'description': 'Trendy graphic print t-shirt with unique designs. Express your style with bold graphics.', 'image': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400', 'stock': 5, 'featured': False, 'rating': 4.2, 'reviews_count': 54},
    {'id': 5, 'name': 'Slim Fit Jeans', 'category': 'Jeans & Trousers', 'price': 1899, 'description': 'Comfortable slim fit denim jeans. Modern cut that flatters your silhouette.', 'image': 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400', 'stock': 50, 'featured': True, 'rating': 4.6, 'reviews_count': 142},
    {'id': 6, 'name': 'Straight Fit Jeans', 'category': 'Jeans & Trousers', 'price': 1799, 'description': 'Classic straight fit jeans. Timeless style that works for any occasion.', 'image': 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400', 'stock': 55, 'featured': True, 'rating': 4.4, 'reviews_count': 89},
    {'id': 7, 'name': 'Skinny Jeans', 'category': 'Jeans & Trousers', 'price': 1999, 'description': 'Modern skinny fit jeans. Sleek and contemporary design.', 'image': 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=400', 'stock': 3, 'featured': False, 'rating': 4.1, 'reviews_count': 67},
    {'id': 8, 'name': 'Classic White Sneakers', 'category': 'Footwear', 'price': 2499, 'description': 'Comfortable white sneakers perfect for everyday wear. Versatile design matches any outfit.', 'image': 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400', 'stock': 50, 'featured': True, 'rating': 4.8, 'reviews_count': 203},
    {'id': 9, 'name': 'Sport Running Shoes', 'category': 'Footwear', 'price': 3499, 'description': 'High-performance running shoes for athletes. Advanced cushioning for maximum comfort.', 'image': 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400', 'stock': 55, 'featured': True, 'rating': 4.9, 'reviews_count': 156},
    {'id': 10, 'name': 'Casual Loafers', 'category': 'Footwear', 'price': 2299, 'description': 'Elegant loafers for casual wear. Slip-on convenience with sophisticated style.', 'image': 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=400', 'stock': 60, 'featured': False, 'rating': 4.3, 'reviews_count': 88},
    {'id': 11, 'name': 'Denim Jacket', 'category': 'Outerwear', 'price': 3999, 'description': 'Stylish denim jacket for all seasons. Classic design that never goes out of style.', 'image': 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400', 'stock': 45, 'featured': True, 'rating': 4.5, 'reviews_count': 112},
    {'id': 12, 'name': 'Leather Jacket', 'category': 'Outerwear', 'price': 7999, 'description': 'Premium leather jacket for a bold look. Genuine leather with modern cut.', 'image': 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400', 'stock': 30, 'featured': True, 'rating': 4.9, 'reviews_count': 167},
    {'id': 13, 'name': 'Black Leather Backpack', 'category': 'Accessories', 'price': 1999, 'description': 'Premium leather backpack with multiple compartments. Professional and functional.', 'image': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400', 'stock': 40, 'featured': False, 'rating': 4.4, 'reviews_count': 94},
    {'id': 14, 'name': 'Polarized Sunglasses', 'category': 'Accessories', 'price': 1499, 'description': 'UV protection polarized sunglasses. Reduces glare for clear vision.', 'image': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400', 'stock': 60, 'featured': False, 'rating': 4.2, 'reviews_count': 71},
    {'id': 15, 'name': 'Wireless Headphones', 'category': 'Electronics', 'price': 4999, 'description': 'Premium wireless headphones with noise cancellation. Superior sound quality with long battery life.', 'image': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', 'stock': 35, 'featured': True, 'rating': 4.7, 'reviews_count': 189},
    {'id': 16, 'name': 'Bluetooth Earbuds', 'category': 'Electronics', 'price': 2999, 'description': 'True wireless earbuds with charging case. Compact and convenient.', 'image': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', 'stock': 50, 'featured': False, 'rating': 4.5, 'reviews_count': 145},
    {'id': 17, 'name': 'Yoga Mat', 'category': 'Sports & Fitness', 'price': 1299, 'description': 'Non-slip yoga mat with extra thickness. Comfortable for all exercises.', 'image': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400', 'stock': 55, 'featured': False, 'rating': 4.3, 'reviews_count': 102},
    {'id': 18, 'name': 'Gym Bag', 'category': 'Sports & Fitness', 'price': 1499, 'description': 'Spacious gym bag with shoe compartment. Organized storage for workout gear.', 'image': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400', 'stock': 45, 'featured': False, 'rating': 4.1, 'reviews_count': 78}
]

def load_data():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r') as f:
            data = json.load(f)
            if 'wishlists' not in data:
                data['wishlists'] = {}
            if 'reviews' not in data:
                data['reviews'] = {}
            if 'notifications' not in data:
                data['notifications'] = {}
            return data
    return {
        'users': {
            'Raj': {
                'username': 'Raj',
                'password': generate_password_hash('2810'),
                'email': 'admin@shop.com',
                'role': 'admin',
                'created_at': datetime.now().isoformat()
            }
        },
        'products': PRODUCTS,
        'orders': [],
        'wishlists': {},
        'reviews': {},
        'notifications': {}
    }

def save_data(data):
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=2)

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if not username or not email or not password:
        return jsonify({'success': False, 'message': 'All fields are required'}), 400
    
    db_data = load_data()
    
    if username in db_data['users']:
        return jsonify({'success': False, 'message': 'Username already exists'}), 400
    
    for user_data in db_data['users'].values():
        if user_data.get('email') == email:
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
    
    db_data['users'][username] = {
        'username': username,
        'password': generate_password_hash(password),
        'email': email,
        'role': 'user',
        'created_at': datetime.now().isoformat()
    }
    
    db_data['wishlists'][username] = []
    
    save_data(db_data)
    
    session['username'] = username
    session['role'] = 'user'
    session.permanent = True
    
    return jsonify({
        'success': True,
        'message': 'Account created successfully',
        'user': {'username': username, 'email': email, 'role': 'user'}
    })

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'success': False, 'message': 'Username and password required'}), 400
    
    db_data = load_data()
    
    if username not in db_data['users']:
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
    
    user = db_data['users'][username]
    
    if not check_password_hash(user['password'], password):
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
    
    session['username'] = username
    session['role'] = user['role']
    session.permanent = True
    
    return jsonify({
        'success': True,
        'message': 'Login successful',
        'user': {
            'username': user['username'],
            'email': user['email'],
            'role': user['role']
        }
    })

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'success': True, 'message': 'Logged out successfully'})

@app.route('/api/current-user', methods=['GET'])
def current_user():
    if 'username' in session:
        db_data = load_data()
        user = db_data['users'].get(session['username'])
        if user:
            return jsonify({
                'success': True,
                'user': {
                    'username': user['username'],
                    'email': user['email'],
                    'role': user['role']
                }
            })
    return jsonify({'success': False, 'user': None})

@app.route('/api/products', methods=['GET'])
def get_products():
    data = load_data()
    category = request.args.get('category')
    search = request.args.get('search', '').lower()
    
    products = data['products']
    
    if category and category != 'all':
        products = [p for p in products if p['category'].lower() == category.lower()]
    
    if search:
        products = [p for p in products if search in p['name'].lower() or search in p['description'].lower()]
    
    return jsonify({'success': True, 'products': products})

@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_product(product_id):
    data = load_data()
    product = next((p for p in data['products'] if p['id'] == product_id), None)
    
    if product:
        product_reviews = data.get('reviews', {}).get(str(product_id), [])
        return jsonify({'success': True, 'product': product, 'reviews': product_reviews})
    return jsonify({'success': False, 'message': 'Product not found'}), 404

@app.route('/api/wishlist', methods=['GET'])
def get_wishlist():
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login'}), 401
    
    db_data = load_data()
    username = session['username']
    wishlist_ids = db_data.get('wishlists', {}).get(username, [])
    wishlist_products = [p for p in db_data['products'] if p['id'] in wishlist_ids]
    
    return jsonify({'success': True, 'wishlist': wishlist_products})

@app.route('/api/wishlist/<int:product_id>', methods=['POST'])
def add_to_wishlist(product_id):
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login'}), 401
    
    db_data = load_data()
    username = session['username']
    
    if username not in db_data.get('wishlists', {}):
        db_data['wishlists'][username] = []
    
    if product_id not in db_data['wishlists'][username]:
        db_data['wishlists'][username].append(product_id)
        save_data(db_data)
        return jsonify({'success': True, 'message': 'Added to wishlist'})
    
    return jsonify({'success': False, 'message': 'Already in wishlist'})

@app.route('/api/wishlist/<int:product_id>', methods=['DELETE'])
def remove_from_wishlist(product_id):
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login'}), 401
    
    db_data = load_data()
    username = session['username']
    
    if username in db_data.get('wishlists', {}) and product_id in db_data['wishlists'][username]:
        db_data['wishlists'][username].remove(product_id)
        save_data(db_data)
        return jsonify({'success': True, 'message': 'Removed from wishlist'})
    
    return jsonify({'success': False, 'message': 'Not in wishlist'})

@app.route('/api/reviews/<int:product_id>', methods=['GET'])
def get_reviews(product_id):
    db_data = load_data()
    reviews = db_data.get('reviews', {}).get(str(product_id), [])
    return jsonify({'success': True, 'reviews': reviews})

@app.route('/api/reviews/<int:product_id>', methods=['POST'])
def add_review(product_id):
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login to review'}), 401
    
    review_data = request.json
    db_data = load_data()
    
    if str(product_id) not in db_data.get('reviews', {}):
        db_data['reviews'][str(product_id)] = []
    
    new_review = {
        'username': session['username'],
        'rating': review_data.get('rating', 5),
        'comment': review_data.get('comment', ''),
        'created_at': datetime.now().isoformat()
    }
    
    db_data['reviews'][str(product_id)].append(new_review)
    save_data(db_data)
    
    return jsonify({'success': True, 'message': 'Review added successfully', 'review': new_review})

@app.route('/api/notifications', methods=['GET'])
def get_notifications():
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login'}), 401
    
    db_data = load_data()
    username = session['username']
    notifications = db_data.get('notifications', {}).get(username, [])
    
    return jsonify({'success': True, 'notifications': notifications})

@app.route('/api/notifications/mark-read', methods=['POST'])
def mark_notifications_read():
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login'}), 401
    
    db_data = load_data()
    username = session['username']
    
    if username in db_data.get('notifications', {}):
        for notif in db_data['notifications'][username]:
            notif['read'] = True
        save_data(db_data)
    
    return jsonify({'success': True, 'message': 'Notifications marked as read'})

@app.route('/api/admin/products', methods=['POST'])
def add_product():
    if 'username' not in session or session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    product_data = request.json
    data = load_data()
    
    new_id = max([p['id'] for p in data['products']], default=0) + 1
    
    new_product = {
        'id': new_id,
        'name': product_data.get('name'),
        'category': product_data.get('category'),
        'price': float(product_data.get('price', 0)),
        'description': product_data.get('description'),
        'image': product_data.get('image'),
        'stock': int(product_data.get('stock', 0)),
        'featured': product_data.get('featured', False),
        'rating': 0,
        'reviews_count': 0
    }
    
    data['products'].append(new_product)
    save_data(data)
    
    return jsonify({'success': True, 'message': 'Product added successfully', 'product': new_product})

@app.route('/api/admin/products/<int:product_id>', methods=['PUT'])
def update_product(product_id):
    if 'username' not in session or session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    product_data = request.json
    data = load_data()
    
    product = next((p for p in data['products'] if p['id'] == product_id), None)
    
    if not product:
        return jsonify({'success': False, 'message': 'Product not found'}), 404
    
    product['name'] = product_data.get('name', product['name'])
    product['category'] = product_data.get('category', product['category'])
    product['price'] = float(product_data.get('price', product['price']))
    product['description'] = product_data.get('description', product['description'])
    product['image'] = product_data.get('image', product['image'])
    product['stock'] = int(product_data.get('stock', product['stock']))
    product['featured'] = product_data.get('featured', product['featured'])
    
    save_data(data)
    
    return jsonify({'success': True, 'message': 'Product updated successfully', 'product': product})

@app.route('/api/admin/products/<int:product_id>', methods=['DELETE'])
def delete_product(product_id):
    if 'username' not in session or session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    data = load_data()
    data['products'] = [p for p in data['products'] if p['id'] != product_id]
    save_data(data)
    
    return jsonify({'success': True, 'message': 'Product deleted successfully'})

@app.route('/api/orders', methods=['POST'])
def create_order():
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Please login to place order'}), 401
    
    order_data = request.json
    data = load_data()
    username = session['username']
    
    new_order = {
        'id': len(data['orders']) + 1,
        'username': username,
        'items': order_data.get('items', []),
        'total': order_data.get('total', 0),
        'shipping_address': order_data.get('shipping_address', {}),
        'status': 'pending',
        'created_at': datetime.now().isoformat()
    }
    
    data['orders'].append(new_order)
    
    if username not in data.get('notifications', {}):
        data['notifications'][username] = []
    
    data['notifications'][username].append({
        'id': len(data['notifications'][username]) + 1,
        'message': f'Order #{new_order["id"]} placed successfully',
        'type': 'success',
        'read': False,
        'created_at': datetime.now().isoformat()
    })
    
    save_data(data)
    
    return jsonify({'success': True, 'message': 'Order placed successfully', 'order': new_order})

@app.route('/api/admin/orders/<int:order_id>/status', methods=['PUT'])
def update_order_status(order_id):
    if 'username' not in session or session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403

    data = load_data()
    order = next((o for o in data['orders'] if o['id'] == order_id), None)
    if not order:
        return jsonify({'success': False, 'message': 'Order not found'}), 404

    status = request.json.get('status')
    if status not in ['pending', 'on the way', 'delivered']:
        return jsonify({'success': False, 'message': 'Invalid status'}), 400

    order['status'] = status
    save_data(data)
    return jsonify({'success': True, 'message': 'Order status updated', 'order': order})

@app.route('/api/orders', methods=['GET'])
def get_orders():
    if 'username' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'}), 401
    
    data = load_data()
    
    if session.get('role') == 'admin':
        orders = data['orders']
    else:
        orders = [o for o in data['orders'] if o['username'] == session['username']]
    
    return jsonify({'success': True, 'orders': orders})

@app.route('/api/admin/users', methods=['GET'])
def get_users():
    if 'username' not in session or session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    data = load_data()
    users = []
    
    for username, user_data in data['users'].items():
        users.append({
            'username': user_data['username'],
            'email': user_data['email'],
            'role': user_data['role'],
            'created_at': user_data.get('created_at', '')
        })
    
    return jsonify({'success': True, 'users': users})

@app.route('/api/admin/analytics', methods=['GET'])
def get_analytics():
    if 'username' not in session or session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Unauthorized'}), 403
    
    data = load_data()
    
    total_revenue = sum(order['total'] for order in data['orders'])
    total_orders = len(data['orders'])
    total_users = len([u for u in data['users'].values() if u['role'] == 'user'])
    total_products = len(data['products'])
    
    product_sales = {}
    for order in data['orders']:
        for item in order['items']:
            product_name = item['name']
            product_sales[product_name] = product_sales.get(product_name, 0) + item['quantity']
    
    top_products = sorted(product_sales.items(), key=lambda x: x[1], reverse=True)[:5]
    
    monthly_sales = {}
    for order in data['orders']:
        month = order['created_at'][:7]
        monthly_sales[month] = monthly_sales.get(month, 0) + order['total']
    
    low_stock_products = [p for p in data['products'] if p['stock'] < 10]
    
    return jsonify({
        'success': True,
        'analytics': {
            'total_revenue': total_revenue,
            'total_orders': total_orders,
            'total_users': total_users,
            'total_products': total_products,
            'top_products': top_products,
            'monthly_sales': monthly_sales,
            'low_stock_products': low_stock_products
        }
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
