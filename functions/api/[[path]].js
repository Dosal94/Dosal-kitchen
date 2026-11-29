const enc = new TextEncoder();

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const match = cookies.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return match ? match[1] : "";
}

async function validSession(request, env) {
  const value = getCookie(request, "dk_session");
  const [exp, signature] = value.split(".");
  if (!exp || !signature || Number(exp) < Date.now()) return false;
  return signature === await sign(exp, env.SESSION_SECRET);
}

async function validAdmin(request, env) {
  const value = getCookie(request, "dk_admin");
  const [exp, signature] = value.split(".");
  if (!exp || !signature || Number(exp) < Date.now()) return false;
  return signature === await sign("admin:" + exp, env.SESSION_SECRET);
}

function setCookie(name, value, age) {
  return `${name}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
}

async function readBody(request) {
  try { return await request.json(); } catch { return {}; }
}

export async function onRequest({ request, env, params }) {
  const path = String(params.path || "");
  const method = request.method;

  if (!env.DB || !env.ACCESS_PASSWORD || !env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
    return json({ error: "Configurazione server incompleta." }, 500);
  }

  if (path === "login" && method === "POST") {
    const data = await readBody(request);
    if (data.password !== env.ACCESS_PASSWORD) {
      return json({ error: "Password non corretta." }, 401);
    }
    const exp = String(Date.now() + 7 * 86400000);
    const signature = await sign(exp, env.SESSION_SECRET);
    return new Response('{"ok":true}', {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setCookie("dk_session", exp + "." + signature, 604800),
        "Cache-Control": "no-store"
      }
    });
  }

  if (path === "logout" && method === "POST") {
    const headers = new Headers({ "Content-Type": "application/json" });
    headers.append("Set-Cookie", setCookie("dk_session", "", 0));
    headers.append("Set-Cookie", setCookie("dk_admin", "", 0));
    return new Response('{"ok":true}', { headers });
  }

  if (!await validSession(request, env)) {
    return json({ error: "Accesso scaduto. Inserisci di nuovo la password." }, 401);
  }

  if (path === "admin-login" && method === "POST") {
    const data = await readBody(request);
    if (data.password !== env.ADMIN_PASSWORD) {
      return json({ error: "Password chef non corretta." }, 401);
    }
    const exp = String(Date.now() + 7 * 86400000);
    const signature = await sign("admin:" + exp, env.SESSION_SECRET);
    return new Response('{"ok":true}', {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setCookie("dk_admin", exp + "." + signature, 604800)
      }
    });
  }

  if (path === "me" && method === "GET") return json({ ok: true });

  if (path === "data" && method === "GET") {
    const dishes = await env.DB.prepare(
      "SELECT * FROM dishes ORDER BY created_at DESC"
    ).all();
    const reviews = await env.DB.prepare(
      "SELECT r.*, d.name AS dish_name FROM reviews r JOIN dishes d ON d.id=r.dish_id ORDER BY r.created_at DESC"
    ).all();
    return json({
      dishes: dishes.results,
      reviews: reviews.results
    });
  }

  if (path === "reviews" && method === "POST") {
    const data = await readBody(request);
    const name = String(data.reviewer_name || "").trim().slice(0, 40);
    const comment = String(data.comment || "").trim().slice(0, 600);
    const dish = Number(data.dish_id);
    const rating = Number(data.rating);

    if (!name || !Number.isInteger(dish) ||
        !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return json({ error: "Controlla nome, piatto e voto." }, 400);
    }

    const exists = await env.DB.prepare(
      "SELECT id FROM dishes WHERE id=?"
    ).bind(dish).first();

    if (!exists) return json({ error: "Piatto non trovato." }, 400);

    await env.DB.prepare(
      "INSERT INTO reviews(dish_id, reviewer_name, rating, comment) VALUES(?,?,?,?)"
    ).bind(dish, name, rating, comment).run();

    return json({ ok: true }, 201);
  }

  if (path.startsWith("reviews/") && method === "DELETE") {
    if (!await validAdmin(request, env)) {
      return json({ error: "Accesso riservato allo chef." }, 403);
    }
    const id = Number(path.split("/")[1]);
    if (!Number.isInteger(id)) return json({ error: "ID non valido." }, 400);
    await env.DB.prepare("DELETE FROM reviews WHERE id=?").bind(id).run();
    return json({ ok: true });
  }

  if (path === "dishes" && method === "POST") {
    if (!await validAdmin(request, env)) {
      return json({ error: "Accesso riservato allo chef." }, 403);
    }
    const data = await readBody(request);
    const name = String(data.name || "").trim().slice(0, 80);
    const description = String(data.description || "").trim().slice(0, 180);
    const image = String(data.image_url || "").trim().slice(0, 500);

    if (!name) return json({ error: "Inserisci il nome del piatto." }, 400);
    if (image && !/^https:\/\/[^ ]+$/i.test(image)) {
      return json({ error: "Il link della foto deve iniziare con https://" }, 400);
    }

    await env.DB.prepare(
      "INSERT INTO dishes(name, description, image_url) VALUES(?,?,?)"
    ).bind(name, description, image).run();

    return json({ ok: true }, 201);
  }

  return json({ error: "Endpoint non trovato." }, 404);
}
