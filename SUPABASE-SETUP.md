# Soko Yetu - Supabase Setup Guide

## Setup Instructions

### 1. Create Tables in Supabase

1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Go to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Copy and paste the entire content of `database-schema.sql` file
6. Click **Run**

This will create all necessary tables with proper relationships and security policies.

### 2. File Structure

```
/workspaces/soko-yetu/
├── index.html                 # Main marketplace page
├── seller.html               # Seller portal
├── supabase-config.js        # Supabase configuration & functions
├── database-schema.sql       # Database setup SQL
└── SUPABASE-SETUP.md         # This file
```

### 3. Real-Time Features Enabled

The following features now use real-time Supabase:

#### Authentication
- ✅ User registration with validation
- ✅ Email/Password login
- ✅ Session persistence
- ✅ Logout functionality

#### Seller Features
- ✅ Create seller profiles
- ✅ Add products to inventory
- ✅ Real-time product updates
- ✅ Product management (edit/delete)

#### Buyer Features
- ✅ Browse products from database
- ✅ Search and filter products
- ✅ Save favorite products
- ✅ View seller information

#### Real-Time Sync
- ✅ Products update instantly across all users
- ✅ Seller profiles sync in real-time
- ✅ Orders sync automatically

### 4. Database Tables

#### `sellers`
- `id` - UUID (primary key)
- `user_id` - Links to auth.users
- `shop_name` - Seller business name
- `email` - Contact email
- `phone` - Contact phone
- `location` - Business location
- `bio` - Shop description
- `avatar_url` - Profile picture
- `rating` - Average seller rating
- `verified` - Verification status
- Timestamps: `created_at`, `updated_at`

#### `products`
- `id` - UUID (primary key)
- `seller_id` - Links to sellers
- `title` - Product name
- `description` - Product details
- `price` - Product price
- `category` - Product category
- `condition` - Item condition (new/used/like-new)
- `location` - Item location
- `images` - JSON array of image URLs
- `features` - JSON array of features
- `status` - Product status (active/sold/hidden)
- Timestamps: `created_at`, `updated_at`

#### `favorites`
- `id` - UUID (primary key)
- `user_id` - Links to auth.users
- `product_id` - Links to products
- Unique constraint on (user_id, product_id)

#### `orders`
- `id` - UUID (primary key)
- `buyer_id` - Links to auth.users
- `product_id` - Links to products
- `seller_id` - Links to sellers
- `quantity` - Number of items
- `total_price` - Order total
- `status` - Order status (pending/confirmed/shipped/delivered)
- Timestamps: `created_at`, `updated_at`

#### `reviews`
- `id` - UUID (primary key)
- `user_id` - Links to auth.users
- `product_id` - Links to products
- `seller_id` - Links to sellers
- `rating` - 1-5 stars
- `comment` - Review text
- `created_at` - Timestamp

### 5. Using Supabase Functions

All Supabase functions are available via `window.supabaseConfig`:

```javascript
// Authentication
await window.supabaseConfig.initializeSupabase();
await window.supabaseConfig.signUp(email, password, userData);
await window.supabaseConfig.signIn(email, password);
await window.supabaseConfig.signOut();
await window.supabaseConfig.getCurrentUser();

// Sellers
await window.supabaseConfig.createSeller(userId, sellerData);
await window.supabaseConfig.getSeller(userId);
await window.supabaseConfig.updateSeller(userId, sellerData);

// Products
await window.supabaseConfig.createProduct(userId, productData);
await window.supabaseConfig.getProducts(filters);
await window.supabaseConfig.getProductById(productId);
await window.supabaseConfig.updateProduct(productId, productData);
await window.supabaseConfig.deleteProduct(productId);

// Favorites
await window.supabaseConfig.saveProduct(userId, productId);
await window.supabaseConfig.removeSavedProduct(userId, productId);
await window.supabaseConfig.getSavedProducts(userId);

// Real-time listeners
window.supabaseConfig.subscribeToProducts(callback);
window.supabaseConfig.subscribeToUserProducts(userId, callback);

// Orders
await window.supabaseConfig.createOrder(userId, orderData);
await window.supabaseConfig.getOrders(userId, contactType);

// Reviews
await window.supabaseConfig.createReview(userId, productId, reviewData);
await window.supabaseConfig.getProductReviews(productId);
```

### 6. Testing the Setup

1. Start the local server:
   ```bash
   cd /workspaces/soko-yetu
   python3 -m http.server 8000
   ```

2. Open http://localhost:8000

3. Test seller registration:
   - Click "Sell" button
   - Go to Register tab
   - Fill in details
   - Submit

4. Test login:
   - Use registered email/password

5. Test product creation:
   - Login as seller
   - Go to "Add Product"
   - Submit product

### 7. Environment Variables

Your Supabase credentials are stored in `supabase-config.js`:
- **URL**: https://vqhpfbjooffnkblfckso.supabase.co
- **Anon Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

⚠️ **Security Note**: In production, never commit the anon key to public repositories. Use environment variables instead.

### 8. Troubleshooting

**Error: "Cannot read property 'supabaseConfig' of undefined"**
- Make sure `supabase-config.js` loads before your code
- Check browser console for script loading errors

**Error: "Row level security violation"**
- RLS policies may be too restrictive
- Check Supabase dashboard > Authentication > Row Level Security

**Products not appearing**
- Ensure seller is verified or adjust RLS policies
- Check browser console for errors

**Real-time not working**
- Enable real-time in Supabase: Dashboard > Database > realtime
- Make sure to call `subscribeToProducts()` in your code

### 9. Security Features

- ✅ Row-Level Security (RLS) enabled on all tables
- ✅ Users can only access/modify their own data
- ✅ Sellers can only manage their own products
- ✅ Password hashing handled by Supabase Auth
- ✅ JWT tokens for session management

### 10. Next Steps

1. Configure authentication email templates
2. Set up storage for product images
3. Add payment integration (PesaPal/Stripe)
4. Set up email notifications
5. Create admin dashboard
6. Add additional features (messaging, ratings, etc.)

## Support

For issues or questions:
- Supabase Docs: https://supabase.com/docs
- Discord: https://discord.supabase.com
- Email: globalventures809@gmail.com
