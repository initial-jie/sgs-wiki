# SGS-Wiki 线下房间 · 交接文档

> 给新对话接续用。新会话可直接让我 **读 `docs/room-protocol.md` + 本文件 + `prototype/`**,并跑 `node prototype/sgs/room-sim.mjs`(应 **908 passed**)+ `node prototype/sgs/deck-test.mjs`(应 26 passed)+ `node prototype/fengsheng/fs-sim.mjs`(应 75 passed)+ `node prototype/qmxy/qmxy-sim.mjs`(应 100 passed)+ `node prototype/onuw/onuw-sim.mjs`(应 131 passed)+`node prototype/avalon/avalon-sim.mjs`(应 140 passed)+`node prototype/loveletter/ll-sim.mjs`(应 79 passed)+`node prototype/ninja/ninja-sim.mjs`(应 **108 passed**)+`node prototype/common/feedback-test.mjs`(应 18 passed)+`node prototype/common/room-base-test.mjs`(应 24 passed)确认基线,即可继续。

> ⚠ **开发分工(用户 2026-12-08 定,省 Fable 额度)**:主 agent 只出 plan + review + 给 deploy 命令,实现一律交给 `Agent` 工具 `model: "opus"` 的子 agent。细则见仓库根目录 `CLAUDE.md`。

> ✅ **worker 最近一次 deploy:2026-12-18(用户自己跑,版本 68d40f89,对应提交 efeb4a1)**。在此之前各段标的「待 deploy」凡是 worker 侧的都已上线;无名杀本体(Pages)那边的待 deploy 不在此列。线上两条阿瓦隆反馈(隐藏身份 / 名字长度)已标记已处理。

## 🆕 OL 冬至新将进库进池:族陆昙 9070 / 界曹休 9071(2026-12-18,库 754→756;线上军争默认白名单 204→206;worker 已 deploy 2026-12-18,线上 generals.json 756 已含两将)

- 用户:「online又更新武将了 族陆昙 界曹休 更新到我们的将池里吧」。OL 12.19-12.25 冬至活动新品(族陆昙 冬至祈福 / 界曹休 商城直售,公告 `news/20261215_4766_2314`,只有获取途径没有技能文本)。
- **来源**:官网花名册(707)/ `api/v1/hero/info?gid=762|767` 都没有 → 手录 OFFLINE_HEROES(graduate 候选)。**olwiki 当天一直 502/504**,改用两个新来源:**`wiki.xiaochao.org/generals/{真id}/`**(「三国杀 OL Wiki」,curl 直接 200,页内 `title="势力：…" / "所属将灯：…" / "品质：…"`、体力 / 性别 chip、技能、特点、能力定位、关联皮肤 `/skins/ol/{皮肤id}/`,标「已入正式配置」)+ **B 站 BWIKI `wiki.biligame.com/sgsol/{武将名}`**(curl 200,有「武将包」「上线时间」和测试服历史版本)。两站技能内容一致,只有标点/分行差异;文本取 xiaochao(〖泽烈〗与库里族陆绩/族陆景/族陆郁生一字不差)。找这两站是在浏览器面板里 Bing 搜「武将名 + 技能名」。
- **真 id 怎么确认**:先用官方图床 `big/static/{id}00.png` 扫库里没有的 id(200 的列出来),`skinShop` 小头像拼成联系图肉眼比对官方「新品皮肤一览」公告 `news/20261215_6177_0717` 的经典原画(`wwwoss` 图要带 `-e` Referer 才给图)→ 762 / 767;xiaochao 站 `/generals/762/`、`/generals/767/` 正好是这两将,对上。
- **族陆昙 762**:吴 / 3 血 / 女 / 传说 / 门阀士族-陆(吴郡陆氏),款曲 + 暗流 + 泽烈(宗族技);皮肤 76201 幽昙夜梦(限定)。**界曹休 767**:魏 / 4 血 / 男 / 史诗 / 界一将-5(BWIKI「界一将成名-2015」,标曹休 333 是一将成名-5),千驹 + 倾袭;皮肤沿用曹休 33301-33303 + 76700 经典。标曹休 333 保留不动(两个武将,同「曹休」坑)。
- **配套**:packs / gender(族陆昙女)/ skins(alias 9070→762、9071→767)/ pinyin / pool-seed。不需要衍生技、房间工具(千驹「获得攻击范围 X 的武器牌」是从牌堆拿真牌)。`check-hero-data --ids 9070,9071` 齐全,room-sim 908 过。
- **线上池**:`PUT /api/pool` 只带军争 `white/ban/temp` + `seen` → 默认白名单 204→206、seen 754→756;**三个套组(素将池 / 顶级阴间 / sxrm)没动**,要进哪套由用户在 /pool 勾。deploy 之前线上 worker 不认识 9070/9071。
- **无名杀**(`check-upstream`):上游有 `clan_lutan`(clan 包,2026-08-16 加)和 `ol_caoxiu`「OL界曹休」(onlyOL 包),**都是测试服 1 版**:款曲还是「两张牌当杀/桃」、千驹没有出牌阶段拿武器、倾袭还是造成伤害时让目标选。worker deploy 后按名字会自动放行进线上牌桌,但技能是旧版;没改 noname(要对齐再说)。
- **顺带发现(没做)**:官网花名册已到 **707**,多出来的 6 个里 **667 蔡贞姬 / 743 皇甫嵩 / 757 许劭 / 774 孙寒华 / 742 魔张角** 是我们手录的 9069 / 9066 / 9068 / 9027 / 9067 → 可以正经 graduate 了(流程见 memory ol-hero-scrape);另 **746 界曹节** 是官网新将,库里还没有。

## 💬 玩家反馈收集(2026-12-05,所有房间共用)

- **入口**:公共客户端 `prototype/common/client/room-client.js` 自动在每个加载它的页面右下角挂「💬」悬浮按钮(七个房间页 + /hub + /feedback;`window.ROOM_FEEDBACK_FAB=false` 可关),`gamesNav()` 页脚链接里也有「💬 反馈」;`RoomClient.feedback()` 手动打开。弹层自带样式(`#rcfb-*`,不依赖各页 CSS,z-index 低于各页 `.mask` 的悬浮按钮 70 / 弹层 10001),选游戏 + 文字(≤1000 字,草稿存 localStorage `rcfb_draft`)。
- **自动附带**:游戏 key(按 wsPath 的 api 段反推,否则按路径)、房间码、设备名、最近一次 roomState 的 `phase` / 座位数 / 本机座位、路径、视口、UA。**新房间不用写任何代码**,只要加载 room-client.js 就有。
- **服务端** `prototype/common/feedback.mjs`:`handleFeedback`(index.js 里排在各游戏之前)+ `FeedbackDO`(全局单例 `global`,绑定 `FEEDBACK`,**wrangler 迁移 v10**)。`POST /api/feedback` 提交;`GET /api/feedback?game=&status=new|done&limit=&before=` 列表(新→旧,带 `counts`);`PATCH {id,status,note}`;`DELETE ?id=`。每条存 key `fb:<13位毫秒>-<随机>`,上限 1000 条(超了删最旧一批),同名 5 秒 1 条 / 每小时 20 条(DO 内存节流)。
- **查看** `/feedback`(`common/client/feedback.html`):按游戏 / 状态筛选、标记已处理、备注(回车保存)、删除、「复制未处理(Markdown)」。**鉴权默认无**(同 /pool);想锁就 `wrangler secret put FEEDBACK_KEY`,之后查看/管理要 `?key=`,提交不受影响。
- **我(Claude)接续时取反馈**:`curl -s 'https://sgs-room.dujie1995.workers.dev/api/feedback?status=new&limit=200'`(有密钥加 `&key=`),改完后用 PATCH 标 done + note。
- 断言 `node prototype/common/feedback-test.mjs` **18**(假 storage;node 下用 loader 钩子把 `.html` import 变空串)。
- 没做:无名杀线上牌桌(独立 Pages 应用,不加载 room-client.js)、wiki 静态站、截图附件、提交后通知(飞书/邮件)。

## 🏷️ 玩家名字(deviceId)长度统一 12 字(2026-12-18,七个房间共用)

- 起因:阿瓦隆 12-12 反馈「这个id没有长度限制」——加入表单有 `maxlength=12`、改名服务端截 12,但首次连接 `hello{deviceId}` 服务端不校验、`setDeviceId/promptRename` 不截,手机拼音输入能绕过 maxlength。
- **服务端** `common/room-base.mjs`:`normalizeName(s)`(`NAME_MAX`=12;String → 去控制字符 → trim → `Array.from` 按码点截 12 → 再 trim;emoji 不截半,确定性)。`renameDevice` 改用它(仍拒 `EMPTY_NAME`/`NAME_TAKEN`),改键抽成 `_moveDevice`。新增 `helloDevice(raw)` → `{id,changed}`:空名字兜底「玩家xxxx」(不与房内重名);**旧存档里的超长 key**(规范化之前写进 devices 的)在截短名没人用时原子迁到截短名(座位不丢;客户端发长名或已截短的名都能迁,后者要求唯一匹配),截短名已被别的设备占则保留旧长 key(不顶替别人)。`room-do.mjs` 的 hello 走它,`changed` 时回 `renamed{newId,reason:"normalized"}`(先于 roomState)。七个 DO 都继承 `RoomDOBase`,三国杀 `RoomDO.onMessage` 只是包一层 `super.onMessage`,全部生效。
- **客户端** `room-client.js`:同口径 `normName`(导出 `RoomClient.normName/NAME_MAX`),`setDeviceId`(空则随机)/ `promptRename` / 加入表单都截 12;表单提示写明「最多 12 个字」;收到 `reason:"normalized"` 的 renamed 弹「名字最多 12 个字,已改为「…」」。启动时**不**本地截短存着的旧长名(要让服务端先把旧 key 迁过去)。
- 显示层:复现(手机 375 宽、8 个 23 字名字)各房间都没有横向溢出,圆桌座位牌 / pchip / 投票记录本来就省略;只是准备页座位行、顶栏、阿瓦隆结算表名字列折成 2~3 行(结算表把角色列挤成两行)。阿瓦隆加 `.nmx` 省略号:顶栏名字(8.5em)、准备页座位行、结算表名字列(6.5em);`shortName` 改按码点。其他房间 12 字最多折两行,没改。
- 断言 `node prototype/common/room-base-test.mjs` **24**(截断/trim/控制字符/emoji/确定性/改名拒重名/hello 兜底/旧长 key 迁移三种/假 DO 回执顺序)。

## 🥷 第七个游戏:忍者之夜(2026-11-21,`prototype/ninja/`,待 deploy)

Night of the Ninja(Brotherwise 2020;用户叫它「忍者牌」)房间,形态同情书/阿瓦隆:**线上牌桌 + 系统主持**,事件驱动无 tick。研究综述 `docs/ninja/README.md`(官方规则书四页渲染图 `rulebook-p1~4.jpg` + 卡面裁图 `cards-*.jpg` + `faq-text.txt`;本机无 pdftotext,PDF 用 Swift PDFKit 脚本渲染页面,JPEG2000 用 ffmpeg 解)。
路由 `/ninja`、`/api/ninja/<码>/ws`,DO `NinjaRoomDO`(绑定 `NINJA_ROOM`,**wrangler 迁移 v9**)。基线 `node prototype/ninja/ninja-sim.mjs` **108**。本地起 `.claude/launch.json` 的 `ninja-room`(8792)。大厅卡片 `assets/ninja/cover.jpg`(规则书上忍卡裁的,随本次 push)。
- **数据** `shared/ninja-data.mjs`:`HOUSES` 仙鹤/莲花/浪人,流派牌实例 `crane:1..5 / lotus:1..5 / ronin`,`housesFor(N)` 4 人 1~2、每多 2 人加一级、奇数加浪人(4~11);`PHASES` 密探→隐士→骗徒→盲眼刺客→上忍;`CARDS` 13 种(key/name/en/phase/num/icon/color/desc 实现口径/text 卡面英文原文);`buildDeck()` 33 张 = 密探/隐士/盲眼刺客/上忍 各 6(编号 1~6)+ 骗徒 6 种各 1(编号即种类)+ 镜僧/殉道者/首脑;荣誉标记 `DEFAULT_TOKENS` 2×14/3×14/4×7(按简中说明书,房规可改)、`DEFAULT_POINTS` 10;**牌名版本** `NAME_SETS`(2026-11-27):iga 用户那套(伊贺 / 甲贺 按记忆;百变者 / 商人 / 盗贼 / 裁判 / 刺客 / 大将军 / 还施者)、cn 同名但仙鹤 / 莲花、manual 简中说明书版(灵魂商贩 / 窃贼 / 盲眼刺客 / 还施僧 / 首脑)、official 直译;`DEFAULT_NAMES="iga"`,`houseNameIn/cardNameIn/phaseNameIn(set,…)`;只影响显示与日志。
- **逻辑** `shared/ninja-logic.mjs` `NinjaCore`(4~11 座):`phase` setup→draft(sub pick1/pick2)→night(sub declare/resolve,`step` 0..4)→roundEnd→…→over。`config{points,tokens{2,3,4},names}`(names 牌名版本;逻辑里 `hn/cn/pn/famCn` 按它取名写日志与笔记,sim 的 `mk()` 固定 official 断言)。
  `_startRound`:每轮重洗暗发流派牌、每人 3 张忍者牌、其余 `aside`。**轮抽** `draftPick{seatNo,cardId}`(可改,全员选完才 `_draftStep`):pick1 留 1 张进 `kept`、其余 2 张传给座位号 +1;pick2 再留 1 张、最后 1 张进 `discard`(洗乱);结束 `hand = kept`。
  **夜晚**每阶段 `_beginStep`:死人自动 `declared=[]`,活人 `declare{seatNo,cards}`(只能是本阶段、未作废的牌,可空=跳过,收齐前可改;状态公开内容不公开)→ `_checkDeclared` 统一翻开:打出的进 `played`、本阶段没打的同阶段牌进 `burnt`(作废,本人可见),队列按 `num` 升序、同号座位序 → `_advance` 逐张开 `pending{stage:main|decide|react,seat,card,…}`;持有者死了的未结算牌 `void`。`resolve{seatNo,…}` 按牌:密探/隐士 `target`(他人,死人也行;隐士随机看一张手牌含作废)→ 私密 `notes`;变形者 `targets:[a,b]`(可含自己,已公开流派的人不能选)看完进 decide `swap:bool`(对调后两人 `cantLook`,视图里自己也看不到);掘墓人 main 自动翻弃牌堆 ≤2 张(`pendingMine.offer`)→ decide `pick,play:"now"|"keep"`(now = 插队列当前位之后立刻结算,不管阶段;反应牌/首脑只能 keep;keep 进手牌并 `faceUp` 公开);捣乱者 `target` → decide `reveal:bool`(公开则 `seat.revealed`);通灵商人 `target,look:"honor"|"house"`(honor 随机看一枚 `pendingMine.seen`)→ decide `give,take`(各一枚 id 互换,双方得笔记,公开只说交换了)或空=不换;盗贼 自亮 `revealed` + 可选 `target`(枚数比自己多者,随机拿一枚);判官 自亮 + `target` 存活者直接 `_kill`(不弹反应);盲眼刺客 `target` 存活者 → `_attemptKill`;上忍 `target` 看完进 decide `kill:bool` → `_attemptKill`。
  `_attemptKill`:目标手里有镜僧/殉道者 → `pending{stage:"react",seat:target,killer,options}` 等 `react{seatNo,cardId|null}`(镜僧反杀凶手、殉道者死但 `_award` 一枚、null 直接死);否则直接死。`_kill` 不翻流派牌。
  **揭示** `_reveal`(上忍阶段结束自动):存活首脑持有者自动亮出;比 `ranks()` 存活等级序列(1 最高,逐级打破,一方先没人则另一方胜,同时没人=tie/none);赢派**全员含死人** `_award`、tie 存活者各一枚、浪人存活一枚(tie 时已含);首脑 = 其派直接赢(浪人首脑 = 无派赢);标记堆空则不发并记日志。`roundResult{winner,reason:rank|mastermind|tie|none,crane,lotus,survivors,houses,dead,awarded,tokenCount}`(不含面值)进 `history`;**轮末所有流派牌公开**(简化)。胜利只在轮末查:总分 ≥ `points` → `over`,`result{winners,need,points,tokens}` 全公开;同分共享。
- **保密**(`_seatView`):`house` 本人可见(`cantLook` 时不给)、`revealed`/轮末公开;`hand`(带 burnt/faceUp 标记)/`kept`/`pickedId`/`notes`/`tokens`(面值)/`points`/`declaredIds` 本人;公开 `handCount`/`faceUp`/`played`/`dead`/`tokenCount`/`picked`(bool)/`declared`(bool)。房间级 `queue`/`cur`/`pending`(stage/seat/card/target/killer/targets)公开,`pendingMine`(offer/info/options/look/seen/targetTokens)只给当事人;`discardCount/asideCount/poolCount`。
- **前端** `client/ninja.html`(夜色水墨:墨蓝底 + 和纸卡,卡面 = 阶段色块 + 表情 + 编号;流派牌 仙鹤红/莲花蓝/浪人紫):计分条(枚数 ★,自己另显示分数)、阶段条(轮抽→五阶段→揭示)、状态行;轮抽面板(大卡点选 → 留下,显示已留/传给谁);声明面板(勾选本阶段牌 → 打出 N 张 / 跳过);结算面板按牌生成(目标按钮、变形者双选 + 对调/不对调、掘墓人翻两张 + 立刻打出/留面前、捣乱者公开/不公开、通灵商人 看标记/流派 + 给出/拿回标记 chip、盗贼亮牌并拿走/只亮牌、判官/盲眼刺客/上忍 杀人二次确认);反应窗(翻开镜僧/殉道者 / 不翻);「本阶段翻开的牌」队列(当前/已结算/作废);🪪 我的牌(流派牌、标记面值与合计、手牌含作废/公开标记);牌桌列表(公开流派、💀、▶ 行动中、⏳ 未选/未声明、本轮打出、手牌背面 + 面朝上留用);🔒 私密情报;轮末结算表(流派/存活/本轮得分原因/枚数,终局多总分列)+ 下一轮/再来一局;📖 图鉴(13 张 + 卡面英文 + 规则速记 + 房间口径)、📋 每轮记录;一机多座 tabs + `autoSeat()`(需要行动的座位打 ●)。
- **验证**:sim 78;浏览器两标签(A机 1~3、B机 4~6,6 人)走完 轮抽两轮传牌 → 密探(真实点击选目标)→ 隐士 → 变形者对调(被对调者自己看不到)→ 掘墓人挖出上忍 6 立刻打出 → 上忍杀 3 号触发殉道者反应 → 捣乱者公开 → 盲眼刺客 → 镜僧反杀 → 上忍 → 揭示莲花胜(死人也得标记)→ 下一轮重发,无控制台错误;大厅卡片与最近房间链接正常。注意 wrangler dev 热重载会让页面重连,浏览器 ref 会失效。
- **房间口径 / 没做**(详见 README §5):密探/隐士可看死人;变形者可含自己、不能选已公开者;挂了的人已翻开未结算的牌作废;镜僧+殉道者同持二选一;轮末全公开流派牌;2 人变体没做;没有计时。**卡面**(2026-11-28):官方剪纸图拿不到高清,用开源网页版 Byte-Git-hub/NinjaNight(AGPL)站点自带的 AI 水墨浮世绘卡图 16 张 + 2 牌背,入库 `assets/ninja/cards/<key>.webp`(`ART_BASE`,来源 `docs/ninja/art-sources.md`),卡面 `.cd.hasimg` / 流派大卡 `houseCard()` / 牌背,缺图退回色块;用户版牌名骗徒 6 改「判官」。前端 `NS()/cbase()/hname()/phaseName()` 全按房规牌名渲染(含图鉴、结算表、笔记里流派名的正则解析 `lastNoteHouse`),准备页「牌名版本」单选。
- **首周实测反馈三项(2026-12-07)**:朋友玩后说 ①别人出牌对谁用的不明显 ②流程太快少了口头交易/威胁 ③看到的情报要翻到最下面才看得到。
  ① **公开动态** `feed`:逻辑里 `_pub(text,{kind,icon,actor,targets})` 取代结算里的 `_log`(同时写日志),kind = flip/look/kill/react/death/reveal/token/swap/void/round/phase/say/whisper;`_roomView` 只下发本轮。前端:新动态顶部横幅逐条播报(`pushFeed`,首包不播,击杀/反杀停 9 秒)、「📢 本轮动态」卡(不含 phase)、牌桌座位上的标记 chip(`seatMarks`:👁 3号看过 / 🗡️ 4号要杀 / 💰 动过标记 …)。
  ② **讨论时间** `config.talkSecs`(默认 30,0=关,`TALK_CHOICES`):每个夜晚阶段先 `sub:"talk"`,`ready{seatNo,ready}` 全员说完了或到点才 `_openDeclare`;到点靠客户端倒计时发 `{type:"tick"}`(同一夜狼,`NinjaRoomDO.onGameMessage`,没变化不广播;core 构造注入 `now`,`serverNow/talkStartedAt` 下发)。**喊话 / 悄悄话** `say{seatNo,text,to?}`(≤60 字,开局后任何阶段,死人也能说):喊话存 `seat.say` 公开挂在座位气泡上 + 进动态(不进日志);悄悄话进收发双方 `seat.msgs`,动态只记「几号对几号说了悄悄话」(跟线下凑耳朵一样看得见)。前端讨论面板:大倒计时、我说完了 / 我还要说、对全场 / 悄悄对 N号 下拉、快捷短语(我是X派的 / 别杀我 / 我手里有反击牌 / 我们合作吧 …)、本轮悄悄话记录;非讨论阶段也有一张喊话卡;`render()` 保留输入框的字与焦点。
  ③ **当场情报**:`notes` 每条带递增 `id` + `pop` + 结构化 `seat/house/card/token/src`;pop 的(密探、隐士、盗贼双方、商人换标记的被换方)客户端 `pushIntel` 当场弹窗(流派大卡图 + 看到的手牌图 + 标记面值),已看过的 id 存 localStorage `ninja-seen-<房号>-<座位>`,首次进房不补弹;上忍/捣乱者/变形者/商人查看那一步决定面板本来就显示,pop=false。收到悄悄话弹横幅。`feed/notes/msgs` 共用 `seq`。
  **互动环节开关(同日,用户要求)**:`config.interact` 布尔,**默认 false**——讨论时间 + 喊话 / 悄悄话整块收在这一个开关后面:关着时 `_beginStep` 不进 talk 直接声明、`say` 返回 `CHAT_OFF`、客户端不渲染聊天卡;准备页房规里一个勾选框「互动环节」,勾上才出现「每阶段讨论」下拉(0=不留讨论只开喊话)。公开动态横幅 / 座位标记 / 情报弹窗不受开关影响,常开。旧存档没有该字段按关。sim 104→108。
  验证:sim 104;浏览器一机 4 座:讨论时间喊话/悄悄话 → 30 秒到点自动进声明 → 密探当场弹窗(甲贺 1 卡图)→ 隐士弹窗带看到的刺客 2 → 刺客杀 1 号 + 殉道者 → 横幅三条、座位标记、重连不补弹,无控制台错误。

## 💌 第六个游戏:情书(2026-11-20,`prototype/loveletter/`,待 deploy)

Love Letter 房间,形态是**线上牌桌**:系统洗牌发牌、手牌只有本人可见、轮到谁自动抽一张、从两张里打一张并在手机上选目标/猜牌、效果由服务端即时结算、轮末比点发爱慕标记、集满即胜;人不在一起也能玩。全部事件驱动,没有 tick。研究综述 `docs/loveletter/README.md`(规则 / 两版本对照 / 待核对 / 组队版线索)、卡面 `docs/loveletter/art-sources.md`。
路由 `/loveletter`、`/api/loveletter/<码>/ws`,DO `LoveLetterRoomDO`(绑定 `LOVELETTER_ROOM`,**wrangler 迁移 v8**)。基线 `node prototype/loveletter/ll-sim.mjs` **79**。本地起 `.claude/launch.json` 的 `loveletter-room`(8790)。
- **数据** `shared/ll-data.mjs`:`CARDS` 10 种牌(key/name/en/icon/target none|other|any/needGuess/desc/pack)+ `EDITIONS`:`classic` 原版 16 张 2~4 人(侍卫5 神父2 男爵2 侍女2 王子2 国王 伯爵夫人 公主,点数 1~8,所需标记 2人7/3人5/4人4)、`v2019` Z-Man 新版 21 张 2~6 人(加 间谍×2(0)、大臣×2(6),侍卫 6 张,国王/伯爵夫人/公主 7/8/9,所需 2人6/3人5/4人4/5人3/6人3 —— **2019 标记表待对实卡核**)。`buildDeck/rankOf/tokensToWin/cardsOf`。
- **逻辑** `shared/ll-logic.mjs` `LoveLetterCore`(2~6 座):`phase` setup→play(`sub` play|chancellor)→roundEnd→…→over。`config{edition,tokens}`(tokens 房规覆盖)。`startGame` 查人数在版本范围(`check()`),随机先手 → `_startRound`:洗牌、`removed` 盖 1 张、2 人局 `faceUp` 翻 3 张、每人 1 张、`_beginTurn`(清保护 + 自动抽牌)。`play{seatNo,card,target?,guess?}`:回合/持有/在手校验、`countessForced`(伯爵夫人+国王/王子 必须出伯爵夫人)、目标池 `targets()`(other=其他在局未受保护 / any=含自己),池空则打出无效果;侍卫 `BAD_GUESS` 不能猜侍卫且须本版本有的牌;神父/男爵结果只写进 `notes`(私密);王子弃公主即出局,牌堆空抽 `removed`;国王换手牌;大臣抽 ≤2 张进 `sub:"chancellor"` 等 `chancellor{keep,bottom[]}`(bottom[0] 靠上,最后一张最底,`BAD_BOTTOM` 须恰为其余两张);公主出局。`_eliminate` 把剩余手牌翻进弃牌堆。`_endTurn`:只剩一人或牌堆空 → `_endRound`(最高点;同点比弃牌总和 `sums`;再同都得;v2019 间谍 `spyBonus`:在局且唯一出过间谍者 +1)→ 下轮先手=赢家(并列取小号)→ 有人 ≥ `need()` 则 `over` 否则 `roundEnd` 等 `nextRound`。`newGame` 回 setup 清标记。
- **保密**(`_seatView`):`hand/notes/countessForced` 本人可见,他人只见 `handCount`;roundEnd/over 全公开 `hand`。公开:`out`/`protected`/`tokens`/`isTurn`/`deckCount`/`faceUp`/`targets`/`starter`/`roundResult`/`history`;`removed` 不下发(只给 `removedTaken`)。**记忆规则(2026-11-30,见下)**:局中弃牌只给 `lastDiscard`(完整 `discards` 只在 roundEnd/over 下发)、`log` 局中只含往轮记录、每次操作生成 `lastAction`。
- **前端** `client/loveletter.html`(信纸风:米白 + 酒红 + 鎏金):计分条(每座位 ❤♡)、牌堆/盖牌/2 人局翻开、状态行;「你的回合」面板:两张大卡点选 → 效果说明 + 目标按钮(来自 `targets`)+ 侍卫猜牌 chips(本版本除侍卫)+「打出 X → N号 猜「Y」」按钮(公主二次确认);伯爵夫人强制时另一张置灰;大臣面板:三张选留 + 其余两张顺序(⇄ 交换);牌桌列表:每人弃牌堆 mini 卡(合计点数)、手牌背面/自己的手牌、🧺 保护 / ✖ 出局 / 先手 / ▶ 出牌中;🔒 私密情报卡(本轮 notes);轮末结算表(手牌/弃牌合计/标记,赢家高亮,间谍加成)+ 下一轮/再来一局;📖 图鉴(本版本卡表 + 规则速记)、📋 每轮记录;一机多座 tabs + `autoSeat` 自动切到轮到的座位。卡图 `assets/loveletter/<key>.jpg`,加载失败退回表情+点数。
- **卡面**:官方图是版权图且 BGG 这边抓不到,v1 用 **公版古典肖像**(Commons PD,Pisanello 公主 / Ghirlandaio 伯爵夫人 / Holbein 亨利八世 / Botticelli 朱利亚诺 / Vermeer 持信女仆 / Titian 戴手套的男子 / Raphael 红衣主教 / Rembrandt 盔甲男子 / Caravaggio 纸牌作弊者 / Holbein 托马斯·莫尔;大厅卡片 Vermeer《情书》),11 张已入库 `assets/loveletter/`(本次一起 push,Pages 直链 push 后生效)。想换官方卡面同名覆盖即可。
- 验证:sim 57;浏览器两标签(A机 1~2、B机 3~4,原版 4 人)走完 侍卫猜错/国王换牌/神父偷看(私密情报)/男爵比牌出局/王子对自己/侍女保护 → 牌堆抽完比点结算 → 下一轮赢家先手 → 终止回准备;切 2019 版 6 人(B机 3~6):大臣抽两留一放底/间谍/王子逼弃公主 → 轮末间谍加成 +1,无控制台错误。
- **组队赛**(同日,用户线下玩法,无官方规则):`config.mode = "ffa"|"team"`(`MODES`);team 时版本强制 2019 点数、牌组 `TEAM.deck` 29 张(侍卫 9、神父/男爵/侍女/王子/大臣各 3)、`MAX_SEATS` 9、`check()` 只许 6/8/9 人(`TEAM_COUNT`,`TEAM.players` 6→3 队×2 / 8→4 队×2 / 9→3 队×3)、`need()`=3(可房规覆盖)。`_startGame` 洗乱座位按队伍人数切块写 `seat.team`;**队号只对本队可见**(`_seatView`:持有座位中任一与其同队才下发 `team`,终局公开);可以对队友出牌(目标池不限);`_endRound` 有人集满 → `result{winners:全队座位, teams, by:集满者, teamOf}` 全队胜。前端:准备页「模式」单选(组队时隐藏版本选择)、🤝 队伍卡(本队座位 + 队友名)、牌桌列表 🤝 队友 / 第 N 队 标记、终局状态与结算表按队(多一列「队」)。验证:浏览器两标签 A机 1~3 / B机 4~6 组队 6 人(房规 1 枚):各机只见本队队号、别队为空;打到牌堆抽完 6 号赢 → 第 3 队(4/6 号)全队获胜、结算表队号全公开。
- **记忆规则**(2026-11-30,周五试玩朋友反馈:情书考记忆,随时可查的日志和完整弃牌堆会被排除法推出底牌/对手手牌):① `log` 局中只下发往轮的记录(`roundLogMark` = 本轮开始时 log 长度,`_roomView` 在 phase=play 时 `slice(len-mark)`;log 超 300 条 pop 时同步减 mark),本轮结束(roundEnd/over)才全公开;② 每次 `play`/`chancellor` 用 `_beginAction/_finishAction` 把本次操作新增的公开日志收成 `lastAction{seq,round,seatNo,lines}`(神父/男爵看到的牌只在私密笔记,不进 lines),客户端 `afterState` 发现 `seq` 变化就弹 `#actpop`(在 `#app` 外,render 不清;5 秒 `setTimeout` 自动关,× 手动关;刚连上/重连时拿到的旧 seq 不弹,开轮和 newGame 时清空);③ `_seatView` 局中只给 `lastDiscard`(自己的也一样),`discards` 数组只在 roundEnd/over 下发,牌桌只画「最后一张弃牌」,轮末按顺序全画并显示合计。sim 71→79;浏览器两标签(A机 1~2、B机 3~4)验证:出牌后两边同时弹窗、5 秒自动消失、× 立即关、局中日志只有开局两条且弃牌条只一张、牌堆抽完后日志 15 条全开、弃牌堆全展开,无脚本错误。
- **没做 / 下一步**:Premium 9 个新角色;出牌计时;2019 标记表核实卡;组队赛队友是否可见给房内切换(现固定只对本队可见);弹窗停留时长/是否同时保留「上一条操作」给房规可配(现固定 5 秒、只弹一次)。

## 🗡️ 第五个游戏:阿瓦隆(2026-11-06,`prototype/avalon/`,待 deploy;Big Box 第二批角色 同日加入)

The Resistance: Avalon 房间。形态同一夜狼:**系统发身份 + 全流程**(线上线下都能用),但**没有定时器/tick**,全部事件驱动。研究综述 `docs/avalon/README.md`、立绘 `docs/avalon/art-sources.md`。
路由 `/avalon`、`/api/avalon/<码>/ws`,DO `AvalonRoomDO`(绑定 `AVALON_ROOM`,**wrangler 迁移 v7**)。基线 `node prototype/avalon/avalon-sim.mjs` **123**。本地起 `.claude/launch.json` 的 `avalon-room`(8789)。
- **数据** `shared/avalon-data.mjs`:24 角色(基础 8 + 兰斯洛特对 + Big Box 简单角色 疯子/蛮兵/揭示者/牧师/骗子/捣蛋鬼 + Big Box 进阶 `pack:"bigbox2"` 不忠的仆人/资深信使/初级信使/坏信使/好盗贼/坏盗贼/好巫师/坏巫师)、`CARDS` 任务卡种类表(success/fail/goodMsg/evilMsg/rogueSuccess/rogueFail/magic:`val` 结算按成功/失败/magic 计,`who` 限定能出的角色)、`GOOD_MSG_MAX`=2、`PLAYERS` 人数表(好/坏 + 5 任务人数,对照实体版图核过;7 人起第 4 任务两张失败 `twoFails`)、`LANCELOT_MODES` know/random/preset、推荐配置 `defaultRoles`。角色 `img` 是数组(忠臣 5 张/爪牙 3 张按发牌顺序轮用,座位记 `img`)。
- **逻辑** `shared/avalon-logic.mjs` `AvalonCore`:`phase` setup→teamBuild→vote→quest(sub play/excalibur)→(lady)→…→assassin→over。
  开局 `checkRoles()`(张数=人数、坏人数对表、兰斯洛特成对、莫甘娜需派西维尔、梅林需刺客、信使三张一起用 `MESSENGER_SET`、不忠的仆人需刺客 `UNTRUSTWORTHY_NEEDS_ASSASSIN`)→ 发身份 → `_computeKnows()` 写每座位 `knows[{seat,tag}]`+`info`(梅林看坏人除莫德雷德、含不忠的仆人、`config.sorcererHidden` 时不含坏巫师;派西维尔看梅林+莫甘娜不分;坏人互认除奥伯伦/坏盗贼(`EVIL_HIDDEN_FROM_EVIL`+`EVIL_BLIND`)、变体下坏兰斯洛特只被看不看人;默认模式两兰斯洛特互知;牧师看首任队长 `loyaltyShown`;不忠的仆人看刺客;`config.msgKnow` 时资深信使看初级信使)。
  队长随机,之后**每个任务结算后顺时针传**(`_beginQuest` k>1),否决也传;`voteTrack` 同一任务连续否决,5 次坏人胜;平票=否决;全员投完自动开票,票面进 `history` 公开。
  任务卡 `allowedCards(n)`:巫师 成功/魔法(坏巫师不能失败)、好信使 成功/好信(整局已出 2 张好信后只剩成功,`_countPlayed`)、坏信使 成功/失败/坏信、好盗贼 成功/盗贼成功、坏盗贼 成功/失败/盗贼失败(持手表 `q.watch` 的盗贼去掉盗贼卡)、好人只能成功(含招募前的不忠的仆人)、疯子只能失败、蛮兵第 4/5 任务只能成功、兰斯洛特按 `teamNow`(互换后对调);**手表**:有盗贼时 `_watchNeeded()`(5~6 人前两任务不需要)→ `propose` 必带 `watch`(队内任一人含队长,否则 `BAD_WATCH`),公开。队员全出 → 有王者之剑则 `sub:"excalibur"` 等持剑者 `excalibur{target|null}`(`flipCard`:成功类↔失败类,魔法→成功;原卡写进持剑者 `notes`)→ `_resolveQuest`:每任务 `goodMsg/evilMsg/magic` 张数公开标记、`rawFails` →(第 5 任务有信使:`letters()` 好信 ≥3 去一张失败 / 坏信 ≥2 加一张 / 都满足抵消 → `letterEffect`)→ `fails` 对阈值 → 魔法奇数张 `flipped` 反转 → `result`;洗乱公开 `cards`(卡种类可见),`played{seat:card}` 结算后才公开;**盗贼个人胜** `_rogueWin`(第 3 次成功/失败时出了对应盗贼卡且之前出过 ≥1 张 → `_gameOver("rogue")`,`winners=[seat]`,抢在团队胜负前);第二次失败揭示者 `revealedRole` 公开;3 败坏人胜;3 胜有梅林+刺客 → 有不忠的仆人先 `recruit` 阶段(刺客 `recruit{target}` 一次,结果公开 `this.recruit{by,target,hit}`;猜中 `this.recruited=seat`,`teamNow` 变坏,`_assassinSeat()` 变成他)→ `assassin` 阶段(坏人视图里 `assassin.seat`(现在算坏人的都看得到,含被招募者),好人 null;`assassin.double` 有两位好信使时可 `assassinate{targets:[a,b]}` 都对才坏人胜),否则直接好人胜;第 2/3/4 任务后有湖中仙女 → `lady` 阶段(持有者验人,结果只写持有者 `notes`,标记交给被验者,`used` 不能回验)。
  兰斯洛特 `this.lancelot{mode,deck,drawn,switched}`:random 每任务 `_beginQuest` 抽一张(6 张 4 不变 2 互换)、preset 开局抽 5 张公开;`switched` 翻转时 `teamNow`/出卡/结算胜负全跟着变。骗子被验显示好、捣蛋鬼显示坏(简化:骗子不选,固定说谎)。
