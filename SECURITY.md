# 🔐 Security & Best Practices Guide

## Credential Security

### ❌ What NOT to Do
- ❌ Hardcode credentials in JavaScript files
- ❌ Commit `.env` files to git
- ❌ Expose API keys in client-side code
- ❌ Use same credentials across environments
- ❌ Share credentials via email or Slack

### ✅ What TO Do

#### 1. **Environment Variables Setup**

**Local Development:**
```bash
# Create .env file (not committed to git)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
```

**Production (Vercel/Netlify):**
1. Go to your hosting dashboard
2. Navigate to Environment Variables
3. Add your credentials there
4. Never hardcode in your code

#### 2. **Using .env Variables**

**Frontend (JavaScript):**
```javascript
// Load from environment
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

// Or if using a server, fetch from API endpoint
fetch('/api/config')
    .then(r => r.json())
    .then(config => {
        supabase = createClient(config.url, config.key);
    });
```

#### 3. **Backend/Server (Node.js) - Keep Service Role Key Safe**

```javascript
// NEVER expose this to frontend!
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Only use on server
const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
```

#### 4. **Git Protection**

Ensure `.env` is in `.gitignore`:
```bash
# .gitignore
.env
.env.local
.env.*.local
```

Check if `.env` was already committed:
```bash
git rm --cached .env
git commit -m "Remove .env from tracking"
git push
```

## Row-Level Security (RLS) - Your Data Firewall

### How It Works
- Each user can ONLY access/modify their own data
- Sellers can only edit their own products
- Buyers can only see their own orders
- No one can delete other users' accounts

### Verify RLS is Enabled

Go to Supabase Dashboard:
1. **Database** → **Tables**
2. For each table, check "RLS enabled" is showing ✅
3. Click table → **RLS Policies** tab
4. Verify policies exist

### Custom RLS Policies

Example - Only allow sellers to see their own products:
```sql
CREATE POLICY "Sellers can only see their products"
    ON products
    FOR SELECT
    USING (auth.uid() IN (SELECT user_id FROM sellers WHERE id = seller_id));
```

## Authentication Security

### Session Management
```javascript
// Sessions are auto-handled
const session = await supabase.auth.getSession();

// Logout clears session
await supabase.auth.signOut();
```

### Password Requirements
- Enforce strong passwords (8+ chars, mix of letters/numbers)
- Never transmit in plain text (HTTPS only)
- Supabase hashes passwords automatically

### MFA (Optional - Production)

Enable in Supabase Dashboard:
1. Go to **Authentication** → **Settings**
2. Scroll to **MFA (Multi-Factor Authentication)**
3. Enable for extra security

## Real-Time Security

### Credentials in Real-Time

✅ **Safe to Expose:**
- SUPABASE_URL - Just the domain
- SUPABASE_ANON_KEY - Limited permissions (no delete)

❌ **Never Expose:**
- SUPABASE_SERVICE_ROLE_KEY - Full admin access
- Database passwords
- API secrets

### Real-Time Message Security

Messages go through RLS:
```javascript
// Only recipient can see messages sent to them
subscribeToMessages(userId, (message) => {
    // Only shows messages user received
})
```

## API Rate Limiting

### Prevent Abuse

Add rate limiting to your functions:
```javascript
const cache = {};

async function getProductsRateLimited(userId, limit = 5) {
    const key = `user_${userId}`;
    
    if (cache[key] && Date.now() - cache[key] < 1000) {
        throw new Error('Too many requests');
    }
    
    cache[key] = Date.now();
    return getProducts({});
}
```

## Data Encryption

### Sensitive Fields

Store encrypted data:
```sql
-- Use pgcrypto extension in Supabase
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create encrypted column
ALTER TABLE users ADD COLUMN phone_encrypted bytea;

-- Encrypt before storing
UPDATE users SET phone_encrypted = pgp_sym_encrypt(phone, 'secret_key');
```

## Audit Logs

### Track Changes

Create audit table:
```sql
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name VARCHAR(255),
    action VARCHAR(50), -- INSERT, UPDATE, DELETE
    actor_id UUID REFERENCES auth.users(id),
    changes JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create trigger to log changes
CREATE TRIGGER log_product_changes
AFTER INSERT OR UPDATE OR DELETE ON products
FOR EACH ROW
EXECUTE FUNCTION log_audit();
```

## Backup Strategy

### Regular Backups

**From Supabase Dashboard:**
1. Go to **Database** → **Backups**
2. Enable **Point-in-time Recovery**
3. Manually export data regularly

**Export Data:**
```bash
# Export all data as JSON
curl https://api.supabase.com/v1/projects/{PROJECT_ID}/database/export \
  -H "Authorization: Bearer $ACCESS_TOKEN" > backup.json
```

### Disaster Recovery

Keep encrypted backups:
- 📅 Daily automatic backups
- 🔐 Encrypted storage (AWS S3, Google Drive)
- 📋 Document recovery procedures
- ✅ Test recovery monthly

## GDPR & Privacy

### Data Deletion

Users can request data deletion:
```javascript
// Delete user account and all data
async function deleteUserAccount(userId) {
    // Delete orders, products, messages, etc.
    await supabase
        .from('products')
        .delete()
        .eq('seller_id', userId);
    
    // Finally delete auth user
    await supabase.auth.admin.deleteUser(userId);
}
```

### Data Export

Provide data in standard format (CSV/JSON):
```javascript
async function exportUserData(userId) {
    const { data, error } = await supabase
        .from('export_user_data')
        .rpc('export_data', { user_id: userId });
    
    return data; // CSV/JSON format
}
```

## Security Checklist

- [ ] `.env` file in `.gitignore`
- [ ] Row-Level Security (RLS) enabled on all tables
- [ ] Service role key stored server-side only
- [ ] Environment variables set in production
- [ ] HTTPS enabled everywhere
- [ ] Rate limiting implemented
- [ ] Audit logs created
- [ ] Backups automated and tested
- [ ] Data validation on frontend AND backend
- [ ] Error messages don't leak sensitive info
- [ ] No console.log of sensitive data
- [ ] Session timeout configured
- [ ] Credentials rotated regularly
- [ ] Security scans scheduled

## Incident Response

### If Credentials Leaked

1. **IMMEDIATELY:**
   ```bash
   # Rotate credentials in Supabase Dashboard
   # Settings → API → Regenerate Keys
   ```

2. **Update everywhere:**
   - Change all environment variables
   - Update deployment platforms
   - Restart all services

3. **Monitor for abuse:**
   - Check audit logs
   - Review database activity
   - Check API usage spikes

4. **Notify users** (if necessary)

### Key Rotation Schedule

- 🔄 Rotate keys every 90 days
- 🔄 Rotate after security incidents immediately
- 🔄 Generate new keys before sharing access

## Resources

- **Supabase Security Docs:** https://supabase.com/docs/guides/security
- **OWASP Security:** https://owasp.org/Top10/
- **Rate Limiting:** https://supabase.com/docs/guides/functions/rate-limiting
- **JWT Tokens:** https://jwt.io

## Support

For security concerns:
- **Security Email:** globalventures809@gmail.com
- **Emergency:** 0718 397 891
- **Supabase Support:** https://supabase.com/support

---

**Remember:** Security is not a one-time task, it's ongoing!
Keep your dependencies updated, monitor for threats, and stay informed.
