#!/usr/bin/env node

/**
 * Environment Loader for Soko Yetu
 * 
 * This script:
 * 1. Loads secure credentials from .env file
 * 2. Validates them
 * 3. Serves them via secure API endpoint
 * 4. Never exposes service role key to frontend
 */

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
    console.error('❌ ERROR: .env file not found!');
    console.error('Please create .env file with your Supabase credentials');
    process.exit(1);
}

dotenv.config({ path: envPath });

const config = {
    // Frontend (Safe to expose)
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    
    // Backend (NEVER expose to frontend)
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    
    // App Config
    APP_NAME: process.env.APP_NAME || 'Soko Yetu',
    APP_ENV: process.env.APP_ENV || 'development',
    APP_DEBUG: process.env.APP_DEBUG === 'true'
};

// Validate required variables
const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
const missing = required.filter(key => !config[key]);

if (missing.length > 0) {
    console.error('❌ ERROR: Missing required environment variables:');
    missing.forEach(key => console.error(`   - ${key}`));
    process.exit(1);
}

// Validate URL format
if (!config.SUPABASE_URL.startsWith('https://')) {
    console.error('❌ ERROR: SUPABASE_URL must start with https://');
    process.exit(1);
}

console.log('✅ Environment loaded successfully');
console.log(`📦 App: ${config.APP_NAME}`);
console.log(`🌍 Environment: ${config.APP_ENV}`);

module.exports = {
    // Return safe config for frontend
    getPublicConfig: () => ({
        SUPABASE_URL: config.SUPABASE_URL,
        SUPABASE_ANON_KEY: config.SUPABASE_ANON_KEY,
        APP_NAME: config.APP_NAME
    }),
    
    // Return full config for backend (don't expose to frontend!)
    getFullConfig: () => config,
    
    // Check if in development
    isDevelopment: () => config.APP_ENV === 'development',
    
    // Check if debug enabled
    isDebug: () => config.APP_DEBUG
};