- **保密**(`_seatView`):`role/img/knows/info/notes/vote/card/allowed/teamNow/goodMsgUsed` 本人可见;`leader/onTeam/voted/played/excalibur/watch/lady/recruited/revealedRole` 公开;房间级 `letters/watchNeeded/recruited/recruit` 公开;结算后全公开含 `team`。
- **前端** `client/avalon.html`:任务轨(5 圆,2败 标记,✨ 魔法反转 / ✉️ 信件结算)+ 否决轨 + 兰斯洛特阵营卡 chip + 💌/📨 信件台账 chip;圆桌(1 号正上方顺时针,👑 队长 / 🧝 湖中仙女 / ⚔️ 持剑 / ⌚ 手表 / 🤝 被招募 / ✓ 已投 / 🂠 已出卡 / 上次投票 赞·反 小标签;揭示者与结算后翻面显示卡图);中央区当前阶段文字或上一任务结果卡(按 `DATA.cards` 图标,魔法紫);各阶段面板(队长点座位组队 + 选持剑者 + 选手表;投票大按钮可改票;出卡按钮由 `allowed` 生成(好信剩余/持表提示);持剑者点队员换卡;湖中仙女/刺客点座位;🤝 招募面板;刺杀面板有两位好信使时可切「改为指认两名好信使」点两座位);「🪪 我的身份」卡图 + 开局信息 chip + 私密笔记(被招募 chip;点卡图看大图);📖 图鉴多了任务卡种类/手表/招募;🗳️ 记录弹层(所有投票按座位表格,蓝圈队员金边队长 + 湖中仙女记录);结算表(盗贼个人胜、被招募、被指认为信使)+ 每任务谁出了什么(卡种类图标、手表、魔法反转、信件结算)。一机多座 `autoSeat()` 自动切到该行动的座位。本机 localStorage `avalon_last` 沿用上次配置。
- **卡图**:Big Box 官方卡面 30 张已裁切进 `assets/avalon/`(本次一起 push),Pages 直链 `ART_BASE`,加载失败退回表情。
- 验证:sim 123;浏览器两标签(A机 1~4、B机 5~7,7 人 兰斯洛特变体 1 + 湖中仙女 + 王者之剑)走完 组队→投票→出卡→王者之剑翻卡→兰斯洛特互换→湖中仙女三次验人→三胜→刺客刺中梅林→结算→再来一局;第二批:两标签(A机 1~4、B机 5~8,8 人 梅林/资深信使/初级信使/不忠的仆人/好巫师/坏信使/坏盗贼/刺客,msgKnow)走完 手表选人→盗贼失败/好信/坏信/魔法出卡(持表盗贼没有盗贼卡按钮、第 3 张好信按钮消失)→第 3 任务两失败被魔法反转成功→第 5 任务 ≥3 好信去一张失败→招募猜中(5 号转坏代替刺客)→改为指认两名好信使全对→结算→再来一局,无控制台错误。
- **简化/口径**(第二批):王者之剑换好信/盗贼成功/魔法 一律换成「失败」、换坏信/盗贼失败换成「成功」;坏巫师不亮相=只对梅林隐藏(其他坏人仍互认);信使三张必须一起用;手表可给队长自己;盗贼个人胜时 `result.winner="rogue"` 只有他算赢家;招募结果公开(猜错也公开)。
- **2026-12-05 首周实测反馈三项**:① `config.forceAt` 第几车必发(默认 **3**,用户线下习惯;可选 2~5,`0`=官方 5 次否决坏人胜):同一任务已否决 forceAt-1 次后 `forcedNow()` 为真,队长 `propose` 不进投票直接 `_depart()`,history 记 `{forced:true,approved:true,votes:{}}`,视图 `forcedNext`;准备页「🚩 流车上限」下拉,轨道显示「第几车 1 2 发」。② 投票展示:🗳️ 记录弹层改成表格(行=玩家 座位号+名字,列=每次投票 任务-第几车,首列 sticky、可横滑、默认停在最新;必发车黄色列);对局页常驻「上一次投票」卡(赞成/反对各一行 `pchip` 座位号+名字,蓝框队员、白圈队长);圆桌上赞/反小标签在任务阶段也保留,类名从 `.vt` 改 `.vtag`(原来撞了结算表 `table.vt` 的 width:100%,标签歪到一边)。③ 圆桌改**逆时针**排座(1 号正上方、2 号在左,同三国杀;`layoutTable` 角度取负);队长仍按座位号 +1 传,湖中仙女给队长的上一位(座位号 −1)。sim 123→136。**2026-12-07 用户确认其他房间也统一逆时针**:一夜狼圆桌 `layoutTable` 改逆时针(逻辑没动:`_neighbor` 右 = 下一号 +1,逆时针排座后正好是面向圆心的右手边;「那东西」按钮标出具体座位号「拍右边(2号)」,村庄白痴按钮写「向右(往大号传)」);情书、忍者之夜没有圆桌(玩家列表),只改说明:座位号 = 逆时针落座的出牌顺序,忍者轮抽「传给下家(下一号)」(官方是传左手,按用户的逆时针座次下一号在右手边,系统代传不影响玩法)。以后新房间的圆桌一律逆时针。
- **2026-12-18 反馈「希望增加把身份在 ui 里隐藏的功能」**:「🪪 我的身份」卡默认**收起**(只显示「已隐藏,点这里查看」,不渲染角色名/阵营/卡图/knows/info/notes,也没有 `.rolebig.good/.evil` 阵营色边框),点标题或占位条展开,展开后标题/底部「🙈 收起身份」再收起。状态只在本机内存 `roleOpen`(不进服务端、不持久化);`afterState` 在首次拿到状态 / 回到准备 / 从准备进入对局时重置为收起;一机多座一个开关管全部。`roleSeen[座位]` 记上次展开时的签名(笔记条数 + teamNow + role),收起状态下签名变了就在标题挂「有新信息」红点(湖中仙女验人、王者之剑原卡、被招募转坏都会触发),展开即清。中途新认领的座位当前信息不算新。**没改**(会一眼泄露身份,留给用户定):出任务卡面板好人只有「成功」一个按钮 + 文案「你只能出「成功」」、坏人两个按钮;已出「X」回显;刺杀/招募面板对刺客显示「你是刺客」、坏人视图里能看到刺客是几号(好人看到「刺客正在…」);湖中仙女持有者面板。
- **2026-12-18 出卡面板不泄露阵营**(用户看了上面的清单后:「出卡面板也改」):逻辑加 `cardSet()` → 房间视图公开字段 `cardSet`(只由公开角色配置决定:基础 成功+失败,有信使加 好信/坏信,有盗贼(任一)加 盗贼成功/盗贼失败,有巫师加 魔法)。前端 `viewQuest` 按钮一律按 `cardSet` 生成,样式/可点一致,不看本人 `allowed`;点了不能出的卡照常发,服务端 `CARD_NOT_ALLOWED` 拒,提示改中性「这张卡你出不了,换一张」;文案统一「选一张任务卡盖出。不符合你身份的卡出不了。」+ 公开信息(持表、魔法说明、两张失败)。出卡后只显示「✅ 已出卡,等待其他队员 n/m」+「改一张」(本机内存 `qEdit`,点了才重新露出按钮组,不标记上次选的;卡变了或离开出卡阶段自动收回;「不改了」取消)。原来面板里的「好信已出 x/2」挪进身份卡(展开才看得到)。服务端仍下发 `allowed`(前端已不用)。sim 136→140。刺杀/招募/湖中仙女面板仍未改。
- **没做**:猎手、剧情牌、Targeting;骗子被验"可以选说谎"做成固定说谎;没有语音播报(阿瓦隆不需要);投票/出卡没有计时。

## 📜 风声角色立绘(2026-11-03,待用户下载 + deploy)
- 图源 = 风声文本本来就取自的开源客户端 Death-alter/TheMessage(`assets/resources/images/characters/`,47/49 个角色有图,文件名=拼音驼峰;孙守謨/王响没有)。清单 + 一键 curl 在 `docs/fengsheng/art-sources.md`,下载到 `assets/fengsheng/char/` 原名保存。
- 接线:`fs-data.mjs` 加 `ART_BASE` + `CHAR_ART{id:文件}`;worker data.json 带 `artBase`、角色带 `art:"char/<文件>"`;`fs.html` 的 `avaHtml` 贴图(onerror 退回首字)、座位行公开角色前 `.sava` 小头像(点开技能)、技能/预览弹层技能上方 `.artimg` 大图;大厅卡片用程小蝶。盒子封面网上没找到可用图。
- 隐私:座位行头像只在 charId 可见(公开或本人)时出现,与原来名字显示的条件一致,不泄露暗置角色。

## 🎲 游戏大厅 /hub + 游戏注册表(2026-11-03,待 deploy)
- **唯一清单** `prototype/common/games.mjs`(GAMES:key/api/name/en/py/aliases/path/external/icon/color/tag/players/desc)。worker 下发 `room-client.js` 与 `hub.html` 时用 `injectGames()` 把 `/*GAMES*/[]/*/GAMES*/` 占位换成 JSON;`/common/games.json` 同清单。**加第五个游戏:注册表加一条 + wiki 首页 index.html 房间块手补一行**(Pages 静态页,不吃注册表)。
- **大厅页** `prototype/common/client/hub.html` → `/hub`:搜索(名字包含/别名精确或包含/英文/拼音 `searchRank`,回车进第一个,`?q=` 预填)、游戏卡片(外链站点 noname/wiki 新开窗)、"最近去过的房间"(localStorage `rooms_recent`,7 天内,链接 `path?code=1234`)。
- **room-client.js**:连上房间(ws.onopen)按 wsPath 的 `/api/<api>/` 段反推游戏记 `rooms_recent`(最多 8 条,同游戏同码去重);加入表单读 URL `?code=1234` 作默认房间码(可做分享链接);`RoomClient.gamesNav(curKey)` 生成"🎲 游戏大厅 · 其他房间"链接,四个房间页脚/加入页提示都改用它(不再手写)。
- 卡片头像(注册表 `img`/`pos`):三国杀=费祎·指唤东风、线上牌桌=族钟琰·飞鸿惊雪(OL 皮肤大图直链 `SKIN+<皮肤id>.png`,id 查 hero-skins.json,约 3MB/张,与座位立绘同源)、枪鸣锈语=孙鲁班 `assets/qmxy/art/6.jpg`、一夜狼=狼人卡、wiki=站点图标;风声用户定先用 📜(缺图自动退回表情,`assets/fengsheng/cover.jpg` 位留着)。
- 根路径 `/` 仍是三国杀(朋友有书签/二维码);想让大厅占根只需 index.js 路由改一行、三国杀走已有的 `/sgs`。
- 验证:本地 8788 大厅搜索 lr/狼人/fs/sanguosha/手册 各命中;`/onuw?code=4821` 表单默认 4821,连上后大厅出现 chip;三国杀页脚链接 /hub /fs /qmxy /onuw。

## 🐺 第四个游戏:一夜终极狼人(2026-11-02,`prototype/onuw/`,待 deploy)

One Night Ultimate Werewolf 房间,借鉴 Bezier Games 官方 app《Werewolf》的图鉴 + 语音主持。与前三个不同:**不是线下辅助,而是系统发牌、全流程主持**(线上线下都能用)。
路由 `/onuw`、`/api/onuw/<码>/ws`,DO `OnuwRoomDO`(绑定 `ONUW_ROOM`,**wrangler 迁移 v6**)。基线 `node prototype/onuw/onuw-sim.mjs` **131**。
- **数据** `shared/onuw-data.mjs`:23 角色(基础 12 + Daybreak 11:哨兵/头狼/神秘狼/梦狼/预言家学徒/灵异侦探/女巫/村庄白痴/揭露者/馆长/保镖)+ 6 神器 + 夜晚顺序 `NIGHT_ORDER` + 每角色播报文案 `narr{open,close}` + 图鉴 desc。
  规则来源 rulespal / ultraboardgames 转录:头狼中央横牌可被其他中央牌角色看/换;保镖保护者得票最高时次高者出局;皮匠死狼必败,皮匠+狼同死则皮匠与村民同胜;场上无狼:无人死村民胜、非爪牙死爪牙胜。
- **逻辑** `shared/onuw-logic.mjs` `OnuwCore`:`phase` setup→night→day→vote→over。
  开局:牌堆必须 = 人数+3,有头狼再加第 4 张中央狼人牌 `wolfSlot`;阶段表只按牌堆生成(含中央牌,不泄露谁拿了);每阶段至少 `phaseSec`(默认 10s,无人是该角色也等),有行动者没完成最多等 `phaseMaxSec`(默认 30s,0=一直等)。
  **没有服务端定时器**:服务端只记 `startedAt`,客户端按 `serverNow` 倒计时,到点发 `{type:"tick"}`,`tick()` 幂等推进;DO 里 tick 没变化就不广播不落盘。
  化身幽灵:复制立即行动角色时同阶段继续按新角色行动(`_effRole`),复制狼/爪牙/守夜人/失眠者/揭露者/馆长则在该阶段一起睁眼;最终持有化身幽灵牌者 = 她复制的角色(`cardRole`),灵异侦探牌同理。
  白天 `config.rounds`(默认 顺序/自由/顺序),顺序发言随机起点、按座位号依次往下(圆桌逆时针),`anchor` 最后一轮首位归票沉底再发一次,`perSpeakSec` 0=手动结束;投票 `voteSec` 默认 60s 超时弃票,全投完立即结算 `_resolve()`(并列同死、≥2 票才死、保镖、猎人连锁、神器覆盖)。
- **保密**(`_seatView`):`initRole` 本人可见;**当前牌 `card` 对本人也保密**(只有笔记 `notes` 记录夜里看到的);护盾/揭露翻开的牌/是否已投 公开;结算后全公开(含 `nightLog`)。
- **前端** `client/onuw.html`:圆桌(座位牌背围一圈,1 号正上方**逆时针**,2026-12-07 改;中央 3 竖 + 头狼 1 横)点牌选目标 → 「确认」;`actionSpec()` 按有效角色给出要点几张座位/中央牌;多座位代持用 tab 切换 `actSeat`。
  语音 `speechSynthesis` zh-CN,本机开关 🔊 存 localStorage `onuw_narr`,点「开始游戏」的那台自动开;所有设备算同一个播报 key,只有开了的出声。图鉴弹层 📖。
- 验证:浏览器两标签(A机 1/2/3、B机 4/5)走完 哨兵→化身幽灵→狼人互认→头狼换牌(拒狼同伴)→预言家看两张中央→强盗→捣蛋鬼→酒鬼→天亮三轮顺序发言(含强制下一位、归票沉底)→投票(点牌背/输座位号/拒自投)→结算翻牌,无控制台错误。
  本地起 `.claude/launch.json` 的 `onuw-room`(8788,避开其他会话占着的 8787)。
- **扩展包(2026-11-02 第二批)**:Bonus Roles 8(气场预言家/王子/被诅咒者/那东西/旁观者/侍从/皮匠学徒/诺查丹玛斯)+ Vampire 14(模仿者/吸血鬼×2/吸血鬼之主/伯爵/仁菲尔德/病患/丘比特/煽动者/牧师/刺客/刺客学徒/神射手/扒手/小精灵)+ 虚拟「恋人」阶段;共 45 个可选角色,sim **121**。
  规则文本来自 one-night.fandom.com 的角色模板(MediaWiki API `api.php?action=parse` 可 curl;页面本身有 Cloudflare 挑战)。
  黄昏 = `order<0` 的阶段(模仿者 -8 → 吸血鬼 -6 → 伯爵 -5.8 → 仁菲尔德 -5.7 → 病患 -5 → 丘比特 -4 → 煽动者 -3 → 牧师 -2 → 刺客 -1 → 刺客学徒 -0.8 → 恋人 -0.5),之后才是哨兵 0 起的夜晚;**负数子阶段要比主阶段大**(-5.8 在 -6 之后),别写成 -6.2。
  印记 `seat.mark`(一人一枚,新的替换旧的;内容对所有人保密,是否有印记公开):吸血鬼印记=变吸血鬼;恐惧=夜晚行动作废(`_enterPhase` 直接 acted);疾病=投他的人不能赢;爱=殉情;叛徒=同阵营另有人死才赢;清明/蝙蝠无效果;刺客=持有者死则刺客赢。
  模仿者 `this.copycat`(看中央牌成为该角色,在该角色阶段一起行动)、化身幽灵 `this.dg` 与灵异侦探/诺查丹玛斯的附加结果挂在复制者身上(`_holderFor`);`_hasRole/_roleNow` 统一判"现在是谁"。
  结算 `_resolve` 按 Epic Battle 泛化:在场的邪恶阵营(狼/吸血鬼)每个都得死人村民才赢;邪恶阵营要自己不死且对方死人;王子/吸血鬼之主(有同伴投)/保镖目标 受保护;被诅咒者按投他的人转阵营;猎人带人与恋人殉情连锁;侍从无狼时须存活且他人死;诺查丹玛斯须存活;刺客看印记持有者。
  **卡图**:官方卡面扫图来自 fandom(清单与下载命令 `docs/onuw/art-sources.md`),**用户 2026-11-03 已下载 57 张进 `assets/onuw/` 并 push**(文件实际是 WebP,扩展名沿用 .png/.jpg,浏览器照常显示),Pages 直链 `ART_BASE` + 角色 `img` 字段,加载失败退回表情。
  没做:外星人包(靠 app 随机指令)、超级反派包(基本是换皮)、Bonus 的共情者(Empath,社交指令)/夺舍者(Body Snatcher,外星人系)。
- **2026-11-03 开房默认**:座位上限 16,开房默认 8 座;推荐配置按用户定的表(`defaultRoles`:8 人 头狼/神秘狼/守夜人×2/预言家/强盗/女巫/捣蛋鬼/酒鬼/侍从/皮匠,9 +失眠者,10 +猎人,11~14 依次 +灵异侦探/馆长/哨兵/被诅咒者,15~16 +梦狼/旁观者;<8 人沿用旧简单表),`recommendRoles` 动作;牌堆正好是推荐配置时加减座位自动跟随。结束一局 `newGame` 本来就保留牌堆与流程配置;另外客户端点「开始」时把配置存 localStorage `onuw_last`,换房后准备页出现「沿用上次(N人/M张)」。播报与横幅带英文名(`withEn`);选角列表用卡图头部缩略图(`object-position:50% 28%`);≥11 人座位牌缩小(`.table.big/.huge`)。
- **2026-11-03 首次实战反馈**:① 神秘狼村规加强:可看一名玩家或一张中央牌(`peekCenter`);② **播报门控**:开局者=播报员 `narrator`(🔊 开启时 `setNarrator` 可接管),它念完本阶段(`SpeechSynthesisUtterance.onend`,兜底定时)发 `narrDone{idx}`,服务端把 `night.narrDoneAt` 作为阶段计时起点,未回报 45s 兜底(`NARR_TIMEOUT_MS`);倒计时显示「🔊 播报中…」;③ 投票允许投自己(皮匠);④ 一机多座时 `autoSeat()` 自动切到该行动/该投票的座位(一人一机不需要切);⑤ 🎚️ 音色设置:本机 localStorage `onuw_voice`{name,rate,pitch},默认挑增强/自然音,语速 0.95 音调 0.9。sim 里 `mk()` 默认模拟播报员秒念完(`instantNarr`),门控单独用例。
- **2026-11-03 第二批反馈**:侍从/旁观者改一键 `peekAll`(被护盾的目标跳过);顶栏 🎵 背景音乐(本机 `onuw_bgm`):优先播 `assets/onuw/bgm.mp3`(用户可自己放一首,Pages 直链 CORS 可用),没有则 WebAudio 合成夜风噪声+小调铺底;全部走 GainNode(iOS 忽略 audio.volume),播报期间 `bgmDuck` 压到 0.06,念完回 0.32;需用户手势才出声(点开关或进房后首次点击)。
- **2026-11-03 BGM 选曲**:曲目清单 `assets/onuw/bgm.json`({tracks:[{file,title,credit}]}),🎚️ 面板里选曲(本机 `onuw_bgm_track`,"合成氛围音"=`__synth`),开播 toast 署名;没清单退回 `bgm.mp3`,再退回合成(已改暖:A 大调 I–vi–IV–V 铺底、噪声很轻)。推荐曲目与一键下载命令在 `docs/onuw/art-sources.md`(Kevin MacLeod/incompetech,CC BY 4.0,直链可 curl);文件由用户下载+push(待做)。
- **2026-12-18 身份卡收起**(同阿瓦隆那条反馈):「🪪 我的身份」默认收起,点开看、再点收起,本机内存 `roleOpen`,新一局(准备→夜晚)/回到准备/首次进房重置;收起时不渲染角色/阵营/卡图/笔记/神器按钮。「有新信息」红点按笔记条数,**夜晚一律算已看过**(夜里「我的行动」面板本来就显示笔记,那个面板没动)。
- **早期没做清单(部分已补)**:气场预言家(Aura Seer,Bonus 包)/ 吸血鬼 / 外星人扩展;梦狼只做了"狼人互认时显示";神器只影响结算,缄默面具/羞耻裹布不强制;语音是系统 TTS,没有 app 那种配乐;每阶段固定时长不区分角色。

## 🔫 第三个游戏:枪鸣锈语(2026-11-02,`prototype/qmxy/`,待 deploy)

游卡 2026-05 新桌游(赛博枪战版三国杀,24 将,扩展《雾区·呓语》10-30 刚出)。研究综述 + 说明书/卡牌照片转录在 **`docs/qmxy/`**(一手来源:贴吧三国杀收藏吧用户潮声碧海的实拍)。
按风声模板接入 common/:路由 `/qmxy`、`/api/qmxy/<码>/ws`,DO `QmxyRoomDO`(绑定 `QMXY_ROOM`,**wrangler 迁移 v5**)。形态=线下辅助。
规则核心差异:无距离,命中=翻牌点数 − 每隔一人 1(NPC 算角色,阵亡不算)− 扫射 2 + 翻滚 1,>0 命中,爆头直接中+1 伤,哑火必不中;角色三属性 血量/补给/子弹上限;身份 至高之脑(公开)/免疫官/病毒/异变;安全协议(每回合 1 张射击牌,首死解除);超意识(病毒 > 脑+免疫官 → 脑三上限 +1,单挑归异变);最多 8 人,3 人用 3 个 NPC 隔座。
已做/没做清单见 `docs/qmxy/README.md` 第 6 节。**待核**:归零斩/夺取/剥离/无中生有/无懈可击/补丁的牌面原文(`qmxy-data.mjs` 里 `verified:false`)、4 人身份表;用户说之后对实体牌补。
**2026-11-02 第二批**:① 顶部「我的机密」卡撤掉,改为座位卡上「🪪 我的身份」按钮 → 弹层(身份大字 + 胜利条件 + 角色摘要 + 实体身份牌登记),同三国杀房间;② 立绘:`assets/qmxy/`(thumb 方形头像 / cards 实卡裁图(贴吧实拍,带拍照者气泡,待换) / art 干净立绘:6 孙鲁班、8 貂蝉、101~109 扩展将),Pages 直链 `ART_BASE`,座位头像点开全屏看图(有 art 的可切卡面)/ 看技能;③ 扩展《雾区·呓语》:11 将(id 101~111,pack:"wuqu",abyssOnly/special 标记)+ 4 新牌 + `ABYSS_RULES` 全部从视频抽帧转录(`docs/qmxy/raw/expansion-wuqu-transcript.md`),房内「角色池」开关(`setPack`)、座位 `abyss` 横置状态(`toggleAbyss`)、`hitCheck` 按空间分隔人/跨空间 DIFF_SPACE/悖论视界精准/深渊受击 +1。基线 **100**(2026-11-02 晚:至高之脑选定后 `_rotateBrainToSeat1` 把整桌座位含 NPC/持有者循环平移到脑 = 1 号,dealIdentities 与手动登记脑都触发)。
视频抽帧法:B 站页面 `window.__INITIAL_STATE__` 拿 cid → `api.bilibili.com/x/player/playurl?...platform=html5` 拿 mp4 直链(浏览器同源 fetch)→ curl 下载(带 Referer)→ scratchpad venv 的 `imageio-ffmpeg` 抽帧 → PIL 拼缩略图网格快速定位 → 子代理裁片放大逐字转录。
验证:`node prototype/qmxy/qmxy-sim.mjs` 100;浏览器两标签(A机/B机)走完 NPC→发身份→发角色→开局→命中判定→台账→NPC 死亡解除协议,无控制台错误。

## 🧪 线上牌桌方向:引入无名杀(noname)—— 2026-10-24 试跑结论 + 大厅 DO + Pages 部署(含白屏修复)

**背景**:朋友陆续离开西雅图,线下凑不齐 → 想要一个只给朋友圈用的线上真牌桌。自研规则引擎不现实(712 将 ≈ 1800 技能),决定探索开源的无名杀。
**事实**(仓库 `libnoname/noname`,GPL-3.0 + 不得商用,朋友圈私用 OK):纯浏览器程序(Chrome 内核 ≥91);monorepo:`apps/core` 本体、`packages/server` 联机大厅(≈430 行纯 WebSocket 中转,只依赖 `ws`,自带 Dockerfile)、`packages/fs` 本地文件后端(dev 用)。
武将包 `apps/core/character/` 含 onlyOL/standard/shenhua/refresh(界)/yijiang/huicui(璀璨)/clan(门阀)/sb(谋攻)/mobile/xianding/sp… OL 系基本全有可执行实现(含 OL 界刘封)。
**联机模型**:房主浏览器跑整局,大厅只中转(非服务端权威)→ 房主必须全程在线;服务器零负载。客户端「联机大厅」地址可填完整 `ws://…/`、`wss://…/`(`game.connect` 里 `URL.canParse` 分支)。
**本地试跑(已跑通)**:`git clone --depth 1`(2.4G)→ `npm i -g pnpm@9` → `pnpm install`(41s)→ 三个进程:
  - 本体 `pnpm --dir apps/core dev`(vite,8080 被占会用 8081)
  - 文件后端 `pnpm -F @noname/fs dev --debug --dirname=../../apps/core`(8089;没有它 dev 模式白屏)
  - 大厅 `pnpm -F packages/server dev`(8082)
  两个标签页各填 `ws://127.0.0.1:8082/` →「连接」→ 一个创建房间(八人身份)、另一个在大厅列表里点进 → 房主「开始游戏」→ 双方各自选将、身份不同、AI 补位。截图已发用户。
  ⚠ 预览面板坑:原生 confirm/alert 被禁 → GPL 确认返回 false → `game.exit()=window.close()` 关掉标签页;先在同源任一页面 `localStorage.setItem("gplv3_noname_alerted","true")` 再进 index。真实浏览器没这问题。
**生产包**:`pnpm build` → `dist/` 15,810 文件 / 1.6G(audio 798M、image 630M),单文件无 >25MB。
**✅ 2026-10-24 大厅中转已移植成 DO(`prototype/noname/hall-do.mjs`,绑定 `NONAME_HALL`,迁移 v4,路由 `/noname/`;待 deploy)**:
协议与官方 `packages/server` 完全一致(create/enter/changeAvatar/key/events/config/status/send/close;房内玩家消息原样转房主 `["onmessage",wsid,raw]`;房主 `send` 定向回传;房主断开 → 房内 `selfclose`;心跳 alarm 每 60s,无人在线即停)。
连接元数据存 ws attachment、房间表存 storage("rooms"),休眠醒来不丢;约战 events 仅内存。封禁逻辑没移植(朋友圈私用)。
**已验证**:① node 脚本(内置 WebSocket)走完 建房/进房/双向转发/定向 send/房主退出通知;② 两个无名杀客户端(vite dev)把「联机大厅」填 `ws://localhost:8787/noname/` → 建房 → 大厅列表可见 → 加入 → 房主开始 → 双方进入选将(身份不同、AI 补位)。
客户端 `apps/core/noname/library/index.js` 的 `hallURL` 默认值已改成 `wss://sgs-room.dujie1995.workers.dev/noname/`(只改了本地 clone,随 dist 一起上 Pages),玩家打开即连我们的大厅、不用填地址。
**部署**:1) `cd prototype/worker && npx wrangler deploy`(带 v4 迁移,用户跑);2) 本体 → Cloudflare Pages 项目 **`private-sgs-initial-j`**(2026-10-24 用户定名、授权我上传:`npx wrangler pages project create private-sgs-initial-j --production-branch main` + `npx wrangler pages deploy dist --project-name private-sgs-initial-j --branch main --commit-dirty=true`;以后更新本体=重新 build 后再跑 deploy 这一句);3) 朋友打开 **`https://private-sgs-initial-j.pages.dev`**,选项 → 联机 → 「联机大厅」(默认已指向我们的 DO)→ 建房/进房。
**✅ 2026-10-24 Pages 白屏已修(用户反馈「我这边貌似也是白屏」)**——根因两个,都是「纯静态托管 vs 原版假设有 dev 后端」:
  1. **`wrangler pages deploy` 会忽略任意深度的 `node_modules/` 目录**(内置 ignore `**/node_modules`),而 vite `preserveModules` 产物把 vue/core-js/crypto-js 等依赖原样放在 `dist/node_modules/.pnpm/…` → 线上全部 404 → 入口模块图加载失败 → 白屏。修法:**`prototype/noname/postbuild.sh dist`**(幂等):所有 `node_modules` 目录改名 `nm` + 改写代码里的路径引用(`service-worker.js` 里打包了 typescript,只改路径形态的字符串)。
  2. **本体 boot 无条件调 `game.checkFile("noname.config.txt")`**,而 `init/browser.js` 在探测不到 `/checkFile` 文件后端时直接 return,不装 `game.checkFile/exit/…` → TypeError → 白屏(本地 python 静态服务器复现)。修法:**补丁 `prototype/noname/patches/static-hosting.patch`**(基于 noname `1a548c9`):`browser.js` 探测失败时退化为 **只读静态适配器 StaticReadOnlyAdapter**(stat=HEAD、read=GET、list=[]、写一律报错;把 `text/html` 的 200 视为不存在以防 SPA 回退),`game.exit/export/open` 照装;同补丁含 `library/index.js` 的 hallURL 默认值。
  配套:`404.html`(关闭 Pages 的 SPA 回退,否则缺失路径 200+HTML 会让只读适配器误判「文件存在」)+ `_headers`(`.ts` 以 JS MIME 返回)。另:**jit service worker 原版只拦 localhost**(`packages/jit/src/service-worker/index.ts` 的 hostname 白名单),线上 `.ts` 扩展不会即时编译 → 已加同源判断(补丁同目录),否则控制台 `serviceWorker加载失败: SyntaxError`(不致命,只影响 TS 扩展)。
  **重建+发布完整流程**:`git clone --depth 1 https://github.com/libnoname/noname && cd noname && git apply <repo>/prototype/noname/patches/static-hosting.patch && pnpm install && pnpm build`(根目录 build 会合并 audio/image/extension,出 `dist/` 15.8k 文件)→ `<repo>/prototype/noname/postbuild.sh dist` → `npx wrangler pages deploy dist --project-name private-sgs-initial-j --branch main --commit-dirty=true`(约 4 分钟,未变文件自动跳过)。
  **验证法**:本地 `python3 static-nocache.py 8096 dist`(`.claude/launch.json` 的 `noname-static`,带 `Cache-Control: no-store`;⚠ 浏览器会把无缓存头的模块脚本启发式缓存,换端口=换 origin 最省事)→ 控制台应出现 `文件读写后端不可用,改用只读静态适配器` + `#arena .player` 8 个;线上 `curl -o /dev/null -w '%{http_code}' https://private-sgs-initial-j.pages.dev/noname.config.txt` 必须 404、`/nm/.pnpm/vue@…/nm/vue/dist/vue.esm-browser.js` 200。线上实测(预览面板):`#window` 下 17 个 menubutton、8 个 player,只剩预期 404(`/preload.js`、`/checkFile`、`/vue` 裸标识)。
  已知无伤:控制台 `Refused to apply style … /theme/style/card`(原版 link 少了文件名,本地同样)、`development build of Vue`。
**✅ 2026-10-24 第一批体验修整(用户反馈 1/2/4;3 横屏、5 技能常驻栏 待做)**——都在 `patches/static-hosting.patch` 里:
  - `mode/connect.js`:进「联机」**首次弹窗取昵称**(`game.promises.prompt`,存 `connect_nickname` 两处作用域;已有非默认昵称则不问)→ **直接连我们的大厅**(`hall_ip || lib.hallURL`),地址输入框/「连接」按钮隐藏,只在连接失败或被拒(`_status.connectDenied` 重建 UI)时露出;`_status.hallAutoTried` 保证每次加载只自动连一次。大厅里建房=「创建房间」、加入=点列表里的房间,没有邀请码概念(无名杀的「邀请链接」功能默认关,不用)。
  - 默认值(`game/config.json` + `library/index.js` 菜单 `init`):`auto_confirm` 自动确认 **false**(每次出牌都有确定/取消)、`wuxie_self` 不无懈自己 **false**(打到自己头上的锦囊也询问无懈)、`show_wuxie` 右上角「不询问无懈」按钮 **true**。⚠ 只对没在 IndexedDB 存过该键的玩家生效;老玩家在 选项→选项 里手动改。
  - 出牌时限:无名杀联机房本来就有 `connect_choose_timeout`(建房设置,默认 30 秒,可选 10/15/30/60/90),读条=`ui.timer`+`player.showTimer`;用户反馈「没读条」待复现(可能是单机 AI 局或房主视角)。
  - 两个莫名其妙的首次弹窗也去掉:`new_tutorial` 默认 **true**(不再问「是否进入新手向导」);`init/index.ts` 手机 UA(iphone/android/mobile)首次触屏不再 confirm「是否切换到触屏模式」,直接启用 touchscreen+phonelayout 并 reload(iPad/桌面触屏仍走原 confirm)。
  - wiki `index.html` 房间 section 下加了「线上牌桌(朋友圈内测)」链接。
  - 线上实测(预览面板):进「联机」→ 取名弹窗 → 确定 → ws 直连 `wss://sgs-room…/noname/` → 大厅出现「创建房间 / 在线 / 约战」,地址输入框全程隐藏;`lib.config.auto_confirm=false / wuxie_self=false / show_wuxie=true` 生效。
  未做:**3 手机横屏**——浏览器不能强制横屏(iOS 不支持方向锁;Android 仅全屏可锁),方案=PWA manifest `orientation: landscape`(添加到主屏幕后生效,仅 Android)+ 竖屏时盖「请旋转手机」提示 + 默认手机横版布局;**5 技能常驻在头像下方(可发动变绿/被封锁显示锁)**——无名杀无此选项,要写 UI 扩展(读 `player.getSkills()`、`skill_blocker`、`_status.event` 可用判定)。
**✅ 2026-10-30 第二批(用户反馈:弹窗太重 / 手机报错)**——补丁基线已升到 noname `b481b17`(scratchpad 清空后按 README 流程重 clone,两份 patch 干净套用):
  - 「是否输入邀请链接以进入联机地址和房间?」原生 confirm:来自 `mode/connect.js` 的 `read_clipboard`(「读取邀请链接」,原版默认 **开**)→ 菜单 `init` 改 false,且 `lib.hallURL` 存在时整段跳过。
  - iPhone 进房后弹「NotAllowedError: The request is not allowed by the user agent…」:是 iOS Safari 拒绝无用户手势的 `ui.backgroundMusic.play()`(`content.ts` 两处 + `ui/create/index.js` 一处),返回的 rejected promise 被 `window.onunhandledrejection` 捕获成错误框 → 三处包成 `Promise.resolve(...).catch(()=>{})`。
  - 未改(待讨论/待复现):①房间码——我们的大厅本来就列出所有房间、点即加入,人少时就一个房间,暂不做;②「三选一技能第三项被确定行挡住」需要截图/具体技能+设备复现(控制条 `#control` 与 `.dialog` 叠放的 CSS);③铁索连环「先点牌再出重铸」:现为内置技能 `_recasting`(`library/skill.js`,phaseUse 常驻按钮),改成选牌后出现要改 chooseToUse 交互,归入下一批 UI 扩展(和技能常驻栏一起)。
  - 下一步方向(用户 2026-10-30):统一将池 + 把我们的身份模式变体(大忠似奸/失心疯/暴君/昏君/无间道)做进身份局的游戏模式选项 → 写无名杀扩展 `extension/sgs-friends/`:读 /pool 白名单灌 `identity_banned`、线下将、模式变体。
