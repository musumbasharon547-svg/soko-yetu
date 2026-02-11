// Serverless backend handler for /api/get-reported-users
// Uses process.env.SUPABASE_URL and process.env.SUPABASE_SERVICE_ROLE_KEY
// Optional OpenAI call using process.env.OPENAI_API_KEY

const { createClient } = require('@supabase/supabase-js');

module.exports = async function handler(req, res) {
  // Basic CORS for browser fetch
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ error: 'Server misconfiguration' }));
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false }
    });

    // Fetch reported users
    const { data: reports = [], error: reportsError } = await supabase
      .from('reports')
      .select('reported_by, id, reason, details, created_at')
      .order('created_at', { ascending: false })
      .limit(200);

    if (reportsError) {
      console.error('Error querying reports:', reportsError);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ error: reportsError.message }));
    }

    // Optionally fetch user profile details in batch
    const userIds = [...new Set(reports.map(r => r.reported_by).filter(Boolean))];
    let users = [];
    if (userIds.length > 0) {
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, email, full_name')
        .in('id', userIds)
        .limit(200);

      if (usersError) {
        console.error('Error querying users table:', usersError);
      } else {
        users = usersData;
      }
    }

    // Merge report with user info
    const merged = reports.map(r => ({ report: r, user: users.find(u => u.id === r.reported_by) || null }));

    // Optional: summarize with OpenAI if key present
    if (process.env.OPENAI_API_KEY) {
      try {
        const reasons = merged.slice(0, 10).map(m => `- ${m.report.reason}`).join('\n');
        const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              { role: 'system', content: 'Summarize the following report reasons into 3 bullet points' },
              { role: 'user', content: reasons }
            ],
            max_tokens: 200
          })
        });

        if (openaiRes.ok) {
          const openaiJson = await openaiRes.json();
          const summary = openaiJson?.choices?.[0]?.message?.content || null;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ reports: merged, summary }));
        }
      } catch (openaiErr) {
        console.error('OpenAI call failed:', openaiErr);
      }
    }

    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ reports: merged }));
  } catch (err) {
    console.error('Handler error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: err.message }));
  }
};
