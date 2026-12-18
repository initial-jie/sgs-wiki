// 房间公共基类的 node 断言:设备名规范化(hello / rename 共用)。node prototype/common/room-base-test.mjs
import { RoomBase, normalizeName, NAME_MAX } from "./room-base.mjs";
import { RoomDOBase } from "./room-do.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") { if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? "  <- " + detail : ""}`); } }
let seed = 1; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = () => new RoomBase("1234", 4, rng);
const LONG = "这是一个非常非常非常非常长的名字二十多个字啊啊啊";

console.log("\n=== normalizeName ===");
check("NAME_MAX = 12", NAME_MAX === 12);
check("超长截到 12 字", normalizeName(LONG) === Array.from(LONG).slice(0, 12).join("") && Array.from(normalizeName(LONG)).length === 12);
check("trim 前后空白", normalizeName("  小明  ") === "小明");
check("截完再 trim(第 12 字后是空格不残留)", normalizeName("abcdefghijk  xyz") === "abcdefghijk");
check("控制字符去掉", normalizeName("小\n明\t") === "小明");
{ const e = "😀".repeat(15), n = normalizeName(e);
  check("emoji 不截半(按码点 12 个)", n === "😀".repeat(12) && !/[\ud800-\udbff]$/.test(n), JSON.stringify(n)); }
check("同一个长名字两次结果一致(确定性)", normalizeName(LONG) === normalizeName(LONG) && normalizeName(LONG + "x") === normalizeName(LONG + "y"));
check("非字符串/空 → 空串", normalizeName(null) === "" && normalizeName(undefined) === "" && normalizeName("   ") === "" && normalizeName(123) === "123");

console.log("\n=== renameDevice ===");
{
  const r = mk(); r.connect("A"); r.connect("B"); r.claimSeat("A", 1);
  const x = r.renameDevice("A", LONG);
  check("改名超长被截到 12 字且座位跟着走", x.ok && x.newId === normalizeName(LONG) && r.seats[1].holderDevices[0] === x.newId && r.isHolder(x.newId, 1) && !r.devices.A);
  check("改名仍拒绝重名", r.renameDevice(x.newId, "  B ").error === "NAME_TAKEN");
  check("改名截短后撞名也拒绝", (() => { const q = mk(); q.connect("C"); q.connect(normalizeName(LONG)); return q.renameDevice("C", LONG + "尾巴").error === "NAME_TAKEN"; })());
  check("改名空串拒绝", r.renameDevice("B", " \n ").error === "EMPTY_NAME");
  check("emoji 名字改名不截半", r.renameDevice("B", "🐺".repeat(20)).newId === "🐺".repeat(12));
}

console.log("\n=== helloDevice ===");
{
  const r = mk();
  const h1 = r.helloDevice("小明");
  check("正常名字原样,不回执", h1.id === "小明" && !h1.changed && r.devices["小明"]);
  const h2 = r.helloDevice(LONG);
  check("超长名字截到 12 字并要求回执", h2.id === normalizeName(LONG) && h2.changed && r.devices[h2.id] && !r.devices[LONG]);
  r.claimSeat(h2.id, 2);
  const h3 = r.helloDevice(LONG);
  check("同一长名字重连 → 同一身份,座位还在", h3.id === h2.id && r.isHolder(h3.id, 2));
  const h4 = r.helloDevice("  小红 ");
  check("hello 也 trim", h4.id === "小红" && h4.changed);
  const h5 = r.helloDevice("   "), h6 = r.helloDevice(null);
  check("空名字兜底「玩家xxxx」且互不重名", /^玩家\d{4}/.test(h5.id) && /^玩家\d{4}/.test(h6.id) && h5.id !== h6.id && h5.changed && h6.changed);
}
{ // 旧版存档:devices 里还挂着规范化之前的长 key(带座位)
  const r = mk(); r.connect(LONG); r.claimSeat(LONG, 3);
  const saved = JSON.parse(JSON.stringify(r.serialize()));
  const q = RoomBase.hydrate(saved, rng);
  const h = q.helloDevice(LONG);
  check("老设备(本地存长名字)重连:迁到截短名,座位不丢", h.id === normalizeName(LONG) && h.changed && q.isHolder(h.id, 3) && q.seats[3].holderDevices[0] === h.id && !q.devices[LONG]);
  const q2 = RoomBase.hydrate(saved, rng);
  const h2 = q2.helloDevice(normalizeName(LONG));
  check("老设备客户端已截短后发来:唯一匹配的旧长 key 迁过来", h2.id === normalizeName(LONG) && !h2.changed && q2.isHolder(h2.id, 3));
  const q3 = RoomBase.hydrate(saved, rng); q3.connect(normalizeName(LONG)); q3.claimSeat(normalizeName(LONG), 1);
  const h3 = q3.helloDevice(LONG);
  check("截短名已被别的设备占着:老设备保留旧长 key,不顶替别人", h3.id === LONG && !h3.changed && q3.isHolder(LONG, 3) && q3.isHolder(normalizeName(LONG), 1) && !q3.isHolder(LONG, 1));
}

console.log("\n=== RoomDOBase hello 回执 ===");
{
  class T extends RoomDOBase { createCore() { return new RoomBase("1234", 4, rng); } hydrateCore(d) { return RoomBase.hydrate(d, rng); } }
  const store = new Map(), socks = [];
  const state = { storage: { async get(k) { return store.get(k); }, async put(k, v) { store.set(k, v); }, async setAlarm() {} }, getWebSockets: () => socks };
  const mkWs = () => { let att = null; const ws = { out: [], send(x) { this.out.push(JSON.parse(x)); }, serializeAttachment(a) { att = a; }, deserializeAttachment() { return att; } }; socks.push(ws); return ws; };
  const d = new T(state, {});
  const ws = mkWs();
  await d.onMessage(ws, JSON.stringify({ type: "hello", deviceId: LONG }));
  const rn = ws.out.find((m) => m.type === "renamed");
  check("DO:超长 hello 回 renamed{newId,reason:normalized}", rn && rn.newId === normalizeName(LONG) && rn.reason === "normalized" && d.dev(ws) === rn.newId);
  check("DO:renamed 先于 roomState", ws.out.findIndex((m) => m.type === "renamed") < ws.out.findIndex((m) => m.type === "roomState"));
  const ws2 = mkWs();
  await d.onMessage(ws2, JSON.stringify({ type: "hello", deviceId: "正常" }));
  check("DO:正常名字不回 renamed", !ws2.out.some((m) => m.type === "renamed") && d.dev(ws2) === "正常");
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