**✅ 2026-10-30 扩展第一期:将池接入(`prototype/noname/extension/sgs-friends/extension.js`,源码在我们仓库,构建时拷进 noname `apps/core/extension/`)**
  - 形态:无名杀「内置 play 包」(同 boss/cardpile):`game/package.js` play 表 + `config.json` `all.stockextension`(**不在这个名单里 importExtension 会直接当空扩展,这是最初没加载的原因**)+ `init/index.ts` `toLoad.add("sgs-friends")` 强制加载。⚠ 联机模式下无名杀不跑 play 的 init/arenaReady(`init/index.ts` connect 分支跳过 loadPlay),所以拉将池放在模块顶层 `kickoff()`,每 300ms 等 `lib.character` 有货(splash 选模式前武将包没装,不能设超时)。
  - 数据:worker 新路由 **`GET /api/noname-pool`**(CORS *,`prototype/sgs/worker.mjs`,**待用户 deploy**):`{updatedAt, pools:{junzheng|2v2|douzhu|1v1:{label,seats,white:[名],ban:[名]}}, genre:{名:势力}}`。扩展默认读 junzheng,可在 扩展 菜单切(`sgs-friends_pool_playpackconfig`);接口挂了用 localStorage 缓存;本地调试 `localStorage.sgs_friends_pool_api = "http://localhost:8787/api/noname-pool"`(把线上池灌进本地 DO:`curl 线上/api/pool > f.json; curl -X PUT --data-binary @f.json localhost:8787/api/pool`)。
  - 名字匹配(核心坑):无名杀 `lib.translate[id]` 自带前缀,且前缀是「平台+类别」组合("界"/"OL谋"/"新杀谋"/"手杀界"/"☆SP");`${id}_prefix` 只是上色元数据。规则:平台记号 OL/新杀→无、手杀→移动版、标→标;类别 ★SP/☆SP/J.SP→SP、晋→无;不认识的记号(武/乐/侠/星/威/用间/衰/徐兖/TW/PE…)不参与。同名多版本:先按平台取第一组有货(OL > 无 > 新杀;移动版只认手杀),组内按势力过滤(`lib.character[id].group`,贾充 群/晋),再去掉 ★☆J.SP 版,再并列取 `ol_` 开头。别名 `ALIAS = {冯方女: 冯方}`。
  - 结果(线上池 197 白名单):对上 **189**,未对上 8 = 界伏皇后(无名杀没有)+ 我们的线下将(线下孙寒华/SP徐氏/移动版谋韩当/神黄月英/教主张角/暴君董卓/昏君刘宏,以后作扩展武将补)。生效方式:内存写 `lib.config.identity_banned` / `connect_identity_banned`(建房菜单 `startMenu.js:78` 读它)/ 当前 `banned`,不落盘,池子改了下局自动跟。⚠ 首局竞态:splash 点「身份」后选将框会在池子到达前生成 → 把就绪 promise 推进 `_status.onprepare`(本体 `game.loop()` 前 await 它,`init/index.ts` ~605),最多等 6s。
  - 下一期:身份局变体(暴虐无道 → 大忠似奸 → 失心疯/无间道):`mode/identity.js` 的 `identity_mode`(normal/zhong/stratagem/purple)+ 身份表 `config.json mode_config.identity.identity` + 发身份(identity.js ~170-260)+ `checkResult`(~820-975)+ 翻译/配色;间者/袒佞等特殊规则作技能。
**✅ 2026-10-30 扩展第二期:身份局变体「暴虐无道」(`mode/identity.js` 补丁,随 static-hosting.patch)**
  - 入口:选项→身份→「游戏模式」/ 联机建房「游戏模式」多了 **暴虐无道**(`library/index.js` 两处 `identity_mode` item + `package.js` submode 翻译)。
  - 实现:**暴君复用 `zhu`**(1 号位、亮身份、主公技、候选将数、>4 人 +1 血 全同主公;只把 `lib.translate.zhu/zhu2` 改成 暴/暴君),新身份 `zheng` 诤臣 / `jianzhe` 间者 / `ni` 逆乱(翻译 + `layout.css` data-color 借 忠/内/反 三色)。模块级 `setupBaonue()`(自包含,`game.broadcastAll` 给客户端):写 `lib.config.mode_config.identity.identity` 身份表(2~10 人,同 shared/identity.mjs 的 baonue 表)+ `_status.mode="baonue"`。
  - 规则点:暴君 `maxHp += 2`(选将后、加强主公之前,broadcastAll);`dieAfter2`:暴君击杀回复 1(其余身份无击杀奖惩、无主杀忠罚);`checkResult`:暴君死→有逆乱活=逆乱胜,否则诤臣胜;其他人全死=暴君胜;`_status.currentPhase` 是存活间者则**间者单独胜**;写 `_status.winner/loser` 供联机结算。`realAttitude` 给 AI 补了阵营态度。年限/平民/双内奸在此模式下不生效。
  - 本地验证(dev,6 人):身份表 1/2/1/2 正确、暴君标签「暴」亮明、上限 3+1+2=6;四种结局用 `player.die({source})` 手动触发都判对(`die(reason)` 的 reason 要带 `.source`,直接传玩家不算击杀)。**联机实战未试**,下次开房选暴虐无道跑一局。
  - 下一期:大忠似奸(昏君/奸臣/忠臣/义军 + 袒佞/分线变种)→ 失心疯(失心盖牌)→ 无间道(双阵营牌背)。
**✅ 2026-10-30 扩展第三期:「大忠似奸」(含本桌「昏君二线」变种;identity.js 补丁)**
  - 身份:昏君复用 `zhu`(显示 昏/昏君)、奸臣 `jianchen`(固定 1)、忠臣复用 `zhong`、义军 `yijun`;表同 shared/identity.mjs(4 人 1/1/1/1 … 10 人 1/1/3/5)。`setupDazhong()` 广播身份表+翻译;选将后 `broadcastAll` 让义军在各自客户端本地看到彼此(`player.showIdentity()` 是本地的,不广播)。
  - 规则:杀义军摸两张;昏君杀忠臣无惩罚。全局技 `dazhong_rule`(`game.addGlobalSkill`,trigger global dying,filter `player===event.player`):奸臣首次濒死 → `broadcastAll(showIdentity)` 亮明 + 昏君得〖袒佞〗`dazhong_tanning`(source damageBegin2 `trigger.cancel()` 防伤害;mod playerEnabled 禁延时锦囊;global dyingAfter 未对其用桃则 `showHandcards`)+ 奸臣挂 `dazhong_tanning_target`(mod canBeDiscarded/canBeGained:事件名为 guohe/shunshou 且非判定区 → false;注意 lib.filter 传给 mod 的 `event` 已是父事件名字符串)。奸臣阵亡时在 `dieAfter2` 分线:忠臣数≥义军数 → `_status.dazhongLine="hunyong"`(昏君胜利条件=奸臣),否则 `"fanran"`(昏君 `loseMaxHp()`、并入忠臣阵营、此后杀忠臣 `modedDiscard` 全部牌);标记技 `dazhong_hunyong/fanran` 挂昏君身上提示。`checkResult`:昏君死=义军胜;否则 忠臣全死=奸臣胜(含已死奸臣)、奸臣+义军全死=忠臣胜,昏君按分线取对应条件(未分线=忠臣与义军全死)。
  - **⚠ 通用坑(暴虐无道也中招,已一起修)**:新身份没有 `choice_<身份>`(候选武将数)配置 → `get.config("choice_x")` 为 undefined → **AI 一张候选都拿不到、整局没武将**。setupX 里补 `lib.config.mode_config.identity.choice_*`(诤臣同忠臣/间者·奸臣同内奸/逆乱·义军同反贼),联机分支再补 `lib.configOL.choice_*`。
  - 本地验证(6/7 人):义军互认、奸臣濒死亮明+昏君得袒佞、袒佞防伤害(4→4)/禁延时锦囊目标、幡然醒悟(-1 上限,杀忠臣弃牌 6→0)、昏庸无道(上限不变)、杀义军摸 2、四类结局(义军/奸臣+昏君/昏君+忠臣/…)都对。**联机实战未试**。
  - 下一期:失心疯(教主/护法/官兵/内奸 + 失心盖牌:本人看不到真实身份、教主可见)→ 无间道(龙/虎牌背双阵营)。
**✅ 2026-10-30 扩展第四期:「失心疯」(identity.js 补丁)**
  - 身份完全复用标准四身份,只改叫法:教主=zhu(教)、护法=zhong(护)、官兵=fan(官)、内奸=nei;胜负判定、击杀奖惩(教主杀护法弃牌、杀官兵摸三)直接走标准代码,不用动 `checkResult`。身份表同 shared/identity.mjs(6 人 1/2/2/1、7 人 1/2/3/1、8 人 1/2/3/2…)。额外规则:任何角色击杀失心 `loseMaxHp()`(dieAfter2 里加在标准奖惩之前);教主 ≤4 人时也补 +1 血+1 上限(>4 人标准主公规则已加)。
  - **失心 = 纯显示层**:`assignShixinLost()`(主机,两条发身份循环之后各插一次:本地 `special_identity` 判断前、联机同位置)从非教主随机抽 `SHIXIN_LOST[n]`(4~7 人 1,8+ 人 2)个,`broadcastAll` 给各端打 `storage.shixin_lost`、`identityShown=true`(别人不能再猜)并 `setIdentity()`。覆写 `element.player.setIdentity`(基类方法先存成模块级 `baseSetIdentity`,`lib.element.player === Player.prototype`,mixinElement 会把模式方法直接写上原型):失心且未死且未终局时——非教主视角(含失心本人)一律显示「失」(配色 shixin,借明忠橙色);教主视角显示真实身份但用失心配色;死亡 / `game.showIdentity`(终局,置 `_status.shixinRevealAll`)后亮真身。开局字幕 `getVideoName` 对失心本人显示「失心」。真实 `identity` 字段不动,AI 与结算照常(朋友圈默认不翻内存)。
  - 本地验证(7 人,我是教主):配比/失心数对;三种视角(非教主→失、本人→失、教主→护+失心色)对;击杀失心者上限 3→2;失心死后标签亮真身;教主死→官兵胜照常。**联机未实战**。未做:教主张角〖蔽众〗(无名杀无此将)。
  - 下一期(最后一个):无间道——龙/虎双阵营、主帅/护卫/内鬼、牌背公开阵营而真实阵营可能相反;与标准身份局差异最大,要自己写 checkResult 与 AI 态度(参考 purple 3v3v2 的结构)。
**✅ 2026-10-30 扩展第五期(最后一个变体):「无间道」(identity.js 补丁)**
  - 身份:`lZhu/lWei/lGui`(龙主帅/护卫/内鬼)`tZhu/tWei/tGui`;真实阵营 `wujianCamp()`:内鬼反转(龙内鬼=虎军)。表同 shared/identity.mjs(4/6/8/10),奇数人数多一名护卫。**不设主公**:`assignWujian()` 随机一名主帅先手并占 `game.zhu` 位(后续大量代码假设 game.zhu 存在:本地 `if(!game.zhu) game.zhu=game.me`、联机 `game.zhu.setIdentity()`),`isZhu=false` 故无主公技。
  - 显示层(覆写的 `setIdentity` 加 wujian 分支):牌背 龙/虎 全场公开(配色 `lcamp` 红 / `tcamp` 蓝);主帅公开「帅」;本人见真实角色;主帅看**对方牌背**所有人真实角色;其余只见 龙/虎。显式传入的猜测键(`wujian_wei/wujian_gui`,`getIdentityList`)原样显示。主帅死亡 → `dieAfter2` 把己方安插在对方的内鬼 `storage.wujian_revealed` 广播亮出(龙主帅死→虎内鬼)。终局 `game.showIdentity` 置 `_status.wujianRevealAll`。
  - 规则:击杀真实同阵营 → `modedDiscard` 全部牌;主帅 +1 血上限(占 zhu 位的那位在联机 >4 人路径会先吃标准主公 +1,单将时按 `maxHp > get.infoMaxHp(原上限)` 判断已加过);`checkResult`:龙内鬼死=龙军胜,虎内鬼死=虎军胜(主帅死不结束);`realAttitude` 按真实阵营。顺手修:`special_identity`(8 人特殊身份)在 baonue/dazhong/wujian 下跳过,否则 `fans.randomRemove()` 取空会崩。
  - 本地验证(8 人):配比 1/2/1 ×2、我(龙内鬼)看别人只有龙/虎、主帅视角看对方牌背真身、护卫杀本方主帅弃牌且虎内鬼暴露、虎内鬼死 → 虎军四人胜(含我这个龙内鬼)。**联机未实战**。
  - 至此四个变体(暴虐无道/大忠似奸/失心疯/无间道)+ 将池都在「游戏模式」下拉里。后续可做:线下将作扩展武将(线下孙寒华/SP徐氏/教主张角〖蔽众〗/暴君董卓〖肆虐〗/昏君刘宏〖障目〗〖鬻爵〗)、战绩回传 /api/history、技能常驻栏/重铸交互、手机横屏 PWA。
