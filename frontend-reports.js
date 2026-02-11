// Frontend module (ESM) — uses import.meta.env.VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
// This file expects to run in a Vite-built environment. Include as <script type="module"> in your HTML.

// Note: the Supabase JS UMD script should be included in the page before this module
// e.g. <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js"></script>

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in import.meta.env');
}

// createClient available from the UMD build as window.supabase.createClient
const createClient = window?.supabase?.createClient;
if (!createClient) {
    console.error('Supabase createClient not available. Make sure the <script> for supabase-js is loaded before this module.');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Fetch all users from 'users' table
export async function fetchAllUsers() {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .limit(100);
        if (error) {
            console.error('Error fetching users:', error);
            return null;
        }
        console.log('Fetched users:', data);
        return data;
    } catch (err) {
        console.error('Unexpected fetchAllUsers error:', err);
        return null;
    }
}

// Submit a report to 'reports' table
export async function submitReport(report) {
    try {
        const payload = {
            product_id: report.product_id || null,
            reported_by: report.reported_by || null,
            reason: report.reason || 'No reason provided',
            details: report.details || null,
            created_at: new Date()
        };

        const { data, error } = await supabase
            .from('reports')
            .insert([payload])
            .select();

        if (error) {
            console.error('Error submitting report:', error);
            return null;
        }

        console.log('Report submitted:', data[0]);
        return data[0];
    } catch (err) {
        console.error('Unexpected submitReport error:', err);
        return null;
    }
}

// Subscribe to real-time inserts on 'reports' table
export function subscribeToReports(onInsert) {
    try {
        const channel = supabase
            .channel('reports_channel')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reports' }, (payload) => {
                console.log('Realtime report insert:', payload);
                if (typeof onInsert === 'function') onInsert(payload);
            })
            .subscribe();

        return channel;
    } catch (err) {
        console.error('subscribeToReports error:', err);
        return null;
    }
}

// Sample fetch call to backend (serverless) to get reported users
export async function fetchReportedUsersFromBackend() {
    try {
        const res = await fetch('/api/get-reported-users', { method: 'GET' });
        if (!res.ok) {
            const text = await res.text();
            console.error('Backend returned error:', res.status, text);
            return null;
        }
        const json = await res.json();
        console.log('Reported users from backend:', json);
        return json;
    } catch (err) {
        console.error('fetchReportedUsersFromBackend error:', err);
        return null;
    }
}

// Auto-run example (only runs when module loaded in browser)
(async function autoExample() {
    try {
        console.log('Frontend reports module initialized');
        // Example: fetch users (anon key only)
        await fetchAllUsers();

        // Example: subscribe to reports
        subscribeToReports((payload) => {
            // payload.record may contain new row depending on supabase version
            console.log('Received new report via realtime:', payload);
        });

        // Example: call backend to get reported users (service role on server)
        await fetchReportedUsersFromBackend();
    } catch (err) {
        console.error('autoExample error:', err);
    }
})();
