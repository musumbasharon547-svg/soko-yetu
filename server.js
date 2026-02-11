#!/usr/bin/env node

/**
 * Secure Server for Soko Yetu
 * 
 * Loads credentials from .env securely
 * Serves frontend via API instead of hardcoding
 * Keeps service role key server-side only
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 8000;
const HOST = 'localhost';

// Safe config for frontend
const publicConfig = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    APP_NAME: process.env.APP_NAME || 'Soko Yetu'
};

// Full config for backend (never expose SERVICE_ROLE_KEY to frontend)
const fullConfig = {
    ...publicConfig,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY
};

// Validate config
if (!publicConfig.SUPABASE_URL || !publicConfig.SUPABASE_ANON_KEY) {
    console.error('❌ ERROR: Missing Supabase credentials in .env file');
    process.exit(1);
}

console.log('✅ Configuration loaded');
console.log(`🔐 Service Role Key: ${fullConfig.SUPABASE_SERVICE_ROLE_KEY ? 'Present' : 'Not configured'}`);

// Create server
const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname;
    
    // CORS headers
    const setCorsHeaders = () => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    };
    
    // Handle preflight
    if (req.method === 'OPTIONS') {
        setCorsHeaders();
        res.writeHead(200);
        res.end();
        return;
    }
    
    // API: Get public config
    if (pathname === '/api/config' && req.method === 'GET') {
        setCorsHeaders();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(publicConfig));
        return;
    }
    
    // NOTE: admin config endpoint removed to avoid exposing service role key
    
    // Route to serverless handlers
    if (pathname === '/api/get-reported-users') {
        try {
            // Require the handler and invoke it
            const handler = require('./api/get-reported-users');
            // Handler may be async; call and return
            return handler(req, res);
        } catch (err) {
            console.error('Error loading handler:', err);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Handler load error' }));
            return;
        }
    }

    // Serve static files
    let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
    
    // Security: prevent directory traversal
    const realPath = path.resolve(filePath);
    if (!realPath.startsWith(path.resolve(__dirname))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }
    
    // Check if file exists
    if (!fs.existsSync(realPath)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
    }
    
    // Get mimeType
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml'
    };
    
    const ext = path.extname(filePath);
    const mimeType = mimeTypes[ext] || 'application/octet-stream';
    
    // Read and serve file
    fs.readFile(realPath, (err, content) => {
        if (err) {
            res.writeHead(500);
            res.end('Server Error');
            return;
        }
        
        // Add security headers
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('X-Frame-Options', 'SAMEORIGIN');
        res.setHeader('X-XSS-Protection', '1; mode=block');
        
        res.writeHead(200, { 'Content-Type': mimeType });
        res.end(content);
    });
});

server.listen(PORT, HOST, () => {
    console.log('\n' + '='.repeat(50));
    console.log(`🚀 Soko Yetu Server Running`);
    console.log(`📍 http://${HOST}:${PORT}`);
    console.log('='.repeat(50));
    console.log(`\n🔐 Credentials: Loaded from .env (not hardcoded)`);
    console.log(`📝 API Endpoints:`);
    console.log(`   GET /api/config - Get public credentials`);
    console.log(`   GET /api/admin/config - Get full config (server-side)`);
    console.log('\n✅ Press Ctrl+C to stop\n');
});

// Handle errors
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use`);
        process.exit(1);
    }
    throw err;
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    server.close(() => {
        console.log('✅ Server stopped');
        process.exit(0);
    });
});
