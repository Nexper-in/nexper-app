// Calls one of the app/api/* route handlers with the current session's
// access token attached, so the server can verify who's asking. Shared
// by ShopContext's callStaffApi and the platform admin page, since both
// just need "authenticated fetch that throws on failure."
export async function callApi(supabase, path, body, method = "POST") {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: method === "GET" ? undefined : JSON.stringify(body || {}),
  });
  let json;
  try {
    json = await res.json();
  } catch {
    // The server sent back nothing we can read — a crash, a timeout, or a
    // proxy in between, not something about what was asked for. Whatever
    // caused it belongs in the server's own logs, not the browser's raw
    // parse-error text.
    throw new Error(`The server didn't respond properly (${res.status}). Please try again.`);
  }
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}