**✅ 2026-12-14 大忠似奸「昏君 + 奸臣 + 忠臣」时忠臣方发起不了投降 / 谋程昱〖胆持〗选的类型被写进日志(扩展 `sgs-friends` ⑩ + `character/onlyOL/skill.js` 补丁;本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「无名杀这边昨天发现大忠似奸里只剩下昏君+奸臣,以及忠臣,忠臣方无法投降。然后无名杀里谋程昱的技能,受伤角色选择牌的类型后,日志里会展示,这个应该是秘密信息,不应该提前被其他人知道吧」。
  - **投降(Bug 1)原因**:`surrenderCamp` 里昏君在奸臣阵亡分线(`_status.dazhongLine`)之前一律自成一方 `"zhu"`,所以「昏君 + 奸臣 + 忠臣」算出 3 个阵营,不满足「只剩两个阵营」。核对 `checkResult` 的 dazhong 分支(昏君存活时:奸臣胜 = 忠臣全灭;忠臣胜 = 奸臣和义军全灭;未分线时昏君胜 = 忠臣和义军都全灭;昏君死 = 义军胜):**未分线且场上已没有存活义军**时,昏君胜 ⇔ 忠臣全灭 ⇔ 奸臣胜,昏君死则两人一起输 —— 同胜同负。之后奸臣死时分线必然是「昏庸无道」(忠臣数 ≥ 0 = 义军数),也跟着奸臣走,一致。
  - **改法**:未分线时 `game.hasPlayer(义军) ? "zhu" : "jianchen"`;分线后不变。投降成功的赢家集合本来就按 `surrenderCamp` 取,昏君自动和奸臣一起获胜。`surrenderCampName` 在昏君并进奸臣方 / 忠臣方时显示「奸臣方（含昏君）」/「忠臣方（含昏君）」,记录读作「忠臣方投降，奸臣方（含昏君）获胜」。
  - **其他变体核对,没有同类问题**:标准 / 明忠 / 失心疯(都走标准 checkResult)—— 主忠一方、反贼一方、每个内奸各自一方(内奸只有独活才赢),平民存活即胜、和谁都不同负,仍各自一方;暴虐无道 —— 暴君(其余全死才赢)、诤臣(暴君死且无逆乱存活)、逆乱(暴君死且有逆乱存活)、间者(自己回合内别人达成胜利)四者两两胜负条件不同;无间道只有龙 / 虎两方。
  - **胆持(Bug 2)泄露点**(上游 `olsbdanchi`,谋程昱只用这一版,`old_olsbdanchi` 是旧版没人用):① `game.log(target, "选择了", 类型)`(主机 `game.log` 会 broadcast 给所有客户端,也进历史记录栏 logv);② `target.popup(类型)`(`$damagepop` 也会广播)。没有标记 / storage / 聊天气泡;选择弹窗本身只在选择者端。
  - **改法**:公开日志只写「X 为【胆持】选择了一个类型」;选择者本人看到私密日志「你为【胆持】选择了基本牌（只有你能看到）」+ 头像气泡 + 自己座位上的提示条「胆持 基本牌」—— 选择者是 `game.me`(单机 / 房主)时本机执行,并在执行期间把 `game.broadcast` 临时换成空函数(`game.log` / `popup` / `addTip` 都会顺手广播);联机客人用 `target.send` 单发(函数只用参数和全局 lib/game/get)。伤害来源用出下一张牌、比较时公开:「X 为【胆持】选择的类型是基本牌，Y 使用的无中生有是锦囊牌，类型不同」+ 气泡;回合结束都没用牌则不公开,提示条在两种情况下都收掉。**程昱本人也看不到**(原文没写他知道,代码里也没有给他看的设计)。
  - **实测**:Bug 1 单机 5 人大忠似奸(控制台改身份 / 移除义军):4 方、3 方(昏君 + 奸臣 + 义军)都提示「场上不是只剩两个阵营」;昏君 + 奸臣 + 忠臣 → 昏君算 `jianchen`,我(忠臣)发起即通过,赢家 = 奸臣 + 昏君,记录「忠臣方投降，奸臣方（含昏君）获胜」。**联机**(本地大厅 + 两个客户端,4 人大忠似奸,房主是昏君、客人是忠臣):义军活着时客人发起被拒;义军阵亡后客人发起 → 立即结算,房主(昏君)战斗胜利、客人战斗失败。Bug 2 **联机**:① 房主加〖胆持〗决斗客人 → 客人选「基本」→ 客人看到私密日志和提示条,房主(程昱)日志只有「选择了一个类型」、页面任何地方都没有「基本牌」;房主再用无中生有 → 两端日志都公开「基本牌 / 锦囊牌,类型不同」,客人提示条消失,房主得到视为无中生有 + 视为杀的询问。② 客人加〖胆持〗、房主受客人伤害 → 房主选了「装备」→ 房主本机私密日志 + 提示条,客人(程昱)日志和历史栏都没有「装备牌」,`game.broadcast` 已还原;来源本回合没再用牌,回合结束提示条收掉、没公开。
  - **没做 / 限制**:选择者断线重连后私密日志和提示条不会补发(只在选择当时发一次);房主机器内存里本来就有所有信息(无名杀联机是房主跑整局),只防界面泄露。
  - **环境**:clone 换到本会话 scratchpad `/private/tmp/claude-501/s/394869625426/scratchpad/noname`(旧 clone 残缺没再用),`.claude/launch.json` 三处路径已改;重建 + 两份补丁 + 扩展 + build + postbuild,dist 15,828 文件。
**✅ 2026-12-07 许劭:〖濯名〗给出去的技能直接可用;技能组与 OL 上线版的差异清单(`character/sp/skill.js` 补丁,本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「上周试了一把许劭,我其实没搞清楚许劭的技能组和线上有没有对齐;其次我记得我给了别人一个苦肉,但是到了他的出牌阶段还是锁着的」。
  - **没对齐**:无名杀的 `ol_xushao` 是测试服版本(12-04 就记过,用户当时说先跳过)。它的机制:评鉴得到的技能挂在 `additionalSkills.olshilun` 下并被 `olshilun_use` 的 skillBlocker **锁住**;要在对应时机(出牌阶段 / 结束阶段 / 受到伤害后,各限一次)点「世论」按钮选一个技能解锁,用一次后失去;〖濯名〗把自己的一个评鉴技能转给别人时,**连这道锁一起给了**。
  - **「苦肉锁着」不是结算错**:本地联机复现 —— 被给技能的人技能栏里多一个「世论」按钮,点它 → 选〖苦肉〗→〖苦肉〗才出现并可用。不知道这一步就像是一直锁着。
  - **改了**(上线版原文「令一名其他角色获得一个评鉴技能,直到其发动此技能」):〖濯名〗不再给目标加 `olshilun_use`,目标拿到就能直接用,发动一次后由全局的 `olshilun_sync` 收回(许劭因此摸一张)。目标自己也是许劭时把该技能标成已解锁。描述补上「直到其发动此技能」。
  - **仍与上线版不同、没动的**(要游戏里的实际表现才能定):① 许劭自己用评鉴技能 —— 上线版写「获得对应技能(每回合每个时机限发动一次)」,没有「发动并失去」,是否还要先点世论选、用完是否失去都不清楚;② 〖濯名〗时机上线版是「造成或受到伤害**时**」,这里是伤害**后**;③ 上线版「获得一个评鉴技能」没写「你的」,是转移还是另给不确定;④ 评鉴小游戏本身(找称号)和技能池没核对。
  - 实测:联机(本地大厅 + 两个客户端)复现旧流程(世论 → 选苦肉 → 解锁 → 使用);去掉锁后客人端〖苦肉〗直接出现,用一次(体力 2→1、摸两张)后技能和按钮都消失。新包单机走真实〖濯名〗:许劭受到伤害 → 询问里选〖苦肉〗给电脑 → 对方 `hasSkill("kurou")` 为真、没有 `olshilun_use`、没有 blocker,许劭失去该技能并摸一张。
  - **环境**:clone 在 12-06 零点又被系统清了(顶层文件和 .git 残缺)→ `pnpm build` 报没有 package.json,而且**残缺目录里跑 `git diff > 补丁文件` 会把仓库里的补丁冲成 0 行**(git 退化成 `--no-index` 打印用法)→ 已 `git checkout` 还原、重 clone `4175c09` + 两份补丁 + 扩展 + 本次修改 + install / build / postbuild(15,828 文件)。以后重新生成补丁前先确认 `git -C <clone> rev-parse HEAD` 正常,并先写到临时文件、非空再覆盖。

**✅ 2026-12-05 线上牌桌「手牌速览」:悬停手牌数角标看已知的牌(扩展 `sgs-friends` ⑪,只改了扩展;本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「在每个人的手牌那里,增加一个当鼠标 hover 过去的时候可以展示已经明了的牌,其余未明置的牌只展示牌背」。
  - **「已知」用引擎现成的记录**:`card._knowers`(本来是给电脑出牌用的)+ `card.isKnownBy(game.me)` —— 明置的手牌、展示过的(`showCards` → everyone)、明着获得的(从处理区 / 弃牌堆拿、`visible` 的给牌 → everyone)、从你手里拿走的(来源知道)、你观看过的(`viewCards`)、有 `viewHandcard` 标签的技能。引擎的清除规则也沿用:一名角色**不公开地**失去手牌后,他剩余手牌的知情记录全部清空(别人分不清少的是哪张)。
  - **同步**:`_knowers` 只在房主端的事件里维护 → 扩展包了 `Card.prototype.addKnower / removeKnower / clearKnowers`,房主端把改动过的牌攒 150ms 后 `game.broadcast` 给各客户端;客人进局 / 重连后发一次 `sgsKnowSync` 要全量。无名杀的联机本来就把所有人的手牌内容发给每个客户端,同步「谁知道」不多泄露什么。旁观者只看 everyone 级别的。
  - **界面**:事件委托在 `document` 上(角色节点会随重连重建),目标是 `.player > .count`(别人的、活着的);桌面 `mouseover` 弹出、移开收起;触屏在捕获阶段拦 `touchend`(点角标弹出,4 秒后或点别处收起,不会同时当成点选该角色)。弹窗用 `ui.create.dialog("hidden")` + `addSmall([known,"card"])` / `addSmall([unknown,"blank"])`,牌缩到 0.6 倍,开着时每 0.5 秒按手牌变化重画;自己的角标不弹。
  - 顺带:`surrenderInGame()`(投降按钮和这里共用的「是否在局里」)补了重连的情况 —— 重连回来的客人端在下一个回合开始前 `_status.currentPhase` 和 `game.phaseNumber` 都是空的,原来会导致**重连后投降按钮消失到下个回合**;加了 `_status.gameStarted && 所有人都有 name1`。
  - **实测**:单机 —— 给电脑两张牌加知情者,悬停显示「共 6 张,你已知 2 张」两张牌面 + 四张牌背。联机(本地大厅 + 两个客户端)—— 房主端三张牌分别设为 所有人 / 只有客人 / 只有房主 知道:客人悬停看到前两张牌面、房主看到第一和第三张;真实对局里电脑顺走房主一张牌后,房主端自动显示知道那张;客人刷新重连后全量同步回来、按钮也在;触屏事件弹出 / 点别处收起 / 4 秒自动收起、且没有传到角色节点。

**✅ 2026-12-05 线上牌桌「投降」:阵营表决(扩展 `sgs-friends` ⑩ + `mode/identity.js` 补丁;本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「做个投降功能:如果场上只剩两个阵营,则一方可以选择发起投降;投降人数大于本阵营存活人数一半(向上取整),即投降成功,本局游戏结束进入结算」。
  - **门槛我按 `需要同意人数 = ⌈存活人数 / 2⌉` 做的**(1→1、2→1、3→2、4→2、5→3;发起人算一票)。原话「大于一半(向上取整)」也可以读成严格过半(2→2、4→3),用户没明说,改 `surrenderRequest` 里的 `need` 一行即可。
  - **范围**:只有身份模式(标准 / 明忠 / 暴虐无道 / 大忠似奸 / 失心疯 / 无间道);3v3v2、谋攻、斗地主等提示「当前模式不支持投降」。单机也能用。
  - **阵营划分**(`surrenderCamp`,按各变体的胜负条件):标准 / 明忠 / 失心疯 = 主忠 一方、反贼一方、每个内奸各自一方;无间道 = 龙 / 虎(内鬼算真实阵营);暴虐无道 = 暴君 / 诤臣 / 逆乱 各一方,间者各自一方;大忠似奸 = 忠臣 / 奸臣 / 义军,昏君在分线前自成一方,幡然醒悟后归忠臣、昏庸无道后归奸臣。存活角色的阵营数 = 2 才能发起。
  - **流程**:右上角「投降」按钮(活着、在局里才显示;扩展里 1 秒轮询,没有统一的开局 / 重连钩子)→ 确认框 → 客人 `game.send("sgsSurrender","start")` / 房主直接调 → **房主端**统计:发起人算同意,**电脑和掉线的队友视为同意**,失心疯里「失心」的角色不参与也不计人数;够票直接通过,否则给本阵营其余真人弹表决框(30 秒不点视为不同意,**不写是谁发起的**,对方阵营什么都看不到);票够 → 通过,反对多到不可能够 / 超时 → 不通过,该阵营 2 分钟内不能再发起。
  - **结算**:对方阵营(含已阵亡的)全体获胜,其余人失败 —— 沿用变体的 `_status.winner / _status.loser` + `game.showIdentity()` + `game.over()`,不经过牌局事件流(表决弹窗和消息都在事件流之外,不打断当前结算)。结束前先 `broadcastAll` 收掉各端停着的选牌状态和按钮(否则正在出牌的人结算画面上还留着「结束回合」)。
  - **顺手修的隐患**:`checkOnlineResult` 里「输家人数 = 存活人数 → 平局」只对 3v3v2 成立(它的 loser 只含存活者);我们的四个变体(以及这次的投降)把阵亡者也放进 loser,人数碰巧相等时所有联机玩家都会显示平局 → 限定到 purple 模式。
  - **上游旧的「投降」按钮撤掉**:原来某一方只剩一人时给他一个按钮,点了立刻阵亡(身份模式里);新功能覆盖了这种情况,两个同名按钮会混。
  - **联机实测**(本地大厅 + 两个客户端 4 人局,身份在房主端临时改):三个阵营时发起 → 只有发起人看到「场上不是只剩两个阵营」;3 人阵营需 2 票 —— 超时未通过并进入冷却(再点提示还剩多少秒)、一人点不同意后另一人也反对 → 提前判未通过、队友点同意 → 通过并结算(对方电脑获胜,两个真人都显示战斗失败);内奸独自一方发起 → 立刻结算,房主(正停在自己出牌阶段)显示战斗胜利且残留按钮已清,客人显示战斗失败,记录里有「内奸投降,主公方获胜」。对方阵营全程收不到任何提示。暴虐无道 / 大忠似奸 / 无间道 / 失心疯的阵营划分没有逐个开局测,只按胜负条件写了。
  - 坑:客人端的 `_status.waitingForPlayer` 开局后一直是 true,不能用来判断「还在等人」;`forced` 技能跳过 cost 那条同理记在上一段。

**✅ 2026-12-05 铁索连环的铁索挡住装备(`layout/long2/layout.css` 补丁,本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「现在铁索连环会在 UI 上挡住挂上的装备」。
  - 原因:横置样式默认「铁索」= 角色框正中一条 20px 高的横条(`.player > .chain { top: calc(50% - 10px) }`,z-index 3,压在装备栏 z-index 2 之上)。我们默认的 long2 布局里装备栏从底部往上叠、每行约 21px(再缩 0.8),**装满 5 件(武器 / 防具 / 两匹马 / 宝物)时最上面那行正好落在铁索的位置**,被整行盖住;4 件以内不重叠。
  - 改法:long2 布局下非 minskin 的角色,铁索上移到 `top: calc(50% - 36px)`(落在第 5 行装备上沿之上,留 6~7px)。没有去动层级(让铁索压到装备文字后面会更难读)。装备栏被扩展到 6 格以上的少数情况仍会碰到。
  - 单机实测(8 人局,给每人塞 5 件装备 + 横置):改前第一行(青釭剑)整行被盖;改后桌面 1024×768 与手机 375×812 两种尺寸下铁索底边都在第一行装备之上 6~7px。

**✅ 2026-12-05 断线重连后,已登场的隐匿武将在重连者那边又变回隐匿(`noname/library/index.js` 补丁,本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「断线重连后,客人端看到司马师会回到隐匿状态」。
  - 原因(上游 bug):客户端 `lib.message.client.reinit` 重建每个角色时调 `player.init(name1)`;带隐匿技的武将(`hasHiddenSkill`)在 init 里会被当成未登场 —— `name = "unknown"`,加 `unseen` 和 `unseen_show` 两个样式类。随后的还原只做了 `if (!info.unseen) classList.remove("unseen")`:`unseen_show` 没摘(头像照样盖住、体力按 1/1 画),`name` 也因为 `info.name == info.name1` 没被写回。主机端状态是对的,只是重连者(和中途进来的旁观者,同一段代码)的显示错。
  - 改法:`info.name` 与当前不同就写回;`!info.unseen` 时两个类一起摘(`unseen2` / `unseen2_show` 同理)。
  - 联机实测(本地大厅 + 两个客户端,4 人局):主机把一个电脑换成已登场的晋司马师 → 客人刷新重连 → 客人端该角色 `class="player fullskin"`、名字 / 体力 3/4 / 技能正常;另把一个电脑做成未登场状态(`unseen` + `name=unknown`)→ 客人重连后仍是 `unseen_show unseen`、名字 unknown。

**✅ 2026-12-05 谢灵毓〖元嫡〗改为跨回合累计(无名杀 `character/xianding/skill.js` 补丁 + 线下房间元嫡工具;sim 904→908;Pages / worker 待用户 deploy)**
  - 用户实战:「应该有个基本牌组,跨回合记录的,只要任意时候集齐杀闪桃就可以在这个回合摸一张;比如第一回合有杀闪,第二回合有个桃,那第二个回合可以摸一张的,但我刚才发现没摸」。
  - 原因:11-22 我按原文「每回合首次……均进入过弃牌堆后」写成了**本回合内**三个牌名都进过弃牌堆;线下房间的元嫡工具(10-16)也是同一个理解(「新回合」会清空勾选)。两边一起改。
  - **现在的口径**(两边一致):牌名记录跨回合累计;集齐当前牌名组 → 摸一张,记录清空重新累计;每回合至多摸一次。本回合摸过之后又集齐的,记录留着,之后的回合里再有组内牌名的牌进入弃牌堆时摸(这一条是我补的,原文没写)。「其中有牌不因使用进入弃牌堆」按整段累计期内算。
  - **无名杀**:`olyuandi` 不再翻本回合的 `cardMove` 历史,改成 `storage.olyuandi_seen = {names, notUse}` 逐次累计(`broadcastAll` 同步给客户端,「嫡」标记里显示「已进入过弃牌堆」),每回合一次用临时技能 `olyuandi_used`。单机实测(测试钩子跳过所有人的摸牌 / 出牌阶段,往弃牌堆直接丢牌):回合一进杀、闪 → 不摸;回合二进桃 → 摸一张并让我移除一个牌名(非使用进入),同回合再集齐不摸、记录留着;回合三再进一张闪 → 摸一张。联机没另测。
  - **线下房间**:`ydMark` 集齐时摸牌并清空 `seen`(返回 `drew`);`newTurn` 只重置 `drawn`,不清勾选;新增 `ydClaim`(已集齐且本回合没摸过 → 摸一张并清空,UI 上是「又有组内的牌进入弃牌堆 → 摸一张」按钮);提示文案同步。

**✅ 2026-12-04(续)无名杀自己补 OL 魔张角 `dm_zhangjiao` + 蔡贞姬〖柯笛〗后半句(`character/onlyOL/*` + `character/sp/skill.js` 补丁,立绘在扩展目录;本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「魔张角线下好难玩,无名杀里这些都实现了么」→ 上游没有 →「要不我们手动实现补齐一波 ol 这几个武将吧,许劭这个可以先 skip,我还没搞太明白」。许劭仍是上游测试服版,没动。
  - **魔张角**(onlyOL 包 `dm_zhangjiao`,群 3 血,进 `onlyOL_demonized`;立绘 `extension/sgs-friends/dm_zhangjiao.jpg`(官方图床 74200 缩到 528×700),角色条目用 `img:` 指过去;将池按名字「魔张角 + 群」自动对上,不用改扩展):
    - 〖济宇〗`oljiyu`:监听进入弃牌堆的牌(`loseAfter / cardsDiscardAfter / loseAsyncAfter / equipAfter` + `getd()`),`storage.oljiyu = {suits, types, modified}`;凑齐四种花色或三种类型算一组 → 该组清空重计,每回合第一次凑齐时从牌堆 / 弃牌堆随机拿一张属性伤害牌(火 / 雷 / 冰杀、闪电、火攻)。每回合首次受到伤害时(`damageBegin4`,临时标记 `oljiyu_damaged`):未修改 → 选至多 X 名角色(X = 当前记录的花色数 + 类型数)各从牌堆随机得一张符合记录的牌;已修改 → 防止伤害并做一次闪电判定(黑桃 2~9 受 3 点无来源雷电伤害)。标记「济」里能看到当前记录。
    - 〖天启〗`oltianqi`:出牌阶段不限次数,重铸一张属性伤害牌并获得对应技能 —— 火杀 `dclihuo`(无名杀的「OL界程普」,不是 `re_chengpu` 的 `ollihuo`)/ 雷杀 `olzuolian` / 冰杀 `qingleng` / 闪电 `xinleiji` / 火攻 `olhuoji`;获得后若技能数(非 charlotte、有描述的)不少于其他所有人 → `olrumo` + 〖震寰〗。
    - 〖震寰〗`olzhenhuan`:限定技,先选按花色还是类型,再逐组选先后(先选的在最上面),弃牌堆全部按组(组内随机)`cardsGotoPile(..., "insert")` 到牌堆顶,然后 `storage.oljiyu.modified = true`(`dynamicTranslate` 换描述)。
    - **按自己理解定的四处**(文本没写细,用户说过对照游戏再纠正):「凑齐一组」是累计记录而不是看弃牌堆现有的牌、凑齐后该组清空;同回合已拿过牌时再凑齐,记录照样清空只是不再拿牌;「技能全场最多」含并列;闪电判定用标准【闪电】的判定。
  - **〖柯笛〗后半句**(「你可无次数限制使用以此法重铸的牌直到你的下回合开始」):照上游〖漫卷〗的影子牌做法 —— 重铸的牌留在弃牌堆,给蔡贞姬一张带 `olkedi` 标签的影子牌(`directgains` 进 s 区,如手牌般使用),`useCardBefore` 换回弃牌堆里的真牌并 `addCount = false`,`mod.cardUsable` 无限、`cardRespondable` 禁止打出;真牌被别的事件带走(获得 / 进处理区 / 洗回牌堆 / 置入特殊区)时影子牌作废;自己回合开始时全部清掉。这是按文字的理解(测试服版是重铸后立刻问一次),游戏里若不是这样再改。
  - **单机实测**:魔张角 —— 记录随弃牌累计、凑齐后拿到闪电 / 火杀;未修改时受伤弹「至多五名角色」(3 花色 + 2 类型),两人各拿到符合记录的牌,伤害照常;天启只有属性牌可选,火杀 → 疠火后技能数 3 = 全场最多(并列)→ 入魔得震寰,闪电 → 雷击、火攻 → 火计;震寰选 花色 / 黑桃 → 梅花 → 红桃 → 方块,弃牌堆 49 张全部到牌堆顶且顺序正确,济宇描述变成修改版;修改后首次伤害被防止并判定,同回合第二次伤害正常;判定黑桃 5 时先触发雷击(可对一人造成 2 点)再自己受 3 点雷电伤害。蔡贞姬 —— 令自己重铸【杀】后 s 区出现影子牌、真牌在弃牌堆;用掉一张普通【杀】后只有影子【杀】还能选,使用后真牌离开弃牌堆、出杀次数仍是 1;别人(测试里是自己)把真牌从弃牌堆拿走 → 对应影子牌消失;下回合开始剩余影子牌清除。**联机没测**(影子牌对联机玩家的增删照抄〖漫卷〗的 `player.send`)。
  - 立绘判断坑:`getComputedStyle(avatar).backgroundImage` 是两层(真图 + 默认剪影兜底),只看末尾会误以为没加载。

**✅ 2026-12-04 OL 周年庆四新将进库进池:魔张角 9067 / 许劭 9068 / 蔡贞姬 9069 + 孙寒华 9027 改正式版(库 751→754;线上军争默认白名单 237→241;worker 待 deploy)**
  - 用户:「今天 ol 更新了四个新武将,都加入我们的将池吧:魔张角、孙寒华(最终版,可毕业)、许劭、蔡贞姬」。
  - **来源**:官网花名册仍是 701、`/api/v1/hero/info?gid=742/667/757/774` 都是 `data:null`;官方公告 `news/20261201_2994_3415` 这次**只有获取途径没有技能文本** → 全部抄 olwiki 武将档案页(`general-game-{id}.html`;图鉴页顶部「最近更新」就是这批)。olwiki 中途 502 了几分钟,同一个标签页会一直给缓存的错误页,**新开标签页**才恢复。
  - **真 id / 属性**:魔张角 **742**(群 / 3 血 / 传说 / 将灯 魔,济宇 + 天启,衍生技 震寰)、许劭 **757**(群 / 4 血 / 限定 / SP,世论 + 濯名)、蔡贞姬 **667**(魏 / 3 血 / 史诗 / 璀璨星河-女史,柯笛 + 存择)、孙寒华 **774**(吴 / 3 血 / **限定** / 将灯改 **祈福**)。OL 此前没有许劭、蔡贞姬(不是新版本,是首发)。
  - **孙寒华正式版 vs 我们 10-17 录的测试版**:华光 / 玄白 / 彩莲 / 荡魔 / 济惠 文本不变;〖霞举〗改为「获得一张**手牌中**未拥有花色的牌」;品质 测试版 → 限定,包 璀璨星河-少微 → 祈福,去掉 cardWarn,皮肤 +77401 月照琉璃。**「可毕业」没法现在做**:官网没收录就抓不到正式条目,仍留 9027(graduate 候选),官网上了再 `--ids 774`。
  - **〖天启〗对应表(用户同日提供,已进 `derived-skills-room.json`「魔张角」,技能原文取库里对应武将)**:火杀 → 界程普〖疠火〗(620)/ 雷杀 → 蔡瑁〖佐练〗(631)/ 冰杀 → 晋张春华〖清冷〗(7007)/ 闪电 → 界张角〖雷击〗(448;用户先说标张角,随后更正为界版)/ 火攻 → 界卧龙诸葛亮〖火计〗(454)。
  - **〖震寰〗修改后的〖济宇〗(用户同日提供,同在 derived-skills-room「济宇(震寰·修改后)」)**:前半句不变,后半句改为「你每回合首次受到伤害时，防止此伤害，进行一次【闪电】判定。」
  - **文本缺口(olwiki 没展开,游戏内才有)**:许劭「评鉴」是游戏内的找称号小游戏(线下没法照做,无工具)。等用户游戏内截图补。
  - **配套**:packs / gender(蔡贞姬女)/ skins(alias 9067→742、9068→757、9069→667,各 2 张;官方图床 `{id}00/01.png` 双路径都 200)/ pinyin / pool-seed;同名坑:魔张角进「张角」坑(与 张角 / 界张角 / 教主张角 同坑),许劭、蔡贞姬各自成坑。`check-hero-data` 四将齐全,room-sim 904 过。
  - **线上池**:`PUT /api/pool` 只带军争 `white/ban/temp` + `seen` → 默认白名单 +9027/9067/9068/9069(孙寒华之前不在白名单);**三个套组(素将池 / 顶级阴间 / sxrm)没动**,要进哪套由用户在 /pool 勾。deploy 之前线上 worker 不认识 9067–9069(会被忽略)。
  - **同批没录**:界曹节 **746**(群 / 史诗,12-05 酒馆上新,olwiki 已有品质)——用户没提,要再说。
  - **无名杀**(`check-upstream`:基线后上游 +10 提交;魔张角上游没有;另三个 sp 包有 `ol_sunhanhua` / `ol_xushao` / `ol_caizhenji`,**都是测试服版本**,worker deploy 后按名字自动放行):
    - 已按上线版改(`character/sp/skill.js` + `translate.js` 补丁):孙寒华〖霞举〗看手牌花色(原来看区域内);蔡贞姬〖柯笛〗改为每回合前两次「使用的牌」(原来只算手牌);〖存择〗整段重写 —— 锁定技、桃双倍计入手牌上限(全局 `mod.maxHandcard` 每张桃 -1)、结束阶段必选一名角色并摸其手牌桃数、到自己下回合开始前该角色首次濒死回复至 1、再次濒死则本次濒死结算中自己不能用桃(临时技能 `olcunze_ban`,`dyingAfter` 移除)。⚠ 引擎对 `forced:true` 的技能会**跳过 cost**(选目标)→ 要强制选目标得写 `locked:true` + cost 里 `chooseTarget(..., true)`,不能写 forced。
    - **没改**:〖柯笛〗后半句「可无次数限制使用以此法重铸的牌直到下回合开始」(现在还是测试服的「重铸后立即问你是否使用这张牌,不计次数」,正式版具体怎么用没法从文本确定);许劭整个还是测试服版(世论「发动并失去」、濯名时机「伤害后」),正式版改了什么要游戏内确认;魔张角没有实现。等上游更新(皇甫嵩上线版是 PR #4672,还没合)或用户给细节。
    - 单机实测:存择 目标 2 张桃时手牌上限 3→1、弃牌阶段按双倍算;结束阶段强制选目标、摸 2 张;首次濒死回复至 1 且没问我要桃;第二次濒死期间 `olcunze_ban` 生效、我手里有桃也没被询问,濒死结束后解除;下回合开始效果清除。柯笛对别人技能让我使用的虚拟【杀】也触发了。霞举手牌只有红桃 / 方块时拿到了黑桃。联机没另测。

**✅ 2026-12-01 慢·糜芳〖火厄〗不强制弃牌、不取消剩余目标(`character/sxrm/skill.js` 补丁,本地 dist 已含,Pages 待用户 deploy)**
  - 用户(朋友反馈):慢糜芳的火厄有 bug,火攻既不是强制弃牌,打中了也不取消剩余目标。
  - 原因:上游笔误。〖火厄〗给视为使用的【火攻】打的标记是 `storage.sxrmhuoe`,子技能 `sxrmhuoe_effect`(在 `chooseToDiscardBegin` 里做「强制弃牌 + 砍掉后面的目标 / 弃不了就让目标看手牌」)的 filter 查的却是 `storage.huoe`,整段从不触发,等于一张普通的多目标火攻。上游 main 后来已改成同名,我们基线 `4175c09` 还没有 → 补丁里改同一行;整个 `sxrm/skill.js` 基线与上游 main 只差这一行。
  - 单机实测(5 人身份局,`reinit` 成慢糜芳):① 手里四种花色、指定三名目标 → 第一名展示后弃牌提示没有取消按钮(`forced`),弃牌造成 1 点火焰伤害,`useCard.targets` 只剩第一名,另两名没被结算;分配展示牌 ♦Q(12 < 13)失去 1 点体力。② 手里只有黑桃,三名目标依次持红桃 / 黑桃 / 红桃 → 第一名展示红桃,弃不了,目标 `viewHandcards` 看我手牌并继续;第二名展示黑桃,强制弃牌、造成伤害、第三名被取消;分配两张(10 + 9 ≥ 13)不掉血。联机没有另测(判定全在主机端)。
  - **环境**:scratchpad 的 clone 12-01 零点又被系统清了(源码残缺,dist 还在)→ 旧目录改名 `noname-prev`,重 clone `4175c09` + 两份补丁 + 拷扩展 + `pnpm install && pnpm build` + postbuild,新 dist 15,827 文件。

**✅ 2026-11-30 无间道:取消身份标记回到牌背;「鬼」按真实阵营上色(`mode/identity.js` + `ui/click/index.js` 补丁,本地 dist 已含,Pages 待用户 deploy)**
  - 用户:自己给别人标了身份后想取消,会变成「猜」而不是原来的龙 / 虎;内鬼的颜色应该是同队颜色——红主帅看红方内鬼是红色的「鬼」,内鬼看自己也是红色,其他人看他仍是蓝色的「虎」。
  - 标记:`getIdentityList` 的 wujian 分支把「猜」换成该角色的牌背项(`wujian_long` 龙 / `wujian_hu` 虎,弹出菜单里显示「龙(取消)」)。标记的点击处理原来直接把 `dataset.color` 设成标记键(卫 / 鬼的 CSS 都是蓝色),加钩子 `game.getIdentityMarkColor(player, key)`,两种标记方式(菜单 / 点击轮换)都走它。
  - 配色口径:**颜色表示阵营**,龙 = 红(`lcamp`)、虎 = 蓝(`tcamp`)。内鬼的真实阵营与牌背相反,所以凡是显示成「鬼」的地方都用翻转色:`setIdentity` 的完整显示分支(本人、安插他的主帅、暴露 / 阵亡 / 终局)和自己打的「鬼」标记。显示成龙 / 虎 / 卫 / 帅的仍是牌背色。标「鬼」时翻色是我按同一口径顺带做的,用户只说了真实身份的显示。
  - 联机验证(4 人,房主虎内鬼、客人龙内鬼):房主看自己 = 红「鬼」,客人看房主 = 蓝「虎」;客人看自己 = 蓝「鬼」,房主看客人 = 红「龙」。房主给客人标「内鬼」→ 蓝「鬼」,标「护卫」→ 红「卫」,选「龙(取消)」→ 红「龙」。主帅视角这局两位主帅都是电脑,没有直接看,走的是同一个分支。

**✅ 2026-11-29 房主掉线不再废局:保留页面、自动重连大厅并重建房间(`library/index.js` 补丁 + `hall-do.mjs`;Pages 与 worker 都待用户 deploy)**
  - 用户:「我作为房主,对局会莫名其妙突然刷新,然后这局就废了」。
  - 机制:无名杀 `lib.element.ws.onclose` 里 `game.online || game.onlineroom` 一律 `game.reload()`。房主是整局的宿主(大厅只转发),它一刷新对局就没了。连接为什么断从这边看不到(房主网络抖动 / 换网 / 休眠、Cloudflare 重置长连接、对局中有人 deploy worker。大厅和线下房间是同一个 worker,**任何一次 worker deploy 都会掐断所有联机对局**)。
  - 改法(客户端):
    1. `onclose` 加分支:房主 + 走大厅 + 对局已开始未结束(`sgsCanHold`)就走 `sgsRejoin`:不刷新,`game.ws=null`(断着时 `game.send` 直接跳过),0.5 秒起退避重连;连上后 `roomlist` / `createroom` 两条消息走补丁分支(报 key、重新 `create`、发 `config`),不走原来的大厅初始化(那会 `forceOver` 清场)。
    2. 现有玩家连接打 `sgsStale`,不立刻当掉线;回来的玩家走原有的断线重连(`init` 带 playerid,房主回 `reinit`),这里把旧 Client 从 `lib.node.clients` 摘掉;一分钟后还 stale 的才 `client.close()`(标离线、电脑接管)。
    3. `reinited` 里:该玩家身上挂着的单人询问(`choose*`、非 `_global_waiting`)用 `event.send()` 原样重发并重新计时;没法重发的才 `unwait("ai")`。
    4. 其他玩家:`selfclose` 时记住房间号(原版直接忘掉),刷新后等房间出现的时间从 5 秒加到 25 秒。
    5. 看门狗:大厅 60 秒一次心跳,150 秒没有任何消息就当连接已断(换网 / 休眠时浏览器可能迟迟不报 close)。
    6. 诊断:每次断线记到 `localStorage.sgs_ws_drops`(时间 / 房主或客人 / 关闭码 / 原因,留最近 10 条)。**以后再出现,先让用户在控制台读这个。**
  - 改法(大厅):`create` 时若同 key 的旧房主连接还挂着,先按断开处理(旧房间的人收到 `selfclose` 去重连);`enter` 不再拦「游戏已开始且不允许旁观」的房间(原版这样拦,掉线玩家在不开旁观的房间里永远回不去;是否放行由房主端判断)。
  - 没改:等待房间阶段(未开局)房主掉线仍是刷新重建;观战者不管;房主真的关掉 / 刷新页面仍然废局(状态只在内存里)。
  - 验证:大厅回归 `hall-test.mjs` 17 项全过。本地两端联机,客人出牌阶段时在房主端 `game.ws.close()`:房主页面未刷新(页面内标记还在)、1.5 秒内重连建房;客人自动刷新回到原座位,手牌 6 张原样、出牌询问重新出现(没有被电脑代打);随后客人出杀、房主不闪掉 1 血,两端一致。没测:多人同时回归、选将阶段掉线、看门狗的 150 秒触发、worker 重启(本地 wrangler 重启时客人重连会先遇到「连接失败」)。

**✅ 2026-11-28 取消自动托管(三个入口全关,本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「自动托管取消掉」(11-23 说过一次「ban 掉」,当时只把超时改成「电脑代选一次后自动退出」)。这次把会自动进托管的入口全查了一遍:
  - ① **倒计时超时**(`game/index.js countChoose`):能取消的(出牌阶段 / 询问响应 / 是否发动技能,即有 `endButton` 或确认栏带「取消」)一律按「取消」处理 = 结束出牌、不响应、不发动,**电脑不再替你出牌**;没有取消可选的强制选择(弃牌、选将、必须选目标)才让电脑代选这一次,1.5 秒后自动退出。
  - ② **键盘 A 键切换托管**(`init/index.ts window.onkeydown`):删掉(联机时打字 / 切窗口很容易误触)。
  - ③ **触屏上划 = 切换托管**(无名杀默认手势 `swipe_up: auto`):默认值改 `off`;老设备的配置存在 IndexedDB,扩展加迁移 v4(`sgs-friends_houserule` 4):四个滑动手势里值为 `auto` 的改成 `off`。
  - 保留:手动点「托管」按钮;掉线后由电脑代打(不然全桌卡住)。
  - 联机验证(时限调 8 秒):出牌阶段超时 → 直接进弃牌阶段,本回合用牌数 0;弃牌超时 → 电脑弃到上限,`_status.auto` 约 1.5 秒后复位;按 A 键 `_status.auto` 不变;两端 `swipe_up` 迁移后为 off。

**✅ 2026-11-28 无名杀大厅:房间人数多算(没满却显示满)(`prototype/noname/hall-do.mjs`,worker 待用户 deploy)**
  - 用户反馈:房间没满,外面的人看到是满的(客户端对「满」的房间直接拦截,点不进去)。
  - 根因(本地回归脚本对新旧代码各跑一遍确认):**有人离开时广播的人数没减**——`webSocketClose` 回调里 `getWebSockets()` 仍包含正在关闭的那条连接,`buildRoomList` 把它也数了进去,外面看到的人数比实际多 1,要等下一次列表更新才纠正。
  - 另外三处同类漏洞一并修:① `enter` 先登记 `room` 再判断,进房失败(游戏已开始等)的人也被算作房内人数,而且从此收不到列表更新 → 成功才登记;② 同一浏览器(`onlineKey`)切后台 / 断网后重进,旧连接还没被心跳清掉,一个人被数成两个 → 进房时把同 key 的旧连接先按断开处理(房主先收到旧连接的 `onclose` 再收到新的 `onconnection`,和正常掉线重连的顺序一致);③ 心跳超时只 `close()` 不走断开流程,对端失联时房主收不到 `onclose` → 改成直接走 `onClose`。
  - 做法:连接元数据加 `gone` 标记(处理过断开就打上,`sockets()` 一律过滤掉,`onClose` 幂等);人数只数「房主 + `owner` = 房主的连接」;每次心跳(60s)顺手给大厅里的人重发一遍房间列表做自愈。
  - 回归:`node prototype/noname/hall-test.mjs ws://localhost:8788/noname/`(先起本地 worker)13 项全过;旧代码同脚本挂 4 项。心跳清理另测:不回心跳的连接约 70s 后房主收到 `onclose`、大厅人数回落(最坏两轮心跳 = 120s)。

**✅ 2026-11-28 无间道联机选将:双方主帅同时选、一起亮出(本地 dist 已含,Pages 待用户 deploy)**
  - 用户反馈:记录里出现「[object HTMLDivElement]猜拳获胜,先行动」;两位主帅选定后其他人只看得到一位主帅的武将。
  - 原因:联机「同时选将」(`sgsChooseTogether`)只认 `game.zhu`(随机先手的那位主帅)为「先选先亮」,另一位主帅被当成普通玩家,要等全员选完才亮;先手提示在发身份时就写记录,那时还没有武将名。
  - 改法(`mode/identity.js`):`sgsChooseTogether` 支持多名「先选者」——无间道 = 两位主帅,同时选(各自端点确定后先看到自己的),**两人都选好才一起亮给全场**,同时放开其余玩家的「确定」(标题「双方主帅选好后才能确定」→「双方主帅已选好」);另一位主帅的结果并进 `together.results`,后面的选势力 / 收尾照常。无间道强制走这条路(即使房间关了「同时选将」)。两位主帅都不再发主公技候选框,候选数 = `choice_lZhu`(同忠臣),可换将。主帅 +1 体力:>4 人时亮出即加并打 `sgsMarshalHp` 标记,开局补加处据此跳过。先手提示挪到亮将之后:「XX先行动(双方主帅的先手随机决定,代替猜拳)」。
  - **主帅享有主公技(用户 2026-11-28 反馈「主帅好像也没有拿到主公技」)**:原来按「不设主公」做,`isZhu=false` → 选到带主公技的武将时主公技被 `init` 过滤掉。改 `player.isZhu2()`:无间道下身份是 lZhu / tZhu 就算主公(不直接打 `isZhu`,身份局里大量逻辑拿 `game.zhu.isZhu` 当标准主公用);`get.zhu()` 加 wujian 分支(返回拥有该主公技的那位主帅)。**仍不发主公技候选框**(同线下房间口径),主帅的普通候选里抽到带主公技的武将才会有。联机验证:主帅换成刘备有〖激将〗、张角有〖黄天〗,非主帅的曹操没有〖护驾〗,两端一致。个别直接写死 `game.zhu` 的主公技实现只认先手那位主帅,没逐个排查。
  - 顺带:`setupWujian` 是 `broadcastAll` 整段发到客人端执行的,里面引用了文件顶层常量 `WUJIAN_IDS` → 客人端每局报 `ReferenceError`(只是候选数配置没写上,不影响结算)→ 改成函数内字面量。**以后凡是 broadcast / send 出去的函数都不能引用模块顶层的常量或函数。**
  - 验证(本地两端 + 2 电脑,4 人局):① 房主主帅 + 电脑主帅:房主没选时客人端两位主帅都是空的、确定按钮不出现;房主选完两位同时亮出、客人可确定;② 两个真人主帅:先选的那位自己端立即显示,对方端要等自己也选完才看到;开局两位主帅各 +1 一次,两端一致。

**✅ 2026-11-26 朋友反馈一轮:势力选择核对 / 谢灵毓 / 赵俨 / 司马炎 / 义军互认时点 / 记录栏遮挡提示框(本地 dist 已含,Pages 待用户 deploy)**
  - 用户转述的反馈都没有具体现象(「有人说有 bug」),所以做法是逐个上场实测 + 读代码;界吕蒙没复现出结算问题,待用户问到具体现象再查。
  - **通病:屏幕中部的历史记录栏盖住提示框**(迁移 v3 把记录栏默认开在中间之后才有):技能说明、选牌框、〖攻心〗的「弃置 / 置于牌堆顶」两栏全被记录文字压着,基本没法看。扩展加 ⑨ `refreshLogDodge()`(200ms 轮询):有提示框时把记录栏上沿推到提示框下面(CSS 变量 `--sgs-log-top`),剩余高度不足 56px 就先隐藏(`.sgs-log-squeezed`)。赵俨「显示 bug」、界吕蒙〖攻心〗、司马炎〖举棋〗提示大概率都是这个。
  - **开局自选势力**:联机实测 闪张辽(昏君位,同时选将路径)弹「魏 / 群」、神赵云 / 神孙权(非君主)弹「魏蜀吴群晋」,都正常。将池里能自选的 = 神 / 魔 11 将 + 闪张辽。反向问题:无名杀给 祝融 / 孟获 / 严颜 / 钟会 等标了 `doubleGroup`(国战用),身份局开局会多问「蜀还是群」,池里中招的是界祝融 → 扩展 `trimDoubleGroup()` 只保留带势力技的(`KEEP_DOUBLE`:闪张辽 / 闪张郃 / jsrg 张辽、张郃、许攸、吕布),其余清空。⚠ 这会让联机国战也没有双势力(朋友不玩国战;函数只在非国战模式下跑,但大厅阶段模式是 connect,所以实际都会清)。
  - **谢灵毓〖心幽〗**:我 11-23 把用户口径读错了(写成「摸到已弃置过的牌名才继续,别的都停」)。正确口径 =「直到摸到**未弃置过牌名的基本牌**」:摸到锦囊 / 装备、已弃置过牌名的基本牌都继续。改 `olxinyou` 的停止条件 + 描述。实测:弃杀 → 过河拆桥(继续)→ 杀(继续)→ 麒麟弓(继续)→ 桃(停),四张都不计手牌上限。〖元嫡〗读了一遍没发现问题。
  - **赵俨〖同协〗**:原来场上完全看不出谁是同协角色。赵俨挂「协」标记(`tongxie_effect` 加 `intro`,点开看名单),其余同协角色各挂一个「协」(`tongxie_tag`,效果结束时 `unmarkSkill`)。没用 `addTip`:tip 标记受全局选项「显示tip标记」控制,默认关。
  - **司马炎**:〖封土〗两处 —— ① `check()` 只认紧挨着的上家,连着死两个人时后一个座位的回合永远轮不到 → 改成中间隔着的都是阵亡座位也算,一次接多个座位就插多个回合;② 上家的额外回合(如博图)、封土自己插进来的回合结束时也会再给一次 → 只跟在额定回合后面(`event.skill` / `sgsFengtu` 标记)。〖举棋〗filter 的三目少括号(恒真,联机下本来就恒真,影响小)。
  - **转换技状态联机不同步(2026-11-26 晚补,朋友反馈「司马炎阳之后还是阳」)**:上游 `changeZhuanhuanji` 只广播标记转动,客人端的 `storage` 要等自己下一次被询问(`skillState`)才更新,这期间点开 ☯ 看到的还是转换前那一面。`noname/library/element/player.js` 改成广播时一并带上 storage(只带基础类型;对所有转换技生效)。〖举棋〗另加一行记录「【举棋】由阳转为阴」——**别人交牌也算发动、也会翻面**,所以两次自己回合之间被交了偶数张牌时,连续两个准备阶段都是阳,这是规则而不是 bug。联机实测:房主司马炎准备阶段摸三张转阴 → 客人端立即是阴 → 客人交红牌 → 两端回到阳。
  - **大忠似奸 义军互认时点**:查了萌百「不臣之君」节 + 三篇评测,官方只写「义军彼此知晓身份」,没写时点。实体流程是先发身份再选将,线下房间也是身份一发就互认 → 联机改成**选将阶段就亮**(`chooseCharacterOL` 发完身份后先调一次 `revealDazhongYijun()`,开局后原来那次保留)。8 人实测:客人义军在选将界面就看到另外 3 名义军。单机没改。
  - **环境**:scratchpad 又被清了一轮(clone 残缺、`static-nocache.py` 丢失)→ 重 clone `4175c09` + 套补丁;`static-nocache.py` 搬进仓库 `prototype/noname/`,`.claude/launch.json` 的 `noname-static` 改成相对路径。
**✅ 2026-11-23 无名杀建房选「将池套组」(本地 dist 已含;worker + Pages 都待用户 deploy)**
  - 用户:「可以做成选套组的方式,套组我们就维护在同一个地方即可」→ 套组仍只在 `/pool` 页维护,无名杀这边只是多一个下拉来选用哪一套。此前「无名杀只读默认名单」作废。
  - **worker** `/api/noname-pool`:每个环境多返回 `sets:[{id,name,white:[名字],ban:[名字]}]`;`skins` 覆盖默认 + 各套组白名单。**worker 没 deploy 前线上下拉里只有「默认名单」**。
  - **扩展** `sgs-friends`:联机配置 `connect_pool_set`(存在 identity 模式配置里,值 = 套组 id / `default`)。`applyPool` 选了套组就把白、黑名单整份换成它的(同房间发将口径);并坑 / 皮肤用「默认 ∪ 各套组」的全集,所以客人端不必和房主选同一套。`syncSetMenu` 用接口返回的套组填下拉选项,存着的套组被删了就落回默认。`lib.sgsFriends.setPoolSet / poolSetName`。扩展菜单里也有同一个选项(单机用)。斗地主池没有套组,不受影响(主环境 = 军争)。
  - **补丁**:`library/index.js` 身份模式联机配置加「将池套组」(`onsave` → `setPoolSet`,立刻重算禁将表);`startMenu.js` 在等待房间里改「房间设置」时把 `config.banned` 一起重发(上游只在建房那一刻取一次,不补的话中途换套组客人拿到的还是旧禁将表);`identity.js` `getRoomInfo` 加一行「将池套组:X」。
  - **本地验证**(房主 localhost + 客人 127.0.0.1,本地 worker 灌了线上池):建房菜单出 默认名单 / 素将池 / 顶级阴间;选素将池 → 可选 196、`sxrm_jianggan`(疑·蒋干)可选、SP徐氏不可选(它不在素将池);等待中改成顶级阴间 → 两端 `lib.configOL.pool_set`、禁将表(2387 → 2447)同步变;客人「房间信息」显示「将池套组:顶级阴间」;开局两端候选都落在该套组里(魔张飞、谢灵毓、OL皇甫嵩…),「切换」正常。
  - 至此 25 个只在素将池里的蚀心入魔武将联机选得到了(建房选素将池)。套组里对不上的只剩第二批(教主张角 / 暴君董卓 / 昏君刘宏 / 贪·魔吕布 等)。
**✅ 2026-11-23 线下武将第一批(29 将映射)+ 联机同名并坑(本地 dist 已含,Pages 待用户 deploy)**
  - 用户:朋友想把线下将池加进无名杀(「选将框出现徐氏,但我们想要的是线下徐氏」);定了「像线下房间那样并成一个坑」「先做第一批,第二批暂缓」。
  - **查出来的事实**:线上池里联机选不到的 41 将,有 29 个上游早就实现了,只是名字写法不同(`sxrm_*`「疑蒋干」、`zc26_*`「26SP徐氏」、`scl_*`、晋司马懿被当成前缀「晋」+ 司马懿、谋韩当没有手杀记号)。查法:按技能名在 `all-noname.json` 里反查拥有同名技能的武将。清单与文本核对结果在 `docs/noname-ol-audit.md`「线下武将第一批」。第二批(真没有的):贪包 8 将 + 贪·梦吕布 + 教主张角 / 暴君董卓 / 昏君刘宏。
  - **同名并坑**(扩展 `pitKey / applyPits`):坑的划分照抄 `deal.mjs` 的 `heroBaseName / BASE_ALIAS`(改一处要同步另一处);把同坑且在池里的无名杀 id 编成一组写进 `lib.characterReplace`(并从上游原有的组里摘出来,key = 组里第一个 id),选将框就是一张候选 +「切换」。联机时 `chooseCharacterOL` 里房主把整份 `lib.characterReplace` 广播给各端(identity.js 补丁),免得客户端池缓存旧了分组不一致。⚠ 与房间的差别:房间是「坑里有一个勾选的版本,其它未禁版本也可选」,无名杀这边仍只放白名单里勾了的版本。
  - **上游文件的小改**(都在补丁里):`sxrm/translate.js`+`skill.js` 回策;`offline/translate.js`、`offline/character.js`、`offline/skill/extra_offline.js` 神黄月英(神机 / 蜀 / 显示名)和 SP徐氏、线下孙寒华显示名;`card/yongjian.js` 三张装备的名字;`sb/translate.js` 弓骑描述。
  - **验证**:本地 worker 临时把 29 将塞进默认白名单 → 扩展日志 allowed 225、未对上只剩第二批;37 个坑有多个版本(徐氏 = 徐氏 / SP徐氏,曹操 = SP曹操 / 魔曹操 / 嗔曹操 / OL魔曹操…);四局全电脑冒烟无报错;联机:先把客人端 `lib.characterReplace` 清空,开局后与房主一致(504 组),房主在赵云坑里「切换」界赵云 → 闪赵云 → 嗔赵云 后选定,两端都是嗔赵云。
  - ~~待用户定:25 个蚀心入魔武将只在「素将池」套组里~~ → 已解决:同日做了建房选套组(见上一条)。
**✅ 2026-11-23 超时不再持续托管 + 四个技能池按 OL + 读法定稿(本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「自动托管这功能可以 ban 掉么」「标钟琰的技能池也不对,这类有技能池的也需要检查」+ 对上一轮 6 处读法逐条答复(见 `docs/noname-ol-audit.md`「读法歧义」)。
  - **托管**:联机倒计时到点原来 `ui.click.auto()` 进入持续托管(直到玩家自己点掉)。`game/index.js countChoose` 的回调改成:开托管让电脑代选这一次,1.5 秒后自动关(客户端发 auto → unauto,房主端 `isAuto` 随之复位)。手动「托管」按钮没动。实测:8 秒倒计时到 0 → 电脑代出一张牌 → 1 秒后回到本人、下一次选择重新计时,昵称不带「托管」。⚠ 人真不在的话每次选择都要等满时限,这是用户要的效果。
  - **技能池**(排查法:切出将池武将每个技能的源码,grep `characterlist / charactersOL / lib.characterPack`,命中的就是「池子跟着本局将池走」的):钟琰博览 `bolan.olPool`(18 个固定 id)、神孙权驭衡去〖诫训〗、界左慈化身 `rehuashen.getOLPool()` ← 扩展 `lib.sgsFriends.huashenIds()`(89 个名字按 DIRECT / pickIds 对到无名杀 id,用到的是和选将同一版本的武将)、神典韦挈挟不再只抽有杀技能的。官方池都取自房间工具(`ZY_BUILTIN / SS_BUILTIN / SM_DEFAULT_POOL / HUASHEN_PACKS`),两边要一起改。
  - **其它**:谢灵毓心幽循环改成「摸到已弃牌名就继续,中途弃牌可选」;族陈泰奋剑 `filter` 的 `canUse` 不再看距离;扩展 ALIAS 加「界伏皇后 → 界伏寿」(对到 `ol_fuhuanghou`,技能与 OL 一致,之前联机选不到)。
  - 验证:全电脑冒烟一局(神典韦 / 钟琰 / 界左慈 / 神孙权 / 谢灵毓 / 族陈泰 / 魔司马懿 / 谋祝融)无报错,化身抽到的全是界将、博览给的是池内技能;页面里核对四个池的内容和数量;联机测托管。挈挟出白板的显示没有专门截图看。
**✅ 2026-11-22 无名杀技能对齐 OL(全量审计)+ 联机同时选将 + 谋祝融联机修复 + 魔司马懿骤袭池(本地 dist 已含,Pages 待用户 deploy)**
  - 用户:「无名杀需要对齐 ol 的武将技能,比如皇甫嵩、谢灵毓等等都没对齐,完整检查一波」「谋祝融有小伙伴说无法正常发动技能」「能否让所有人都一起选将,主公多一分钟,其余人还是得在主公选好后选择」「魔司马懿的技能池也有问题,有人 roll 出了焚城」。用户确认口径:**技能修复 = 改成和 OL 一样**(以 generals.json 的 OL 原文为准)。
  - **审计**(结果全文 `docs/noname-ol-audit.md`):线上各池 / 套组 290 将 → 248 个在无名杀对上;372 条技能人工判定 → 41 条机制不同、75 条细节出入。做法可复用:本地起 dist,页面里跑扩展同一套匹配(`buildIndex / pickIds`)导出 `lib.translate[skill+"_info"]`,POST 给本地 node 接收器落盘,python difflib + 数字比对初筛,再人工读。全量数据(`all-noname.json`:2350 将 / 5865 技能)在会话 scratchpad `audit/`,会被清。
  - **处理**:① 对到了「另一个版本」的 4 将走扩展 `DIRECT` 直连 —— 袁术→`yuanshu`、留赞→`liuzan`、冯方女→`fengfangnv`(原 ALIAS 到她父亲冯方)、界徐盛→`re_xusheng`;② 武将表:刘协去〖坠廷〗、界孙坚去〖破虏〗(两人不再是主公技候选)、SP赵云换标准〖龙胆〗、界沮授 = `xinjianying` + 新写 `sgs_olshibei`(yijiang 包,开局 3 护甲);③ 改实现的 ~30 个技能(4 个子代理按文件分工:sp / clan / onlyOL / xianding+diy,规则见审计文档),谢灵毓新写 `olyuandi` / `olxinyou`;④ 界张飞〖咆哮〗未改(原文没写是否叠加)。六处读法歧义待用户定,列在审计文档。
  - **谋祝融〖刃掣〗**:X 用 `get.discarded()`(全局事件历史)算,**客户端没有这份历史**,联机客人端 X 永远是 1。改成房主 `onChooseToUse` 里 `event.set("olsbrenche_num", …)`,客户端 `getShaLength()` 读事件上的值。同类坑:enable 技的 filter / selectCard / selectTarget / usable 在客户端求值,凡是依赖 `game.getGlobalHistory` / `get.discarded` 的都会有同样问题(上游还有几处,没逐个查)。
  - **魔司马懿〖骤袭〗**:上游改成了「扫描全将池里带 `.damage(` 的技能」,没排除限定技 → 抽到焚城。改回固定 16 个(`olzhouxi.damageSkills`,与房间司马懿工具 `SM_DEFAULT_POOL` 同一份:原 15 个 + `daoshu`)。
  - **同时选将**(`mode/identity.js` 的 `sgsChooseTogether`,房间设置 `connect_choose_together` 默认开;明忠 / 谋攻 / 3v3v2 / 斗地主不走):君主和其余玩家同时拿到候选框;其余玩家的 chooseButton 带 `filterOk: () => !!_status.sgsZhuPicked`,君主选定后 `broadcastAll` 置真 + `game.check()` 放开「确定」,标题从「(主公选好后才能确定)」变「(主公已选好)」。时限:君主 = 选将时限,其余 +60 秒(每人各自的 `lib.configOL.choose_timeout`,选完由 randomMapOL 的恢复事件统一换回)。其余玩家的候选避开君主框里的全部武将;换将的新将都从「没发给任何人」的 free 里抽。君主若选了要选势力的武将,势力并到后面和其他人一起选。⚠ **电脑君主不能建选将事件**:本机事件的 `forResult()` 要等同批事件都跑完才回调,而房主自己的框在等君主 → 死锁(实测卡住过),所以电脑 / 掉线君主直接随机。
  - **验证**:全电脑冒烟 4 局(进局后 `player.reinit` 换成改过的 32 个武将、托管、vfast)全部打完无报错,多数改过的技能有触发记录(没触发到的:真仪 / 点化 / 清靓 / 八龙 / 甘露 / 肆军;界沮授开局护甲因 reinit 在开局后也没走到);联机双端:房主 / 客人 / 电脑当君主三种同时选将都走通(闸门、换将、解锁、时限恢复 30);客人端 `get.discarded().length === 0` 而刃掣 X = 房主给的 3(usable / selectCard / selectTarget 都对)。
  - 冒烟脚本要点:包 `window.onerror` / `unhandledrejection` / `console.error` 收错;技能触发数从 `ui.sidebar` 里数「发动了【X】」。⚠ 用脚本合成点击控件后紧跟真实点击选目标会失败(`_status.clicked` 残留),不是游戏的 bug。
**✅ 2026-11-21 技能详情浮框 + 牌桌武将牌自动放大(都在扩展 `sgs-friends/extension.js` ⑥⑦,没动补丁;Pages 待用户 deploy)**
  - 用户:「武将在牌桌上可以更大一点」「现在好像得双击查看技能,能否鼠标点击或者 hover 到武将牌上面的技能就出现一个框展示技能详情,鼠标划出框后技能框消失」。
  - **⑥ 技能浮框**:技能常驻栏的 `span` 加 `data-skill`、`pointer-events:auto`;document 级委托 mouseover / mouseout / click / touchend → `#sgs-skilltip`(挂在 `ui.window`,内容 `get.skillInfoTranslation(skill, player, false)`,标题带武将名)。鼠标可以移进浮框(180ms 宽限),移出技能名和浮框即收;触屏点一下弹出、再点或点别处收起;点击照常冒泡给武将牌(选目标不受影响)。位置按指针坐标 `/ game.documentZoom` 算,下面放不下就放上面。显示期间每 250ms `ui.click.mouseentercancel()` 压住无名杀自带的「悬停 1 秒弹武将资料」,并兜底检查指针是否还在上面。坑:无名杀全局 `div{position:absolute}`,浮框里的子 div 要显式 `position:relative`,否则高度塌成一行;技能栏改成「内容没变不重写 innerHTML」(否则悬停时元素被 update 不停替换)。
  - **⑦ 武将牌放大**:布局全是固定像素(120×200 + 一堆 clip-path),只能整体缩放。`refreshPlayerScale()` 按实际座位间距算倍率(1~1.35,邻座留 6px、左右不出屏、下面不压手牌区),写到 `#arena` 的 `--sgs-pscale / --sgs-pshift`;css 用独立的 `scale` + `translate` 属性(上沿不动往下长),不碰 `transform`(无名杀的横置 / 受伤抖动都用 transform)。自己那张(`data-position="0"`,紧挨手牌)和 `.minskin` 不放大。居中的历史记录栏跟着下移 `2×pshift`。resize + 1.5 秒轮询刷新。扩展菜单「牌桌武将放大」可关。实测 8 人局:1024×768 → 1.14 倍;1440×900 → 封顶 1.35(162×270,不拥挤);375 宽竖屏视口 → 1.09。连线 / 飞牌动画的端点仍按未位移的中心算,会偏最多 ~35px,没处理。
  - 验证:单机 8 人局真实鼠标悬停 —— 浮框出现(凌人 / 曹婴 + 描述)、移进浮框不消失、移开消失、自带悬停框没叠出来;点自己武将牌上的技能名在上方弹出。联机没单独测(纯本地显示层)。
**✅ 2026-11-21 选将时限 5 分钟 + 「看清别人在做什么」(本地 dist 已含,Pages 待用户 deploy)**
  - 用户反馈:选将时间太短(要看技能),想要房间设置里有「选将时间」默认五分钟;「角色做的事有点看不清,比如谋小乔发动绝颜,提示只有一秒」。
  - **选将时限**:联机倒计时各端都读 `lib.configOL.choose_timeout`,没有单独的选将时间。`game.randomMapOL` 末尾(各模式联机开局都走这里)`broadcastAll` 把它临时换成 `lib.configOL.choose_character_timeout`(缺省 300),紧跟 `chooseCharacterOL()` 之后排一个 `sgsRestoreChooseTimeout` 事件换回出牌时限。房间设置项 `connect_choose_character_timeout`(「选将时限」30 秒~10 分钟,默认 5 分钟)加在 `ui/create/menu/pages/startMenu.js`(老的 `menu/startMenu.js` 也加了,dist 不用它),所有联机模式通用(斗地主也生效)。实测:选将框倒计时 295,两端 configOL 都是 300;选完后两端回到 30、出牌倒计时正常。
  - **技能名提示**:`player.popup` → `$damagepop` 的文字提示(`.normal-font`,技能名 / 判定等)原来过渡完 0.2 秒就删(肉眼不到 1 秒)→ 停 2.5 秒(实测可见约 3 秒);同一角色来了下一条提示时上一条立刻让位(`_sgsLingerPop`),队列节奏(0.5 秒)没动,伤害数字不变。
  - **历史记录栏默认打开**:无名杀自带 `show_log`(屏幕中部滚动文字:谁对谁用了什么 / 发动了什么技能,联机下 `game.log` 会广播到各端),默认关。扩展迁移加一档 v3(`sgs-friends_houserule_playpackconfig` 2→3,只在当前为 off 时改成 `center`,不重跑 v2 的候选数);不想要的在 选项→显示→历史记录栏 关。layout.css:居中时 top 200→240(别和「请选择要使用的牌」叠字)、高度相应收一点、`min-height: 56px`(矮屏至少三行)。⚠ 手机横屏上的实际观感没测。
  - 没做 / 可选:游戏速度(选项→通用→游戏速度,房主的设置决定全场节奏)调慢也能让每一步多停一会,没动默认值。
**✅ 2026-11-21 联机换将卡(identity.js 补丁的 `lib.sgsSwap`;本地 dist 已含,Pages 待用户 deploy)**
  - **规则**(照线下房间「线上发将」,用户只说了「联机也加上换将卡」,口径是我选的):起手候选每张各可换一次 —— 换下的放回将池(别人之后可能换到)、换上来的不能再换、不会换回自己起手见过的;君主位只有随机那几张可换,主公技候选不能换。明忠 / 谋攻 / 3v3v2 走别的选将函数,没接;斗地主(`mode/doudizhu.js`)也没接。
  - **实现**:主机在 `_status.sgsSwap[playerid] = {init,left,got,pool,back}` 记账,`chooseCharacterOL` 里君主那步(pool = 没出现在他框里的非主公技武将,不放回)和其余玩家那步(pool = `event.list` 引用,放回)各 `register` 一次,出结果后 `clear()`。玩家点选一张候选再点「换将」控件 → 客户端 `game.send("sgsSwap", 名)`(新增 `lib.message.server.sgsSwap`)/ 房主本机直接调 → 主机抽新将 → `player.send` 单发 `lib.sgsSwap.apply(old, fresh)` 替换对话框里的按钮(`ui.create.button(fresh,"characterx")`,加 `.sgs-swapped` + 顶部「已换」角标,css 在 layout.css)。「换将」控件由各端 200ms 轮询决定显隐(自己的 chooseButton 框开着且还有可换的才出现)。发给客户端的函数只调 `lib.sgsSwap.*` 并带存在性判断,老版本客户端收到不报错。
  - **开关**:`library/index.js` 身份模式加 `connect_change_choice`(「启用换将卡」,默认开)→ `lib.configOL.change_choice`,主机按 `!== false` 判断。
  - **验证**(两 origin 真联机):客人端换一张 → 按钮替换带「已换」、再换提示「换上来的武将不能再换」、选换来的将登场两端一致;君主位(2 人房必有真人当君主)主公技候选提示「这张不能换」、随机候选可换;房主本机连换 6 张,新将与起手无重叠、将池总数不变、换下的都回了池;选完后各端控件 / 记账都清掉。⚠ 换将不加时,选将仍受「出牌时限」限制(默认 30 秒,换多张会紧)。
**✅ 2026-11-21 大忠似奸义军互认联机修复 + 徐荣凶镬 / 整理手牌修正(补丁基线升到上游 `4175c09`;本地 dist 已建好,⚠ Pages 发布被自动模式拦了,待用户自己跑 deploy)**
  - **义军看不到队友**(用户实战反馈):原实现是 `broadcastAll` 让各端自己比 `current.identity === "yijun"`,但联机客户端在那个时点只有自己和昏君的身份(其他人是「猜」),所以只有房主本机能认。改成主机 `revealDazhongYijun()` 把义军名单 **单发** 给每名义军(`player.send(showDazhongMates, me, mates)`,不广播;房主自己是义军就本地跑)。只改显示层(`setIdentity("yijun")` + 去 guessing + `ai.identity_mark="finished"`),**不再调 `showIdentity()`** —— 原来房主是义军时会把队友的 `identityShown/ai.shown` 置真,等于对电脑明牌。
  - **重连**:`game.updateState` 末尾(客户端 reinit 最后一步,此时全员真实身份已灌回)补:大忠似奸把 `lib.translate.zhu` 重放成「昏」(reinit 会盖回模式默认的「主」);自己是义军且非旁观(`!game.observe`)就重认队友。暴虐无道 / 失心疯 / 无间道的重连显示没查,同类问题大概率也有。
  - **徐荣〖凶镬〗第三项**(用户反馈「怎么能偷两张手牌」):上游 `xinfu_xionghuo` 用的是「随机获得其两张牌」的版本(OL 原文那段被注释掉了)→ 改回 OL:手牌区、装备区各随机一张,哪个区没牌就不拿(不用另一区补);`translate.js` 描述同步。杀绝与 OL 一致没动。
  - **蒋琬〖自若〗**(用户让核对):核心逻辑实测正确 —— 阳用最左 / 阴用最右才摸牌并转换,非对应侧不摸,摸牌后 `olziruo_ban` 本回合禁整理(顶栏「整理手牌」和技能自带的「自若」排序都禁)。查出一个上游 bug:`Player#sortHandcard` 的「没变化就返回」拿的是倒序前的数组比较,**想把手牌完全倒过来时被当成没变化**(最典型:只有两张牌想互换;联机下客户端点「整理手牌」正好是倒序时主机也不同步)→ 改成排完再比前后。⚠ 无名杀新获得的牌插在 **最左**(OL 是最右),所以自若的手感与 OL 镜像(阴触发后摸的牌正好在阳位),强度等价,没改。
  - **验证**:两 origin 真联机(localhost 房主 / 127.0.0.1 客人,大厅指本地 worker:`game.saveConfig("hall_ip","ws://localhost:8788/noname/","connect")`,**不设这个会直连线上大厅**;扩展接口用 `localStorage.sgs_friends_pool_api` 指本地,先把线上池 PUT 进本地 DO)—— 客人义军看到另外 3 名义军显示「义」、其余「猜」,房主(忠臣)端全是「猜」且 `identityShown` 未动;客人奸臣 / 房主昏君时都看不到义军;客人刷新重连后显示不变、昏君仍是「昏」。单机:凶镬第三项拿到 1 手牌 + 1 装备(八卦阵),无装备时只取 1 张;`sortHandcard` 全倒序生效、同序返回 false;自若阳 / 阴各触发一次。
  - **发布**:`cd <clone>/ && npx wrangler pages deploy dist --project-name private-sgs-initial-j --branch main --commit-dirty=true`(versionOL 27 / 1.11.7 与线上相同,新旧客户端可同房)。scratchpad 的 `static-nocache.py` 重写过(404 回 404.html、.ts 按 JS 发);⚠ 重建 dist 后静态服务器要重启(它 chdir 进了旧目录)、build 进行中别动源码树(git stash 之类)。
**✅ 2026-11-07 无间道/失心疯联机修复 + 主帅可见范围改房规(identity.js 补丁)**
  - 用户单机实测反馈「主帅看到了护卫」。查明:主帅视角原按盒内规则卡「看对方牌背全部」实现(对方护卫显「卫」、对方内鬼显「鬼」),用户要的房规是**主帅只看得到己方安插在对方的内鬼**(龙主帅→虎内鬼),对方护卫仍只见牌背 → `setIdentity` 覆写的 wujian 分支改为 `this.identity === (viewer 龙 ? "tGui" : "lGui")`。rules.json 的无间道条目仍是官方原文,未改。
  - 顺手用两 origin(localhost / 127.0.0.1,IndexedDB 互不干扰)跑了真联机,发现**客户端显示全坏**:无间道只在房主本机写 `player.identity`,从没同步到客户端,而且标准流程随后 `currentPlayer.send(... setIdentity("cai") + guessing)` 又把全员重置成「猜」 → 客人端除随机先手的主帅外全是「猜」,自己的身份无阵营色。修法同 3v3v2:`broadcastWujianDisplay()` 用 `broadcastAll` 把全员身份数组同步到各端再按观看者裁剪;联机路径在标准 send 循环之后再调一次。失心疯同理拆出 `broadcastShixinDisplay()`,教主若是联机客户端用 `game.zhu.send` 单发失心者真实身份(教主可见)。标准 send 里补 `me.identity = identity`(客户端原本连自己的 identity 都没有)。
  - 联机测试法(可复用):noname-static 起 8096,房主开 `localhost:8096`、客人开 `127.0.0.1:8096`,先在 404.html 上设 `gplv3_noname_alerted`,`import('/noname.js')` 拿到 `game.saveConfig` 预设昵称后点 splash 的「联机」;房间模式用 `game.saveConfig('connect_identity_mode','wujian','connect')`(要带 'connect' 模式参数)或创建后直接改 `lib.configOL.identity_mode`;空位由电脑补,2 人即可开 8 人局。页面里的 `.menubutton` 用 `elementFromPoint` 找再 `.click()` 比坐标点击可靠。
**✅ 2026-10-30 体验优化:声音默认关 + 「名字即账号」**
  - `game/config.json`:`background_music: "music_off"`、`background_audio: false`(只影响没存过这两个键的新玩家;老玩家在 选项→音效 自己关)。
  - **名字即账号(无密码)**:扩展 `sgs-friends` 把昵称哈希(djb2+fnv)成联机 key `nm…` 写进 `localStorage[configprefix+"key"]` 与 `game.onlineKey`——大厅按 key 认人,同名跨设备就是同一人。资料存 worker **`/api/noname-profile`**(`SgsConfigDO.profiles`,storage `nonameProfiles` = {昵称:{avatar,updatedAt,seen}},上限 500 人淘汰最久未来者;GET ?name= / PUT {name,avatar};CORS 含 OPTIONS 预检;**待用户 deploy worker**)。扩展钩住 `game.saveConfig`:昵称变 → 换 key + `pullProfile`(有资料就套头像,没有就把当前头像登记上去);头像变 → 400ms 防抖 PUT。启动时老玩家也拉一次(别处改过头像同步过来)。`connect.js` 取名后最多等 1.5s(`_status.sgsFriendsProfileReady`)再连大厅,进大厅头像就对。⚠ 拉到的头像不能用 `lib.character` 校验(splash 阶段武将表还没装,会误判成「没有」然后反向覆盖服务端)。
  - 本地验证(dev + wrangler dev):PUT/GET/OPTIONS 通;改名 → key 变、拉头像;改头像 → 服务端更新;换回旧名 → 头像恢复。worker 已由用户 deploy(2026-10-30)。
  - **资料入口三处**(2026-10-30 晚):① 大厅「在线」列表点自己的名字(`ui/click/index.js` 自己那条 `node.listen(() => lib.sgsFriends?.openProfile?.())`);② 扩展→朋友圈牌桌→「我的资料(改名 / 换头像)」;③ worker **`/players`** 名册页(读 `GET /api/noname-profile` 无参=全部,头像图取 Pages 站 `image/character/<id>.jpg`;wiki 首页房间区块有链接)。`openProfile()` 弹无名杀 dialog:头像图(`setBackground(id,"character")`,⚠ 别用武将按钮,splash 阶段武将表没装会崩)、昵称、服务端登记次数/时间,按钮 改名(`game.promises.prompt` → saveConfig 两处 → 等拉资料 → 通知大厅)/ 换头像(`openAvatarPicker()`:池内 189 将的 character 按钮框,点即换)/ 关闭;改完若连着大厅就 `game.send("server","changeAvatar",…)` 刷新在线列表。⚠ `dialog.open()` 依赖 `ui.dialogs`,splash 阶段没有 → 退化成 `game.alert`。
  - **首次进站直奔模式选择页**(用户反馈首次进来被直接拉进人机局 + 弹「1.11.7 更新内容」):`config.json` 加 `show_splash: "always"`(原默认 "init"=只首次,且 `directstart` 标记会跳过);`identity.js` 去掉 `game.showChangeLog()`(我们把 `new_tutorial` 默认 true 后它就改弹更新日志)。
**✅ 2026-10-31 第三批体验优化(朋友实测反馈)**
  - **牌堆**:联机默认只开 标准+军争(161 张):`config.json` `connect_cards` 加 `jiubian`(原版联机默认漏了九变篇);本地 `cards` 本来就是 standard+extra。
  - **候选武将数(线下换将规则)**:身份局 非内奸 6 / 内奸 7,斗地主 地主 5 / 农民 3(本地+联机)。菜单 init 改了,但老玩家的值已存 IndexedDB → 扩展里 **按版本号一次性迁移**(`sgs-friends_houserule_playpackconfig`,现 v2):`game.saveConfig("choice_x", n, mode)`,⚠ 联机的 `connect_choice_*` 也是按模式存的(startMenu `get.config(key, mode)`),要带 mode。新身份(诤臣/义军/龙虎…)的候选数仍从 zhong/nei/fan 派生。
  - **斗地主将池对齐**:扩展 `MODE_ENV = {identity: 军争场(可选), doudizhu: douzhu, versus: 2v2, single: 1v1}`,每个模式各写 `<mode>_banned` / `connect_<mode>_banned`;空池回退身份局环境。线上斗地主池 53 将。
  - **OL 皮肤**:worker `/api/noname-pool` 附 `skins:{名字:[{id,name,q,url}]}`(只给各池白名单,~180KB;大图直链 `web.sanguosha.com/.../big/static/<id>.png`,**待 deploy worker**)。扩展 `applySkins()` 按设置(随机/固定第一张/关)写 `lib.config.skin[id]=[名,url]`(无名杀自带皮肤机制,头像+选将框都生效,不落盘);`polyfill.ts setBackgroundImage` 补了数组里绝对 URL 不拼 assetURL。
  - **技能常驻栏**(扩展 ⑤):每个 player 元素里挂 `.sgs-skillbar`,`getSkills(null,false,false)` 过滤 charlotte/ruleSkill/sub/nopop/下划线技;可发动=绿(`ui.skills/skills2/skills3` 当前列表,仅自己);被封锁=`get.is.blocked`/`disabledSkills` 且非锁定技 → 🔒删除线。刷新靠包一层 `player.update/addSkill/removeSkill/disableSkill/enableSkill/init` + `game.check/uncheck`。⚠ CSS 不能用 `lib.init.sheet`(只收单条规则且扩展导入时 ui.css 未建,会把整个扩展打断)→ 直接 `<style>`。设置里可关。
  - **铁索重铸交互**:`game/check.js` 新增 `sgsRecast(event, player)`(在 `game.check` 里紧跟 `Check.skill` 调用):`_recasting` 从技能栏剔除;出牌阶段选中的牌都可重铸(`lib.filter.filterEnable(event,player,"_recasting")` + `canRecast`)时在控制条出「重铸」,点了 = `ui.click.skill("_recasting")` → 逐张 `ui.click.card.call(card)` → `ui.click.ok()`。⚠ 不能放在 `Check.skill()` 里(已选牌时它提前 return)。本地验证:选铁索后出现,点后牌重铸、手牌数不变。
  - **联机局结束流程**(`game/index.js` `game.over` 房主分支):房主按钮改「返回房间 · 再来一局」(原 restart 逻辑:广播客户端 `ui.exit.stay=true`、存 `tmp_owner_roomId`、reload 后大厅代码自动重建同 id 房间)+ 退出改「解散房间」;顶部倒计时 30s 自动触发;客户端收到广播后 3s 自动 `ui.click.exit()`(stay → 仅 reload,`tmp_user_roomId` 保留 → 大厅代码等房间出现后自动 enter)。依赖 `game.onlinehall`(经大厅进房即 true):host 关闭时客户端 selfclose 只 close ws 不清 tmp_user_roomId、不自动 reload。⚠ **双标签页同源测试不可靠**(IndexedDB 共享,tmp_*_roomId / reconnect_info 互相覆盖),本地只验到:房主 30s 自动触发、客户端看到倒计时;真正的回房要朋友实战验证。
  - 顺手:`static-nocache.py` 等 scratchpad 文件会随日期清空,`.claude/launch.json` 的 noname-static 指向它,丢了要重建(内容见 HANDOFF 早先条目)。
**2026-11-20 /stats 选取率 200% 修正(待 deploy)**:用户截图南华老仙「出框 1 / 选定 2 / 选取率 200%」。原因:`选定` 把**手动选将的局**(没有候选框记录,5 人以上 28 局里有 12 局)也算进去,而 `出框` 只在发将局里有 → 分子分母不是一批局。改成:`picked` = 出框后被选定(该局 `offered` 里有这个武将 id),`manual` = 没出框就落座(手动选将局,或发将局里手动改的),选取率 = picked ÷ 出框局数,「选定」列显示成 `0 +手动 2`;**出框率的分母也从「该组局数」改成「有候选框记录的局数」**(同一个毛病,之前被手动局稀释)。用线上 36 局历史在本地页面验过:没有任何一项超过 100%。注意出框是按版本记的 —— 一个坑出框时坑里各版本都算出框,所以同坑各版本的选取率是「选了这个版本 ÷ 这个坑出框」。
**2026-11-20 临时 ban 开局前校验(门槛仍是 人数×3;待 deploy;sim 903→904)**
  - **需求**(用户):分了将池套组后,临时 ban 池(环境级)∩ 本局将池可能很少 ——「不足 人数×2 张就在开局前不让勾 ban 人的开关」。
  - **门槛**:`DEAL_TEMPBAN_MIN = 3` 不变(每人至少 3 选 1 → 候选 < 人数×3 报 `TEMPBAN_TOO_SMALL`)。用户起初说「不足 人数×2」,我一度把门槛放宽到 2,指出 ≤6 人每人 ban 2 个会变成「看 2 ban 2」没得选后,用户定回 **人数×3**。每人看 k=min(5, floor(候选/人数)),ban n 个(≤6 人 2 个,否则 1 个)没动。
  - **预览接口**:`GET /api/deal-preview?pool=环境&set=套组id&mode=模式&ban=0|1` → `{groups, lordGroups, tempCands, tempMin, tempMax, tempSmall}`;与 `dealStart` 共用 `resolveDealPools / tempBanCands`(worker.mjs),不在页面里再抄一遍组池逻辑。不含「排除今日已登场」(开关已隐藏)。
  - **发将设置弹层**:打开 / 换环境 / 换套组 / 换模式时拉预览;候选 < 入座人数×tempMin → 「本局临时 ban」置灰取消勾选并写明差多少,够则提示「每人看 k 个、各 ban n 个」。用户原本想开的意愿(`tbWant`)被禁用时不丢,换回够用的套组自动勾回;本机记忆存的是意愿不是被迫关掉的状态。预览拉不到就不拦(服务端仍校验)。
**2026-11-20 同名并坑补 晋司马懿 / 晋张春华(待 deploy;sim 899→903)**:用户提醒「晋司马懿和其他司马懿也是同名武将,张春华同理,蚀心入魔那些也是同名只占一坑」。审计结果:蚀心入魔 36 将本来就都并进本体坑(30 个有本体,6 个本体没录的独占);漏的只有 `晋司马懿`(7003)/ `晋张春华`(7007)—— 加进 `BASE_ALIAS`(`shared/deal.mjs` + `room.html` 两处同步)。**「晋」故意不做通用前缀**(有姓晋的人,如晋宗),以后再录「晋XX」同名版本逐个加表。神司马懿仍独立成坑。审计脚本思路:用更宽的前缀表再剥一遍看撞名(scratchpad `gk-audit.mjs`,丢了可重写)。
**2026-11-20 界左慈「化身」工具(第 36 个工具,tool=`jiezuoci`,挂 447;待 deploy;sim 880→899)**
  - **保密模型**:半私密生成器 —— 化身牌(武将 id 列表 `cards`)明细仅左慈本人/代持可见(`VISIBILITY.jiezuoci.cards = ownerSeatOnly`,他人只见张数);展示中的化身 `shown` + 所获技能 `skill` + log 全场公开(log 只记张数,不记没展示的牌名)。抽牌在 DO 跑(`this.rng`,可 seed)。
  - **将池**:用户凭记忆给的 OL 范围 = 界限突破(界标 + 界风林火山)+ 界一将成名(olwiki 当天 504 没核对上;攻略站说法「共 88 将」,我们按扩展包名前缀 `界限突破` / `界一将` 取到 **89 将**,不含左慈)。`buildHuashenPool(heroes, packOf, isFemale)` 在 `shared/room-logic.mjs`,worker 启动时 `setHuashenPool(...)` 灌入(同 setHeroInfo 的做法);抽的时候再排除已有化身和**在场武将**。不可获得的技能类型照无名杀 `rehuashen.bannedType`:主公技 / 限定技 / 觉醒技 / 隐匿技 / 使命技(`huashenBannedTag` 解析技能文本开头的「X技,」标签;客户端 `zcBannedTag` 抄了一份只用于置灰,服务端仍校验)。
  - **动作**:`hsDraw{n}`(没有化身牌且 n=3 → 游戏开始抽 3;否则新生抽 1)/ `hsShow{heroId,skill}`(展示并获得技能;**势力写 `seat.chosenFaction`**,全场面板/距离跟着变;性别只在工具里显示,没接明忠明察 —— 那是选将时按本体定的)/ `hsReplace{remove:[≤2]}`(不能移展示中的那张,照无名杀「制衡其他化身」;刚移去的不会在同一次抽回,之后回池可再抽到)/ `resetGame`。时机(回合开始 / 结束二选一)不强制,靠玩家自觉。
  - **界面**:公开卡(展示中的化身头像 + 势力 / 性别 + 技能全文)→ 左慈本人多一张「我的化身牌」卡:每张化身列出全部技能,可获得的是按钮(点 = 展示并获得),不可获得的置灰标类型;「移去换新」进勾选模式(至多两张)。本机瞬态 `zcMode / zcSel`。
  - 改将池范围:只动 `HUASHEN_PACKS`;要排除个别武将(无名杀 ban 了周泰 / 士燮等)目前没做,等用户实战反馈。无单人版 `tools/`。
**2026-11-20 发将特殊规则可配(仅主公候选 / 仅身份局;待 deploy;sim 873→880)**
  - **需求**:用户问「能不能再加特殊规则,比如曹丕只在主公候选池出现」—— 这条本来就有,但写死在 `deal.mjs`(`LORD_ONLY_KEYS` / `IDENTITY_ONLY_IDS`)。用户选了「在 /pool 加页签自己打标签」。
  - **模型**:`/api/pool` 的 `pools[环境].rules = {lordOnly:[武将id], identOnly:[武将id]}`,**按环境、按版本、不分套组**。`lordOnly` = 该版本只出现在君主位额外 6 候选里(普通池的坑去掉这些版本,一个不剩则整坑不发;**没主公技的将被标了也进君主候选池**);`identOnly` = 该版本只在 mode=normal 可选。该环境从没存过 rules → `defaultPoolRules(heroes)`(曹丕坑各版本 = 现 43 / 9035、董昭 355),所以 deploy 后行为不变。纯函数 `defaultPoolRules / normPoolRules / POOL_RULE_KEYS` 在 `shared/deal.mjs`;`buildDealPools` 多一个 `rules` 参数(不传 = 默认)。加新规则类型:`POOL_RULE_KEYS` + `buildDealPools` + pool.html 的 `RULES` 三处,老数据缺的类型自动补默认。
  - **来源**:worker `dealStart` 取 `cfg.pools[src].rules` —— 环境白名单为空沿用军争时,规则也沿用军争的(与套组同规则)。PUT 不带 `rules` → 保留原值。无名杀 `/api/noname-pool` 没动。
  - **/pool 页**:第四个页签「特殊规则」,下面一行选规则类型;点武将 = 标 / 取消。删除线 = 默认名单下发不出来的将;「同名未标」(青色虚线)= 同坑有版本被标成仅主公、而它没标(仍会发给其他座位)。沿用军争的环境里只读(点了提示去军争改)。白名单页上被标的将有「主」「身」角标。
  - ⚠ **新录曹丕的新版本(如界曹丕)时**:默认规则只在「从没存过」时生效,线上存过之后不会自动把新版本标成仅主公 → 录完要么 PUT rules,要么提醒用户去「特殊规则」页点一下(页面上它会显示「同名未标」)。graduate 换 id 时 rules 里的 id 也要换。
**2026-11-20 将池套组(素将 / 荤将)+ 蚀心入魔不随同名坑带出(待 deploy;sim 863→873)**
  - **需求**:军争池想分「素将局 / 荤将局」两套(差一批数值怪),来回切换不想重勾。**做法:套组 = 一套独立的黑白名单**(当天三版:①默认名单上的增减 plus/minus → ②用户「要每套独立的名单」→ ③用户「每一个套组有自己的黑白名单,方便管理」;前两版从未 deploy,无存量数据要迁移)。存在 `/api/pool` 的 `pools[环境].sets = [{id,name,white:[武将id],ban:[武将id]}]`(每环境 ≤8 套、名字 ≤10 字)。发将选了套组 → 白名单、黑名单都整份换成它的;没选 → 环境默认的 `white` + `ban`。各套互不影响,**默认名单加了新将 / 新禁将不会自动进套组**。临时 ban 池仍是环境级。纯函数 `applyPoolSet / normPoolSets` 在 `shared/deal.mjs`。为什么黑名单也要分套:同名「勾一个整坑可选」,想在素将局只去掉界曹操、留标曹操,只能靠本套自己的黑名单。
  - **发将**:`dealStart` 消息多一个 `set`(套组 id;空 = 默认名单)。worker 按「白名单取自哪个环境(src)」找套组 —— 环境白名单为空沿用军争时,套组也沿用军争的;未知 id → `POOL_SET_UNKNOWN`;空套组 → `POOL_NOT_SET`(不会悄悄退回默认名单)。房内禁将开关关着 → 默认黑名单和套组黑名单都不禁。发将设置弹层多一行「套组」(该环境没有套组则不显示),本机记住上次在该环境用的那套(`localStorage sgs_dealSet_<环境>`);发将中的标题栏显示 `军争场…·素将`。⚠ **房间里的「禁将池」面板和手动选将(setGeneral 的 BANNED 校验)只认环境默认黑名单**,不跟套组走;发到手的将落座走 `_applyGeneral` 不过这道校验,所以套组没禁、默认禁了的将(如荤将局的魔曹操)能正常发出并落座,只是面板上仍显示它在禁将池 —— 用户若嫌别扭,下一步是让面板在发将期间显示所用套组的黑名单。
  - **/pool 页**:白名单页、黑名单页都有套组条(默认名单 / 各套组 / ＋ 新建套组 / 改名 / 删除;标签上显示「白 N · 黑 M」),临时 ban 池页没有。选中一个套组后,两个页签编辑的就是这一套自己的白名单 / 黑名单。「新建套组」= 把**当前正在看的那一套**黑白名单一起复制一份,之后各改各的。筛选「与默认不同」= 当前页签下这一套和默认名单勾选不一致的武将(默认名单加了新将后靠它给各套补勾)。白名单页的删除线 = 本套黑名单里的将;黑名单页的虚线框 = 本套白名单里的将。**标记「随」**(金色虚线框):没勾但同名坑已入池、发将时同样可选的版本,被本套禁了就不再显示「随」。标题栏显示坑数。`generals.json` 多了 `gk`(坑 key)和 `wlStrict` 两个字段供页面算这些(不再在页面里抄第三份 heroBaseName)。
  - **PUT 兼容**:请求体里某环境不带 `sets` → 保留原值(我的 pool-add / graduate 脚本只带 white/ban/temp,不会冲掉套组)。⚠ **往线上池加新将时,各套组的 `white` 要不要也加得问用户**(独立名单不会自动带上);graduate 换 id 时记得连各套组的 `white` / `ban` 一起换。无名杀 `/api/noname-pool` 没动,线上牌桌仍用默认名单(用户 2026-11-20:无名杀先不变)。
  - **同名加权问题(用户问)**:发将以「坑」为单位等概率抽(`_dealDraw` 在坑列表上均匀取),同名版本再多也只算一个坑,sim 加了统计测试(勾 3 个版本的曹操坑 vs 单版本费祎,出现率都 ≈ 6/坑数)。例外:① 神版独立成坑(神吕布/神赵云/神孙权/神张角 与本体各占一坑);② 君主位另抽 6 个主公技坑,有主公技的坑在君主手里多一次机会。线上军争白名单 208 个 id = **168 个坑**(97 个单版本)。
  - **顺带修的回归**:「勾一个整坑可选」会把 2026-11-11 只进总库的 32 个蚀心入魔普通将带进选将(嗔·赵云跟着赵云坑、嗔·曹操跟着曹操坑…),违背「不进选将池」→ `buildDealPools` 加例外:`genre==="蚀心入魔"` 的武将**必须自己被勾进白名单**才可选(四魔将已勾,不受影响)。
**2026-11-20 贪包立绘升级(线下原画新来源:B站「飞鹰皮肤图鉴」)**:UP 主「爱拖更的飞鹰」(uid 1955882692)的图鉴文集(collection **979317**,326 篇,按武将一篇)把线下包原画也收了,条目标题形如 `暴怒的军师【线下·蚀心入魔】`,其后一张图就是无框完整原画。取法:任一 bilibili 页里 `fetch('https://api.bilibili.com/x/article/list/web/articles?id=979317',{credentials:'include'})` 拿全部标题+`dyn_id_str` → `fetch('/opus/<dyn_id>')` 解析 `window.__INITIAL_STATE__` → `detail.modules[MODULE_TYPE_CONTENT].module_content.paragraphs`,标题在 **`heading.nodes`**(不是 text)、图在 `pic.pics[].url/width/height`;图床 `i0.hdslb.com/bfs/new_dyn/…` curl 带 Referer 可下。本次换了 6 张:陈宫 960×1366、丁原 960×1309、李肃 960×1413、貂蝉 960×1379、陈珪陈登 1664×2368、吕玲绮 3584×4800(文集里写作「吕玲琦」)→ 覆盖同名 `sxrm-*-tan.jpg`(数据不用改)。严夫人该文集也有(1728×2432),保留用户给的那张;梦吕布(饥鹰饱虎)和魔吕布(口吞三世佛)不在这个文集里,同一 UP 另发了两篇 —— `cv53487961`【飞鹰皮肤图鉴940】吕布【魔】(1760×2560)、`cv53488156`【941】吕布【魏】(1664×2368)—— 同日也换上了(覆盖 `mo-lvbu-tan*.jpg` / `sxrm-lvbu-meng-tan*.jpg`;魔吕布头像从方形脸部裁图改成整幅缩图)。**文集不全:找不到就用 B站专栏搜索** `search.bilibili.com/article?keyword=飞鹰皮肤图鉴+武将名`(未登录可用),拿到 cv 号后 `api.bilibili.com/x/article/view?id=<cv>` 返回 `opus.content.paragraphs`(同样结构;连续请求会 -509 限流,间隔 6 秒重试)。`/read/cv…` 页面未登录渲染不出来,别直接开。同类:「紫乔图鉴」是带框卡面(500×702),画质不如飞鹰。萌娘贪包仍是空白占位、无名杀上游图库只有疑/慢/嗔。以后找线下包/皮肤原画先翻这个文集(疑包 8 张现在只有 580 宽,可按需升级)。另:上游 PR libnoname/noname#4570 正在加 `sxrm_lvbu`(贪·魔吕布),合并后线上牌桌重打包即可选。
**2026-11-20 录 OL 皇甫嵩 9066(库 749→750,已进线上军争白名单 204→205)**:OL 11-21 小雪祈福上线,真 id **743**(HANDOFF 2026-09-22 olwiki-only 清单里就有);官网花名册/API 仍无(`/api/v1/hero/info?gid=743` data:null),**olwiki 当天整站 504** → 数据改取**官方活动公告**(`sanguosha.com/news` 列表页的 ld+json 有标题,正文「新品武将」段写了 势力/体力/性别/技能全文;本次 `news/20261117_1218_3314`):群/4 血/男,〖焰靖〗〖奋钺〗(转换技)。品质公告没写 → `quality:null`(olwiki 恢复后补;祈福包多为限定);特点自拟。包=祈福;立绘用官方图床 74300(big/static + skinShop 均 200);皮肤表加 `skins["743"]`(奋钺斫熊 74301 + 经典 74300)+ alias 9066→743。graduate 候选 +1。
  - **将灯订正(同日)**:首录时 olwiki 504,我按获取方式猜成「祈福」包;用户说应在**璀璨星河**、子包印象是**虎贲**(朱儁也在虎贲)→ `hero-packs.json` 改 `璀璨星河-虎贲`,overrides 的 genre/series 改 `璀璨星河`/`标`(同 9027 孙寒华写法)。⚠ 子包未核实:olwiki 恢复后看 `/743/wiki.html` 的 `.lamp-attribute`。
  - **无名杀**:上游 sp 包早有 `ol_huangfusong`("OL皇甫嵩",基线 44e840c 已含)→ worker deploy 后线上牌桌按名字自动放行,**不用重打包**;但上游还是**测试服版本**(焰靖不跳对方阶段、奋钺只看属性伤害且阴为使用【杀】),与正式版不同,等上游更新后再重打包。
  - 用户同日发来游戏内武将信息截图:技能文本与公告逐字一致;品质 **传说**、官方特点「可打直伤可跳阶段，监听属性伤害获取收益。」→ 已补进 9066。
  - **同日 graduate 四将 + 录族陈泰(库 751,与官网花名册 701 完全对齐)**:9018→**758 界钟会**、9026→**659 谋田丰**、9028→**776 界刘封**、9029→**768 王皑**(删 OFFLINE_HEROES 四条 → `scrape-generals.mjs --ids 758,659,776,768,736`);新将 **736 族陈泰**(魏/4 血/传说,奋剑/动虚/士则,包=门阀士族-陈,**未进白名单**)。官方 vs 手录差异:谋田丰〖执谏〗多一句「或其使用了“谏”」;品质 界钟会/王皑=传说、界刘封=史诗;定位标签换官方;王皑〖勤励〗官方原文与 olwiki 相同(之前怀疑丢图标位,官方就是这么写的);族陈泰官方无定位标签。配套:packs/gender/skins(alias 四行删、736 补经典形象)/pool-seed/room.html `GRADUATED`。**线上 /api/pool**:含旧 id 的名单并入真 id(军争 white +758/776/768、temp +758、斗地主 white +758,seen +4;旧 id 先留着,deploy 后成未知 id 被忽略,/pool 页下次保存自动清掉)。历史对局按武将名存,不受影响。剩余 graduate 候选:9009 界关平(766)、9027 OL 孙寒华(774)、9066 皇甫嵩(743)。
**2026-11-11 录线下《蚀心入魔》四魔将(库 713→717)**:9030 疑·魔曹操(3 血,枯心/似故)、9031 慢·魔关羽(5 血,撼国/唯我)、9032 嗔·魔周瑜(4 血,劫火/香饵/灭虢 三使命技)、9033 贪·魔吕布(5 血,无厌/拘魔/乞宽/噬啮)。用户口误「噬心入魔」,正名**蚀心入魔**(贪嗔痴慢疑五毒,线下专属,对标江山如故;与 OL 魔系列 710-715/750 无关),olwiki 没有 → 来源**萌娘百科**人物页(`三国杀:曹操/关羽/周瑜/吕布` 的「蚀心入魔·X」H3 节,取「简略描述」= 实卡文本;吕布页有两节,「口吞三世佛」才是魔吕布,「饥鹰饱虎」是贪包的魏势力 if 线吕布,未录)。体力 = 节内勾玉图个数。
  - **魔势力**:`faction:"魔"` + `factionSelectable:true`(与神将同机制,开局自选魏蜀吴群晋)。客户端原来把自选势力写死成「神」→ room.html 加 `selF/selC`(按 hero.faction 出「神/魔」+ `.fc.mo` 配色),stats/pool 的 FCLS 补魔。
  - **名字前缀**:`heroBaseName` 正则加 `(?:[疑慢嗔贪痴]·)?`(deal.mjs + room.html 两份)→ 疑·魔曹操 落进曹操坑。拼音 build 脚本过滤掉「·」这类非音节 token(`yi mo cao cao`,首字母 ymcc 可搜)。衍生技 key 是名字去「·」(`疑魔曹操`):似故 13 个判定技、唯我 4 个、无厌 无前/神愤/无双 + 6 个限定技池。
  - **立绘**:曹操/关羽/周瑜取自萌娘图床(`storage.moegirl.org.cn/moegirl/commons/{md5[0]}/{md5[:2]}/{文件名}`,去掉 `!/fw/250` 即原图;curl 带 Referer 可下)→ `assets/heroes/mo-*.jpg` + `-s.jpg` 小头像。魔吕布全网无图(萌娘是空白占位)→ 用户同日给了**实卡手机照片**(DE 004,画师 小罗没想好;存 scratchpad 未入库)→ PIL 裁插画区作 cover(`mo-lvbu-tan.jpg`,左上有卡套反光)、裁脸作头像;四个技能同时改成**实卡原文**(与萌娘简略描述只有措辞差:蓄力点/移除“暴怒”标记);皮肤表 9033 从 alias 714 改进 none。将来有干净原图直接覆盖同名文件即可。无厌的限定技范围 = 焚城/业炎/奋威/勇进/乱武/涅槃 六个(卡面没写,用户确认)。
  - 抓取法(可复用):浏览器面板开人物页 → `Range(h3 → 下一个 h2/h3).cloneContents()` 挂到屏外 div 取 innerText/textContent(折叠表格内容只在 textContent 里)→ 各页结果累加进 `window.name` → navigate 到本地 recv 服务 POST 落盘 → node 解析生成条目(不手抄)。
  - 将池:已 PUT 进线上**军争白名单**(199→203;斗地主池未加)。无名杀上游有 `sxrm` 包(sxrm_caocao/guanyu/zhouyu 已实现,**魔吕布未实现**),显示名「魔X」与 OL 魔系列撞名 → 扩展加 `DIRECT` 按 id 直连、`sxrm_*` 不参与按名匹配。同日重 clone 到上游 **44e840c**(两份补丁干净套上,补丁文件已按新基线重生成)+ 重打包发布;本地用假池文件(`localStorage.sgs_friends_pool_api` 指到 dist 里的临时 JSON)验证:sxrm_caocao/guanyu/zhouyu 放行(体力 3/5/4 与手录一致)、贪·魔吕布未对上、OL dm_caocao 不被误放。**worker deploy 后线上牌桌才真正出现这三将**(名字来自 /api/noname-pool)。
  - ⚠ **scratchpad 里的无名杀 clone 会被系统按访问时间清空文件**(/private/tmp 三天规则,目录还在、文件没了)→ 每次要 build 前先看 `apps/core/character/*` 是否还有文件,没有就重 clone(脚本化:clone `--filter=blob:none` → 两份补丁 `git apply`(不行再 `--3way`)→ 拷扩展 → `pnpm install && pnpm build` → postbuild)。
**2026-11-11(同日续)录《蚀心入魔》四包其余 32 个普通武将(库 717→749,只进总库、不进选将白名单)**:名单取自萌娘 `Template:三国杀线下`(每包 8 个普通将 + 1 个魔将)。id **9034–9065**:疑 9034-9041(蒋干/曹丕/王垕/荀彧/吕伯奢/华佗/伏寿/刘备)、慢 9042-9049(庞德/寇封/关银屏/糜芳/于禁/吕蒙/陆逊/颜良文丑)、嗔 9050-9057(曹操/曹仁/诸葛亮/赵云/贾华/鲁肃/孙尚香/张昭)、贪 9058-9065(梦吕布/丁原/李肃/貂蝉/陈宫/陈珪陈登/吕玲绮/严夫人)。命名 = `包字·名`(贪·梦吕布 = 「饥鹰饱虎」魏势力 if 线吕布);`genre/series:"蚀心入魔"`,势力固定(慢·于禁是蜀、嗔·诸葛亮实卡标「蜀主」按蜀录)。疑·伏寿、慢·吕蒙 体力上限 4/起始 3(空心勾玉)。
  - **将池**:线上 /api/pool 没动(军争白名单仍 203,只有四个魔将);用户要哪个再 PUT。没进池 → 没跑 check-upstream、无名杀没重打包(进池时再按流程做;上游 `sxrm` 包里多数已实现)。
  - **立绘**:疑/慢/嗔 24 张取自萌娘图床原图 → `assets/heroes/sxrm-{拼音}-{yi|man|chen}.jpg`(高 ≤1400)+ `-s.jpg`(高 340)。**贪包 8 将萌娘全是空白占位** → 2026-11-13 补齐:严夫人、貂蝉 用用户给的图(严夫人 1406×1884 原画;貂蝉只有 270×335 小图),其余 6 张(梦吕布/丁原/李肃/陈宫/陈珪陈登/吕玲绮)从 NGA 帖 `tid=47731086` 的实卡照片裁插画区(原图仅 ~450×600,裁后 ~330×380,偏糊,有高清图直接覆盖同名文件即可);全部 `sxrm-*-tan.jpg`,skins alias 已挪进 none。NGA 访客要点一下「可点此链接」才放行,附件在 `img.nga.cn/attachments/…`(curl 带 Referer 可下)。同帖有官方《新概念》说明牌 → 「占有装备区」说明已换成牌面原文(贪丁原/贪吕玲绮)。⚠ 实卡措辞与萌娘简略描述略有出入(如陈宫〖莽伏〗写作「发动等量次“设伏”」、吕玲绮〖嫁衣〗多一句「(至多存在一张)」),意思一致,库里仍用萌娘文本。
  - **衍生**(key = 名字去「·」):机制说明卡(萌娘注释,非卡面)—— 延时拼点(疑蒋干/疑刘备)、连接(慢关银屏/慢于禁)、契定技(嗔贾华/嗔张昭)、占有装备区(贪丁原/贪吕玲绮)、整肃+背水(贪李肃);衍生技 —— 嗔诸葛亮 狂暴/无谋、嗔孙尚香 比翼/枭姬;衍生牌 —— 疑华佗 刺【杀】、贪吕玲绮 【女装】(贪版,带绝情)、贪严夫人 【兵临城下】(线下版)。
  - **同人别名**:`heroBaseName` 加 `BASE_ALIAS`(寇封→刘封、伏寿→伏皇后;deal.mjs + room.html 两份)→ 与同名各版本落同一个坑。
  - **抓取法升级(比逐页 navigate 快)**:在任一萌娘页里同源 `fetch('/三国杀:X')` → `DOMParser` → 正文在 **`template#MOE_SKIN_TEMPLATE_BODYCONTENT` 的 `.content`** 里(直接 querySelector 找不到 h3)→ 按 h3 切节 → importNode 挂屏外 div 取 textContent + img 列表;串行 + 600ms 间隔(并发 4 会 403,403 退避重试即可);单次 JS 调用 45s 超时 → 起异步任务写 `window.name`,再轮询。脚注 = 节内 `sup a[href^="#cite_note"]` → 同文档按 id 取 li。萌娘 api.php 被禁(action-notallowed)。体力 = 第一个势力字图之后的勾玉图个数(空心勾玉 = 上限高于起始)。**解析坑**:节末没有「规则集描述」时别把最后一行切掉(颜良文丑的〖怯亡〗、寇封/赵云的唯一技能曾因此丢)。脚本在当时 scratchpad `mo2/`(gen2/table/fetch-art/conv/apply2)。
**2026-11-06 武将库跟进 + 上游检查脚本**:界钟会 9018 换正式版技能(olwiki 758;官网仍未收录)、录 王皑 9029(olwiki 768,璀璨星河-女史,魏/4 血/女,勤励;技能原文疑丢图标位)、皮肤 +潜蛟觊天*界钟会(75801,同组写进 173 与 758)+秉钧持衡*魔孙权(71101)。**`prototype/noname/check-upstream.sh 王皑 …`** 查无名杀上游是否实现了某将(GitHub code search)——2026-11-06 结果:王皑(sp 包 `wangai`)、界钟会(refresh `xin_zhonghui`)上游都已有;上游比基线 b481b17 多 9 个提交 → 当日重 clone 到 **34d234e**(两份补丁干净套上)+ 复制扩展 + 重打包发布,王皑在线上牌桌可选。新将进池后要在线上牌桌可选 = 同样流程(补丁冲突时手动解)。
⚠ 无名杀本地 clone 在会话 scratchpad(`…/scratchpad/noname`),会话结束可能被清;重来 = `git clone --depth 1 https://github.com/libnoname/noname` + 改 hallURL + `pnpm install && pnpm build`。

**零成本部署方案(原计划,①大厅已做)**:
  1. 本体 → Cloudflare Pages(免费:≤20,000 文件、单文件 ≤25MiB、带宽不计费)——15.8k 文件刚好够;想瘦身可去掉 audio。
  2. 大厅 → **移植到我们现有 Worker 的一个 Durable Object**(中转协议就那 430 行:client/room 表 + 转发 + 心跳;用 Hibernation API)→ 不用 VPS、不用付费;客户端填 `wss://sgs-room.dujie1995.workers.dev/noname/`。备选:Oracle Always Free VM 跑官方 server(需信用卡,配额 2026 年起缩水)、Koyeb 免费档(是否休眠待核);Render 免费档 15 分钟休眠不适合。
  3. 之后再做「扩展」桥接:将池/临时 ban 灌进它的禁将、线下将写成扩展武将、战绩回传 /api/history。
**IP/合规**:只给朋友圈、不公开、不商用;GPL 要求分发时保留出处并开源改动(我们的扩展本来就在 repo 里)。

## ⭐⭐ 2026-09-24:多游戏架构 + 风声(游卡典藏版)房间 v1 —— 新会话先读这段,再读下面三国杀状态

**基线**:`node prototype/sgs/room-sim.mjs` → **589** · `node prototype/sgs/deck-test.mjs` → **26** · `node prototype/fengsheng/fs-sim.mjs` → **72**。

**目录重排(`git mv` 保历史)**:
- `prototype/common/` 公共房间库(游戏无关):`room-base.mjs`(RoomBase:座位认领/独占/替换/释放/改名/增删座位/序列化)· `visibility.mjs`(保密原语 applyVisibility,新增 `seatKeyed`)· `room-do.mjs`(RoomDOBase:WebSocket/持久化/2h TTL/解散/广播;游戏只写 `createCore/hydrateCore/onGameMessage`)· `client/room-client.js`(浏览器 RoomClient:设备 ID/断线重连/写阻断/改名/toast/加入表单,worker 在 `/common/room-client.js` 下发,wrangler.toml 有 Text 规则)。
- `prototype/sgs/` = 原三国杀全部(shared/ client/ worker.mjs + 各脚本)。`RoomCore extends RoomBase`,行为不变。**房间页不再支持 file:// 直开**(要 worker 下发公共 JS),本地一律 `wrangler dev`。
- `prototype/fengsheng/` = 风声。`prototype/worker/src/index.js` 只做路由。
- 新游戏 = 新目录 + `XxxCore extends RoomBase` + `XxxRoomDO extends RoomDOBase` + 页面引 `/common/room-client.js` + 路由 + wrangler DO 绑定/迁移。

**风声 v1(用户选「线下辅助」形态:桌上用实体牌,手机管秘密与台账)**,入口 `/fs`(三国杀连接页底部有互链),WebSocket `/api/fs/<码>/ws`,DO `FsRoomDO`(绑定 `FS_ROOM`,**迁移 v2**):
- 开局:卡池(基础包/全部)→ 随机发角色 2 选 1(候选仅本人可见;也可用实体牌后手动登记)→ 系统发身份(配比可改,神秘人随机抽任务)或各自手动登记 → 选先手开局。
- 保密:身份仅本人可见,**只在本局结束时公开(阵亡不公开,2026-09-30 用户实战勘误)**;隐藏角色面朝下时他人只见「隐藏角色」;「可宣胜」提示只看自己的情报+身份,不泄露队友;日志不写秘密。
- 台账(全公开,任何人可改):情报区 红/蓝/黑/红黑/蓝黑(双色同时计两色),黑≥3 自动濒死,澄清=移除情报可脱离;确认死亡=**身份不公开**,死者至多 3 张手牌交给一名其他角色(可选记录 giveTo,公开)、其余手牌与情报区进弃牌堆(App 清空情报区,备份 deathIntel 供撤销死亡还原);当前回合/下一回合(跳过死者)。
- 胜负:宣胜由服务端校验(阵营=任一队友集齐 3 张本色;神秘人按任务:双面间谍/镇压者/篡夺者自动判,篡夺者在其回合强制代替胜利);手动结算兜底;再来一局保留座位。
- 数据 `fengsheng/shared/fs-data.mjs`:49 角色 + 13 功能牌 + 7 神秘人任务,抽自开源典藏版复刻客户端 Death-alter/TheMessage(AGPL,只取文本不取代码)。**⚠ 基础包名单是推断的**(id 1~30 去掉铁屋子的连鸢/端木静 = 28 人,官方基础包应为 30 人)→ **待用户对照实体盒子核对**;功能牌 平衡/欲擒故纵 归属也待核对。牌堆构成网上查不到(线下辅助形态用不到)。
- **v1.1 三国杀同款交互(用户确认角色名单无误后提的)**:座位框上直接 认领/释放/替换/查看技能;自己座位「选角色 ▾」→ 搜索弹层(中文/拼音/首字母,排名逻辑已抽进公共库 `RoomClient.searchRank/searchList`,三国杀选将同用)→「查看技能」预览 → 选定。**隐藏角色选定时二选一:暗置(默认,面朝下仅本人可见)/ 公开**;之后「发动技能 · 翻开」/「翻回暗置」。别人已**公开**选用的角色不能重复选(`CHAR_TAKEN`;面朝下的不拦,否则泄露)。发过 2 选 1 时弹层只列候选。拼音 `fengsheng/build-pinyin.mjs` → `shared/char-pinyin.json`(改名/新增角色后重跑)。
- **选角防误触(2026-11-09 用户实战反馈)**:选角列表点任何一行都先弹技能预览,按「确认选择」(隐藏角色:「确认选择 · 暗置/公开」)才选定;2 选 1 的候选在选定后**保留**,开局前后都可在自己候选里改选(重新发角色/再来一局才清)。
- 风声数据 `/fs/data.json?v=<内容哈希>`:worker 启动时算哈希注入页面,deploy 后立即生效(风声不再有三国杀那个 1h 旧缓存坑;三国杀的 JSON 路由仍是旧方式)。
- ⚠ **须 `cd prototype/worker && npx wrangler deploy`**(本批含新 DO 迁移 v2)。

## ⭐ 最新状态(2026-09-22,graduate + 3 新将 + 谋程昱工具 + 神典韦池扩到 33,全部 push 到 main)—— 新会话先读这段

**基线**:`node prototype/sgs/room-sim.mjs` → **863 passed**;`node prototype/sgs/deck-test.mjs` → **26 passed**。

**规模**:武将库 **712 将**(696 OL = 官网花名册全量 + 16 手录/线下,含《不臣之君》3 模式将)· 房间工具 **24 个** · 装备库 **58 张** · 选将支持拼音。

**35 个工具**:魔吕布 / 南华老仙 / 族荀攸 / 谋黄月英 / 魔曹操 / 袁姬 / 钟琰 / 魔司马懿 / 谋董昭 / 神孙权 / 魔貂蝉 / 魔孙权 / 神典韦 / 李傕 / 徐荣 / SP徐氏 / 郭照 / 裴秀 / 蒲元 / 曹婴(伏间随机目标) / 族王明山(剩墨台账+弹雀点数) / 贾充(凶竖秘密猜测,保密) / 族陆郁生(拾昔四花色台账) / 谋程昱(胆持跨座位秘密选类型,保密)/ 神张角(异兆「黄」计数)/ 谢灵毓(元嫡牌名组台账,技能描述随之改写)/ 谋小乔·族荀采·谋董卓·晋司马懿·司马昭·界吕蒙(花色台账,共用一套)/ 戏志才(先辅秘密目标,保密)/ 孟达(苟得变更势力)/ 周群(天候当前天气)。

**房间级功能(已上线代码)**:
- 全场状态面板:血量/翻面/连环/阵亡(横置已并入连环);残血起手将按 initialHp 播种
- 动态座位 2–10;环形距离(阵亡跳过、坐骑非对称、✓可杀);每座位详情浮窗(5 装备槽+判定区+废除+君主+1)
- 装备库 58 张:全局去重(名|花色|点数);支持无花色虚拟牌(神黄忠赤血刃);神典韦可装源生武器
- 查将:衍生技/衍生牌、彩色技能标签、中英切换、**技能修正⚠提示**(仅"房间≠实体卡"时标,一律以房间为准,现 3 将:曹婴/鲍三娘/界郭皇后)、**同名可替换提示**(剥 神/界/谋/魔/SP/梦 前缀,神版独立)
- **禁将四池**:按座位数自动选池(≥5 军争 / 4 2v2 / 3 斗地主 / 2 1v1),军争池 15 将、其余空;房内共享**总开关**
- 房内改名(原子改键);神将自选势力含**晋**;**选将拼音/首字母搜索**
- **线上发将(2026-10-02,代替线下手抽武将)**:座位卡顶部「🎴 线上发将」→ 选模式(身份局/暴虐无道/失心疯/大忠似奸)+ 君主座位(可无)。只发给**已入座**的座位;每人 6 个「坑」(仅本人可见),起手坑各可换一次(原坑回池、重抽不与自己起手 6 坑重复的,换来的不可再换);君主位另得 6 个带主公技的坑(模式专属君主必出且排第一,不可换)。君主先选、选定即亮出落座且不可改;其余人随后暗选(亮出前可改),全员选完任何人点「亮出」→ 全部落座,发将结束;任何人可中止。
  - **坑 = 同名可替换组**(`shared/deal.mjs` groupKey:剥 界/谋/魔/SP/梦/**族/闪/标**/教主/暴君/昏君 前缀,前面可再带「移动版」(移动版谋韩当=韩当,2026-10-02);神版独立。族/闪/标 是 2026-10-02 用户实测报 bug 后补的——(标)界谋族闪SP 同名都算同一位武将;room.html `heroBaseName` 必须同步)。坑里只要有一个「白名单勾选且当前可用」的版本就整坑入池,同名其它版本也可选;**被禁版本剔除**(当前座位数的禁将池,房内禁将开关关着则不禁)。全场一坑一人。
  - **特殊规则**(deal.mjs 顶部常量):曹丕只进君主池(LORD_ONLY);董昭 355 只在身份局可选(IDENTITY_ONLY,其它模式该坑只剩谋董昭);genre=不臣之君 的专属君主只在对应模式作必出坑。
  - **实现**:组池纯函数 `buildDealPools`(deal.mjs)→ `RoomCore.dealStart/dealSwap/dealPick/dealReveal/dealCancel`(room-logic.mjs,`this.deal` 进 serialize);保密在 `_dealView`(自己座位给全量,别人只给坑数/是否已选,剩余池只给数量)。worker `dealStart` 是 async:先从 `SgsConfigDO` 读白名单,所以 `RoomDOBase.onMessage` 改成 `await this.onGameMessage(...)`。客户端 `viewDealRow/openDealSetup/openDeal/renderDeal`(room.html;入口与状态都在座位卡里)。
  - **✅ 分环境名单 + 黑名单上服务端(2026-10-02)**:`SgsConfigDO` 存储改为 `{pools:{junzheng|2v2|douzhu|1v1:{white,ban}}, seen, updatedAt}`(旧格式 `{ids}` 读取时自动迁移:ids→军争白名单,黑名单取 banned-generals.json 种子)。`/pool` 页顶部切环境 + 「白名单/黑名单」页签;非军争环境白名单留空=沿用军争(页面有「复制军争白名单」按钮)。**禁将从此在 /pool 页维护,保存即生效**:
    `RoomDO.syncConfig`(20 秒节流,每条消息前跑)把黑名单灌进 RoomCore 的 BANNED_POOLS 并设 `core.cfgRev`;`/banned-generals.json` 改为现读配置(no-store);客户端见 `roomState.cfgRev` 变了就重拉禁将面板。
    发将:环境=发将设置里手选的「将池」或按座位数自动(`banPoolForSeats`),白名单取该环境(空则军争),黑名单取该环境自己的。`banned-generals.json` 现在只提供四个环境的 label/seats 与黑名单种子。接口:`PUT /api/pool {pools:{key:{white,ban}}, seen}`(只带部分环境则其余不变;旧的 `{ids}` 仍兼容)。⚠ 浏览器双设备测试:设备名现在在公共库里,用 `RC.deviceId='xx'` 再 connect(直接改 `deviceId` 变量无效,两个标签页会被当成同一台)。
- **将池(发将白名单)编辑页 `/pool`**(2026-10-01,发将功能的地基;2026-10-17 加第三页签「临时 ban 池」):全部武将按「包」分组(`shared/hero-packs.json`,olwiki 各武将页「将灯」全量爬取 772 页;worker 贴成 generals.json 的 `pack` 字段,缺则回退 genre),点武将入池/出池,包级与大类级全选/清空(只作用于当前可见项,配合搜索/筛选),拼音搜索,已选/未选/新录入筛选。**保存直接写服务端**:新 DO `SgsConfigDO`(单例 `idFromName("global")`,绑定 `SGS_CONFIG`,迁移 v3;不继承 RoomDOBase,无 TTL),接口 `GET/PUT /api/pool` → `{ids,seen,updatedAt}`;**无鉴权(用户定)**,改完不用 deploy。`seen`=上次保存时的全量 id,之后新录的武将在编辑页标「新」。`shared/hero-pool-seed.json` 是服务端没存过时的回退 + 仓库备份(页面「导出」→ 覆盖该文件)。**与禁将表互不影响**:禁将=池内但当前环境不让用的强将;没进池的将不出现在禁将面板。大厅「房间设置」有入口链接。⚠ 新录武将后在 hero-packs.json 补一行包名(否则落到 genre 组)。**下一步=发将功能**(每人私密 6 将、每张可换一次、君主位额外 6 张主公技将、选模式则专属君主必进候选、选定自动落座;需求已与用户对齐,见记忆 product-ideas 末节)。
- **规则集**(2026-09-25):大厅禁将池下方目录卡,数据 `shared/rules.json` [{id,title,sub,html}];worker `/rules.json`(目录)+`/rules/{id}.html`(自包含整页,弹层 iframe 加载)。现 5 条:暴虐无道/失心疯/大忠似奸(官方)+大忠似奸·变种规则(房规)+无间道。**加规则=往 rules.json 追加一条+deploy**;武将衍生技里只留一行指引,正文只在规则集维护。**2026-10-01:「登场工具」卡已撤,工具入口直接放座位卡标题行(`工具 →`,所有人可见,本人为主色)**;大厅顺序 座位→全场状态→禁将池→规则集→房间设置。窄屏下 `.seat .st{min-width:max-content}` 让按钮整体换行而不是挤折武将名标签

**⚠ 部署**:worker 相关改动由用户自己 `cd prototype/worker && npx wrangler deploy`。贾充/族陆郁生/拼音搜索已 deploy(用户 2026-09-15 确认);**graduate + 3 新将 + 谋程昱工具 + 神典韦池这批(generals.json/hero-pinyin/禁将池/room-logic/room.html)待 deploy**;wiki 侧 tools/dianwei.html 已随 push 上 Pages。wiki 侧 `git push` 即 Pages 自动部署。

**进行中/悬而未决(下次可接)**:
1. **私密手牌助手**(方案已提,用户未拍板):曹金玉「夏晟」私密红黑计数器(只公开"红多/黑多")、董予安「和煦」非伤害牌类别清单(算手牌上限+N);两张争议牌 借刀杀人(倾向非伤害)/闪电(倾向伤害)分类待用户定。
2. **曹金玉「秋暮」改写工具**:规则已确认(一次改写=该技能描述里的"红色"全部替换;改写秋暮自身会自锁),未做。现只有衍生技文本。
3. **graduate 已完成(2026-09-15)**:8 个手录将换成官网真 id —— 9003→606裴秀(tool peixiu 跟过去、禁将池同步改 606)、9002→663谋贾诩、9010→765谋祝融(技能名订正为「刃掣」)、9011→230神黄忠、9012→740曹金玉、9013→775界步练师、9014→683刘璋、9015→755董予安。数据全以官方为准(差异仅定位标签、刘璋/董予安 genre=其他)。room.html `GRADUATED` 双向别名兜底旧房间/旧缓存。**剩余手录(2026-10-16 后)**:9001孙寒华(**线下版**,归「线下」包;olwiki 774 是 OL 自己的孙寒华,将来要录成另一条,不是 graduate)/9004SP徐氏/9005留赞/9006移动版谋韩当/9007司马炎/9008神黄月英/9016神貂蝉/9017梦貂蝉(均纯线下/移动版,不 graduate)+ **9009界关平**(olwiki 766)+ **9018界钟会**(olwiki 758)+ **9026谋田丰**(olwiki 659,2026-10-16 录)——**3 个 graduate 候选**(2026-09-30 录的 谋周瑜/谢灵毓/逢纪/族荀灌 已于 2026-10-16 graduate 成 770/769/679/748),官网收录后 `--ids …` + 删 OFFLINE_HEROES 条目。谢灵毓「元嫡」olwiki 原文 `{0}` 占位已由用户对卡订正为【杀】【闪】【桃】(无【酒】)。逢纪读 Páng Jì(姓氏音,游戏内亦然),`build-pinyin.mjs` 加了 `FIX` 覆盖表(逢纪/郭图逢纪),以后拼音库读错的姓往这里加。**手录将的 cardWarn 要直接写在 OFFLINE_HEROES 条目里**(SKILL_OVERRIDES 在追加手录将之前处理,贴不上)。
   - **已录官网 3 新将**:744唐棠(群/3/史诗)、763段煨(群/4/史诗,讨怀)、734谋程昱(魏/3/传说)。库与官网花名册 692 将**完全对齐**。
   - scraper 修:转换技官网用 `###` 拼三份(原文/阳高亮/阴高亮),`cleanSkill` 只取第一份;顺带修好老将 650武安国「历勇」。
   - ⚠ 全量 re-scrape 仍会把 9009/9018 重复(若官网届时已收录),先 graduate。
   - **olwiki 有、库无的 OL 将(2026-09-22 差集,排除国战/6xxx 娱乐将/老重复 id)共 35 个**,用户买实体卡遇到再按名录:571步度根 659谋田丰 660杨奉 667蔡贞姬 677谋郭嘉 678樊氏 **679逢纪(传说)** 684族荀爽 685韩氏五虎 695桥玄 708界孙鲁班 722郑玄 724族陆康 731闪张郃 733族韩馥 736族陈泰 743皇甫嵩 745界全琮 746界曹节 747界辛宪英 **748族荀灌(传说)** 754皇甫规 757许劭 762族陆昙 767界曹休 768王皑 **769谢灵毓(传说)** **770谋周瑜(限定)** 771族诸葛瞻 772族诸葛果 773族诸葛诞 776界刘封 779界朱然 798界朱桓;另 222神曹丕/223神甄姬(olwiki 标"普通",官网无)。"未标注"品质的多半是预告/未正式上线,录前看 olwiki 单页有无技能。**差集方法**:olwiki 图鉴页 JS 抓 `a[href*=general-game-]` 得 {id,name} → 与 generals.json id 集合 diff(老重复 id 31/32/33/60/102/138 是同名旧条目,库里已有别 id 的版本,忽略)。
4. 禁将池"4人=2v2、3人=斗地主"是按座位数推断的,若打 4 人身份局会套错池(现只有军争池非空暂无影响);管理员页/运行时改禁池暂缓。
5. 已知未修:数据 JSON 路由 `max-age=3600`,deploy 后老浏览器最长约 1 小时才看到新数据(用户说不急)。
6. brainstorm 池:威胁地图(谁能杀到我)、血量事件驱动技能提醒、身份场暗置助手、共享回合/阶段条;实体读牌硬件已搁置。

**谋程昱「胆持」工具(2026-09-15,第 24 个)**:第二个保密工具,也是**第一个"秘密选择权在工具主人以外的座位"**的工具 —— 程昱发动→【受伤角色本人】在自己 UI 秘密选类型(基本/锦囊/装备,锁定不可改)→ 伤害来源使用下一张牌后**由受伤角色本人点公开** → 程昱录入来源所用类型算结果(不同则可额外视为使用【杀】)→ 回合结束点「清空重来」(pending 存在 = 本回合已发动)。
- 新保密原语 `VISIBILITY.mouchengyu.choice = {kind:"pendingTargetOnly"}`:可见者 = `toolState.pending.targetSeat` 的持有者,或 `pending.revealed` 后全场;旁人(**含谋程昱本人**)只见 `{count:0|1}`。**程昱公开前也看不到**是刻意的,防止泄露给伤害来源。要改成"程昱可见"只需在 filterState 该分支加 `|| holds.has(seat.seatNo)`。
- **公开权也在受伤角色本人**(用户 2026-09-15 提的,已采纳):程昱看不到内容,若由他按,误触泄露的是他自己都不知道的信息,且正好泄露给还没出下一张牌的伤害来源;受伤角色本人按至少是知情的。对方不在场时程昱可「清空重来」,不会死锁。
- 跨座位操作沿用魔孙权天恩范式:`dcChoose`/`dcReveal` 的 `bySeat` 都必须是受伤座位(服务端校验持有)+ 全局横幅 `mcyPendingForMe` 两态(未选=「去选择」/已选未公开=「去公开」)。worker 零改。⚠ 客户端 `act(o,by)` 第二参必须传 `p.targetSeat`,漏传=服务端静默拒绝(改公开权时踩过)。
- 734.tool 直写 generals.json + scrape TOOL_NAMES 防重爬丢;room.html 函数名用 `viewMcyTool/bindMcy`(`viewCyTool` 已被曹婴占用)。**房间版 only**(座位概念房间原生,wiki 单人版未做,同曹婴)。

**神典韦挈挟池扩容 + 加权抽取(2026-09-22)**:池 28→**33**(21 特殊+12 白板),新增 神赵云·龙魂(**w=0.5 低概率**)/界陈宫·明策/界太史慈·天义/界夏侯氏·燕语/界刘禅·享乐。`rollQiexie` 改**加权无放回**(条目 `w` 默认 1;rng 恒 0 仍取首个候选,老 sim 断言不变);单人版 `tools/dianwei.html` 同算法 + **老存档迁移**(池存 localStorage,load 时按名补内置新将、老条目补 w)。⚠ **范围 = 武将体力上限**(挈挟原文),新加将必须按库里 hp 填 range(神赵云 2 血→范围 2,我一开始填错成 4);sim 有全池 range=hp 一致性审计的思路可复用(本次用 node 一次性核过)。⚠ 无放回连抽 5 张会压缩权重差:w=0.5 实测出现率≈普通将的 0.59 倍,要更稀有把 w 调到 0.3 左右。两处池 node 逐字校验一致(见 [[tool-logic-dup]] 同类内联)。

**《不臣之心》= OL 2026「不臣之君」身份新玩法的实体版(2026-09-24 录入)**:模式专属将 3 个已进库(9019 教主张角/9020 暴君董卓/9021 昏君刘宏,genre「不臣之君」,立绘沿用同名标准将官方图),各配一张模式规则说明卡在 `derived-skills-room.json`(查将带出):失心疯(教主/护法/官兵+失心,失心身份自己看不见教主可见)、暴虐无道(暴君/诤臣/逆乱/间者,暴君上限+2、杀人回血)、大忠似奸(昏君/奸臣/忠臣/义军,义军互知)。〖执笏〗作昏君刘宏衍生技。**大忠似奸房规「昏君二线」已进规则集(`rules.json` id=dazhong-variant,用户定稿格式:变种规则三条,奸臣首次濒死亮身份)**(2026-09-25 用户设计:奸臣濒死亮身份→昏君得锁定技〖袒佞〗护奸;奸臣阵亡按忠臣/义军人数分 昏庸无道线(昏君胜利条件改同奸臣)/幡然醒悟线(并入忠臣);刘宏一律昏庸无道)。实体规则卡照片(B站开箱)读到:奸臣固定 1 名;失心疯 6/7/8 人=教主1/护法2/官兵2·3·3/内奸1·1·2/失心1~2;暴虐无道 4/5/6 人=暴君1/诤臣1·1·2/间者1/逆乱1·2·2;无间道=8 人龙虎两阵营各有主帅/护卫/对方安插的内鬼,胜利=敌方内鬼死亡,主帅死不结束只令内鬼暴露(无专属将,未做说明卡)。盒内还见 蔡夫人 与另一版董卓(封赏/执柄)两张专属卡待用户核对后录。**数据源=萌娘百科 `三国杀:张角/董卓/刘宏` 页「不臣之君」节**(WebFetch 被 403,要用浏览器面板 JS 抓;体力数勾玉 img 个数)。萌百导航条确认该系列**只有这三将**;「无间道」在 OL 端未查到独立模式页,实体包若有请用户按说明书补。`heroBaseName` 前缀集加了 教主/暴君/昏君 → 与同名标准将互斥。这三将无 OL 独立 id,**不 graduate**(永久 offline)。

## ✅ 发将入口并进座位卡(2026-10-01 做完,纯 room.html;待 deploy)

顶部「线上发将」状态卡已撤(`viewDealBar` 删除),全部并进座位卡:

- 座位卡顶部那一行 = `viewDealRow()`:没在发将是「🎴 线上发将」入口;发将中是控制行「发将中 · 模式 · 将池 · 已选 x/y」+ 全员选完时的「亮出」+「中止」,下面一行提示(等君主先选 / 全员已选定)。
- 参与座位的标题行:君主称谓标(主公/暴君/教主/昏君,排在武将名前)+ 状态标 `… 未选` / `✓ 已选`;已亮出的只显示武将名。
- 自己持有的参与座位:「选武将 ▾」换成「选将 →」(主色)/「已暗选 · 可改」(调 `openDeal`,弹层 `renderDeal` 没动);君主亮出后不再给入口。发将期间参与座位不露手动选武将(防误点),没参与的座位照旧。
- 已验:本地 wrangler 双设备走完 大忠似奸 全流程(君主先选亮出 → 暗选 → 亮出落座 → 入口恢复),对方座位只见状态不见内容;375 宽无横向溢出;room-sim 648。

**上次留的两个口子,用户 2026-10-01 答复:都先不动**(① 手动选武将不拦模式专属君主;② 不加「当前环境」手动切换)。

## ✅ 身份自动发放 + 发将武将锁定 + 新一局(2026-10-01,待 deploy)

**基线**:room-sim **863**。

**发将亮出的武将锁定**:`seat.genLocked`(dealPick 君主 / dealReveal 落座时置 true)→ `setGeneral` 拒 `GENERAL_LOCKED`,座位卡不再给「选武将 ▾」。手动选将的座位不锁、下拉照旧。解锁 = 重新发将(参与座位)/ 发身份时清空武将 / 房间设置「🔄 新一局」(`newGame`:清全场武将+身份+进行中的发将,座位与持有者不动)。

**身份自动发放**(`shared/identity.mjs` 模式表 → `RoomCore.identStart/identShow/identPeek/identShowAll/identClear`,`this.ident` 进 serialize;worker `/ident-modes.json` 把模式表吐给客户端):
- 入口:座位卡顶部「🪪 发身份」→ 选模式 + 各身份张数(按**已入座人数**带默认配比,可手改,张数之和须=人数)+「同时清空上一局武将」(默认勾)。
- 发放:洗牌发给已入座座位 → 亮明君主 → **转座**(`_reseat`):君主变 1 号位,其余人按原环形次序顺延,空座排末尾(6 号抽到主公 → 6变1 7变2 8变3 1变4)。转座搬整个座位对象(持有者/武将/面板/工具状态)并重建 `devices.holds`;不清武将时,工具状态里引用别的座位号的字段**不会**跟着改。发将进行中不能发身份(`DEAL_ACTIVE`)。
- 六个模式:身份局(主公)/ **明忠**(主公暗;随机一名忠臣亮明坐 1 号位,忠臣>1 时称「储君」)/ 暴虐无道(暴君)/ 失心疯(教主;失心不占位,从教主以外随机盖 N 张,全场只见「失心」、本人看不到真身、教主看得到)/ 大忠似奸(昏君;义军互知)/ **无间道**(两主帅亮明、随机其一为 1 号位;龙/虎牌背全场公开;主帅看到对方牌背的全部身份 = 知道己方安插的内鬼)。
- 配比来源:身份局=标准;暴虐无道 4~6 人、失心疯 6~8 人、无间道 8 人=盒内规则卡;**其余人数与大忠似奸整张表是按比例推的**(设置弹层会标「按比例推的」),待用户对规则卡订正 → 改 `identity.mjs` 的 `table`。
- 保密在 `_identView(holds)`:别人座位只给 `pub`(亮明的身份 / 「失心」/ null)+ `camp`;自己持有的座位多给 `mine`{role,knows[],win,canPeek}。sim 有保密断言(别人拿不到 mine、失心本人 JSON 里没有真身)。
- 座位卡:亮明的身份红底标;自己座位「🪪 我的身份」弹层(身份大字 + 胜利条件 +「只有你知道」:义军同伴 / 主帅看到的内鬼 / 教主看到的失心真身 / 明察结果 +「亮明身份」);阵亡座位任何人可点「亮身份」;顶部一行 模式·配比 + 规则/全部亮明/重发/清除。
- **身份技能按所选武将给(2026-10-02)**:RoomCore 自己不带武将库,由 worker/sim 用 `setHeroInfo({generalId:{name,hp,female}})` 灌入(key 同 setGeneral 的 generalId:有工具→工具名,否则 String(id))。
  - **性别表 `shared/hero-gender.json`**(`female:[id…]`,其余按男):olwiki 各武将页 `.gender-attribute strong` 全量抓 772 页(浏览器面板里同源 fetch,curl 被 403)+ 7 个手录/线下女将人工标;worker 贴成 generals.json 的 `gender` 字段。**⚠ 新录女将要往这里加 id**(不加=按男性)。
  - **明忠技能**:明忠选定武将后「我的身份」显示获得的技能——男性且库里 hp ≤ 3 →〖明察〗(带查看按钮,`identPeek` 整局一次),其余 →〖舍身〗;没选将显示「选定武将后显示」。服务端判定,舍身/没选将调 identPeek → `NO_SKILL`。
  - **〖蔽众〗**(失心疯,教主的武将是教主张角才有):`identBizhong`(选一名非失心、未亮明的其他座位 → 变失心,全场可见,本人此后看不到自己的身份)→ `identSwapLost`(任意两名失心互换身份牌,可多次)→ `identBizhongDone`(关闭)。整局一次;教主在「只有你知道」里始终看得到各失心真身。
  - **大忠似奸变种规则提示**:`identity.mjs` dazhong.variant 按身份给几行提示(昏君=袒佞 + 两条分线 + 刘宏例外;其余身份=对自己的影响),「我的身份」里显示 +「看变种规则全文」。
  - **明忠 / 无间道发将不发主公技候选**:`IDENT_MODES[mode].noLord` → `dealStart` 不发君主额外候选(`lordExtra=false`),发将设置里君主座位下拉置灰并说明。**明忠仍有「先选先亮」**(用户 2026-10-02 报 bug 后改):`deal.lordSeat` = 亮明的明忠/储君座位(忽略客户端传的君主座位)、`deal.lordTitle` = 明忠/储君(客户端 `dealLordTitle()` 优先用它),明忠选定即亮出落座,其余人随后暗选、一起亮出。**无间道**:`deal.firstSeats` = 两名主帅(lordSeat=null),各自暗选(可改),**都选定时一起亮出落座**,其余人再暗选、一起亮出。`dealPick` 统一按 firstSeats 判(只有一位时=选定即亮出);客户端 `dealFirsts()`。
- **座位立绘 + OL 皮肤(2026-10-02;手机当武将牌用,实体卡没到也能玩)**:座位卡标题行左侧头像(`.sava`)→ 全屏立绘 `openArt/renderArt`(顶部 名字/势力/体力 +「技能」切换;底部皮肤横条)。座位持有者点皮肤 = `setSkin`(`seat.skin` 公开,全场看到同一张,换将重置);非持有者点 = 仅本机预览。
  - 皮肤表 `shared/hero-skins.json`(698 将 5660 张;`skins:{武将id:[[皮肤id,名,品质]…]}` + `alias` 手录/线下将借用的 olwiki 武将:graduate 候选指向自己的 olwiki id,不臣之君三将指向 张角/董卓/刘宏)→ worker `/hero-skins.json`,**点开立绘才拉**。图 = `…/pc/general/big/static/{皮肤id}.png`(大图 0.3~3MB)/ `skinShop/{皮肤id}.png`(缩略图)。
  - **数据来源**:olwiki 各武将页 `a.general-skin-card`(同名武将各版本共用一组皮肤)。重抓方法:浏览器面板开 olwiki → JS 同源 fetch 772 页 → 结果塞 `window.name` → 导航到本地 `python3` 小接收服务(127.0.0.1)页面再同源 POST 落盘(olwiki 页面直接 fetch 本地会被拦;curl olwiki 403)。新录武将没有皮肤条目时只显示默认立绘。
  - 座位行「查看技能」按钮缩成「技能」(给头像让位)。
- **武将图鉴**(2026-10-05,小伙伴提的;大厅规则集下方,纯 room.html):`viewHeroWiki/renderWikiGrid/bindWiki`。默认收起(展开状态存本机 `sgs_wikiOpen`);两级页签 **系列**(包名「-」前,顺序 `WIKI_FAM_ORDER` 与 /pool 页一致,国战最后)→ **扩展包**(系列内多包时才出第二行,含「系列全部」);「全部」页签 = 全库。搜索框只搜当前页签(`RoomClient.searchList`,中文/拼音/首字母),打字只刷网格不整页 render(输入框不丢焦点)。每将标 **池**(当前环境白名单,空则沿用军争;拉 `/api/pool` no-store,cfgRev 变了重拉)/ **禁**(当前禁将池 `isBanned`,禁优先)/ 无标=未入池;房内禁将开关关着时注明「禁标仅供参考」。点武将 → `previewHero(id,{viewOnly:true})`(只看不选,按钮为「关闭」)。
- 〖舍身〗的结算、明忠 +1 上限 +1 血、暴君 +2 上限等**不自动**,仍在面板手动改。
- **疑似身份标记**:每个未亮明座位一个「疑?」小标,点开选身份。**只存本机 localStorage**(key=房间码+本局 ident.id)→ 每人各标各的、互相看不到,重发身份自动作废;失心本人可以标自己。
- 发将设置弹层:本局发过身份 → 模式与君主座位(1 号位)自动带入(明忠/无间道没有先选的君主,不带)。
- 规则集新增「明忠」(`rules.json` id=mingzhong,用户口述的房规)。
- 已验:sim +36(转座 60 种子、保密、失心 40 种子、无间道 40 种子、明察、锁定、新一局);浏览器双设备走过 大忠似奸(发身份→转座→发将带入→亮出锁定→手动改被拒)、明忠明察、无间道、失心疯全部亮明;375 宽无溢出。
- 顺手修:`maybeSeedPanel` 的 panelSeeded 以前不清,同一座位 A→B→A(或新一局后同座同将)不再播种血量;现在座位换将/清空时忘掉旧记录。

**⚠ Cloudflare 免费额度告警(2026-10-06)→ DO WebSocket 改休眠模式(`common/room-do.mjs`,待 deploy)**:邮件「Durable Objects daily operation limit 90%」超的是 **duration(GB·s)** 不是请求数。原因:原先 `ws.accept()+addEventListener` 是非休眠 WebSocket,只要有一个连接挂着(手机后台留着页面、客户端自动重连)DO 就常驻内存按时长计费;免费额度 13,000 GB·s/天 ≈ 一个 128MB DO 活 29 小时,几间房各挂一台手机就超。现改为 **Hibernation API**:`state.acceptWebSocket(ws)` + `webSocketMessage/webSocketClose/webSocketError` 回调;连接↔deviceId 存 `ws.serializeAttachment({d})`(不能存 this 上,休眠会丢);`sockets()=state.getWebSockets()`;`this.core` 休眠后为 null 由 ensureCore 回灌;没人在线时 onClose 不回灌 core(让 DO 尽快空闲)。三国杀/风声共用同一基类,行为不变(本地双标签验过 认领/改名/广播/断线重连/解散/风声)。⚠ 本地 wrangler dev 里客户端直接关页面会打一行 `Uncaught Error: Network connection lost`——是运行时对异常断开的日志,无害。**deploy 后用量看**:dash.cloudflare.com → Workers & Pages → Durable Objects → 看 Duration 曲线应明显掉下来;若还高,再查 alarm/其它。

**2026-10-23 录 界刘封 = 9028**(olwiki 776,官网未收录;蜀/4 血/界一将-3,陷嗣+侵凌;皮肤 alias→776 共 9 张;已加进军争白名单(线上 /api/pool + seed);与 刘封 179 同坑)。graduate 候选现 5 个:9009→766 / 9018→758 / 9026→659 / 9027→774 / **9028→776**。

**⭐ 2026-10-21 武将数据页 `/stats`(出框率 / 选取率 / ban率,待 deploy;room-sim **863**)**:
`RoomCore.game` 多三个数组 `offered`(出现在候选框的武将 id,含同名各版本/换来的/地主加的)/ `banCands` / `banned`,
由 `_gameAdd` 在 `_dealHands`、`dealSwap`、`_becomeLandlord`、临时 ban 阶段、`dealBan` 里累加,随 `gameRecord()` 进历史(config DO `history` 同名字段,id 数组,最多 300)。
页面 `client/stats.html`(worker `/stats`,房间设置里有链接):读 `/api/history` + `/generals.json`,按入座人数分 **5 人以上 / 4 人 / 3 人(斗地主)** 三组。
口径:出框率=出框局数÷该组局数、选取率=选定局数÷出框局数(手动选将无候选框只计「选定」次数)、ban率=被 ban 次数÷进 ban 候选次数;同名各版本分开算;可按列排序、搜名字、筛「只看选过/被 ban 过/全部」。
⚠ 只统计上线这个功能之后的局(老记录没有 offered 字段 → 只有选定数);历史上限 300 局。

**⭐ 2026-10-18 隐匿登场 + 周群天候工具 + 秦朗技能(**35 工具**,room-sim **857**,待 deploy)**:
- **隐匿武将**(晋势力 9 将:宣公主/夏侯徽/司马师/晋司马懿/司马昭/王元姬/晋张春华/羊徽瑜/司马炎;判定=技能文本以「隐匿」开头,worker `setHeroInfo` 贴 `yinni`;曹爽托孤只是提到隐匿不算):`_applyGeneral` 时 `seat.hidden=true`、hp/hpMax=1(服务端直接设,客户端不播种)。`_seatView` 对非持有者返回 `general:"hidden"`(势力/皮肤/工具/toolState 全藏),持有者见真名 + `hidden:true`;发将「已亮出」里别人只见「隐匿武将」;历史记录也写「隐匿武将」直到登场。`revealHidden{seatNo}`(持有者):hidden=false、hpMax/hp 回到武将数值(**受伤登场的那 1 点伤害之后手动扣**,隐匿技线下发动)。客户端:别人座位标「🙈 隐匿 · 未登场」,自己座位标「隐匿中(仅你可见)」+「登场」按钮。手动选将/发将/君主亮出 三条路都走 `_applyGeneral`,行为一致。
- **周群「天候」**(tool `zhouqun`,543):`{suit,holder}` 公开台账,`zqSet{suit,targetSeat}` / `zqClear` / `resetGame`;客户端显示当前天气大字 + 拥有者 + 四天气文本(来自 derived-skills.json 周群条目)。
- **OL 动态占位 `{0}{1}`**:官网/olwiki 技能文本里 `{n}` 是客户端运行时填的动态内容(谋黄月英理贤={0}时机/{1}并才加的牌名;薛灵芸思泣={0}数字;谢灵毓元嫡={0}牌名图标组)。实体卡没有 → 用 SKILL_OVERRIDES 写成卡面文本。**薛灵芸思泣的数字待用户对卡**(现写 X + cardWarn)。新将录入后 `grep "{0}"` 一下。
- **秦朗 639**:官网只有占位空技能 → `SKILL_OVERRIDES[639].skillsReplace`(整组替换,applyOverrides 新支持)填 olwiki「贤膺」。
- **PR #2(Nightmerp,EN 术语)**:review 意见见对话;结论=方向可以但要补全(docs 示例/non-attacking/unique suit),由用户定夺合并。

(≤6 人)+ 孟达变更势力工具(**34 工具**,room-sim **846**,待 deploy)**:
- 临时 ban:`DEAL_TEMPBAN_SMALL=6`(deal.mjs),人数 ≤6 → 每人 ban 2 个,否则 1 个;`deal.ban.n`,`picked[座位]` 改为数组,视图 `banN/banLeft`、`seats[n].ban` 为数组。候选数 k 规则不变(min(5, 池÷人数),≥3 才能开;3 个候选 ban 2 个可以)。弹层 ban 完第一个不关,继续 ban 第二个。
- **孟达「苟得·变更势力」**(tool `mengda`,558 直写 + TOOL_NAMES):`mdFaction{faction|null}` 直接写 `seat.chosenFaction`(null=回本势力蜀),全公开;换将/重开重置。客户端:非神将有 chosenFaction 时座位标 `蜀→魏`、查将/立绘同步显示;全场面板的势力 `panelFac` 本来就读 chosenFaction。

**⭐ 2026-10-17 戏志才「先辅」秘密目标工具(tool `xizhicai`,375 直写 + TOOL_NAMES;现 **33 工具**,room-sim **839**)**:第三个保密工具。`VISIBILITY.xizhicai.target={kind:"ownerSeatOnly"}`(target 恒为对象 `{}`/`{seat}`,旁人折成 `{count}`);`xfChoose{targetSeat}` 一次性秘密选定(不可改)/ `xfClear` 公开前纠错清除 / `xfReveal` 目标受伤后公开(写入公开字段 `revealed`)/ `resetGame`;log 措辞不含座位号(sim 锁)。客户端 `viewXzTool/bindXz`:本人见目标大字,旁人见「🔒 已秘密选定」,公开后全场见。

**⭐ 2026-10-17 斗地主(发身份 + 发将叫地主,待 deploy;room-sim **830**)**:
- **身份** `IDENT_MODES.douzhu`:3 人,地主 1 农民 2,`allShown`(全部公开),地主转到 1 号位;规则集加「斗地主」(id douzhu,含本桌叫地主)。
- **发将** `DEAL_MODES.douzhu`:`hand:3`(每人 3 坑)、`noLordPool`(无主公技候选、无先选先亮)、`call:true` → `_dealHands` 后进 **call 阶段**(`deal.call={cand,order,passed}`,候选=发将设置里的「君主座位」,默认 1 号位;顺序从候选起按座位号环绕)。`dealCall{seatNo,call}`:叫 → `_becomeLandlord`(从剩余池再抽 `lordExtraHand=2` 坑,src init 可各换一次;`deal.lordSeat`=地主;**身份里的地主跟着换人**);不叫 → 顺位下一位;**转满一圈没人叫 → 最初候选被迫当**(`call.forced`)。call 阶段 dealPick/dealSwap/dealReveal 拒 `CALL_PHASE`;临时 ban 阶段在 call 之前。将池需要 ≥ 3×3+2。
- 客户端:发将模式下拉加斗地主(选中时出提示);弹层顶部「叫地主 / 不叫」两键(只给当前候选);座位标「? 叫地主 / 不叫 / 地主」;顶部行提示等谁叫。⚠ 地主换人后**不重新转座**(1 号位可能是农民),先手自行按地主算。

 +3 将;OL 孙寒华手录(库 **711**,**32 工具**,待 deploy)**:
- **扫描口径**:技能文本匹配「每轮/每回合 … 花色 … 首次/限一次/每种花色」。命中且适合台账的只有 **晋司马懿·权变**(出牌阶段首次用/打出一种花色)、**司马昭·昭然**(本阶段每种花色限一次)、**界吕蒙·博图**(本回合弃牌堆含四种花色 → 额外回合)——三者按「回合/出牌阶段」重开而不是「轮」,`SUIT_TRACK_TOOLS` 加了 `period` 字段(只影响文案,reducer 同一套)。其余命中(周瑜反间/神吕蒙涉猎/神甘宁魄袭/卞夫人约俭/蒋干盗书/谋戏志才金烬)是一次性选花色或凑花色,不需要跨回合台账,没做。
- **OL 孙寒华 = 9027**(olwiki 774,品质「未标注」=测试版,用户已买实体卡;quality 写「测试版」+ cardWarn):华光 + 玄白;**衍生牌【彩莲】** 在 `derived-cards-room.json`(src 写「衍生牌·置入任一装备栏」,build-equipment 自动跳过,不进装备库)、**衍生技 荡魔/济惠/霞举 + 形态说明** 在 `derived-skills-room.json`;皮肤只有经典 77400(alias 9027→774);性别女;包 璀璨星河-少微。graduate 候选 +1(→774)。
- **线下版 9001 改名「线下孙寒华」**,`heroBaseName` 前缀集加「线下」(deal.mjs + room.html 同步)→ 两个孙寒华同名可替换、发将同一个坑;derived-cards-room 的键跟着改成「线下孙寒华」(刺【杀】)。

(现 **29 工具**,待 deploy)**:谋小乔·绝颜(`mouxiaoqiao`)/ 族荀采·点盏(`zuxuncai`)/ 谋董卓·封赏(`moudongzhuo`)三将共用一套 reducer:`SUIT_TRACK_TOOLS` 表(room-logic.mjs,给 hero/skill/verb/once/allDone 文案)+ `initToolState={round,used:{S,H,C,D},once,log}` + 动作 `stToggle{suit}`(勾/取消,取消=纠错)/ `stOnce`(仅配置了 once 的,谋小乔「绝颜每轮限一次」)/ `newRound`(四花色重开,round+1)/ `resetGame`;客户端 `SUIT_UI` 表 + `viewSuitTool/bindSuit`(四花色大按钮,用过划掉变灰;荀采四花色齐亮「摸一张」)。全公开、worker 零改;三将 tool 直写 generals.json + TOOL_NAMES。**再加同类武将 = 两张表各加一行 + generals.json 挂 tool + room.html 三注册**。

**⭐ 2026-10-17 发将两个开关:本局临时 ban + 排除今日已登场(待 deploy;room-sim **761**)**
- **临时 ban 池** = `/pool` 页第三个页签(`pools[key].temp`,SgsConfigDO 存;该环境为空沿用军争,同白名单规则)。发将设置勾「本局临时 ban」→ worker 取 临时 ban 池 ∩ 本局将池 作候选 → `core.dealStart(…,{tempBan})` 进 **ban 阶段**(`deal.phase="ban"`,`deal.ban={k,cands,picked}`,`deal.prep` 存着发手牌要用的全部参数):每人 k=min(5, floor(候选÷人数)) 个候选(互不重复),**k<3 → `TEMPBAN_TOO_SMALL`,发将不开始**;各人 `dealBan{seatNo,heroId}` ban n 个(≤6 人 2 个,否则 1 个,2026-10-18)(只 ban 该版本,`dropIdsFromPools` 按 id 剔、整坑空才删、专属君主被剔则 forced=null;ban 结果立即公开,不可改);全员 ban 完 → `_dealHands(prep, banned)` 发手牌进 pick 阶段。ban 阶段 dealPick/dealSwap/dealReveal 全拒 `BAN_PHASE`;可中止。候选只给本人(`banCands`),旁人只见「待 ban / ban 了谁」。
- **排除今日已登场**(小伙伴 idea,默认关):worker 读 `/api/history`(config DO 内部调用),取 **北京时间当天** t0 的记录里所有已落座武将名 → 按版本从本局将池剔除(`deal.excluded` 公开展示剔了几个);剔完不够发 → `POOL_TOO_SMALL`,提示关掉它。
- 开关记本机(localStorage `sgs_dealTempBan`)。**「排除今日已登场」用户当天就决定太一刀切 → 已隐藏**(room.html 发将设置那行 `display:none`,服务端 `excludeToday` 逻辑保留,去掉 display:none 即恢复)。
- **测试版房规(2026-10-18)**:SP赵云 体力上限 3→**4** + 〖冲阵〗改写(龙胆使用/打出时 获得手牌 / 造成 1 点伤害 二选一;令其失去最后手牌或濒死则摸两张)——`SKILL_OVERRIDES[108]`,**`applyOverrides` 新支持 `hp` 字段覆盖体力上限**(改回=删那条再 rebake)。
- **测试版房规(2026-10-17,用户说后续可能改回)**:族荀淑「八龙」摸至与存活角色数相同 → **固定摸至 8 张**(`SKILL_OVERRIDES[522]` + cardWarn 标「测试版房规」;改回=删那条再 rebake)。`_dealView` 现带 `phase/banK/banned/excluded`;老存档无 phase 当 pick。
- 评估(给用户的):临时 ban 合理;「今日已登场」作为可选开关可以,但多局之后池子会明显缩水(军争池 ~190 将,8 人局每局用掉 8 个,第 4 局后 6 坑×8 人=48 坑仍够,但同名坑合并后可能吃紧),所以做成默认关 + 不够发时报错而不是悄悄放宽。

**⭐ 2026-10-16 新将核对 + graduate 四将 + 录 谋田丰(库 **710**,待 deploy)**:官网花名册 692→**696**,新增的正是手录的 679逢纪/769谢灵毓/770谋周瑜/748族荀灌 → 已 graduate(删 OFFLINE_HEROES 9022-9025 + `scrape-generals.mjs --ids 679,769,770,748`;`xielingyu` 工具由 TOOL_NAMES 接到 769;官网「元嫡」{0} 占位 → `SKILL_OVERRIDES[769]` 补成【杀】【闪】【桃】;hero-packs/hero-skins(删 alias)/hero-gender/hero-pool-seed/room.html `GRADUATED` 全部换成新 id;**线上 /api/pool 白名单里的旧 id 已用 PUT 换成新 id**)。**谋田丰** = olwiki 659(传说/群/3血/谋-计出万全,执谏+效竭),官网未收录 → 手录 **9026**(皮肤 alias→659 已抓 6 张,性别男已核,拼音已建);graduate 候选现 **5 个**:9009界关平→766 / 9018界钟会→758 / 9026谋田丰→659 / 9027孙寒华→774 / **9028界刘封→776**(9001 线下孙寒华永久 offline)。olwiki 其余库里没有的(杨奉/谋郭嘉/族荀爽/界朱桓/谋孟获/谋李傕…)品质仍「未标注」=未上线,不录。**核对口径**:olwiki 条目带品质(非"未标注")且库里没有 = 新上线将。

**⭐ 2026-10-10 小伙伴四需求(全部做完,待 deploy;room-sim **747**,现 **26 工具**)**:
- **神张角「异兆」计数器**(tool `shenzhangjiao`,227 直写 generals.json + TOOL_NAMES;全公开生成器范式,worker 零改):toolState `{huang,lastDraw,hist,log}`;`yzAdd{rank 1..13}` 加「黄」并判十位数是否改变(改变=摸一张,`lastDraw`)/ `yzUndo` 撤销上一张 / `yzSet{n}` 手动校正 / `sjClear` 肆军弃置所有黄 / `resetGame`。UI 13 个点数键 + 大字计数 + 「再加 N 点就进位」。
- **谢灵毓「元嫡」牌名组台账**(tool `xielingyu`,9023 的 tool 写在 OFFLINE_HEROES 条目里 + TOOL_NAMES 防 graduate 丢):`{names:["杀","闪","桃"],seen,removed,drawn,log}`;`ydMark{name}` 勾/取消本回合已进弃牌堆,全勾 → drawn(摸一张提示)/ `ydRemove{name}` 移除牌名(组须剩 >1)/ `ydRestore{name}` 纠错放回(按 杀闪桃 原序)/ `newTurn` 清勾选 / `resetGame`。**技能描述按当前 names 在客户端生成**(`xlySkillText`),移除后即时改写。
- **选将弹层里看君主已选的武将**:`renderDeal` 顶部「已亮出」块列出 firstSeats(君主/明忠/两主帅)已亮出的武将 + 「技能」展开(展开 key 用负座位号 `dealOpen=-seatNo`,避免与候选同武将撞车)。
- **历史对局**(用户问"好储存么/TTL 怎么设"):存 **SgsConfigDO**(全局单例、不随房间 2h TTL 消失)key `history`,每条 `{id,t0,t,room,mode,seats:[{n,player,general,role}]}`,只记谁选了什么武将(+全部亮明后的身份),不记牌。**保留策略 = 300 条 / 180 天**(`SgsConfigDO.HISTORY_KEEP/HISTORY_DAYS`,写入时修剪);一条 ≈ 300B,300 条 <100KB。**局 id**:`RoomCore.game={id,t0}`,`newGame`/`identStart(清武将)`/`dealStart`(已有人落座时)换新;手动选将首次落座自动开局;`gameRecord()` 出快照。`RoomDO.onMessage` 每次变更后 `recordGame()`:签名没变不发,变了 POST 到 config DO `/api/history`(内部 stub 调用;对外只开 GET)。客户端 房间设置 →「📜 历史对局」弹层(本房标「本房」)。

(2026-10-05 固化;用户要求每次都过一遍——一个武将不只在 generals.json,配套数据散在 6 处)**。跑 `node prototype/sgs/check-hero-data.mjs [--ids 9026,…]` 自动体检(rebake/scrape 跑完也会提醒):
1. **武将本体** `shared/generals.json`:官网有 → `scrape-generals.mjs --ids`;官网没有 → `generals-overrides.mjs` OFFLINE_HEROES(9000+)+ `rebake-overrides.mjs`。有工具的还要 `scrape-generals.mjs` TOOL_NAMES。
2. **拼音** `shared/hero-pinyin.json`:`node prototype/sgs/build-pinyin.mjs`(多音姓氏往 `FIX` 表加)。不跑=只能中文搜到。
3. **扩展包** `shared/hero-packs.json` `packs[id]`:包名照 olwiki 将灯(如 `璀璨星河-天极`)。不加=图鉴/将池页落到 genre 组。
4. **性别** `shared/hero-gender.json`:核过的 id 进 `reviewed`,女将再进 `female`。不加=按男(影响明忠〖明察/舍身〗判定)。
5. **皮肤** `shared/hero-skins.json`:OL 将 → 从 olwiki 武将页抓 `[皮肤id,名,品质]` 进 `skins[id]`(抓法见 memory skin-art);手录将 → `alias[id]`=借用的 olwiki 武将 id;确认没皮肤 → 进 `none`。不加=只显示默认立绘。
6. **将池**:`/pool` 页会标「新」,**勾不勾由用户定**;定完「导出」覆盖 `shared/hero-pool-seed.json` 备份。禁将同页黑名单。
7. **同名可替换前缀**:新前缀类型(如「教主」「移动版」)要同时加 `shared/deal.mjs` 与 `room.html` 的 `heroBaseName`。
8. 按需:`cardWarn`(手录将直接写在 OFFLINE_HEROES 条目)、`derived-skills-room.json` / `derived-cards-room.json`、线下立绘 `assets/heroes/`、graduate 候选记录。
9. **deploy**:`cd prototype/worker && npx wrangler deploy`(所有 shared/*.json 都是 worker import,改完必须 deploy;老浏览器 generals.json 还有 1h 缓存)。
10. **线上牌桌跟进(用户 2026-11-06 定的流程)**:每次录新将都跑 `prototype/noname/check-upstream.sh <新将名…>`,看无名杀上游是否已实现 + 基线落后多少;已实现就提议(或顺手)重 clone 上游 + 套补丁 + 重打包发布,让线上牌桌能选到;没实现就记进 graduate/待跟进,下次再查。

**常用流程速查**:
- **官网已收录的将(新将 / graduate)**:`node prototype/sgs/scrape-generals.mjs --ids 744,763`(增量抓取合并,新 id 插在 9000+ 段前;graduate 时先删 OFFLINE_HEROES 条目,`applyOverrides` 会清掉库里残留孤儿)→ `node prototype/sgs/build-pinyin.mjs`。新将 API 给的是 `…/m/general/big/static/{id}00.png`,头像由 scraper 自动派生 `skinShop/{id}00.png`。
- **录官网还没有的 OL 新将**:olwiki `https://olwiki.hmty.top/generals/index.html` 搜名拿 href 真 id → `general-game-{id}.html` 抓技能/特点,JS 数 `.hp-row .hp-icon` 得体力 → 写 `generals-overrides.mjs` OFFLINE_HEROES(9000+) → `node prototype/sgs/rebake-overrides.mjs` → 立绘用官方图床 `web.sanguosha.com/220/h5_2/res/runtime/pc/general/big/static/{id}00.png` + `…/general/skinShop/{id}00.png`(先 curl 验 200)→ **`node prototype/sgs/build-pinyin.mjs`**(需 `cd prototype && npm i --no-save --no-package-lock pinyin-pro@3`)。
- **线下将立绘**:用户把图拖进 `assets/heroes/`,我 `sips` 转 JPEG 压缩后挂 Pages 直链(聊天附件无法直接存成文件)。
- **技能修正**:`SKILL_OVERRIDES[id]`(+ 可选 `cardWarn`)→ rebake。**房间专属衍生技/牌**:`derived-skills-room.json` / `derived-cards-room.json`(衍生条目名不能与本体技能同名,会被过滤)。
- **新工具**:room-logic(保密则加 `VISIBILITY` + initToolState + action 块)→ `generals.json` 该将 `tool` 直写 + `scrape-generals.mjs` TOOL_NAMES → room.html 三注册(GENERALS/hasTool/TOOLS)+ view/bind → room-sim 断言 → 浏览器验。大段含反引号的代码先写 scratchpad 文件再用 node 插入(`node -e '…'` 会被引号搞坏且静默失败)。
- **浏览器验证坑**:① generals.json 被缓存 → 页内 `fetch('/generals.json',{cache:'no-store'})` 重灌 HEROES/HERO_BY_ID;② 换将有 confirm → 先 `window.confirm=()=>true`;③ `preview_start` 报 reused 可能是假的,先 curl 确认;④ 截图需要浏览器面板在前台。

---

## 零、当前状态(2026-07-09 会话收尾)

### ⭐⭐⭐⭐⭐ 最新会话(2026-07-14):裴秀十六州地图数据全就绪 + olwiki 源 + 立绘/界关平 —— 最先读这段

- **🗺️ 裴秀「十六州地图」16 州数据全部数字化完毕** → `prototype/sgs/shared/peixiu-maps.json`。**从 peixiu.hmty.top 前端 DOM 几何自动读取**(`.cell/.isActive` 格子、sprite 背景偏移=图标类型、`.order/.num` 城市徽标、`.cityCallout` 技能文案),非肉眼抄。含 16 州 ×(5×5 网格+墙+固定起点+四城坐标+图标+城市技能+州技),64 城:draw43/heal11/move:down5/move:left5,几何全自洽。**机制已吃透**(见 `docs/peixiu-tool-design.md`):茂著=发图+结束阶段三选一(池=本回合各州 stateSkill+已经过城市 skill,随机3选1留到下回合);尽览=用花色沿方向推箱子滑到底、经城市即执行图标(draw/heal/move);采风=凑花色。坐标 [x,y] 左下原点。move 走位:移N格后停留、撞新城触发、无链式。**下一步=建"带网格棋盘"工具(独立大件,换新对话做,不含最优解 solver)——续接指引见 peixiu-tool-design.md 第六节。**
- **📚 olwiki.hmty.top 定为查将优先参考源**(浏览器可访问,curl/WebFetch 被 403;URL `/{id}/wiki.html`)。批量更新库仍用官网 sanguosha.com scrape。见 memory [[olwiki-source]]。
- **🖼️ 立绘修复 + 界关平入池(已 push 65de0c8)**:裴秀(9003)/谋贾诩(9002) avatar 重指官方图床头部特写(dianjiang/{id×100}),cover 指全身像(xingxiang);界关平(9009,蜀/4血,龙吟/竭勇)手录入池。库 690 将。
- **⚠️ 部署**:本会话 room 侧改了 generals.json(立绘/界关平)→ 需 `wrangler deploy`。peixiu-maps.json 是纯数据、暂未被任何代码引用(等建工具),push 即可。

### ⭐⭐⭐⭐ 会话(2026-07-13):断线重连 + 3 线下将/衍生牌 + 英文版机制

- **🌐 英文版机制已搭好(增量翻译,查将读技能面)**:目标=美国长大的新玩家读技能。**核心=`effect_en` 英文层 + 缺失回退中文**,任意覆盖度可用、不维护两套逻辑。实现:①`generals-overrides.mjs` 加 `SKILL_EN[id]={技能名:英文}`(同 SKILL_ORDER 套路,重爬不丢),`applyOverrides` 写 `s.effect_en`,bake 进 generals.json;②room.html 加全局 `LANG`(localStorage 持久)+ `T(zh,en)` 文案本地化 + 查将弹层(openSkillView/previewHero)右上「中/EN」切换钮 + `skillsHtml`/`derivedSkillsHtml`/`derivedCardsHtml` 按 LANG 取 `effect_en||effect`(彩色标签仍从中文剥离)。**首批翻了 4 将=张芝/族荀采/张华/谋庞统(11 技)**,含语言绑定技张芝洗墨(复刻式英文+朋友核对)。浏览器双验:中↔英切换、Seat/max HP/Traits/衍生技 header 全本地化、飞白等衍生技暂无 EN→回退中文正常。**衍生技/牌 EN 通道也建好了**:新增 `derived-en.json`={武将→{名称→英文}},worker 合并 DERIVED_MERGED/DCARDS_MERGED 后按名贴 `text_en`(独立文件,重抽 derived-* 不丢 EN;前端渲染已支持)。首批填了张芝飞白 + 谋庞统飞军/潜袭(张芝/谋庞统现整将全英)。**下一步=翻优先集(17 工具将+常用池);hero skills 走 `SKILL_EN`、衍生技/牌走 `derived-en.json`。术语表见对话(Slash/Dodge/Compulsory Skill/recast/chained…)。**
- **📌 张华技能顺序修正(改版削弱)**:新增 `SKILL_ORDER[id]=[技能名全序]` 覆盖机制,张华(544)强制 弼昏→剑合→穿屋(穿屋"失去前X技能"吃顺序)。

- **本会话做完:①融合版断线重连(room.html 客户端)②入池 司马炎(9007)/神黄月英(9008)+ 蒲元(510)神工锻造库衍生牌 ③新建 `derived-cards-room.json`(房间版衍生牌合并通道)。`room-sim 321 passed`、内联 JS 语法过、浏览器验断线横幅四态全绿。库 687→689 将。**
- **⚠️ room 侧一堆改动待部署:用户务必 `cd prototype/worker && npx wrangler deploy`**(改了 worker/src/index.js 的 DCARDS merge、room.html、generals.json、新增 derived-cards-room.json)。wiki 侧本轮没动 index.html(衍生牌走房间版,不进 wiki),但 generals-overrides.mjs/generals.json 改了——这些只经 worker 生效。
- **①断线重连(修周末实测 bug)**:根因=`send()` 掉线静默丢弃 + 无自动重连 + UI 跑 stale state(手机切窗口掉线回来点啥都像成功其实丢了;南华换天书失败=替换要校验服务端当前态而本地是旧的)。**融合版**:`connect()`(初次/换房清态)拆出 `openSocket()`(重连复用不清态);指数退避自动重连(0.8→5s);`send()` 未连接时阻断+提示+催重连(不再静默);`body.disconnected` 令 `#app` 置灰冻结(读台账仍可见)、露顶部 seal 红横幅 + 「立即重连」兜底按钮(`#connbar` 在 #app 之外始终可点);**`visibilitychange` 切回前台 + `online` 恢复网络即刻重连(手机掉线主因)**;`roomClosed` 置 `intentionalClose` 防重连死循环。**服务端零改动**——worker `hello` 落到 `broadcast()` 推 fresh roomState → stale 自愈。**真机断/重连仍需用户 deploy 后验**。
- **②三个线下将/衍生牌**:司马炎(9007,晋/4血,举棋转换技/封土/泰始主公技,插画 simayan.jpg)+ 神黄月英(9008,蜀/3血,藏巧/神机/化朽,繁→简已转,插画 shenhuangyueying.jpg)进 `OFFLINE_HEROES`,`applyOverrides` 就地 re-bake generals.json(无网络)。蒲元**本就在库(id510)**,只补衍生牌。族陆绩浑天仪也补。
- **③衍生牌房间版通道**:以前只有衍生技有 `-room.json` 合并,衍生牌没有。新建 `prototype/sgs/shared/derived-cards-room.json`(神黄月英三神装+赠予概念/族陆绩浑天仪/蒲元神工库18装备),worker `DCARDS_MERGED` 照 `DERIVED_MERGED` 模式合并进 `/derived-cards.json`。查将按 hero.name 精确匹配带出(红边卡)。
- **⚠️ 状态更新(2026-07-13 用户核对后)**:(a)司马炎 hp=**3**、神黄月英 hp=**3**,均已确认(2026-07-13)。(b)**蒲元神工库 18 装备文本用户已逐字核对**——改了 9 处(赤血青锋/镔铁双戟/护心镜/黑光铠/束发紫金冠/三略/天机图/太公阴符全文订正)+ **红锦→红棉百花袍**改名;花色点数仍抓自 biligame 供参考;banner 已改「效果文本已核对」。(c)**神黄月英=纯线下,OL 无此将(已确认),永久保留不 graduate**。(d)**⚠ 原画不显示的根因**:`simayan.jpg`/`shenhuangyueying.jpg` 实为 **WebP 存成 .jpg**(`<img>` 能识别不致命,同 sunhanhua.jpg 是 PNG-as-.jpg 照样显示),真正原因=**这俩图还是 git 未跟踪(??),没 push 到 GitHub Pages** → Pages 直链 404 → onerror 隐藏。**修法=commit+push 这两张图**(同其他线下将原画)。
- **上一轮待办①已闭环**:68 升级将先不动(见下方历史段)。

#### 续:2026-07-13 同会话后续(在 8b34da2 之上,**未 commit**,等用户攒够一起 push)

- **⑤ 新增第 17 个工具 = 标郭照(id 662)`guozhao`**(用户线下痛点:每人出牌后要查郭照声明色 + 内训牌混手牌)。**混合范式=公开信息面板 + 袁姬式私密标记**:①椒遇声明色(黑/红,`setColor`,**全场公开**)+ 效果提示(同色→郭照给牌+摸牌[摸的也是内训牌]、异色→郭照拿牌+其摸牌)+ 额外出牌阶段静态提醒;②内训牌标记(`addNeixun`/`editNeixun` 花色点数牌名点选[复用 cardsAt]/`dissipateNeixun` 离手消散/`endTurn` 回合末清空,**ownerSeatOnly:牌名仅郭照可见、张数公开**)。触碰文件全范式:`room-logic.mjs`(VISIBILITY.guozhao + initToolState + action 块)、`room.html`(GENERALS/hasTool/TOOLS 三注册 + viewGzTool/bindGz + gzCardEditor)、`tools/guozhao.html`(单人版,魏蓝主题)、`index.html`(魏区 4→5)、`generals.json`(662.tool=guozhao,直接写[re-bake 不动它])、`scrape-generals.mjs`(TOOL_NAMES 加郭照,防重爬丢)、`room-sim.mjs`(+16 断言)。**`room-sim 321→337 passed`**;浏览器双验:郭照本人视图(声明色+内训明细) + 旁人视图(仅声明色/效果/张数,牌名隐藏零操作按钮),单人版功能+视觉全绿。
- **衍生牌补充**:吕玲绮(id716)新增衍生牌 section(束发紫金冠/玲珑狮蛮带/红棉百花袍/无双方天戟,同蒲元源);蒲元神工库 **18 装备文本用户已核对**(改 9 处+红锦→**红棉**百花袍改名,banner 去「待核」)。⚠ **红棉 vs 红锦** 官方 wiki 写红锦、蒲元侧查到红棉,**暂统一红棉**,用户 double-check 后定。
- **⚠ 未提交清单(下次一起 push + deploy)**:derived-cards-room.json(吕玲绮+蒲元订正)、郭照工具全套(room-logic/room.html/tools/guozhao.html/index.html/generals.json/scrape-generals.mjs/room-sim.mjs)。room 侧仍需 `wrangler deploy`。

### ⭐⭐⭐ 本轮收尾一句话(HEAD `8e21cd0`,全部 push 到 main)—— 最先读这段

- **本会话(2026-07-11~12)做完:PWA app 化 + 房间实战修 4 项 + 衍生技/衍生牌接入房间查将 + 8 衍生将&魔张飞补录 + 杜预破竹 + 转换技标签 + 本体技能彩色标签。`room-sim 321 passed`,16 工具/687 将不变。**
- **⚠️ room 侧一堆改动待部署:用户下次务必 `cd prototype/worker && npx wrangler deploy` 一次性生效**(新增 `/derived-skills.json`+`/derived-cards.json` 路由、DO 持久化/TTL/disband、座位独占、魔孙权天恩、本体标签等全在 worker+room.html)。wiki 侧 `git push` 已自动上 Pages。
- **查将弹层现在带 3 类附加信息**:①**衍生技**(该武将 index 卡里引用的衍生技,`derived-skills.json` 按武将存)②**衍生牌**(`derived-cards.json`,如杜预出其不意)③**本体+衍生技都显示彩色标签**(`skillTags()` 从技能文本开头剥离锁定技/限定技/觉醒技/转换技/主公技/势力技等 → `.stag-*` 彩色标记,纯客户端零数据改动,单向安全只漏不错)。
- **补文本工作流(固化)**:衍生技→改 `index.html #derived-skills`(人工源,新增势力组要同步子导航 line~902 + fh-count)→重抽 `derived-skills.json`(脚本:解析 article/h4/skill-name/多个 tag-XXX/skill-text,按 norm(h4=去·空格)存,tags 是数组);衍生牌→改 `#derived-cards`→重抽 `derived-cards.json`(dsrc 候选=[全名归一,去首个 X· 前缀]匹配库名);**房间专属/修改**(如魔张飞入魔)→ `derived-skills-room.json`,worker merge。**同名不同版必须按武将存不能全局拍平(火计教训)**。
- **待办(下一轮)**:①~~用户 review 升级将~~ **已决:68 升级将先不动(2026-07-13)** —— 分析结论:现有查将已覆盖绝大多数,**无需新增"升级后版本"面板**:觉醒技文本自洽(触发+被授予技能名),被授予技能(急袭/破竹/背水…)靠**衍生技拉取**(即②);入魔将=库内独立卡(魔张飞改写已进 room 覆盖);卖血将无离散版本。唯一真缺口=~10 改写技能将(文鸯仇决改膂力/SP姜维逢亮改困奋/孙休/薛综/郭皇后/司马伷/孙寒华…)的"改写后基础技全文"未展示,用户暂不补。②仍缺文本的真·衍生子技用户按需继续截图给(库+wiki 都无的不可瞎编);③`skillTags` 已知标签集列了十几个,遇到冷门标签(使命技/碎梦技等)没显示→加词即可。跟不上节奏老将(界徐庶等)、国战将 不补。

### ⭐⭐ 线下实战修 4 项 + 衍生技扫描(2026-07-11 会话)

- **实战反馈修了 4 处(①②③④),⑤ 只出扫描清单。`room-sim 321 passed`、client UI 冒烟 16/16、真机浏览器 4 张截图确认。全部 push 到 main。⚠️ room 侧改了(worker+room.html)→ 用户必须 `cd prototype/worker && npx wrangler deploy` 才生效。**
- **① 房间不再"人走即灭"**:RoomDO 加 **DO storage 持久化**(`core.serialize()/RoomCore.hydrate()`,devices.holds Set↔数组)+ **闲置 TTL 闹钟**(`ROOM_TTL_MS=2h`,每次操作 `setAlarm(now+2h)`;`alarm()` 到点清盘=房间消失,无人连接也会被平台唤醒执行)。新增 **`disbandRoom`** 动作(任意玩家解散,清盘+撤闹钟+广播 `roomClosed`)。client:底部「房间设置」卡有🗑解散(二次确认)+ TTL 说明;onmessage 处理 `roomClosed` 回大厅。
- **② 入口页显眼自定义 ID**:`viewConnect` 改成醒目「你的名字/ID」输入 + 🎲随机 +「别和同房玩家重复」红字提示;服务端地址收进 `<details>`。留空则随机。
- **③ 座位独占 + 解锁替换**:`claimSeat` 座位被他人持有→ `SEAT_TAKEN`;新增 **`takeoverSeat`**(撤原持有者 holds、强制转移)。client 座位卡:他人持有显「替换」(确认「XX 持有,确定接管?」)、未占显「认领」、自己显「释放」;显示当前持有者 + "断线可替换不锁死"。仍保留一设备多座位。
- **④ 魔孙权两修**:(4a)**天恩·不同项拆两步** —— `teDiffInit{target}`(孙权只发起)→ `teDiffChoose{effect}`(**目标本人**在其 UI 选剑,校验 `bySeat===tePending.target`);新增全局横幅 `sqPendingForMe/viewTeBanner`「⚔孙权对你发动了天恩」弹在目标任意界面顶部。(4b)**吴六剑处处带注释** —— 天恩选项/权御历史图例/表头 title 全用 `SQ_EFFECTS.d`(白虹=伤害+1…)。`tePending` 入 initToolState + teReset/endRound/teCancel 清。
- **⑤ 衍生技**:先出清单 [docs/衍生技扫描清单.md](衍生技扫描清单.md)(77 将含衍生技/68 将含升级信号,口径见文档头)。**第一步已落地(2026-07-12)——index.html 现成衍生技搬进房间**:从 `index.html #derived-skills` 区抽 → `prototype/sgs/shared/derived-skills.json`,**按来源武将存**:`{武将名(去·空格)→[{name,tag,text}]}`(14 卡)。⚠️**火计有两版**(蜀界庞统"改判定"强版 / 群司马徽"限三次"弱版)——**必须按武将存,不能全局拍平**(否则司马徽会串成界火计,强度超标,用户 2026-07-12 勘误)。worker 加 `/derived-skills.json` 路由;room.html `loadHeroes` fetch 进 `DERIVED`,查将弹层(openSkillView+previewHero)末尾 `derivedSkillsHtml(hero)` = **按 hero.name 去·空格精确查该将自己那张卡**、排除其顶层技能名→带出(红边卡)。谋庞统见飞军/潜袭、界庞统见火计(强)/看破/八阵、**司马徽见火计(弱·限三次)**/连环/业炎、鲍三娘见征南、界孙策见英姿/英魂。孤儿键孙翊(库无)无害;起·刘宏勘误为闪·刘宏(OL名,`254781c`)→闪刘宏现对上库带出飞扬/跋扈。browser 真渲染确认司马徽火计=弱版+零 console 错;sim 仍 321。
- **衍生牌也进房间了(2026-07-12)**:同法从 `index.html #derived-cards` 抽 → `prototype/sgs/shared/derived-cards.json`(按来源武将存,`{武将→[{name,src,text}]}`;来源解析 dsrc"（晋·杜预）"→候选[全名归一,去首个"X·"前缀]匹配库名,装备如五行鹤翎扇不匹配即跳过;承·吕布库无→落基础吕布,靠保留 src 标注消歧)。worker 加 `/derived-cards.json` 路由;room.html fetch 进 `DCARDS`,查将弹层 `derivedCardsHtml(hero)` 按武将带出衍生牌(红边卡+来源标注)。杜预查将见「衍生牌·出其不意（晋·杜预）」。browser 确认。
- **⑤ 用户补的文本已落地(2026-07-12,截图提供)**:衍生技 8 将补进 `index.html #derived-skills`——蜀+花鬘(系力,6→7将)、魏+文鸯(背水觉醒/清剿,3→4将)、群+刘宏(执笏)/SP孟获(叛侵)/张芝(飞白转换技)/赵忠(隐天/蔽日)(5→9将)、**新增晋组**(羊祜卫戍)+**新增神组**(神孙权圣质/权道/持纲);子导航 `derived-skills` 加晋/神。重抽 `derived-skills.json`(22卡)。**修改 1 将=魔张飞仅房间**:入魔后"灼魂（入魔·修改一）"全文写进新文件 `prototype/sgs/shared/derived-skills-room.json`(房间专属,不进 wiki),worker 把它 merge 进 `/derived-skills.json` 响应(同名武将数组拼接)。转换技(飞白/持纲)用 tag-lock+文本"转换技。阳…阴…"表示。browser 双验(wiki 6组齐/room 神孙权带出圣质权道持纲、魔张飞带出修改灼魂)+零 console 错;sim 321。**剩余待补(下一轮)**:杜预破竹等仍缺的真·衍生子技(58 减已覆盖),用户按需继续给。跟不上节奏老将(界徐庶等)、国战将 不补。**index.html 是人工源,derived-skills.json 从它抽取(改了 index 衍生技区需重抽:解析 article/h4/skill-name/skill-text,脚本见对话)**。**用户接下来:review 升级将 + 圈定还要补哪些不在 index 的衍生技**(跟不上节奏的老将如界徐庶、国战将 不补);剩余真·衍生子技+升级将文本补录进 `generals-overrides.mjs` 是后续。

### ⭐ PWA(app 化)状态 —— 见下方历史;⭐ 最新一句话状态(截至 `ebd4eeb`)—— 下面是历史增量
- **库 687 将 / 16 工具 / 6 线下将;`room-sim 309 passed`;`tools/*.html` 16 个;全部已 push 到 main,与 origin 同步。**
- **16 工具**:lvbu/nanhua/xunyou/huangyueying/caocao/yuanji/zhongyan/simayi/dongzhao/shensunquan/diaochan/sunquan + `dianwei`(神典韦挈挟)+ `lijue`(李傕狼袭0~2)+ `xurong`(徐荣暴戾)+ `xushi`(SP徐氏龙鳞贝)。后四个 = **全公开生成器范式**(随机下沉 DO、rng 可 seed、无 VISIBILITY、worker 走通用 action 无需改)。每个工具 = room-logic(initToolState+action块)+ room.html(view/bind)+ `tools/{id}.html` 单人版 + index.html 卡。
- **本轮新增武将**(覆盖层 `OFFLINE_HEROES`,9000+ id):孙寒华9001 / 谋贾诩9002 / 裴秀9003 / SP徐氏9004(带工具xushi) / 留赞9005 / 移动版谋韩当9006。**技能勘误**(`SKILL_OVERRIDES`):曹纯缮甲 / 鲍三娘许身 / 神张角×3 / 界郭皇后矫诏(726)。
- **新交互**:选将列表每行「查看技能」= `previewHero` 叠加层,选定前预览/比较多版本技能(纯客户端,零协议改动)。神势力自选(chosenFaction)、点座位查技能也都在。
- **部署两处**:room=`cd prototype/worker && npx wrangler deploy`(room.html+room-logic+generals.json 打进 worker);wiki=`git push` 即 GitHub Pages 自动(index.html+tools/*.html+assets/)。用户已多次 deploy;**最后几个提交(留赞/谋韩当/查看技能/矫诏)可能需再 deploy 一次**。
- **PWA(app 化)已接**(2026-07-10):wiki 站现为可安装 PWA —— 手机浏览器打开 GitHub Pages 站→「添加到主屏幕」得到带图标全屏 app,wiki 查表可离线。新增 `manifest.json` + `sw.js`(根目录)+ `assets/icons/icon-{32,180,192,512}.png`(印章「杀」图标,Pillow+Songti Black 生成,脚本见对话)。index.html `<head>` 加 manifest/apple-touch/theme-color、`</body>` 前加 SW 注册。**SW 策略:HTML network-first(push 即更新,日常无需动 sw.js)+ 其余 stale-while-revalidate + Google 字体缓存**。用户决策:**只走 PWA 不上架**(避开 $99/年、审核、三国杀 IP 侵权风险)。**更新流程不变:`git push` 同时更新网站+app;room 仍 `wrangler deploy`**。验证:preview 真浏览器 SW 激活、cache 44 项含外壳+工具页+字体、零报错、`room-sim 309 passed`(未碰协议)。可选未做:①16 个 tools 页各自加 SW 注册(现只 index 注册,scope 覆盖全站,用户先落地 tools 页才不受控,价值低);②room(workers.dev,另一 origin)自身装 app 需 worker 内嵌 manifest。
- **待办**:①SP徐氏/留赞/移动版谋韩当 **原画待补**(图丢 `assets/heroes/` 引 Pages 直链;孙寒华/谋贾诩/裴秀 已有);②**裴秀工具**(地图机制复杂,暂缓);③谋贾诩/裴秀 **graduate**(官网上线重爬后从 OFFLINE_HEROES 删,重名告警会提醒);④神典韦 roll **概率权重**未实现(当前等概率无放回)。
- **关键机制/方法**:更新武将 json 决策树(A官网有对→重爬 / B官网有错→SKILL_OVERRIDES / C官网无→OFFLINE_HEROES)+ 命名(OL 有同名的加前缀如 SP徐氏/移动版谋韩当)见 `generals-overrides.mjs` 头部注释;数据源 curl 方法(OL sanguosha.com + 移动版 sanguosha.cn)见 memory `ol-hero-scrape`;git/部署见 memory `room-git-setup`。


- ✅ **SP徐氏(线下带工具将)+ 龙鳞贝工具 → 现 16 个工具**:线下/同人卡「徐氏」(江魂龙谶),OL 已有同名「徐氏」(id390,问卦/伏诛)故命名 **SP徐氏**(id9004,tool=`xushi`,重名告警据此才没报)。工具 `xushi`:投龙鳞贝=2枚阴/阳→圣贝(1阴1阳,执行两次)/阳贝(双阳,+1龙怒)/阴贝(双阴,+2龙怒),自动累计`longnu`、手动±(守心移1)、`天泣`觉醒开关(龙怒达3高亮可发动),`lastRoll`公开。DO 端 rng 可 seed。room.html 注册 + `viewXsTool/bindXs`;`tools/xushi.html` 单人版(吴绿主题);index.html 吴区 2→3;原画 `assets/heroes/xianxia-xushi.jpg`(Pages 直链,一图两用)。**room-sim 309 passed**、Preview 房间+单人版渲染确认。

- ✅ **新增两个简单工具 → 现 15 个工具**:`lijue`(李傕狼袭:掷 0~2 随机伤害,DO 端 rng 可 seed)+ `xurong`(徐荣暴戾:marks 0~3 计数、凶镬发放给座位、出牌阶段三选一结算 `XURONG_EFFECTS`、杀绝濒死+1;`lastResolve` 公开)。均全公开无保密,worker 无需改(走通用 action)。room.html 注册 + view/bind;`tools/lijue.html`+`tools/xurong.html` 单人版;index.html 群区 3→5;generals.json 李傕(418)/徐荣(417) tool 映射 + scraper TOOL_NAMES。**room-sim 298 passed**(+7李傕 +12徐荣)、Preview 房间双工具 + 单人版渲染确认。**待 deploy**(room 侧 `wrangler deploy`;wiki 侧 push 即 Pages 自动)。

- ✅ **新功能「点座位看技能」已做完(cut 1)**:room.html 座位卡加了「查看技能」按钮 + 「选武将」搜索弹层,可从 **OL 全量 681 将** 里选武将、点任意座位看该将技能(名/势力/体力勾玉/定位/技能全文/立绘)。**纯客户端只读、零 RoomCore/协议改动**,room-sim 仍 **258 passed**、UI vm+DOM 冒烟 14/14、Preview 真渲染截图确认(魔孙权/神典韦/神甘宁 6血起始3 全对)。**待用户 `wrangler deploy` 后真机测**。
- ✅ **武将库数据源打通**:`prototype/sgs/shared/generals.json` = 官网 OL **681 将**全量(id/name/genre/series/faction/factionSelectable/quality/hp/initialHp/tags/skills/characteristic/cover/avatar/tool/offline)。爬虫 `prototype/sgs/scrape-generals.mjs`(node shell 出 curl,~3.5min 可重抓)。**数据来源见 memory `ol-hero-scrape`**(列表 ld+json 花名册 + `/api/v1/hero/info` 拿 hp/势力/品质 + 详情页 HTML 拿技能;移动版 sanguosha.cn 相差太远弃用,必须 OL sanguosha.com)。12 工具已全部映射到 OL id(钟琰=7014)。
- ✅ **神将势力自选 cut 2 已做完**:RoomCore 加 `seat.chosenFaction`(公开)+ `setFaction{seatNo,faction}` 动作(校验持有者/势力∈魏蜀吴群/可清空,改武将自动重置);worker 加 `setFaction` case;room.html 对「我持有的神将」露出 魏蜀吴群 势力选择器,座位/技能弹层显示「神→蜀」。
- ✅ **神典韦工具 cut 3 已做完 —— 13 个工具**:`dianwei` 工具(全公开生成器)。`room-logic.mjs` 加 `DIANWEI_POOL`(28 张:16 特殊带杀+12 白板,数据从 generals.json 派生)+ `rollQiexie(rng,5)`(无放回、关羽/张飞互斥、rng 可 seed) + `initToolState("dianwei")` + action 块(`qiexie` 抽5 在 DO 跑、`equipToggle` 装/卸≤slots、`clearWeapons`、`newTurn` 清抽保武器、`resetGame`);worker 无需改(走通用 action);room.html 注册工具 + `viewDwTool/bindDw`(当前武器/摧决可及范围/抽5候选点选装备/白板标注/记录);generals.json 神典韦(229).tool=dianwei。**捐甲=武器栏2(slots)、摧决=展示最大范围**。
- **基线更新:room-sim 279 passed**(+7 神势力 +14 神典韦)、UI vm+DOM 冒烟全绿、Preview 真渲染确认全部三块。**cut1+头像修+cut2 已 push 到 main(1faed7c);cut3 待 commit+push+deploy**。
- ✅ **人工修正层已建**(`generals-overrides.mjs`,commit `7eb809f`):OL 过时技能/线下武将写这里,re-scrape 不丢。已修 曹纯缮甲/鲍三娘许身/神张角三技(线下版)+ 新增线下武将孙寒华(id9001,吴/3血)→ 库 682 将。顺带修了 scraper 写盘路径(→shared/)。后续过时武将同法进覆盖层。
- ✅ **线下将原画已接**(commit `abceaf7`):孙寒华/谋贾诩/裴秀 原画存 `assets/heroes/*.jpg`,GitHub Pages 托管,overrides 里 `avatar`/`cover` 指 Pages 直链(`https://initial-jie.github.io/sgs-wiki/assets/heroes/`)。⚠ 若 Pages 实际 base 不是这个域(自定义域名等),URL 要改。以后线下将原画同法:图片放 `assets/heroes/` → 引 Pages 直链。
- 🔜 **TODO(裴秀工具)**:裴秀(9002... 实为9003,魏/4/限定,地图机制)已入 room 库供查技能,但**地图机制复杂需完整了解后再开工具**,暂缓。
- 🔜 **TODO(新将 graduate)**:谋贾诩(9002)/裴秀(9003)是 OL 新将官网未收录时的临时录入,**官网上线后重爬要从 OFFLINE_HEROES 删掉**(重名告警会提醒)。更新武将 json 的完整决策树见 `generals-overrides.mjs` 头部注释。
- 🔜 **下一步**:①可选 wiki 单人版复用 generals.json + RoomCore「本地模式」(refactor 调研结论=逻辑只写一份,详见 memory `room-project`);②神典韦 roll 池后续可扩(用户说不止标将,已给 28 张;概率权重 标风>界>璀璨>族>谋 暂未实现,当前等概率无放回);③继续真机测其余工具问题清单。
- ⚠️ **worker 改了**(新增 `/generals.json` 路由 + `import generals.json`):**必须重 `cd prototype/worker && npx wrangler deploy`** 新前端才生效(否则 `/generals.json` 404、武将库加载失败,room.html 会 console.warn 但降级——12 工具仍可用)。留意 deploy 时 bundle 体积(+749KB JSON,gzip 后约 200KB,免费计划 3MB 限额内)。

**神典韦【挈挟】roll 池规格(用户 2026-07-09 提供,给 cut 3 用)**:共 **28 张武将牌**可抽,出框概率 标风包>界限突破包>璀璨包>族包>谋包。抽出的牌=武器,无花色点数,攻击距离=牌面武将体力上限。**17 个「带杀」技能**(关羽牌与张飞牌互斥):关羽武圣/张飞咆哮/赵云龙胆/马超铁骑/许褚裸衣/吕布无双/吕蒙克己/大乔流离/诸葛亮空城/界黄忠烈弓/夏侯渊神速/谋关羽威临/韩遂骁袭+逆乱/族荀粲熨身/雅丹倾轧/界姜维挑衅。**12 张「白板武器」**(仅名字不触发技能):刘备/孙权/曹操/甘宁/黄盖/张辽/夏侯惇/司马懿/陆逊/周瑜/黄月英/貂蝉。(16 特殊将含互斥 + 12 白板 = 28)

## 附:2026-07-08 状态(12 工具接房间收尾)

- ✅ **12/12 武将工具全部接房间**:吕布/南华/A档6(荀攸/黄月英/曹操/袁姬/钟琰/司马懿)/董昭/神孙权/貂蝉/魔孙权。room-sim **258 passed**、deck **26 passed**、前端 view/bind node+vm 冒烟全绿。
- ✅ **已合并并推送到 `main`**(用户已 push,merge commit `c6f02c8`);**worker 已由用户 `wrangler deploy` 重新部署**——线上 `https://sgs-room.dujie1995.workers.dev` 现含全部 12 工具。
- ✅ **前端首页已上线房间入口**:`index.html` 线下工具区上方的「线下多人房间」大 section(v1.2),直达 worker。GitHub Pages 会随 push 自动更新。
- ✅ git remote 已切 SSH(`git@github.com:initial-jie/sgs-wiki.git`);用户需把 `~/.ssh/id_ed25519.pub` 加到 GitHub `initial-jie` 账号后即可 `git push` 免密。
- 🔜 **下一步 = 真机多人测反馈**:用户 2026-07-09 拉朋友多手机实测。重点验:魔孙权权御暗选(各自手机秘密选、翻开前含孙权都偷看不到)、貂蝉幻惑位置报数向导、董昭先略暗置、各工具"操作权归本座位/他人只读"、聚焦↔大厅。**明天带着真机问题清单来,逐个调**。
- 可选后续(非阻塞):DO storage 持久化 + WebSocket hibernation 正式化;军争 `EXACT_CARDS` 已开 STRICT(#1 完成)。

## 一、项目背景

- **sgs-wiki**:三国杀线下速查 Wiki + 12 个武将线下化工具,纯静态 HTML,GitHub Pages 托管。仓库 `github.com/initial-jie/sgs-wiki`,本地 `/Users/bytedance/sgs-wiki`。已上线 v1.1。
- **在做的新功能**:**线下多人房间**——当牌桌上出现需要我们线下工具的武将时,玩家在各自手机上协作(登记暗牌、看台账、操作技能),零常驻后端、保密不弱于现状。
- **环境约束**:Claude 无外网。真实 WebSocket/部署要**用户本地**跑(`wrangler dev` / `deploy`);协议逻辑我用 node 模拟双端验证。

## 二、产品形态(已定)

- **房间 = 座位环 + 每座位一个武将 + 每武将挂对应工具**。
- 任意玩家开房,其他人加入、**选座、编辑自己座位的武将**;没有"主机玩家"特殊角色。
- **操作权归座位本人**,**查看权归其他人**(点头像看),受**保密规则**约束。
- **fallback**:座位与设备解耦,一个设备可认领多个座位 → 替没电的人代持;"传手机"是"单设备认领多座位"的自然退化。

## 三、六条地基原则

1. **DO 是唯一权威**(single source of truth),手机都是客户端;开房者不特殊。
2. **房间座位是唯一真相**,工具内花名册绑定座位号。
3. **保密在 DO 端按请求者身份过滤后才下发**,绝不"发全量到前端再隐藏"。
4. **座位 ≠ 设备**(解耦),支撑 fallback 代持。
5. **工具业务逻辑不动**,外面套"连房间壳"。
6. **DO 只管数据 + 可见性过滤 + 广播**;例外:需读取"对操作者保密数据"的结算(夺炁随机等)下沉 DO。

## 四、技术栈

- **Cloudflare Workers + Durable Objects**:一个房间 = 一个 DO 实例(按 4 位房间码 `idFromName` 路由),单点权威、内存态、持所有 WebSocket 并广播。DO 空闲无连接会被平台自动回收 ≈ 房间销毁(对刷新友好)。
- **前端**:静态 HTML(GitHub Pages,`https`),连 `wss://...workers.dev`。注意 https 页必须用 `wss`(本地 dev 才用 `ws://localhost`)。
- 决策已拍板:状态权威=**方案 a**(DO 存纯数据+过滤,reducer 在前端);房间码=**4 位**;接入顺序=**吕布 ✅ → 南华 ✅ → A档6工具 ✅ → 董昭 ✅ + 神孙权 ✅ + 貂蝉 ✅ → 魔孙权 ✅(收官)。全部 12 工具已接房间。**
- ⚠️ **分类修正**:早期把"董昭/神孙权/貂蝉"笼统归为"B档花名册3工具",实测**神孙权无花名册也无保密**——它是"驭衡帝力追踪器",纯公开生成器(同钟琰/司马懿,随机在客户端、解析结果进 DO)。真正需绑座位环的花名册工具只剩 **貂蝉 + 魔孙权**(见第八节)。
- ⚠️ **命名澄清**:**魔孙权 = `tools/sunquan.html`**("魔孙权面杀追踪器",Set+暗选+强座位,唯一硬骨头,排最后);`tools/shensunquan.html` 是"神孙权",属 B档普通直通。
- **真机已上线**:worker 内联 room.html,根路径 `/` 直出客户端页,服务端地址自动同源 wss(零配置)。用户 Cloudflare 账号已注册,子域名 `dujie1995.workers.dev`,地址 `https://sgs-room.dujie1995.workers.dev`。改代码后需用户重跑 `npx wrangler deploy`。

## 五、当前代码 `prototype/`

```
prototype/
├─ shared/room-logic.mjs   核心权威逻辑(RoomCore + 可见性 + 12 工具状态机),sim 与 worker 共用
├─ shared/deck.mjs         牌堆数据 + 登记牌合法性校验(花色级软规则;EXACT_CARDS 待补)
├─ room-sim.mjs            可执行规格:12 工具全流程 258 条 node 断言
├─ deck-test.mjs           牌堆校验 19 条断言
├─ worker/src/index.js     Cloudflare Worker + RoomDO(WebSocket/广播/路由),通用不含业务
├─ worker/wrangler.toml    DO 绑定(SQLite-backed,免费计划可用)
├─ client/room.html        ★ 正式房间前端(多工具聚焦框架 + 12 工具,宣纸风,内联 deck 校验)
├─ client/index.html       早期裸调试页(协议已升级,仅留参考)
└─ README.md               本地怎么跑(含 Windows、2.5 节 room.html 剧本)
```
基线:`node prototype/sgs/room-sim.mjs` → **258 passed**(吕布40 + 南华24 + 荀攸15 + 黄月英15 + 曹操8 + 袁姬16 + 钟琰10 + 司马懿19 + 董昭26 + 神孙权22 + 貂蝉31 + 孙权32);**12/12 工具全部接入完成**;`node prototype/sgs/deck-test.mjs` → **26 passed**(含 STRICT 精确校验);
client 前端可用 node+vm DOM 桩冒烟测 view/bind(见提交历史,10 分支无抛错);
room.html 内联 JS 可用 `new Function` 语法自检。
端到端可跑真机逻辑:`cd prototype/worker && npx wrangler dev --local`,再用 node WebSocket 客户端驱动(南华 e2e 脚本见提交历史 73ca74d 的验证过程,10/10)。

**A档6工具接入范式(已固化,给 B/C 档复用)**:
- **直通(无保密)** = 荀攸/黄月英/曹操/钟琰/司马懿:room-logic 只加 `initToolState` 分支 + 一个 `if(target.general==="x"){…}` 派发块(操作权判定 `bySeat===本座位 && iHold`),**不写 VISIBILITY**;client 加 `GENERALS/hasTool/TOOLS/武将下拉` 四处注册 + `viewXxx/bindXxx`;sim 补断言。
- **生成器(曹操/钟琰/司马懿骤袭)**:随机在**客户端**跑(公开结果无"对操作者保密"需求),只把**解析好的结果对象**进 DO(仿南华 writeBook,DO 不校验牌表);技能池/候选是客户端本机配置。
- **半私密(袁姬)**:复用 `ownerSeatOnly` —— 镜花/水月**牌名仅本人可见、张数公开**;log 只记张数不记牌名。决策流(prompt)留客户端瞬态。
- **⚠️ 坑**:`toolAction.type` 是 action 类型,业务字段**别再用 `type`**(司马懿诡伏记录踩过:改用 `recType`)。

## 六、协议要点

**可见性原语**(每个 general 声明字段级 spec,DO 通用过滤):
- `public`(默认) / `secretHolding`(明细仅本人+代持可见、数量全场公开、系统内部全可读) / `ownerSeatOnly`(仅本座位可见明细,他人见数量) / `ownerOnly` ✅(**南华用**:每册自带 `owners`+`revealed` 数组,发动后全场公开,旁人只见占位) / `secretPick` ✅(**孙权权御暗选用**:键值对象 `{[座位]:{holder,effect,revealed}}`,翻开前仅本人可见内容、他人只见 `{holder,hidden}` 占位——连孙权也偷看不到;reveal 时 DO 原子翻开+算相同数+写 used,不弱于现状)。

**消息**(WebSocket):
- 上行:`hello{deviceId}` / `claimSeat` / `releaseSeat` / `setGeneral{seatNo,generalId}` / `action{targetSeat,bySeat,toolAction}`。房间由 4 位码惰性创建,首连即开房。
- 下行:`roomState{seats:[按本设备过滤],youHold}`(每设备内容不同) / `actionResult{card}`(私密结果只回操作者) / `error{code}`。

**南华 `toolAction.type` 全集**(在 `room-logic.mjs`):
`writeBook{book:{timing,effect},replaceIndex?}`(南华写,满栏须指定替换的自留册下标) · `setCap{cap}`(2↔3,濒死升3册) · `giveBook{index,toSeat}`(授术,仅未动用 uses=2 可授,他人限持一册) · `useBook{index}`(发动:`revealed=true` 全场公开 + uses−1,用尽移除;操作权=持有座位本人) · `resetGame`。**随机抽牌在客户端跑**(南华写给自己/他人,无"对操作者保密"需求),只有成册 `writeBook` 进 DO。

**吕布 `toolAction.type` 全集**(在 `room-logic.mjs`):
`registerQi`(任意座位登记自己初始炁,含吕布) · `finishReg` · `duoqi{fromSeat}`(吕布主动夺,DO 随机,本回合同座位只一次) · `newTurn`(重置夺炁锁) · `enterMo{kuangTarget}` · `defeatKuang`(吕布击败狂角色,转移其全部剩余炁) · `repickKuang{kuangTarget}`(狂角色死后重新指定,入魔保持) · `kuangDiedByOther`(狂角色被非吕布杀,不转移) · `lvbuKilled{killerSeat}`(交出**初始**炁,不含夺来的) · `toggleDmg` · `endRound` · `resetGame`(重置工具保留武将,前端已不用、靠"新开房间"代替)。

## 七、反复打磨定下的关键设计(容易踩坑,务必保留)

1. **夺炁 = 吕布主动触发**(不是被夺者操作,避免人多操作乱);**被夺者零操作但知情**——被划走的牌在其自己 `qiRegister.mine` 里标 `taken`,他一看界面就知道交哪张。随机在 DO 端。
2. **吕布的炁分两类**:初始炁(`qiRegister[吕布座位]`)与夺来的炁(`gained`)。**被击杀只交初始炁,夺来的不交**。
3. **狂角色死亡→立即重新指定**(`repickKuang`),入魔状态保持,**不是重新入魔**。
4. **重开一局 = 全体、独立**:每个玩家都有「新开房间」→ 换新 4 位码;下一局与上局无关(有没有吕布都行)。不做"保留座位的重置"。房间销毁靠 DO 自动回收。
5. **改武将随时可改**:座位武将下拉含"其他武将,手动输入"(无工具的武将也能桌上显示名);改已有数据的座位会二次确认。
6. **保密必须 DO 端过滤**,不能前端隐藏(抓包即作弊)。

## 八、12 工具接房间可行性(体检结论)

- 11/12 状态纯 JSON 可序列化,无函数/DOM 混入。
- 保密逻辑只集中在 **吕布(暗牌)、孙权(暗选)、南华(未发动天书)** 三个;其余 9 个是"公开台账"直通。
- 自带花名册需绑定房间座位:貂蝉 ✅/董昭 ✅/孙权(魔孙权)✅/吕布 ✅。(神孙权**不在**此列——无花名册)
- **魔孙权是唯一硬骨头**(Set 非纯 JSON + 私密暗选 + 强座位模型),排最后。

## 九、待办(见任务列表)

| # | 事项 | 状态 / 触发 |
|---|---|---|
| #1 | 军争**完整牌表**填 `EXACT_CARDS`、开 `STRICT` → 精确校验 | ✅ 用户提供 161 张军争清单。deck.mjs 建 `CARD_INDEX`(花色→点数→牌名)+ 反推 `EXACT_CARDS` + `STRICT=true`;`deck-test` 26 passed。**吕布登记已改点选**:选完花色+点数直接点牌名(`cardsAt`),留「其他…」逃生口给扩展/EX 牌。room.html 内联一份 CARD_INDEX,已校验与 deck.mjs 52 格全一致 |
| #4 | **真机部署** | ✅ 已上线 `https://sgs-room.dujie1995.workers.dev`,吕布真机联调通过(广播/暗牌保密/夺炁私密)。改代码后需用户重跑 `wrangler deploy` |
| #5 | **多工具聚焦框架** | ✅ 大厅列"登场工具"→ 点座位进入整屏工具 → 返回大厅 |
| — | **南华老仙** | ✅ 逻辑+UI 全绿,e2e 10/10。**待用户真机测**(改了代码,需先 deploy) |
| — | **B档·董昭** | ✅ 谋董昭接房间(半私密):先略牌名暗置(`ownerSeatOnly`)、顺机座位限次绑房间座位环、造王/移势公开。**待用户真机测**(需先 deploy)|
| — | **B档·神孙权** | ✅ 神孙权接房间(**纯公开生成器,非花名册**):驭衡随机在客户端跑→解析技能进 DO、帝力觉醒结算(失技换圣质/权道/持纲+临时固化)在 DO、持纲阴阳翻面、觉醒可回滚(DO 存 `preAwaken` 快照)。无 VISIBILITY。room-sim 195 passed、view/bind 冒烟通过。**待用户真机测**(需先 deploy)|
| — | **B档·貂蝉** | ✅ 魔貂蝉接房间(**全公开台账 + 花名册绑座位**,无保密):花名册=房间座位(名字派生 general,`dead[]` 叠加追踪阵亡);幻惑多步向导随机**下沉 DO**(报数公开、rng 可测);倾世入魔→分发表单(客户端瞬态)→一次性 `qsDistribute` 进 DO→台账 used/got/left/hand 结算。无 VISIBILITY。room-sim 226 passed、view/bind 冒烟 9 分支通过。**待用户真机测**(需先 deploy)|
| — | **魔孙权** | ✅ 收官硬骨头接房间(**唯一真暗选**):新 `secretPick` 原语——权御暗选翻开前仅本人可见、孙权也偷看不到;`pick` 是**首个非工具主写自己那份**(任意存活座位含孙权,像 registerQi);`reveal` 在 DO 原子结算(翻开+算相同数+摸 min(相同+1,3)+写 used);天恩不同项/相同项、乾纲入魔失天恩、阵亡追踪、每轮反噬。Set→数组,花名册绑座位。room-sim 258 passed、view/bind 冒烟 13 分支通过。**待用户真机测**(需先 deploy)|
| — | **A档6工具** | ✅ 荀攸/黄月英/曹操/袁姬/钟琰/司马懿 全部接房间,client JS 语法通过。真机测已修:①荀攸4×3表格对齐(`.pick`的`flex:0 0 auto`盖过`.grow`→改内联`flex:1 1 0`);②袁姬记录牌改「花色+点数→点选牌名」(复用 cardsAt,同吕布);③切武将工具没变(worker 静默吞 setGeneral 错误→已回传 error;RoomCore 座位号统一 `Number()` 防 holds 不匹配)|

**已知原型限制**(正式化时处理):DO 纯内存态(未加 storage 持久化 + WebSocket hibernation);座位数固定 8。生成器类工具(曹操/钟琰/司马懿)的技能池/自定义配置是**客户端本机**态,刷新即回默认(游戏无关,可接受)。

## 十、下一步

1. **真机测 A档6工具 + 南华**(眼下):用户 `npx wrangler deploy` 后多手机测。重点验:①荀攸/黄月英/曹操/钟琰纯公开台账多设备同步;②袁姬镜花/水月旁人只见张数、牌名仅本人可见、节言状态公开;③司马懿诡伏满3入魔→骤袭三选一→持有技公开;④各工具"操作权归本座位、他人只读"、聚焦/返回大厅顺畅。
2. **牌表**(并行不阻塞):用户拿到完整牌表 → 填 `EXACT_CARDS` 开精确校验(#1)。
3. **12 工具全部接房间完成** ✅(吕布/南华/A档6/董昭/神孙权/貂蝉/魔孙权)。**下一步 = 前端 wiki 页的"房间"大 section**:在 sgs-wiki 主站(线下工具列表)上方加一个醒目区块,引导玩家进入 `https://sgs-room.dujie1995.workers.dev` 开/进房间。用户已授权:改好前端 repo 直接 push + merge main。之后可选:真机全量回归、DO storage 持久化/hibernation 正式化。

**董昭接入范式(半私密,已固化)**:先略记录的锦囊牌名 = **暗置**(`rec: ownerSeatOnly`,他人只见 `{count:0|1}`=有无记录、拿不到牌名;log 只记"记录了一张"不记牌名 —— 仿袁姬"不弱于现状")。顺机的自带座位限次(原 `seatN`+`seats{}`)**改绑房间座位号**(`shunji:[座位号]`,`sjToggle{seatNo}` 校验 `this.seats[sn]` 存在)—— 这就是"花名册绑座位"的最小范式,神孙权/貂蝉复用。顺机牌名账本/造王/移势全公开。`toolAction.type` 全集:`xlRecord{name}`/`xlTrigger`/`xlNewTurn`/`zwSet{on}`/`sjToggle{seatNo}`/`sjEndRound`/`nameAdd{name}`/`nameRm{index}`/`yishiSet{suit}`/`yishiClear`/`resetGame`。
