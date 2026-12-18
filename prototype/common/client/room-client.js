/* 房间客户端公共库(游戏无关,浏览器经典脚本,挂全局 RoomClient)。worker 在 /common/room-client.js 下发。
 *
 *   const rc = RoomClient.create({
 *     wsPath: code => "/api/room/"+code+"/ws",     // 该游戏的 WebSocket 路径
 *     onState(m)      收到 roomState(已按本设备过滤)
 *     onMessage(m)    其它消息(actionResult 等);error/renamed/roomClosed 已内置处理,也会转发到这里
 *     onClosed(reason) 房间被解散/超时(已清 intentionalClose)
 *     onRenamed(newId)
 *     errorText: {CODE:"中文提示"}                 // error 码 → toast 文案(未列出则"操作被拒:CODE")
 *     beforeConnect()  换房/初次连接前清游戏侧客户端态
 *   });
 *   rc.connect(base, code) / rc.send(obj) / rc.deviceId / rc.connected / rc.code / rc.reconnectNow()
 *   RoomClient.gamesNav(curKey)  "其他游戏"链接 HTML(清单来自 common/games.mjs,worker 下发本文件时注入 GAMES 占位;file:// 下为空)
 *   RoomClient.feedback()        打开「💬 意见反馈」弹层(每页右下角自动挂一个悬浮按钮;提交到 /api/feedback,见 common/feedback.mjs)
 *   连上房间时记 localStorage rooms_recent [{key,code,at}](大厅 /hub 展示"最近去过的房间");页面 URL 带 ?code=1234 则加入表单默认该码。
 *
 * 连接生命周期(融合版断线重连,自三国杀房间沉淀):
 *   connect() = 初次加入/换房(调 beforeConnect 清客户端态);openSocket() = 建/重建 socket(不清态,供重连复用)。
 *   掉线→指数退避重连;重连成功 hello 后服务端广播 roomState → stale 态自愈。
 *   未连接时 send() 阻断写操作并催重连;body.disconnected 供页面置灰冻结、露出顶部横幅(#connbar,可选)。
 *   手机切回前台(visibilitychange)/ 恢复网络(online)即刻重连。
 */
