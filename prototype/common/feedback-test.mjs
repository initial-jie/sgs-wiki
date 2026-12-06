// 反馈收集 DO 的 node 断言(假 storage)。node prototype/common/feedback-test.mjs
// feedback.mjs 顶部 import 了 .html(worker 打包时是文本模块),node 下用 loader 钩子把它变成空串。
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`export async function load(url, ctx, next){ if(url.endsWith(".html")) return { format:"module", shortCircuit:true, source:"export default '';" }; return next(url, ctx); }`));
const { FeedbackDO, sanitize, MAX_TEXT, MAX_ITEMS } = await import("./feedback.mjs");

let passed = 0, failed = 0;
function check(name, cond, detail = "") { if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? "  <- " + detail : ""}`); } }
function fakeStorage() {
  const m = new Map();
  return { m,
    async get(k) { return m.has(k) ? JSON.parse(JSON.stringify(m.get(k))) : undefined; },
    async put(k, v) { m.set(k, JSON.parse(JSON.stringify(v))); },
    async delete(k) { for (const x of Array.isArray(k) ? k : [k]) m.delete(x); },
    async list({ prefix = "", reverse = false, limit } = {}) { let ks = [...m.keys()].filter((k) => k.startsWith(prefix)).sort(); if (reverse) ks.reverse(); if (limit) ks = ks.slice(0, limit); return new Map(ks.map((k) => [k, JSON.parse(JSON.stringify(m.get(k)))])); } };
}
const mk = () => new FeedbackDO({ storage: fakeStorage() }, {});

console.log("\n=== 清洗 ===");
check("空文本拒绝", sanitize({ text: "   " }, 1).error === "EMPTY_TEXT" && sanitize(null, 1).error === "BAD_BODY");
check("超长拒绝", sanitize({ text: "x".repeat(MAX_TEXT + 1) }, 1).error === "TEXT_TOO_LONG" && sanitize({ text: "x".repeat(MAX_TEXT) }, 1).item.text.length === MAX_TEXT);
{
  const it = sanitize({ game: "avalon", room: "1234", name: "小明".repeat(20), text: " 第三车必发 ", contact: "wx", ctx: { phase: "vote", seats: 7, obj: { a: 1 }, nul: null, long: "y".repeat(500) }, status: "done", id: "hack" }, 1765000000000).item;
  check("字段裁剪与默认值;不能自带 id/status", it.game === "avalon" && it.room === "1234" && it.name.length === 24 && it.text === "第三车必发" && it.status === "new" && it.id.startsWith("1765000000000-") && it.note === "");
  check("ctx:数字保留、对象转字符串、null 丢弃、长串截断", it.ctx.phase === "vote" && it.ctx.seats === 7 && it.ctx.obj === '{"a":1}' && !("nul" in it.ctx) && it.ctx.long.length === 200);
  check("game 缺省 unknown", sanitize({ text: "a" }, 1).item.game === "unknown");
}

console.log("\n=== 增 / 查 / 改 / 删 ===");
{
  const d = mk(); let T = 1765000000000;
  check("提交三条(不同名字,不受节流影响)", (await d.add({ game: "avalon", name: "A", text: "一" }, T)).ok && (await d.add({ game: "onuw", name: "B", text: "二" }, T + 1)).ok && (await d.add({ game: "avalon", name: "C", text: "三" }, T + 2)).ok);
  const all = await d.list();
  check("列表新→旧,带总数与按游戏计数", all.list.map((x) => x.text).join() === "三,二,一" && all.total === 3 && all.counts.avalon.new === 2 && all.counts.onuw.new === 1);
  check("按游戏过滤 / limit / before 游标", (await d.list({ game: "avalon" })).list.length === 2 && (await d.list({ limit: 1 })).list[0].text === "三" && (await d.list({ before: all.list[0].id })).list.map((x) => x.text).join() === "二,一");
  const id = all.list[2].id;
  check("标记已处理 + 备注", (await d.update({ id, status: "done", note: "已改" })).ok && (await d.list({ status: "done" })).list[0].note === "已改" && (await d.list({ status: "new" })).list.length === 2 && (await d.list()).counts.avalon.done === 1);
  check("改回未处理;非法状态/不存在的 id 拒绝", (await d.update({ id, status: "new" })).item.status === "new" && (await d.update({ id, status: "x" })).error === "BAD_STATUS" && (await d.update({ id: "nope", status: "done" })).error === "NOT_FOUND");
  check("删除", (await d.remove(id)).ok && (await d.list()).total === 2 && (await d.remove(id)).error === "NOT_FOUND" && (await d.state.storage.get("n")) === 2);
}

console.log("\n=== 节流 / 容量 ===");
{
  const d = mk(); let T = 1765000000000;
  check("同名 5 秒内连发被拦,5 秒后放行", (await d.add({ name: "A", text: "1" }, T)).ok && (await d.add({ name: "A", text: "2" }, T + 1000)).error === "TOO_FAST" && (await d.add({ name: "A", text: "3" }, T + 6000)).ok);
  let last; for (let i = 0; i < 30; i++) last = await d.add({ name: "Z", text: "t" + i }, T + 100000 + i * 6000);
  check("同名一小时最多 20 条", last.error === "TOO_MANY" && (await d.list({ limit: 1000 })).list.filter((x) => x.name === "Z").length === 20);
  const d2 = mk();
  for (let i = 0; i < MAX_ITEMS + 5; i++) await d2.add({ name: "u" + i, text: "t" + i }, T + i);
  const l = await d2.list({ limit: 1000 });
  check("超过容量删最旧的一批,最新的还在", l.total <= MAX_ITEMS && l.total >= MAX_ITEMS - 25 && l.list[0].text === "t" + (MAX_ITEMS + 4) && (await d2.state.storage.get("n")) === l.total);
}

console.log("\n=== HTTP 外壳 ===");
{
  const d = mk();
  const call = async (method, path, body) => { const r = await d.fetch(new Request("https://x" + path, { method, body: body ? JSON.stringify(body) : undefined })); return { status: r.status, body: await r.json() }; };
  const p = await call("POST", "/api/feedback", { game: "avalon", room: "4321", name: "A机", text: "投票没对齐" });
  check("POST 200 返回 id;坏 JSON 400", p.status === 200 && p.body.ok && (await d.fetch(new Request("https://x/api/feedback", { method: "POST", body: "{" }))).status === 400);
  check("POST 空文本 400;太快 429", (await call("POST", "/api/feedback", { name: "B", text: "" })).status === 400 && (await call("POST", "/api/feedback", { name: "A机", text: "再来" })).status === 429);
  const g = await call("GET", "/api/feedback?game=avalon");
  check("GET 列表", g.status === 200 && g.body.list.length === 1 && g.body.list[0].room === "4321");
  check("PATCH / DELETE", (await call("PATCH", "/api/feedback", { id: p.body.id, status: "done" })).body.item.status === "done" && (await call("DELETE", "/api/feedback?id=" + p.body.id)).body.ok && (await call("DELETE", "/api/feedback?id=" + p.body.id)).status === 404);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
