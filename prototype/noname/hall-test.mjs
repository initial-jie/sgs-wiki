// 本地大厅回归:node hall-test.mjs ws://localhost:8788/noname/
const URL = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (c, msg) => { c ? pass++ : fail++; console.log((c ? "ok   " : "FAIL ") + msg); };
function client(name, key) {
  const ws = new WebSocket(URL); const c = { name, key, ws, msgs: [], rooms: null, wsid: null, closed: false };
  ws.onmessage = e => {
    if (e.data === "heartbeat") { if (!c.mute) ws.send("heartbeat"); return; }
    let a; try { a = JSON.parse(e.data); } catch { c.msgs.push(["raw", e.data]); return; }
    c.msgs.push(a);
    if (a[0] === "roomlist") { c.rooms = a[1]; c.wsid = a[4]; ws.send(JSON.stringify(["server", "key", [key, "1"]])); }
    if (a[0] === "updaterooms") c.rooms = a[1];
  };
  ws.onclose = () => { c.closed = true; };
  c.send = (...args) => ws.send(JSON.stringify(["server", ...args]));
  c.count = k => { const r = (c.rooms || []).find(r => Array.isArray(r) && r[4] === k); return r ? r[3] : null; };
  c.got = t => c.msgs.filter(m => m[0] === t);
  return c;
}
const host = client("host", "KH"); const watch = client("watch", "KW");
await sleep(800);
host.send("create", "KH", "房主", "caocao", null, null); await sleep(500);
host.send("config", { number: 4, mode: "identity", cardPack: [], version: 1 }); await sleep(500);
ok(watch.count("KH") === 1, "建房后大厅看到 1 人(房主) = " + watch.count("KH"));
const a = client("A", "KA"); await sleep(600); a.send("enter", "KH", "甲", "x"); await sleep(600);
ok(watch.count("KH") === 2, "A 进房 → 2 人 = " + watch.count("KH"));
ok(host.got("onconnection").length === 1, "房主收到 A 的 onconnection");
// 游戏开始、不可旁观:此时点进来的人应失败,且不计入人数、仍能收到列表更新
host.send("config", { number: 4, mode: "identity", cardPack: [], version: 1, gameStarted: true }); await sleep(500);
const b = client("B", "KB"); await sleep(600); b.send("enter", "KH", "乙", "x"); await sleep(600);
ok(b.got("enterroomfailed").length === 1, "游戏中进房 → enterroomfailed");
ok(watch.count("KH") === 2, "进房失败的人不计入人数 = " + watch.count("KH"));
host.send("config", { number: 4, mode: "identity", cardPack: [], version: 1 }); await sleep(500);
ok(b.count("KH") === 2, "失败者仍留在大厅、收得到列表更新 = " + b.count("KH"));
b.send("enter", "KH", "乙", "x"); await sleep(600);
ok(watch.count("KH") === 3, "B 再进 → 3 人 = " + watch.count("KH"));
// 同一浏览器(同 onlineKey)重进:旧连接被顶替,人数不翻倍,房主先收到旧连接的 onclose
const a2 = client("A2", "KA"); await sleep(600); a2.send("enter", "KH", "甲", "x"); await sleep(800);
ok(watch.count("KH") === 3, "A 用新连接重进 → 仍是 3 人 = " + watch.count("KH"));
const seq = host.msgs.filter(m => m[0] === "onclose" || m[0] === "onconnection").map(m => m[0] + ":" + (m[1] === a.wsid ? "A" : m[1] === a2.wsid ? "A2" : m[1] === b.wsid ? "B" : "?"));
ok(seq.join(",") === "onconnection:A,onconnection:B,onclose:A,onconnection:A2", "房主收到的顺序 = " + seq.join(","));
ok(a.closed, "A 的旧连接被关闭");
// 正常离开
b.ws.close(); await sleep(800);
ok(watch.count("KH") === 2, "B 离开 → 2 人 = " + watch.count("KH"));
// 房主走 → 房间消失,房内玩家收到 selfclose
host.ws.close(); await sleep(800);
ok(watch.count("KH") === null, "房主离开 → 房间从列表消失");
ok(a2.got("selfclose").length === 1, "房内玩家收到 selfclose");
console.log(`${pass} passed, ${fail} failed`);
for (const c of [watch, a, a2, b, host]) try { c.ws.close(); } catch {}
process.exit(fail ? 1 : 0);
