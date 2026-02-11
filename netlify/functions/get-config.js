// Netlify Function: return public Supabase config (anon key + URL)
exports.handler = async function (event, context) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers };
  }

  const SUPABASE_URL = process.env.SUPABASE_URL || null;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || null;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Missing SUPABASE_URL or SUPABASE_ANON_KEY' }) };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ SUPABASE_URL, SUPABASE_ANON_KEY })
  };
};