(function(){
  const DEVICE_KEY="sgs_device", BASE_KEY="sgs_base"; // 与三国杀房间共用:同一台手机在各游戏里是同一个名字
  const RC_MIN=800, RC_MAX=5000;
  const GAMES=/*GAMES*/[]/*/GAMES*/; // 游戏注册表(worker 注入)
  const RECENT_KEY="rooms_recent", RECENT_MAX=8;

  const $=(s,el=document)=>el.querySelector(s);
  function esc(t){return (t==null?"":String(t)).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
  function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
  function randomId(){return "dev-"+Math.random().toString(36).slice(2,7);}
  function randomCode(){return String(Math.floor(1000+Math.random()*9000));}
  // toast:页面需有 <div class="toast" id="toast"></div>(样式由页面自带)
  function toast(m){const t=$("#toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2400);}
  // 服务端默认地址:页面若从 worker(http/https)载入,直接指向同源(https→wss),真机零配置;file:// 本地调试才回退 localhost。
  function defaultBase(){
    if(location.protocol==="https:"||location.protocol==="http:")
      return (location.protocol==="https:"?"wss://":"ws://")+location.host;
    return "ws://localhost:8787";
  }
  // 设备名规范化(与服务端 room-base.mjs normalizeName 同口径:去控制字符、trim、按码点最多 12 字,emoji 不截半)
  const NAME_MAX=12;
  function normName(s){return Array.from(String(s==null?"":s).replace(/[\u0000-\u001f\u007f]/g,"").trim()).slice(0,NAME_MAX).join("").trim();}
  const COMMON_ERR={NAME_TAKEN:"该名字已被同房玩家占用,换一个",EMPTY_NAME:"名字不能为空",SEAT_TAKEN:"座位已被占用",NOT_HOLDER:"你没有持有该座位",MAX_SEATS:"座位已达上限",MIN_SEATS:"座位已达下限"};

  function create(opts){
    const o=Object.assign({wsPath:c=>"/api/room/"+c+"/ws",errorText:{}},opts||{});
    let ws=null, reconnectTimer=null, reconnectDelay=0;
    const rc={
      deviceId: lsGet(DEVICE_KEY)||null,
      base:null, code:null, connected:false, intentionalClose:false,
      get ws(){return ws;},
    };
    if(!rc.deviceId){rc.deviceId=randomId();lsSet(DEVICE_KEY,rc.deviceId);}

    function updateConnBar(){document.body.classList.toggle("disconnected",!rc.connected&&!!rc.code&&!rc.intentionalClose);}
    function scheduleReconnect(){
      if(rc.intentionalClose||rc.connected||reconnectTimer)return;
      reconnectDelay=Math.min(reconnectDelay?Math.round(reconnectDelay*1.7):RC_MIN,RC_MAX);
      reconnectTimer=setTimeout(()=>{reconnectTimer=null;if(!rc.intentionalClose&&!rc.connected)openSocket();},reconnectDelay);
    }
    function reconnectNow(){
      if(ws&&ws.readyState===0)return;                 // 正在连,别打断(避免 socket 抖动)
      clearTimeout(reconnectTimer);reconnectTimer=null;reconnectDelay=0;
      if(!rc.intentionalClose&&!rc.connected)openSocket();
    }
    // 写操作:仅在 socket OPEN 时下发;否则阻断(不再静默丢弃),给反馈并催重连。
    function send(obj){
      if(ws&&ws.readyState===1){ws.send(JSON.stringify(obj));return true;}
      toast("未连接,正在重连…操作已暂停,请稍候");reconnectNow();return false;
    }
    function openSocket(){
      if(!rc.base||!rc.code)return;
      if(ws){try{ws.onopen=ws.onclose=ws.onerror=ws.onmessage=null;ws.close();}catch(e){}} // 拆旧 handler:旧 socket 的 close 不再触发重连
      ws=new WebSocket(rc.base.replace(/\/+$/,"")+o.wsPath(rc.code));
      ws.onopen=()=>{rc.connected=true;reconnectDelay=0;clearTimeout(reconnectTimer);reconnectTimer=null;send({type:"hello",deviceId:rc.deviceId});updateConnBar();toast("已连接房间 "+rc.code);recordRecent(rc.code);};
      ws.onclose=()=>{rc.connected=false;updateConnBar();if(!rc.intentionalClose){toast("连接已断开,正在重连…");scheduleReconnect();}};
      ws.onerror=()=>{};                               // close 会随后触发,重连统一由 onclose 调度
      ws.onmessage=e=>{
        let m; try{m=JSON.parse(e.data);}catch(err){return;}
        if(m.type==="roomState"){lastState=m;o.onState&&o.onState(m);return;}
        if(m.type==="roomClosed"){rc.intentionalClose=true;rc.connected=false;updateConnBar();toast(m.reason==="ttl"?"房间闲置超时,已自动解散":"房间已被解散");try{ws.close();}catch(err){}o.onClosed&&o.onClosed(m.reason);return;}
        if(m.type==="renamed"){rc.deviceId=m.newId;lsSet(DEVICE_KEY,m.newId);toast(m.reason==="normalized"?("名字最多 "+NAME_MAX+" 个字,已改为「"+m.newId+"」"):("已改名为「"+m.newId+"」"));o.onRenamed&&o.onRenamed(m.newId);return;}
        if(m.type==="error"){const t=o.errorText[m.code]||COMMON_ERR[m.code];toast(t||("操作被拒:"+m.code));o.onMessage&&o.onMessage(m);return;}
        o.onMessage&&o.onMessage(m);
      };
    }
    function connect(base,code){
      rc.intentionalClose=false;rc.base=base;rc.code=code;
      clearTimeout(reconnectTimer);reconnectTimer=null;reconnectDelay=0;rc.connected=false;
      o.beforeConnect&&o.beforeConnect();               // 换房=干净重来:清掉上一局的客户端残留
      lsSet(BASE_KEY,base);
      updateConnBar();openSocket();
    }
    function setDeviceId(nm){nm=normName(nm)||randomId();rc.deviceId=nm;lsSet(DEVICE_KEY,nm);}
    // 最近房间:按 wsPath 的 /api/<api>/ 段反推当前游戏,记 {key,code,at},同游戏同码去重,最多 RECENT_MAX 条
    function recordRecent(code){
      try{ const api=(/^\/api\/([a-z0-9_-]+)\//i.exec(o.wsPath("0000"))||[])[1]; const g=GAMES.find(g=>g.api===api); if(!g) return;
        const arr=(JSON.parse(lsGet(RECENT_KEY)||"[]")||[]).filter(r=>!(r.key===g.key&&r.code===code));
        arr.unshift({key:g.key,code,at:Date.now()}); lsSet(RECENT_KEY,JSON.stringify(arr.slice(0,RECENT_MAX))); }catch(e){}
    }
    // 改名:prompt → 服务端原子改键;回执 renamed 后更新本地
    function promptRename(){const nn=normName(prompt("改名(房内显示,不影响座位归属,最多 "+NAME_MAX+" 个字)",rc.deviceId)||"");if(!nn||nn===rc.deviceId)return;send({type:"rename",newId:nn});}

    // 手机切回前台 / 网络恢复 → 立刻重连(掉线主因是切窗口,onclose 有时要切回前台才触发)
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reconnectNow();});
    window.addEventListener("online",reconnectNow);

    Object.assign(rc,{connect,send,reconnectNow,setDeviceId,promptRename,updateConnBar});
    lastRc=rc; lastState=null; try{ lastApi=(/^\/api\/([a-z0-9_-]+)\//i.exec(o.wsPath("0000"))||[])[1]||null; }catch(e){ lastApi=null; } // 反馈弹层用:当前游戏 / 房间码 / 设备名
    return rc;
  }

  // 加入房间表单(名字/ID + 4 位房间码 + 高级:服务端地址)。样式类沿用 card/row/hint/primary/ghost,页面自带 CSS。
  function connectFormHtml(rc,opts){
    opts=opts||{};
    const base=lsGet(BASE_KEY)||defaultBase();
    let qc=""; try{ qc=new URLSearchParams(location.search).get("code")||""; }catch(e){} if(!/^\d{4}$/.test(qc)) qc=""; // 大厅"最近房间"/分享链接 ?code=1234
    return `<div class="card"><h2>${esc(opts.title||"加入房间")}</h2>
    <div class="row" style="margin-top:2px"><label class="grow">你的名字 / ID
      <input id="i-name" value="${esc(rc.deviceId)}" maxlength="12" placeholder="如:小明。留空则随机"></label>
      <button class="ghost" id="b-nrand" title="随机一个 ID" style="align-self:flex-end">🎲</button></div>
    <div class="hint">用来区分不同手机 —— <b>别和同房玩家重复</b>,最多 12 个字。可自定义,也可留空/点🎲随机。</div>
    <div class="row" style="margin-top:12px"><label>房间码<input id="i-code" value="${esc(qc||opts.defaultCode||"1234")}" maxlength="4" inputmode="numeric" style="width:90px"></label>
      <button class="ghost" id="b-rand">随机</button><button class="primary grow" id="b-conn">连接</button></div>
    <div class="hint">${opts.hint||"同一房间码即进同一桌。"}</div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-size:12px;opacity:.7">高级:服务端地址</summary>
      <div class="row" style="margin-top:6px"><label class="grow" style="font-size:12px">服务端<input id="i-base" value="${esc(base)}"></label></div></details></div>`;
  }
  function bindConnectForm(rc){
    $("#b-nrand")&&($("#b-nrand").onclick=()=>{$("#i-name").value=randomId();});
    $("#b-rand")&&($("#b-rand").onclick=()=>$("#i-code").value=randomCode());
    $("#b-conn")&&($("#b-conn").onclick=()=>{
      const base=($("#i-base")&&$("#i-base").value)||defaultBase(),code=$("#i-code").value.trim();
      if(!/^\d{4}$/.test(code))return toast("房间码要 4 位数字");
      let nm=normName(($("#i-name")&&$("#i-name").value)||"");
      if(!nm) nm=randomId();
      rc.setDeviceId(nm);
      rc.connect(base,code);
    });
  }

  // 名字搜索排名(选将/选角共用):中文按名字包含;纯字母按拼音(item.py="guan yu",空格分音节)。
  // 拼音匹配对齐音节边界做前缀:gua→关羽/关平、guanyu→关羽(不会误中 huang 黄);首字母≥2位也认:gy→关羽、zgl→诸葛亮。
  // ü 存为 v,查询 lv/lu 都命中吕布。返回名次(越小越靠前),-1=不匹配。索引懒构建缓存在 item._pyIdx。
  function searchRank(item,qraw){
    const q=(qraw||"").trim();
    if(!q) return 0;
    if(/[^a-zA-Z\s]/.test(q)) return item.name.includes(q) ? (item.name.startsWith(q)?0:1) : -1; // 含中文等:名字包含
    const qn=q.toLowerCase().replace(/\s+/g,"");
    if(!item.py) return -1;
    if(!item._pyIdx){ // 各音节边界起的后缀(v/u 两种写法)+ 首字母串
      const syl=item.py.split(" "), sylU=syl.map(s=>s.replace(/v/g,"u"));
      const sufs=[];
      for(let i=0;i<syl.length;i++){ sufs.push([i,syl.slice(i).join("")]); if(sylU[i]!==syl[i]||sylU.slice(i).join("")!==syl.slice(i).join("")) sufs.push([i,sylU.slice(i).join("")]); }
      Object.defineProperty(item,"_pyIdx",{value:{sufs, ini:syl.map(s=>s[0]).join("")},enumerable:false});
    }
    let best=-1;
    for(const [i,s] of item._pyIdx.sufs) if(s.startsWith(qn)){ const r=(i===0?10:20)+i; if(best<0||r<best) best=r; }
    if(best>=0) return best;
    if(qn.length>=2){ const at=item._pyIdx.ini.indexOf(qn); if(at>=0) return 40+at; }
    return -1;
  }
  // 过滤+排序:名次 → 名字短者 → 原序
  function searchList(items,q){
    if(!(q||"").trim()) return items.slice();
    return items.map((h,i)=>[h,searchRank(h,q),i]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]||a[0].name.length-b[0].name.length||a[2]-b[2]).map(x=>x[0]);
  }

  // "其他游戏"链接:大厅在前,排除当前游戏与外链站点;页面自带 a 样式
  function gamesNav(cur){
    const links=GAMES.filter(g=>g.key!==cur&&!g.external).map(g=>`<a href="${esc(g.path)}">${esc(g.name)}</a>`);
    return `<a href="/hub">🎲 游戏大厅</a>`+(links.length?" · "+links.join(" · "):"")+` · <a href="javascript:void 0" onclick="RoomClient.feedback();return false">💬 反馈</a>`;
  }
  /* ============ 玩家反馈(所有房间共用)============
   * 每个加载本文件的页面右下角自动出现一个「💬」悬浮按钮(页面可设 window.ROOM_FEEDBACK_FAB=false 关掉),页脚的 gamesNav 里也有「💬 反馈」链接。
   * 点开是自带样式的弹层(不依赖各页面 CSS):选游戏 + 写文字 → POST /api/feedback(prototype/common/feedback.mjs,存进 FeedbackDO)。
   * 自动附带:游戏、房间码、设备名、当前阶段 / 座位数 / 本机座位(取自最近一次 roomState)、页面路径、屏幕尺寸、UA。草稿存 localStorage rcfb_draft。
   * 收集到的反馈在 /feedback 页查看;RoomClient.feedback() 可手动打开弹层。 */
  let lastRc=null, lastState=null, lastApi=null;
  const FB_DRAFT="rcfb_draft", FB_MAX=1000;
  function fbGameKey(){
    const byApi=lastApi&&GAMES.find(g=>g.api===lastApi); if(byApi) return byApi.key;
    const p=location.pathname.replace(/\/+$/,"")||"/";
    if(p==="/hub") return "hub"; if(p==="/feedback") return "hub"; if(p==="/pool") return "sgs";
    const hit=GAMES.filter(g=>!g.external&&g.path!=="/"&&(p===g.path||p.startsWith(g.path+"/"))).sort((a,b)=>b.path.length-a.path.length)[0];
    return hit?hit.key:(GAMES.find(g=>g.path==="/")||{key:"hub"}).key;
  }
  function fbEndpoint(){
    if(location.protocol==="https:"||location.protocol==="http:") return "/api/feedback";
    return ((lastRc&&lastRc.base)||lsGet(BASE_KEY)||defaultBase()).replace(/^ws/,"http").replace(/\/+$/,"")+"/api/feedback";
  }
  function fbContext(){
    const c={path:location.pathname, vw:window.innerWidth+"x"+window.innerHeight, ua:(navigator.userAgent||"").slice(0,160)};
    if(lastRc) c.connected=!!lastRc.connected;
    if(lastState){ if(lastState.phase!=null) c.phase=String(lastState.phase); if(lastState.seats) c.seats=Object.keys(lastState.seats).length; if(Array.isArray(lastState.youHold)) c.hold=lastState.youHold.join("/"); }
    return c;
  }
  function fbStyle(){
    if($("#rcfb-style")) return;
    const st=document.createElement("style"); st.id="rcfb-style";
    st.textContent=`#rcfb-fab{position:fixed;right:10px;bottom:14px;z-index:70;width:38px;height:38px;border-radius:50%;border:1px solid rgba(128,128,128,.45);background:rgba(32,34,40,.82);color:#fff;font-size:17px;line-height:36px;text-align:center;padding:0;cursor:pointer;opacity:.72;box-shadow:0 3px 10px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}
#rcfb-fab:active{transform:scale(.94);opacity:1}
#rcfb-mask{position:fixed;inset:0;z-index:10001;background:rgba(8,10,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:40px 12px;overflow:auto;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;line-height:1.6;text-align:left;letter-spacing:0}
#rcfb-mask *{box-sizing:border-box}
#rcfb-box{width:100%;max-width:460px;background:#1d2026;color:#eceef2;border:1px solid #3a3f4a;border-top:3px solid #e0b252;border-radius:12px;padding:14px 15px;box-shadow:0 10px 34px rgba(0,0,0,.6)}
#rcfb-box h3{margin:0 0 8px;font-size:17px;font-weight:800;display:flex;align-items:center;color:#fff}
#rcfb-box h3 span{margin-left:auto;font-size:22px;line-height:1;color:#9aa3b2;cursor:pointer;padding:0 4px;font-weight:400}
#rcfb-box .rcfb-meta{font-size:12px;color:#9aa3b2;margin-bottom:8px}
#rcfb-box select,#rcfb-box textarea{width:100%;font:inherit;font-size:15px;background:#12141a;color:#eceef2;border:1px solid #3a3f4a;border-radius:8px;padding:8px 10px;margin:0}
#rcfb-box textarea{min-height:130px;resize:vertical;margin-top:8px;display:block}
#rcfb-box .rcfb-row{display:flex;gap:8px;align-items:center;margin-top:10px}
#rcfb-box .rcfb-cnt{font-size:12px;color:#9aa3b2;margin-right:auto}
#rcfb-box button{font:inherit;font-size:14px;border-radius:8px;border:1px solid #3a3f4a;background:#2a2e37;color:#eceef2;padding:8px 14px;cursor:pointer}
#rcfb-box button.rcfb-go{background:#e0b252;border-color:#e0b252;color:#1a1405;font-weight:700}
#rcfb-box button:disabled{opacity:.45}
#rcfb-box .rcfb-msg{font-size:13px;margin-top:8px;min-height:1.2em}
#rcfb-box .rcfb-msg.ok{color:#6fd08c} #rcfb-box .rcfb-msg.err{color:#ff7a70}`;
    document.head.appendChild(st);
  }
  function feedbackClose(){ const m=$("#rcfb-mask"); if(m) m.remove(); }
  function feedbackOpen(){
    fbStyle(); feedbackClose();
    const cur=fbGameKey(), rooms=GAMES.filter(g=>!g.external), code=lastRc&&lastRc.code, name=(lastRc&&lastRc.deviceId)||lsGet(DEVICE_KEY)||"";
    const m=document.createElement("div"); m.id="rcfb-mask";
    m.innerHTML=`<div id="rcfb-box"><h3>💬 意见反馈<span id="rcfb-x" title="关闭">×</span></h3>
      <div class="rcfb-meta">哪里不好用、规则不对、想要什么功能,都可以写。会附带:${name?"你的名字「"+esc(name)+"」":"匿名"}${code?"、房间 "+esc(code):""}${lastState?"、当前阶段":""}和页面信息。</div>
      <select id="rcfb-game">${rooms.map(g=>`<option value="${esc(g.key)}" ${g.key===cur?"selected":""}>${esc(g.name)}</option>`).join("")}<option value="hub" ${cur==="hub"?"selected":""}>大厅 / 其他</option></select>
      <textarea id="rcfb-text" maxlength="${FB_MAX}" placeholder="比如:投票结果那里座位号和票没对齐;希望第三车必发可以配置……"></textarea>
      <div class="rcfb-row"><span class="rcfb-cnt" id="rcfb-cnt"></span><button type="button" id="rcfb-cancel">取消</button><button type="button" class="rcfb-go" id="rcfb-send">提交</button></div>
      <div class="rcfb-msg" id="rcfb-msg"></div></div>`;
    document.body.appendChild(m);
    const ta=$("#rcfb-text"), cnt=$("#rcfb-cnt"), msg=$("#rcfb-msg"), btn=$("#rcfb-send");
    ta.value=lsGet(FB_DRAFT)||"";
    const upd=()=>{ cnt.textContent=ta.value.length+" / "+FB_MAX; lsSet(FB_DRAFT,ta.value); };
    ta.addEventListener("input",upd); upd();
    m.addEventListener("click",e=>{ if(e.target===m) feedbackClose(); });
    $("#rcfb-x").onclick=$("#rcfb-cancel").onclick=feedbackClose;
    const ERR={EMPTY_TEXT:"还没写内容",TEXT_TOO_LONG:"太长了,最多 "+FB_MAX+" 字",TOO_FAST:"提交太快了,过几秒再试",TOO_MANY:"这一小时提交太多了,晚点再来",BAD_BODY:"提交内容有问题"};
    btn.onclick=()=>{
      const text=ta.value.trim(); if(!text){ msg.className="rcfb-msg err"; msg.textContent="还没写内容"; ta.focus(); return; }
      btn.disabled=true; msg.className="rcfb-msg"; msg.textContent="提交中…";
      fetch(fbEndpoint(),{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({game:$("#rcfb-game").value,room:code||"",name,text,ctx:fbContext()})})
        .then(r=>r.json().catch(()=>({error:"HTTP_"+r.status})))
        .then(j=>{ if(j&&j.ok){ lsSet(FB_DRAFT,""); msg.className="rcfb-msg ok"; msg.textContent="✓ 收到了,谢谢!"; setTimeout(feedbackClose,1100); }
          else { btn.disabled=false; msg.className="rcfb-msg err"; msg.textContent="没提交成功:"+(ERR[j&&j.error]||(j&&j.error)||"未知错误"); } })
        .catch(()=>{ btn.disabled=false; msg.className="rcfb-msg err"; msg.textContent="网络不通,没提交成功(内容已存草稿,稍后再试)"; });
    };
    setTimeout(()=>ta.focus(),50);
  }
  function fbMountFab(){
    if(window.ROOM_FEEDBACK_FAB===false||$("#rcfb-fab")||!document.body) return;
    fbStyle();
    const b=document.createElement("button"); b.id="rcfb-fab"; b.type="button"; b.title="意见反馈"; b.setAttribute("aria-label","意见反馈"); b.textContent="💬";
    b.onclick=feedbackOpen; document.body.appendChild(b);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",fbMountFab); else fbMountFab();
  window.RoomClient={create,normName,NAME_MAX,esc,toast,defaultBase,randomId,randomCode,connectFormHtml,bindConnectForm,lsGet,lsSet,$,searchRank,searchList,gamesNav,GAMES,feedback:feedbackOpen};
})();
