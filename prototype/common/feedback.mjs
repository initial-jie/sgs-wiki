// 玩家反馈收集(所有房间共用)—— 路由 + FeedbackDO(全局单例,绑定 FEEDBACK)。由 prototype/worker/src/index.js 路由进来。
//   POST   /api/feedback            提交一条 { game, room, name, text, contact?, ctx? }(任何人可提交;公共客户端 room-client.js 的「💬 反馈」弹层调用)
//   GET    /api/feedback            列表(新→旧)?game=avalon&status=new|done&limit=200&before=<id>  →  { list, total, counts:{game:{new,done}} }
//   PATCH  /api/feedback            { id, status?:"new"|"done", note? }   标记已处理 / 写备注
//   DELETE /api/feedback?id=<id>    删除一条
//   GET    /feedback                查看页(prototype/common/client/feedback.html)
// 鉴权:默认无(朋友局,同 /pool)。若配置了密钥 FEEDBACK_KEY(wrangler secret put FEEDBACK_KEY),则 GET 列表 / PATCH / DELETE 需带 ?key=<密钥>;提交永远不需要。
// 存储:DO storage,每条一个 key "fb:<13 位毫秒>-<随机>"(字典序 = 时间序,list reverse 即新→旧);"n" 记总数。超过 MAX_ITEMS 删最旧的。

import { htmlResponse } from "./room-do.mjs";
import FEEDBACK_HTML from "./client/feedback.html";

export const MAX_TEXT = 1000, MAX_ITEMS = 1000, MAX_BODY = 8 * 1024;
const MIN_GAP_MS = 5000, MAX_PER_HOUR = 20; // 同一名字的节流(DO 内存里记,休眠后清零,只防手滑连点)
const str = (v, n) => (v == null ? "" : String(v)).trim().slice(0, n);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" } });

// 纯逻辑:清洗一条提交(返回 {error} 或 {item});node 测试直接测它
export function sanitize(body, now, rand = Math.random) {
  if (!body || typeof body !== "object") return { error: "BAD_BODY" };
  const text = str(body.text, MAX_TEXT + 1);
  if (!text) return { error: "EMPTY_TEXT" };
  if (text.length > MAX_TEXT) return { error: "TEXT_TOO_LONG" };
  const ctx = {};
  if (body.ctx && typeof body.ctx === "object") for (const [k, v] of Object.entries(body.ctx).slice(0, 12)) {
    if (v == null) continue;
    ctx[str(k, 24)] = typeof v === "number" || typeof v === "boolean" ? v : str(typeof v === "string" ? v : JSON.stringify(v), 200);
  }
  const id = String(now).padStart(13, "0") + "-" + Math.floor(rand() * 0xffffff).toString(36).padStart(4, "0");
  return { item: { id, t: now, game: str(body.game, 24) || "unknown", room: str(body.room, 8), name: str(body.name, 24), contact: str(body.contact, 60), text, ctx, status: "new", note: "" } };
}

export class FeedbackDO {
  constructor(state, env) { this.state = state; this.env = env; this.recent = new Map(); }
  _throttle(name, now) {
    const k = name || "?", arr = (this.recent.get(k) || []).filter((t) => now - t < 3600000);
    if (arr.length && now - arr[arr.length - 1] < MIN_GAP_MS) return "TOO_FAST";
    if (arr.length >= MAX_PER_HOUR) return "TOO_MANY";
    arr.push(now); this.recent.set(k, arr);
    return null;
  }
  async _all() { return [...(await this.state.storage.list({ prefix: "fb:", reverse: true })).values()]; }
  async add(body, now = Date.now()) {
    const r = sanitize(body, now);
    if (r.error) return r;
    const th = this._throttle(r.item.name, now);
    if (th) return { error: th };
    const st = this.state.storage;
    await st.put("fb:" + r.item.id, r.item);
    let n = ((await st.get("n")) || 0) + 1;
    if (n > MAX_ITEMS) { // 满了:删最旧的一批
      const old = [...(await st.list({ prefix: "fb:", limit: n - MAX_ITEMS + 20 })).keys()];
      if (old.length) { await st.delete(old); n -= old.length; }
    }
    await st.put("n", n);
    return { ok: true, id: r.item.id };
  }
  async list(q = {}) {
    const all = await this._all();
    const counts = {};
    for (const x of all) { const c = (counts[x.game] = counts[x.game] || { new: 0, done: 0 }); c[x.status === "done" ? "done" : "new"]++; }
    let list = all;
    if (q.game) list = list.filter((x) => x.game === q.game);
    if (q.status) list = list.filter((x) => (x.status === "done" ? "done" : "new") === q.status);
    if (q.before) list = list.filter((x) => x.id < q.before);
    const limit = Math.max(1, Math.min(1000, Number(q.limit) || 200));
    return { list: list.slice(0, limit), total: all.length, matched: list.length, counts };
  }
  async update(body) {
    const id = str(body && body.id, 40), st = this.state.storage;
    const item = id && (await st.get("fb:" + id));
    if (!item) return { error: "NOT_FOUND" };
    if (body.status !== undefined) { if (body.status !== "new" && body.status !== "done") return { error: "BAD_STATUS" }; item.status = body.status; item.doneAt = body.status === "done" ? Date.now() : null; }
    if (body.note !== undefined) item.note = str(body.note, 500);
    await st.put("fb:" + id, item);
    return { ok: true, item };
  }
  async remove(id) {
    const st = this.state.storage, key = "fb:" + str(id, 40);
    if (!(await st.get(key))) return { error: "NOT_FOUND" };
    await st.delete(key);
    await st.put("n", Math.max(0, ((await st.get("n")) || 1) - 1));
    return { ok: true };
  }
  async fetch(request) {
    const url = new URL(request.url), m = request.method;
    const bad = (r) => json(r, r.error === "NOT_FOUND" ? 404 : r.error === "TOO_FAST" || r.error === "TOO_MANY" ? 429 : 400);
    const body = async () => { try { const t = await request.text(); return t.length > MAX_BODY ? null : JSON.parse(t); } catch { return null; } };
    if (m === "POST") { const b = await body(); if (!b) return json({ error: "BAD_BODY" }, 400); const r = await this.add(b); return r.error ? bad(r) : json(r); }
    if (m === "GET") return json(await this.list(Object.fromEntries(url.searchParams)));
    if (m === "PATCH") { const b = await body(); if (!b) return json({ error: "BAD_BODY" }, 400); const r = await this.update(b); return r.error ? bad(r) : json(r); }
    if (m === "DELETE") { const r = await this.remove(url.searchParams.get("id")); return r.error ? bad(r) : json(r); }
    return json({ error: "METHOD" }, 405);
  }
}

// 返回 Response 或 null(不归我管)
export function handleFeedback(request, env, url) {
  if (url.pathname === "/feedback" || url.pathname === "/feedback/") return request.method === "GET" ? htmlResponse(FEEDBACK_HTML) : null;
  if (url.pathname !== "/api/feedback") return null;
  const m = request.method;
  if (m === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" } });
  if (!["POST", "GET", "PATCH", "DELETE"].includes(m)) return json({ error: "METHOD" }, 405);
  if (m !== "POST" && env.FEEDBACK_KEY && url.searchParams.get("key") !== env.FEEDBACK_KEY) return json({ error: "NEED_KEY" }, 401); // 可选密钥:只锁查看/管理,不锁提交
  if (m === "POST" && Number(request.headers.get("content-length") || 0) > MAX_BODY) return json({ error: "BAD_BODY" }, 413);
  return env.FEEDBACK.get(env.FEEDBACK.idFromName("global")).fetch(request);
}
