// Supabase Configuration - Load from environment or fallback
// SECURITY WARNING: Never hardcode credentials here!
// Use environment variables instead

const SUPABASE_CONFIG = {
    URL: window.ENV?.SUPABASE_URL || 'https://vqhpfbjooffnkblfckso.supabase.co',
    ANON_KEY: window.ENV?.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxaHBmYmpvb2ZmbmtibGZja3NvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk5Nzc4NjUsImV4cCI6MjA4NTU1Mzg2NX0.CBwNiUxNjokkMzMv9tvLfZkBedKjU8sSxlwYH1x9DpY'
};

// Initialize Supabase
let supabase = null;

async function initializeSupabase() {
    // Create Supabase client
    const { createClient } = window.supabase;
    supabase = createClient(SUPABASE_CONFIG.URL, SUPABASE_CONFIG.ANON_KEY);
    
    // Check current session
    const { data } = await supabase.auth.getSession();
    return data.session;
}

// Auth Functions
async function signUp(email, password, userData) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: userData
        }
    });
    
    if (error) throw error;
    return data;
}

async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });
    
    if (error) throw error;
    return data;
}

async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
}

async function getCurrentUser() {
    const { data } = await supabase.auth.getUser();
    return data.user;
}

// Seller Functions
async function createSeller(userId, sellerData) {
    const { data, error } = await supabase
        .from('sellers')
        .insert([
            {
                user_id: userId,
                shop_name: sellerData.shopName,
                email: sellerData.email,
                phone: sellerData.phone,
                location: sellerData.location,
                bio: sellerData.bio || '',
                avatar_url: null,
                created_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

async function getSeller(userId) {
    const { data, error } = await supabase
        .from('sellers')
        .select('*')
        .eq('user_id', userId)
        .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
}

async function updateSeller(userId, sellerData) {
    const { data, error } = await supabase
        .from('sellers')
        .update(sellerData)
        .eq('user_id', userId)
        .select();
    
    if (error) throw error;
    return data[0];
}

// Product Functions
async function createProduct(userId, productData) {
    const { data, error } = await supabase
        .from('products')
        .insert([
            {
                seller_id: userId,
                title: productData.title,
                description: productData.description,
                price: productData.price,
                category: productData.category,
                condition: productData.condition,
                location: productData.location,
                images: productData.images || [],
                features: productData.features || [],
                created_at: new Date(),
                updated_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

async function getProducts(filters = {}) {
    let query = supabase
        .from('products')
        .select(`
            *,
            sellers(shop_name, avatar_url, rating)
        `)
        .order('created_at', { ascending: false });
    
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.location) query = query.eq('location', filters.location);
    if (filters.condition) query = query.eq('condition', filters.condition);
    if (filters.minPrice) query = query.gte('price', filters.minPrice);
    if (filters.maxPrice) query = query.lte('price', filters.maxPrice);
    
    const { data, error } = await query.limit(50);
    
    if (error) throw error;
    return data;
}

async function getProductById(productId) {
    const { data, error } = await supabase
        .from('products')
        .select(`
            *,
            sellers(shop_name, avatar_url, rating, email, phone, location)
        `)
        .eq('id', productId)
        .single();
    
    if (error) throw error;
    return data;
}

async function updateProduct(productId, productData) {
    const { data, error } = await supabase
        .from('products')
        .update({
            ...productData,
            updated_at: new Date()
        })
        .eq('id', productId)
        .select();
    
    if (error) throw error;
    return data[0];
}

async function deleteProduct(productId) {
    const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);
    
    if (error) throw error;
}

// Real-time Listeners
function subscribeToProducts(callback) {
    return supabase
        .channel('products')
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'products' },
            (payload) => callback(payload)
        )
        .subscribe();
}

function subscribeToUserProducts(userId, callback) {
    return supabase
        .channel(`user_products_${userId}`)
        .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'products', filter: `seller_id=eq.${userId}` },
            (payload) => callback(payload)
        )
        .subscribe();
}

// Favorites/Saved
async function saveProduct(userId, productId) {
    const { data, error } = await supabase
        .from('favorites')
        .insert([{ user_id: userId, product_id: productId }])
        .select();
    
    if (error && error.code !== '23505') throw error; // Ignore duplicate
    return data;
}

async function removeSavedProduct(userId, productId) {
    const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);
    
    if (error) throw error;
}

async function getSavedProducts(userId) {
    const { data, error } = await supabase
        .from('favorites')
        .select(`
            products(*)
        `)
        .eq('user_id', userId);
    
    if (error) throw error;
    return data;
}

// Orders
async function createOrder(userId, orderData) {
    const { data, error } = await supabase
        .from('orders')
        .insert([
            {
                buyer_id: userId,
                product_id: orderData.productId,
                seller_id: orderData.sellerId,
                quantity: orderData.quantity || 1,
                total_price: orderData.totalPrice,
                status: 'pending',
                created_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

async function getOrders(userId, contactType = 'buyer') {
    const field = contactType === 'buyer' ? 'buyer_id' : 'seller_id';
    const { data, error } = await supabase
        .from('orders')
        .select(`
            *,
            products(title, price, images),
            buyers:buyer_id(email),
            sellers:seller_id(shop_name, email)
        `)
        .eq(field, userId)
        .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
}

// Reviews
async function createReview(userId, productId, review) {
    const { data, error } = await supabase
        .from('reviews')
        .insert([
            {
                user_id: userId,
                product_id: productId,
                rating: review.rating,
                comment: review.comment,
                created_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

async function getProductReviews(productId) {
    const { data, error } = await supabase
        .from('reviews')
        .select(`
            *,
            users(email)
        `)
        .eq('product_id', productId)
        .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
}

// ========== MESSAGING & COMMUNICATION ==========

// Send message
async function sendMessage(senderId, recipientId, message, messageType = 'text') {
    const { data, error } = await supabase
        .from('messages')
        .insert([
            {
                sender_id: senderId,
                recipient_id: recipientId,
                message_content: message,
                message_type: messageType,
                is_read: false,
                created_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

// Get conversation between two users
async function getConversation(userId1, userId2) {
    const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${userId1},recipient_id.eq.${userId2}),and(sender_id.eq.${userId2},recipient_id.eq.${userId1})`)
        .order('created_at', { ascending: true });
    
    if (error) throw error;
    return data;
}

// Subscribe to real-time messages
function subscribeToMessages(userId, callback) {
    return supabase
        .channel(`messages_${userId}`)
        .on(
            'postgres_changes',
            { 
                event: '*', 
                schema: 'public', 
                table: 'messages',
                filter: `recipient_id=eq.${userId}`
            },
            (payload) => callback(payload)
        )
        .subscribe();
}

// Mark message as read
async function markMessageAsRead(messageId) {
    const { error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('id', messageId);
    
    if (error) throw error;
}

// Get unread message count
async function getUnreadCount(userId) {
    const { count, error } = await supabase
        .from('messages')
        .select('*', { count: 'exact' })
        .eq('recipient_id', userId)
        .eq('is_read', false);
    
    if (error) throw error;
    return count;
}

// ========== NOTIFICATIONS ==========

// Create notification
async function createNotification(userId, title, message, notificationType, relatedId = null) {
    const { data, error } = await supabase
        .from('notifications')
        .insert([
            {
                user_id: userId,
                title: title,
                message: message,
                type: notificationType,
                related_id: relatedId,
                is_read: false,
                created_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

// Get user notifications
async function getNotifications(userId, limit = 20) {
    const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);
    
    if (error) throw error;
    return data;
}

// Subscribe to real-time notifications
function subscribeToNotifications(userId, callback) {
    return supabase
        .channel(`notifications_${userId}`)
        .on(
            'postgres_changes',
            { 
                event: 'INSERT', 
                schema: 'public', 
                table: 'notifications',
                filter: `user_id=eq.${userId}`
            },
            (payload) => callback(payload)
        )
        .subscribe();
}

// Mark notification as read
async function markNotificationAsRead(notificationId) {
    const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
    
    if (error) throw error;
}

// ========== PRODUCT REAL-TIME UPDATES ==========

// Subscribe to all product changes (create, update, delete)
function subscribeToAllProductChanges(callback) {
    return supabase
        .channel('all_products_changes')
        .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'products' },
            (payload) => callback({ type: 'INSERT', data: payload.new })
        )
        .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'products' },
            (payload) => callback({ type: 'UPDATE', data: payload.new })
        )
        .on(
            'postgres_changes',
            { event: 'DELETE', schema: 'public', table: 'products' },
            (payload) => callback({ type: 'DELETE', data: payload.old })
        )
        .subscribe();
}

// Subscribe to specific category product changes
function subscribeToCategory(category, callback) {
    return supabase
        .channel(`category_${category}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'products',
                filter: `category=eq.${category}`
            },
            (payload) => callback(payload)
        )
        .subscribe();
}

// Subscribe to specific location product changes
function subscribeToLocation(location, callback) {
    return supabase
        .channel(`location_${location}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: 'products',
                filter: `location=eq.${location}`
            },
            (payload) => callback(payload)
        )
        .subscribe();
}

// ========== ADMIN FUNCTIONS ==========

// Get all sellers (admin only)
async function getAllSellers(limit = 100) {
    const { data, error } = await supabase
        .from('sellers')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
    
    if (error) throw error;
    return data;
}

// Get platform statistics (admin only)
async function getPlatformStats() {
    const { data: sellers, error: sellersError } = await supabase
        .from('sellers')
        .select('id', { count: 'exact' });
    
    const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id', { count: 'exact' });
    
    const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('id', { count: 'exact' });
    
    if (sellersError || productsError || ordersError) {
        throw new Error('Error fetching statistics');
    }
    
    return {
        total_sellers: sellers?.length || 0,
        total_products: products?.length || 0,
        total_orders: orders?.length || 0
    };
}

// Flag/report product (admin purpose)
async function reportProduct(productId, reason, reportedBy) {
    const { data, error } = await supabase
        .from('reports')
        .insert([
            {
                product_id: productId,
                reason: reason,
                reported_by: reportedBy,
                status: 'pending',
                created_at: new Date()
            }
        ])
        .select();
    
    if (error) throw error;
    return data[0];
}

// Get admin reports
async function getReports(status = null) {
    let query = supabase
        .from('reports')
        .select(`
            *,
            products(title, price),
            sellers(shop_name, email)
        `)
        .order('created_at', { ascending: false });
    
    if (status) query = query.eq('status', status);
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data;
}

// Export for use in HTML files
window.supabaseConfig = {
    initializeSupabase,
    signUp,
    signIn,
    signOut,
    getCurrentUser,
    createSeller,
    getSeller,
    updateSeller,
    createProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    subscribeToProducts,
    subscribeToUserProducts,
    subscribeToAllProductChanges,
    subscribeToCategory,
    subscribeToLocation,
    saveProduct,
    removeSavedProduct,
    getSavedProducts,
    createOrder,
    getOrders,
    createReview,
    getProductReviews,
    sendMessage,
    getConversation,
    subscribeToMessages,
    markMessageAsRead,
    getUnreadCount,
    createNotification,
    getNotifications,
    subscribeToNotifications,
    markNotificationAsRead,
    getAllSellers,
    getPlatformStats,
    reportProduct,
    getReports,
    trackProductView
};
