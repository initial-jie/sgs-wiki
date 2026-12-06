// 房间核心逻辑(运行时无关)—— 被两处共用:
//   1) prototype/sgs/room-sim.mjs   "可执行规格" node 断言
//   2) prototype/sgs/worker.mjs     真实 Cloudflare Workers Durable Object
// 座位/设备/改名/持久化骨架 = common/room-base.mjs;字段级保密原语 = common/visibility.mjs
// 方案 a:只存纯数据 + 可见性过滤;例外 = 炁转移的随机/结算在 DO 端执行(保密数据不出 DO)。
//
// 炁转移由【吕布本人】主动触发,系统随机/结算;失去方"零操作也知情"——
// 被划走的那张会在失去方自己的 qiRegister.mine 里标 taken,他一看自己界面就知道交哪张实体牌。
//   - 夺炁 duoqi         : 吕布选目标座位 → 随机划走其一张 → 进吕布 gained;本回合对同一座位只能夺一次
//   - newTurn           : 吕布开新回合,重置"本回合已夺"锁
//   - 狂角色被击败 defeatKuang : 吕布触发 → 狂角色全部剩余炁进吕布 gained;之后 repickKuang 重新指定
//   - 狂角色阵亡 kuangDiedByOther : 非吕布击杀,不转移;入魔保持,吕布重新指定下一个狂角色
//   - 吕布被击杀 lvbuKilled   : 吕布触发 → 只交出自己【初始】手牌的炁(不含夺来的 gained)
// 可见性:夺到的那张 —— 吕布(gained)可见、失去方(自己 mine 的 taken)可见、其他人仅见数量。

import { RoomBase, clone } from "../../common/room-base.mjs";
import { DEAL_MODES, DEAL_HAND, DEAL_LORD_EXTRA, DEAL_TEMPBAN_MIN, DEAL_TEMPBAN_MAX, DEAL_TEMPBAN_SMALL, dropIdsFromPools } from "./deal.mjs"; // 线上发将:模式表/手牌数(组池纯函数也在那)
import { applyVisibility } from "../../common/visibility.mjs";
import { IDENT_MODES, identDefaults, identCheck, identCamp, MINGZHONG_SKILLS, mingzhongSkill, BIZHONG_HERO } from "./identity.mjs"; // 身份自动发放:模式表/默认配比/校验

const GLYPH = { S: "♠", H: "♥", C: "♣", D: "♦" };
export function cardLabel(c) { return GLYPH[c.s] + c.r + (c.n ? " " + c.n : ""); }

// 荀攸百出:格子 key = "花色-类型",如 "S-basic";用于日志人读标签
const TYPE_LABEL = { basic: "基本牌", trick: "锦囊牌", equip: "装备牌" };
export function xyKeyLabel(key) {
  const [s, t] = String(key).split("-");
  return (GLYPH[s] || "?") + (TYPE_LABEL[t] || "?");
}

// 谋黄月英并才:可添加的三个锦囊牌名(理贤牌池 = 无中生有 + 已添加的这些)
export const HYY_BC_NAMES = ["顺手牵羊", "过河拆桥", "铁索连环"];

// 魔孙权权御六效果(下标固定;DO 用于校验与日志,client 同一份用于展示)
export const SQ_EFFECTS = [
  { n: "白虹", d: "伤害+1" }, { n: "青冥", d: "额外指定一个目标" }, { n: "辟邪", d: "无视防具" },
  { n: "紫电", d: "不可响应" }, { n: "百里", d: "额外结算一次" }, { n: "流星", d: "无次数限制" },
];

// ---------- 神典韦【挈挟】roll 池(28 张武将牌:范围=牌面体力上限,带杀技能或白板;关羽/张飞互斥)----------
// 数据从 generals.json 派生(见 scripts 生成)。挈挟随机在 DO 跑(公开、可 seed 复现,不弱于洗一副28牌)。
export const DIANWEI_POOL = [
  {"name":"关羽","range":4,"ex":"gy_zf","skills":[{"name":"武圣","effect":"你可以将一张红色牌当【杀】使用或打出。"}]},
  {"name":"张飞","range":4,"ex":"gy_zf","skills":[{"name":"咆哮","effect":"锁定技，你使用【杀】无次数限制。"}]},
  {"name":"赵云","range":4,"skills":[{"name":"龙胆","effect":"你可以将一张【杀】当【闪】、【闪】当【杀】使用或打出。"}]},
  {"name":"马超","range":4,"skills":[{"name":"铁骑","effect":"当你使用【杀】指定目标后，你可以判定，若为红色，其不能使用【闪】响应此【杀】。"}]},
  {"name":"许褚","range":4,"skills":[{"name":"裸衣","effect":"摸牌阶段，你可以少摸一张牌，然后你本回合使用【杀】或【决斗】造成的伤害+1。"}]},
  {"name":"吕布","range":4,"skills":[{"name":"无双","effect":"锁定技，你使用的【杀】需两张【闪】才能抵消；与你【决斗】的角色每次需打出两张【杀】。"}]},
  {"name":"吕蒙","range":4,"skills":[{"name":"克己","effect":"若你未于本回合出牌阶段使用或打出过【杀】，你可以跳过弃牌阶段。"}]},
  {"name":"大乔","range":3,"skills":[{"name":"流离","effect":"当你成为【杀】的目标时，你可以弃置一张牌并将此【杀】转移给你攻击范围内的一名其他角色。"}]},
  {"name":"诸葛亮","range":3,"skills":[{"name":"空城","effect":"锁定技，若你没有手牌，你不能成为【杀】或【决斗】的目标。"}]},
  {"name":"界黄忠","range":4,"skills":[{"name":"烈弓","effect":"你【杀】的攻击范围为此【杀】点数。当你使用【杀】指定目标后，你可以执行以下效果：1.若其手牌数不大于你，其不能抵消此【杀】；2.若其体力值不小于你，此【杀】伤害值+1。"}]},
  {"name":"夏侯渊","range":4,"skills":[{"name":"神速","effect":"你可以选择至多三项：1.跳过判定阶段和摸牌阶段；2.跳过出牌阶段并弃置一张装备牌；3.跳过弃牌阶段并翻面。你每选择一项，你视为使用一张无距离限制的【杀】。"}]},
  {"name":"谋关羽","range":4,"skills":[{"name":"威临","effect":"每回合限一次，你可以将一张牌当【酒】或任意【杀】使用，此牌目标角色与此牌颜色相同的手牌视为【杀】直到回合结束。"}]},
  {"name":"韩遂","range":4,"skills":[{"name":"骁袭","effect":"每轮首个回合开始时，你可以视为使用一张无距离限制的【杀】。"},{"name":"逆乱","effect":"体力值大于你的角色的结束阶段，若其此回合使用过【杀】，你可以将一张黑色牌当【杀】对其使用。"}]},
  {"name":"族荀粲","range":3,"skills":[{"name":"熨身","effect":"出牌阶段限一次，你可以令一名其他角色回复1点体力并视为你对其或其对你使用一张冰【杀】。"}]},
  {"name":"雅丹","range":4,"skills":[{"name":"倾轧","effect":"当你使用【杀】指定唯一目标后，你可以弃置你与其之间的角色各一张手牌，然后可以于本回合下个阶段结束时使用其中一张牌。"}]},
  {"name":"界姜维","range":4,"skills":[{"name":"挑衅","effect":"出牌阶段限一次，你可以选择一名攻击范围内包含你的角色，然后除非其对你使用一张【杀】且此【杀】对你造成伤害，否则你弃置其一张牌，然后本阶段本技能限两次。"}]},
  {"name":"神赵云","range":2,"w":0.5,"skills":[{"name":"龙魂","effect":"你可以将至多两张花色相同的牌按以下规则使用或打出：红桃当【桃】；方片当火【杀】；梅花当【闪】；黑桃当【无懈可击】。若你以此法转化使用了两张：红色牌，此牌回复值或伤害值+1；黑色牌，你弃置当前回合角色一张牌。"}]},
  {"name":"界陈宫","range":3,"skills":[{"name":"明策","effect":"出牌阶段限一次，你可以交给一名其他角色一张【杀】或装备牌，然后其选择一项：1.视为对你选择的另一名角色使用一张【杀】，若造成伤害，执行另一项；2.你与其各摸一张牌。"}]},
  {"name":"界太史慈","range":4,"skills":[{"name":"天义","effect":"出牌阶段限一次，你可以拼点：若你赢，你本回合使用【杀】的次数+1、无距离限制且可以多指定一个目标；若你没赢，你本回合不能使用【杀】。"}]},
  {"name":"界夏侯氏","range":3,"skills":[{"name":"燕语","effect":"出牌阶段，你可以重铸【杀】。出牌阶段结束时，若你本阶段失去过至少两张【杀】，你可以令一名男性角色摸两张牌。"}]},
  {"name":"界刘禅","range":3,"skills":[{"name":"享乐","effect":"锁定技，当你成为一名角色使用【杀】的目标后，除非其弃置一张基本牌，否则令此【杀】对你无效。"}]},
  {"name":"刘备","range":4,"blank":true},
  {"name":"孙权","range":4,"blank":true},
  {"name":"曹操","range":4,"blank":true},
  {"name":"甘宁","range":4,"blank":true},
  {"name":"黄盖","range":4,"blank":true},
  {"name":"张辽","range":4,"blank":true},
  {"name":"夏侯惇","range":4,"blank":true},
  {"name":"司马懿","range":3,"blank":true},
  {"name":"陆逊","range":3,"blank":true},
  {"name":"周瑜","range":3,"blank":true},
  {"name":"黄月英","range":3,"blank":true},
  {"name":"貂蝉","range":3,"blank":true},
];
// 从池中抽 n 张(默认5):加权无放回(条目 w 默认 1,神赵云 0.5=出现概率减半);同一互斥组(ex)至多出一张。
// rng 注入以便 sim 复现(rng 恒 0 → 每次取剩余候选的第一个)。
export function rollQiexie(rng = Math.random, n = 5) {
  const cand = DIANWEI_POOL.map((_, i) => i);
  const out = [], usedEx = new Set();
  const wOf = (i) => DIANWEI_POOL[i].w ?? 1;
  while (out.length < n && cand.length) {
    let r = rng() * cand.reduce((t, i) => t + wOf(i), 0), k = 0;
    for (; k < cand.length - 1; k++) { r -= wOf(cand[k]); if (r < 0) break; }
    const idx = cand.splice(k, 1)[0];
    const p = DIANWEI_POOL[idx];
    if (p.ex && usedEx.has(p.ex)) continue; // 互斥组已出过 → 跳过
    if (p.ex) usedEx.add(p.ex);
    out.push(p);
  }
  return out;
}

// 徐荣【凶镬】暴戾三选一效果(收到暴戾的角色其出牌阶段开始随机执行一项;全公开)
export const XURONG_EFFECTS = [
  { n: "灼伤", d: "受到1点火焰伤害，且本回合不能使用【杀】指定徐荣为目标。" },
  { n: "损元", d: "失去1点体力，且本回合手牌上限-1。" },
  { n: "劫掠", d: "徐荣随机获得其一张手牌和一张装备区里的牌。" },
];

// ---------- 裴秀【十六州地图】(全公开生成器)----------
// ⚠ 数据源 = prototype/sgs/shared/peixiu-maps.json(canonical);此处内联供 sim+worker 用(无法跨包 import)。
//   同一份数据另内联于 tools/peixiu.html(单人版)与 client/room.html(画棋盘)。三处若改务必同步 peixiu-maps.json。
// 坐标 [x,y],[0,0]=左下角,x→右 / y→上。图标:draw:N 摸牌 · heal:N 回体力 · move:<dir>:N 到达即自动移N格停留(dir=down/left)。
export const PEIXIU_MAPS = {
  "并州":{pinyin:"Bing",grid:{w:5,h:5},start:[3,0],walls:[[0,4],[1,4],[2,4],[4,4],[0,3],[1,3],[0,2],[4,2],[0,1],[0,0],[1,0],[2,0],[4,0]],cities:[{no:1,name:"雁门",pos:[3,4],icon:"move:down:2",skill:"你从牌堆中获得一张武器牌和一张进攻坐骑牌。"},{no:2,name:"九原",pos:[2,2],icon:"draw:1",skill:"你使用【杀】可以额外指定任意名目标。"},{no:3,name:"祁县",pos:[1,1],icon:"draw:1",skill:"你可以重铸一张装备牌，视为使用一张【杀】或【过河拆桥】（每回合限一次）。"},{no:4,name:"武乡",pos:[4,1],icon:"draw:1",skill:"你从牌堆中获得一张【火攻】。"}],stateSkill:"你可以视为使用一张【决斗】。"},
  "冀州":{pinyin:"Ji",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[0,3],[4,3],[4,2],[0,1],[0,0],[1,0],[3,0],[4,0]],cities:[{no:1,name:"常山",pos:[0,2],icon:"draw:1",skill:"你从牌堆中获得两张【闪】。"},{no:2,name:"渤海",pos:[3,3],icon:"draw:2",skill:"你可以弃置一张武器牌，然后摸两张牌。"},{no:3,name:"平原",pos:[3,1],icon:"heal:1",skill:"你失去最后的手牌后，你摸一张牌（每回合限一次）。"},{no:4,name:"巨鹿",pos:[1,1],icon:"move:up:1",skill:"你失去黑桃2~9的牌后，你摸一张牌（每回合限一次）。"}],stateSkill:"你从牌堆获得一张【万箭齐发】。"},
  "荆州":{pinyin:"Jing",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0]],cities:[{no:1,name:"江夏",pos:[4,1],icon:"draw:1",skill:"你可以令一名其他角色摸两张牌，然后交给你一张牌。"},{no:2,name:"襄阳",pos:[1,1],icon:"move:up:1",skill:"你可以移动场上一张牌。"},{no:3,name:"上庸",pos:[0,2],icon:"draw:2",skill:"你可以与一名其他角色各摸一张牌。"},{no:4,name:"南阳",pos:[3,3],icon:"heal:1",skill:"你可以重铸一张锦囊牌，与一名角色各回复1点体力。"}],stateSkill:"你可以交给一名角色任意张手牌。"},
  "凉州":{pinyin:"Liang",grid:{w:5,h:5},start:[4,0],walls:[[3,4],[4,4],[2,3],[3,3],[4,3],[0,2],[4,2],[0,1],[2,1],[0,0],[2,0],[3,0]],cities:[{no:1,name:"武威",pos:[3,2],icon:"draw:2",skill:"你使用伤害牌可以额外指定一个目标（每回合限一次）。"},{no:2,name:"玉门",pos:[1,2],icon:"move:up:2",skill:"已连环的角色不能响应你的牌。"},{no:3,name:"居延",pos:[2,4],icon:"move:left:1",skill:"你从牌堆中获得三张攻击范围各不相同的武器牌。"},{no:4,name:"敦煌",pos:[0,3],icon:"draw:3",skill:"你的【杀】被抵消后，你摸一张牌。"}],stateSkill:"你可以将一张黑色牌当【杀】使用。"},
  "梁州":{pinyin:"Liang",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[1,4],[4,4],[0,3],[4,3],[0,2],[4,2],[0,1],[1,1],[0,0],[1,0],[2,0],[4,0]],cities:[{no:1,name:"绵竹",pos:[1,2],icon:"heal:1",skill:"结束阶段，你观看牌堆顶三张牌，然后可以获得其中类型不同的牌各一张。"},{no:2,name:"巴西",pos:[2,3],icon:"draw:1",skill:"你可以指定一名其他角色，其当前手牌无次数限制。"},{no:3,name:"汉中",pos:[3,4],icon:"move:down:3",skill:"你可以与一名其他角色交换手牌。"},{no:4,name:"涪陵",pos:[4,1],icon:"draw:2",skill:"你的装备牌不能被其他角色弃置。"}],stateSkill:"你成为【杀】的目标后，使用者弃置一张牌。"},
  "宁州":{pinyin:"Ning",grid:{w:5,h:5},start:[0,3],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[1,3],[2,3],[3,3],[4,3],[3,2],[4,2],[0,0],[4,0]],cities:[{no:1,name:"哀牢",pos:[0,1],icon:"draw:3",skill:"你可以令一名角色选择：其弃置两张牌，或其失去1点体力。"},{no:2,name:"句町",pos:[3,1],icon:"move:left:2",skill:"你可以失去1点体力，然后摸三张牌。"},{no:3,name:"滇池",pos:[2,2],icon:"heal:1",skill:"一名角色受到火焰伤害后，你可以令其失去1点体力（每回合限一次）。"},{no:4,name:"南涪",pos:[1,0],icon:"heal:1",skill:"你可以失去1点体力，视为使用一张【杀】。"}],stateSkill:"你使用的【杀】不能被抵消，且造成的伤害均视为体力流失。"},
  "秦州":{pinyin:"Qin",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[2,4],[3,4],[4,4],[0,3],[3,3],[4,3],[0,2],[0,1],[1,1],[0,0],[3,0],[4,0]],cities:[{no:1,name:"陇西",pos:[1,2],icon:"move:right:1",skill:"你从牌堆中获得一张防御坐骑牌。"},{no:2,name:"天水",pos:[3,2],icon:"draw:1",skill:"你可以弃置一名角色一张手牌，若不为【杀】，你摸两张牌。"},{no:3,name:"武都",pos:[4,1],icon:"heal:1",skill:"你使用牌无次数限制。"},{no:4,name:"阴平",pos:[1,0],icon:"draw:2",skill:"其他角色计算与你的距离+1。"}],stateSkill:"你可选择一名其他角色，其使用的下一张牌对你无效。"},
  "青州":{pinyin:"Qing",grid:{w:5,h:5},start:[1,1],walls:[[0,4],[1,4],[2,4],[4,4],[2,3],[4,2],[0,1],[3,1],[4,1],[0,0],[2,0],[3,0],[4,0]],cities:[{no:1,name:"北海",pos:[2,1],icon:"move:up:1",skill:"你将手牌摸至体力上限。"},{no:2,name:"临淄",pos:[1,2],icon:"draw:1",skill:"你获得弃牌堆中三张随机的梅花牌。"},{no:3,name:"乐安",pos:[0,3],icon:"draw:2",skill:"你从牌堆获得一张属性【杀】和一张【铁索连环】。"},{no:4,name:"东莱",pos:[3,3],icon:"draw:2",skill:"你可令一名角色使用的下一张牌无次数和距离限制。"}],stateSkill:"你可以弃置所有手牌，然后摸等量的牌。"},
  "司州":{pinyin:"Si",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[0,3],[2,3],[0,2],[4,2],[3,1],[4,1],[3,0],[4,0]],cities:[{no:1,name:"温县",pos:[2,0],icon:"move:left:1",skill:"你加1点体力上限并回复1点体力，然后获得一张【虚妄之冕】。"},{no:2,name:"弘农",pos:[1,1],icon:"draw:1",skill:"你可以重铸任意张装备牌并回复1点体力。"},{no:3,name:"闻喜",pos:[1,3],icon:"move:down:1",skill:"你每回合首次使用一个花色的牌后，你摸一张牌。"},{no:4,name:"邯郸",pos:[4,3],icon:"draw:2",skill:"你使用一张非伤害普通锦囊牌后，你令一名角色获得此牌（每回合限一次）。"}],stateSkill:"你可以获得一名角色一张手牌。"},
  "徐州":{pinyin:"Xu",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[1,4],[3,4],[4,4],[0,3],[1,3],[3,3],[4,3],[3,2],[4,2],[0,1],[4,1],[0,0]],cities:[{no:1,name:"彭城",pos:[0,2],icon:"draw:2",skill:"你可以令一名其他角色交给你一张牌，然后其回复1点体力。"},{no:2,name:"琅琊",pos:[2,3],icon:"draw:1",skill:"你观看牌堆顶的五张牌，然后以任意顺序置于牌堆顶或牌堆底。"},{no:3,name:"广陵",pos:[2,0],icon:"move:right:1",skill:"你可以将两张牌当一张【五谷丰登】使用。"},{no:4,name:"东海",pos:[3,1],icon:"heal:1",skill:"你令一名角色下个摸牌阶段多摸一张牌。"}],stateSkill:"你可以指定一名其他角色，其于其的回合外使用牌后摸一张牌。"},
  "兖州":{pinyin:"Yan",grid:{w:5,h:5},start:[2,1],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[0,3],[1,3],[2,3],[4,3],[0,2],[4,2],[4,1],[4,0]],cities:[{no:1,name:"泰山",pos:[3,3],icon:"move:down:3",skill:"将一张【螭纹玉佩】置入手牌。"},{no:2,name:"任城",pos:[2,0],icon:"heal:1",skill:"你每有一张【杀】，手牌上限便+1。"},{no:3,name:"陈留",pos:[0,0],icon:"move:right:1",skill:"你跳过弃牌阶段。"},{no:4,name:"鄄城",pos:[1,2],icon:"draw:2",skill:"你判定，若为黑色，你获得判定牌并重复此流程。"}],stateSkill:"你回复体力后，你摸一张牌（每回合限一次）。"},
  "扬州":{pinyin:"Yang",grid:{w:5,h:5},start:[3,2],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[0,3],[1,3],[4,3],[0,2],[0,1],[0,0],[3,0],[4,0]],cities:[{no:1,name:"庐江",pos:[1,0],icon:"move:up:1",skill:"你可以拼点，赢的角色摸两张牌。"},{no:2,name:"合肥",pos:[2,1],icon:"draw:4",skill:"你可以弃置至多两张牌，然后摸等量的牌。"},{no:3,name:"居巢",pos:[4,1],icon:"move:left:1",skill:"你可以弃置你与一名角色各一张牌。"},{no:4,name:"寿春",pos:[2,3],icon:"heal:1",skill:"你可令一名角色加1点体力上限。"}],stateSkill:"你可以令一名其他角色回复1点体力。"},
  "益州":{pinyin:"Yi",grid:{w:5,h:5},start:[3,2],walls:[[0,4],[1,4],[3,4],[4,4],[0,3],[1,3],[3,3],[4,3],[0,2],[4,2],[0,1],[0,0],[1,0]],cities:[{no:1,name:"临邛",pos:[1,1],icon:"heal:2",skill:"你可以令任意名角色同时弃置一张牌。"},{no:2,name:"牂牁",pos:[4,1],icon:"draw:1",skill:"你受到伤害后，你可以弃置你与伤害来源各一张牌。"},{no:3,name:"朱提",pos:[2,0],icon:"draw:1",skill:"你受到属性伤害改为回复等量体力（每回合限一次）。"},{no:4,name:"成都",pos:[2,3],icon:"move:down:2",skill:"你对自己使用牌后，你摸一张牌（每回合限一次）。"}],stateSkill:"你不能成为延时锦囊牌的目标。"},
  "雍州":{pinyin:"Yong",grid:{w:5,h:5},start:[2,1],walls:[[1,4],[2,4],[3,4],[4,4],[2,3],[3,3],[4,3],[0,2],[2,2],[0,1],[4,1],[0,0],[4,0]],cities:[{no:1,name:"冯翊",pos:[4,2],icon:"draw:2",skill:"你可以回复1点体力。"},{no:2,name:"京兆",pos:[3,0],icon:"move:left:2",skill:"若有角色本回合对你使用过：【杀】/伤害锦囊牌，伤害锦囊牌/【杀】对你无效。"},{no:3,name:"扶风",pos:[1,1],icon:"draw:1",skill:"你从牌堆获得一张你手牌中未拥有类型的牌。"},{no:4,name:"安定",pos:[1,3],icon:"heal:1",skill:"防止你因传导受到的属性伤害。"}],stateSkill:"你可以摸两张牌，然后将手牌弃至手牌上限。"},
  "幽州":{pinyin:"You",grid:{w:5,h:5},start:[0,0],walls:[[0,4],[1,4],[2,4],[4,4],[0,3],[1,3],[2,3],[4,3],[0,2],[4,2],[2,1],[2,0],[3,0]],cities:[{no:1,name:"范阳",pos:[1,0],icon:"draw:1",skill:"你可以对攻击范围内的一名角色造成1点伤害。"},{no:2,name:"北平",pos:[1,2],icon:"draw:1",skill:"你从牌堆中获得两张【杀】。"},{no:3,name:"玄菟",pos:[3,4],icon:"draw:1",skill:"有角色进入濒死状态时，你获得使其进入此濒死状态的牌（每回合限一次）。"},{no:4,name:"带方",pos:[4,0],icon:"draw:2",skill:"你的属性【杀】不能被响应。"}],stateSkill:"你加1点体力上限。"},
  "豫州":{pinyin:"Yu",grid:{w:5,h:5},start:[2,2],walls:[[0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[0,1],[3,1],[4,1],[0,0],[2,0],[3,0],[4,0]],cities:[{no:1,name:"汝南",pos:[1,1],icon:"move:up:3",skill:"你可以令一名角色摸等同于你手牌上限的牌。"},{no:2,name:"许昌",pos:[0,3],icon:"move:right:1",skill:"你可令一名其他角色攻击范围增加至与你相同。"},{no:3,name:"沛县",pos:[2,3],icon:"draw:1",skill:"你的普通锦囊牌不能被响应。"},{no:4,name:"谯县",pos:[3,2],icon:"draw:2",skill:"你受到伤害后，可以摸一张牌。"}],stateSkill:"你可以进入连环状态，令一名体力值小于你的角色回复1点体力。"}
};
export const PEIXIU_NAMES = Object.keys(PEIXIU_MAPS);
const PX_DIRV = { N:[0,1], S:[0,-1], E:[1,0], W:[-1,0] };       // 花色方向:♦北 ♣南 ♠东 ♥西
const PX_MVDIR = { up:[0,1], down:[0,-1], left:[-1,0], right:[1,0] };
export const PX_DIRNAME = { N:"♦北", S:"♣南", E:"♠东", W:"♥西" };
function pxEq(a,b){ return !!a&&!!b&&a[0]===b[0]&&a[1]===b[1]; }
function pxInB(m,p){ return p[0]>=0&&p[0]<m.grid.w&&p[1]>=0&&p[1]<m.grid.h; }
function pxIsWall(m,p){ return m.walls.some(w=>w[0]===p[0]&&w[1]===p[1]); }
function pxCityAt(m,p){ return m.cities.find(c=>c.pos[0]===p[0]&&c.pos[1]===p[1]); }
export function pxParseIcon(icon){ const a=String(icon).split(":"); if(a[0]==="move") return {t:"move",dir:a[1],n:+a[2]}; return {t:a[0],n:+a[1]}; }
// 尽览推箱子:从 start 沿 dir【先一路滑到墙/边界】,经"未画过"的城即触发(draw/heal 即时);
// ⚠ move 图标不在城市当场触发位移——推到墙后,再从墙位置按该 move 城的箭头走 N 格停留(撞新城触发一次)。
//   (用户2026-07-16勘误:如益州成都从[2,2]向北→先到墙[2,4]再向南2→[2,2],而非到成都立即向南。
//    16图已校验:一次滑动至多经过1个 move 城、移动后不落墙、无链式。)
// ⚠ 已画过(visited[no])的城市变为惰性地形:再经过不触发、也不计入 move——完成该图前不重复触发。
// 返回 { path:[[x,y]...], events:[{pos,city}], moved }。纯函数,sim+worker+client 三处等价。
export function pxComputeSlide(m, start, dir, visited){
  visited = visited || {};
  const dv=PX_DIRV[dir]; if(!dv) return { path:[start.slice()], events:[], moved:false };
  const path=[start.slice()], events=[]; let pos=start.slice(); let moveCity=null;
  // 阶段一:沿花色方向推到墙/边界,经未画城即触发(draw/heal 即时);记下经过的 move 城(至多1个)
  while(true){
    const nx=[pos[0]+dv[0], pos[1]+dv[1]];
    if(!pxInB(m,nx) || pxIsWall(m,nx)) break;
    pos=nx; path.push(pos.slice());
    const c=pxCityAt(m,pos);
    if(c && !visited[c.no]){
      events.push({pos:pos.slice(), city:c});
      if(pxParseIcon(c.icon).t==="move") moveCity=c; // 位移推迟到墙后
    }
  }
  // 阶段二:到墙后,从墙位置按 move 城箭头走 N 格停留
  if(moveCity){
    const ic=pxParseIcon(moveCity.icon), mv=PX_MVDIR[ic.dir]||[0,0]; let jp=pos.slice();
    for(let i=0;i<ic.n;i++){ const np=[jp[0]+mv[0],jp[1]+mv[1]]; if(!pxInB(m,np)||pxIsWall(m,np)) break; jp=np; path.push(jp.slice()); }
    pos=jp;
    const lc=pxCityAt(m,jp);
    if(lc && lc.no!==moveCity.no && !visited[lc.no]) events.push({pos:jp.slice(), city:lc}); // 撞新城(未画过)触发一次,无链式
  }
  return { path, events, moved: path.length>1 };
}

// ---------- 蒲元【神工锻造库】(全公开生成器)----------
// ⚠ 数据源 = prototype/sgs/shared/derived-cards-room.json 蒲元条目(18装备,武器6/防具6/宝物6);此处内联供 sim+worker,
//   同一份另内联于 tools/puyuan.html(单人版)。改动务必同步两处。
export const PUYUAN_FORGE = {
"武器":[
  {name:"无双方天戟",suit:"方块",point:"Q",range:4,text:"当你使用【杀】造成伤害后，你可以摸一张牌或弃置目标一张牌。"},
  {name:"鬼龙斩月刀",suit:"黑桃",point:"5",range:3,text:"锁定技，你使用红色【杀】不能被【闪】响应。"},
  {name:"赤血青锋",suit:"黑桃",point:"6",range:2,text:"锁定技，当你使用【杀】指定一名角色为目标后，令其不能使用或打出手牌且防具无效直到此【杀】结算结束。"},
  {name:"镔铁双戟",suit:"方块",point:"K",range:3,text:"当你使用的【杀】被目标角色使用的【闪】抵消后，你可以失去1点体力，获得此【杀】并摸一张牌，然后你本回合使用【杀】的次数上限+1。"},
  {name:"乌铁锁链",suit:"黑桃",point:"K",range:3,text:"你使用【杀】指定目标后，若目标未横置，你可以令其横置。"},
  {name:"五行鹤翎扇",suit:"方块",point:"A",range:4,text:"你可以将一张属性【杀】当其他属性【杀】使用。"}
],
"防具":[
  {name:"玲珑狮蛮带",suit:"黑桃",point:"2",text:"当你成为单一目标牌的目标后，你可以判定，若结果为红桃，取消之。"},
  {name:"红锦百花袍",suit:"梅花",point:"A",text:"锁定技，防止你受到的属性伤害。"},
  {name:"国风玉袍",suit:"黑桃",point:"9",text:"锁定技，你不能成为普通锦囊牌的目标。"},
  {name:"奇门八卦",suit:"黑桃",point:"2",text:"锁定技，【杀】对你无效。"},
  {name:"护心镜",suit:"梅花",point:"A",text:"当你受到伤害时，若此伤害会令你进入濒死状态，或伤害值大于1，你可以将此牌置入弃牌堆并防止此伤害。"},
  {name:"黑光铠",suit:"梅花",point:"2",text:"锁定技，当你成为【杀】或普通锦囊牌的目标后，若你不是此牌的唯一目标，此牌对你无效。"}
],
"宝物":[
  {name:"束发紫金冠",suit:"方块",point:"A",text:"准备阶段，你可以对一名其他角色造成1点伤害。"},
  {name:"虚妄之冕",suit:"梅花",point:"4",text:"锁定技，摸牌阶段你多摸两张牌，你的手牌上限-1。"},
  {name:"三略",suit:"黑桃",point:"5",text:"锁定技，①你的攻击范围+1；②你的手牌上限+1；③你于出牌阶段使用【杀】的次数上限+1。"},
  {name:"照骨镜",suit:"方块",point:"A",text:"出牌阶段结束时，你可以展示一张基本牌或普通锦囊牌并视为使用之。"},
  {name:"天机图",suit:"梅花",point:"Q",text:"锁定技，①当此牌进入你的装备区时，你弃置一张不为【天机图】的牌；②当你失去装备区里的【天机图】时，你将手牌摸至五张。"},
  {name:"太公阴符",suit:"黑桃",point:"2",text:"①出牌阶段开始时，你可以选择一项：1.横置一名角色；2.重置一名角色；②出牌阶段结束时，你可以重铸一张手牌。"}
]
};
export const PUYUAN_CATS = ["武器", "防具", "宝物"];

// ---------- 界左慈【化身】将池(半私密生成器)----------
// 化身牌从哪些武将里抽:OL 的范围是 界限突破(界标 + 界风林火山)+ 界一将成名(用户 2026-11-20 凭记忆给的;当时 olwiki 504 没法核对,
//   攻略站说法「界限突破后的标风火山林 + 界一将成名 2011~2013 等共 88 将」与之基本一致)→ 按扩展包名前缀「界限突破」「界一将」取。
// 不能获得的技能类型按无名杀 rehuashen.bannedType:主公技 / 限定技 / 觉醒技 / 隐匿技 / 使命技;一个可获得技能都没有的武将不进池。
// 池由 worker(generals.json + hero-packs.json)/ sim 灌进来:[{id,gid,name,faction,female,skills:[可获得的技能名]}],gid = setGeneral 的 generalId。
export const HUASHEN_PACKS = ["界限突破", "界一将"];
export const HUASHEN_BANNED_TAGS = ["主公技", "限定技", "觉醒技", "隐匿技", "使命技"];
export function huashenBannedTag(skill) { // 技能文本开头的「X技,Y技,」标签里有没有不可化身的;有 → 返回那个标签,没有 → null
  const e = (skill && skill.effect) || "", m = /^((?:[^，,。\s]{1,6}技[，,])+)/.exec(e);
  const tags = m ? m[1].split(/[，,]/).filter(Boolean) : [];
  return tags.find((t) => HUASHEN_BANNED_TAGS.includes(t)) || (/^隐匿/.test(e) ? "隐匿技" : null);
}
export function buildHuashenPool(heroes, packOf, isFemale) {
  const out = [];
  for (const h of heroes || []) {
    const p = String(packOf(h) || "");
    if (!HUASHEN_PACKS.some((x) => p.startsWith(x)) || h.name.includes("左慈")) continue;
    const skills = (h.skills || []).filter((s) => !huashenBannedTag(s)).map((s) => s.name);
    if (skills.length) out.push({ id: h.id, gid: h.tool || String(h.id), name: h.name, faction: h.faction, female: !!isFemale(h), skills });
  }
  return out;
}
let HUASHEN_POOL = [];
export function setHuashenPool(list) { HUASHEN_POOL = Array.isArray(list) ? list : []; }

// ---------- 可见性 spec(字段级原语;未列出的字段默认 public)----------
export const VISIBILITY = {
  lvbu: {
    qiRegister: { kind: "secretHolding" }, // 各座位初始炁:明细仅本人/代持可见;系统全可读;剩余数量全场公开
    gained: { kind: "ownerSeatOnly" },     // 吕布已获得的炁:仅吕布座位可见
    given: { kind: "ownerSeatOnly" },      // 吕布死亡交出的炁:仅吕布座位可见明细(他人见数量)
    // entered / kuangTarget / round / dmgThisRound / phase / stolenThisTurn / log 默认 public
  },
  nanhua: {
    // 天书:每册自带 owners(可见者)与 revealed(发动即全场公开);旁人只见占位、能数出"持有N册"
    books: { kind: "ownerOnly" },
    // cap / log 默认 public
  },
  yuanji: {
    // 镜花/水月标记牌 = 袁姬手牌:牌名明细仅袁姬本人/代持可见,他人只见张数(桌上卡夹可数)
    jh: { kind: "ownerSeatOnly" },
    sy: { kind: "ownerSeatOnly" },
    // jieyan / seq / log 默认 public(节言状态全场相关;log 只记张数不记牌名)
  },
  dongzhao: {
    // 先略记录的锦囊牌名仅董昭本人可见(暗置,不弱于单机现状);他人只见 {count:0|1}=有无记录
    rec: { kind: "ownerSeatOnly" },
    // turnUsed / zw / round / shunji / names / yishi / log 默认 public(顺机账本、造王、移势皆公开信息)
  },
  guozhao: {
    // 内训牌 = 郭照手牌里的标记牌:花色/点数/牌名仅郭照本人/代持可见,他人只见张数(桌上可数)
    neixun: { kind: "ownerSeatOnly" },
    // color / seq / log 默认 public(椒遇声明色是全场信息;log 只记张数不记牌名)
  },
  jiezuoci: {
    // 化身牌(武将 id 列表):明细仅界左慈本人/代持可见,他人只见 {count}=张数。shown(展示中的化身)/ skill(所获技能)/ total / log 默认 public
    cards: { kind: "ownerSeatOnly" },
  },
  xizhicai: {
    // 先辅:游戏开始时秘密选的目标,公开前仅戏志才本人/代持可见;他人只见 {count:0|1}=有无选定。revealed(公开后的座位)/ log 默认 public
    target: { kind: "ownerSeatOnly" },
  },
  jiachong: {
    // 凶竖:猜测内容仅贾充本人/代持可见(揭晓前全场不可见);他人只见 {count:0|1}=有无猜测
    guess: { kind: "ownerSeatOnly" },
    // round / usedThisRound / pending(目标+展示的牌名,牌本就公开展示) / lastReveal(揭晓后) / log 默认 public
  },
  mouchengyu: {
    // 胆持:受伤角色秘密选择的牌类型,公开前仅【受伤角色本人/代持】可见(谋程昱自己也看不到,防递给伤害来源;公开也由其本人点);
    // 他人只见 {count:0|1}=是否已选。pending(受伤角色/伤害来源/是否已公开) / settle / log 默认 public
    choice: { kind: "pendingTargetOnly" },
  },
  sunquan: {
    // 权御暗选:每份 pick 自带 revealed;翻开前仅本人可见内容,他人只见"该座位已选"占位(含孙权的也藏)
    picks: { kind: "secretPick" },
    // round / dead / used / phase / lastReveal / te / gg / dmgThisRound / log 默认 public
  },
};

// 字段级保密原语在 common/visibility.mjs(游戏无关);这里只按座位武将挑 spec
export function filterState(seat, holds) {
  return applyVisibility(VISIBILITY[seat.general], seat.toolState, holds, { ownerSeat: seat.seatNo });
}

// 「每轮花色台账」通用工具(用户 2026-10-17):技能对某花色每轮只生效一次的武将,用过就把该花色关掉,新一轮全部重开。
//   谋小乔·绝颜(每轮首次展示一种花色摸一张;绝颜本身每轮限一次)/ 族荀采·点盏(每轮首次使用一种花色;四花色皆如此做摸一张)/ 谋董卓·封赏(每轮每花色限一次)。
//   全公开、无随机、worker 零改;同一套 reducer,按 generalId 查表给文案。新增同类武将 = 在这张表加一行 + generals.json 挂 tool + room.html 三注册。
export const SUIT_TRACK_TOOLS = {
  mouxiaoqiao: { hero: "谋小乔", skill: "绝颜", verb: "展示", once: "绝颜(视为使用)", allDone: null },
  zuxuncai:    { hero: "族荀采", skill: "点盏", verb: "使用", once: null, allDone: "四种花色皆已使用 → 摸一张牌" },
  moudongzhuo: { hero: "谋董卓", skill: "封赏", verb: "分配", once: null, allDone: null },
  // 以下三个按「回合/出牌阶段」而不是「轮」重开(period 只影响文案;reducer 同一套,newRound 即「新回合」)
  jinsimayi:   { hero: "晋司马懿", skill: "权变", verb: "使用或打出", once: null, allDone: null, period: "出牌阶段" },
  simazhao:    { hero: "司马昭", skill: "昭然", verb: "触发", once: null, allDone: null, period: "出牌阶段" },
  jielvmeng:   { hero: "界吕蒙", skill: "博图", verb: "进弃牌堆", once: null, allDone: "本回合弃牌堆已含四种花色 → 回合结束后可执行一个额外回合(每轮限 X 次,X=存活角色数且至多 3)", period: "回合" },
};
const SUIT_CN = { S: "黑桃", H: "红桃", C: "梅花", D: "方块" };
export function initToolState(generalId) {
  if (SUIT_TRACK_TOOLS[generalId])
    return { round: 1, used: { S: false, H: false, C: false, D: false }, once: false, log: [] }; // used=本轮已用过的花色;once=本轮「每轮限一次」的那条已用(仅谋小乔绝颜)
  if (generalId === "lvbu")
    return {
      qiRegister: {},        // { [seat]: { cards:[{s,r,n,taken}] } }  含吕布本人座位
      phase: "reg",          // reg | game
      entered: false,        // 是否入魔
      kuangTarget: null,     // 狂角色座位
      round: 1,
      dmgThisRound: false,
      stolenThisTurn: [],    // 本回合已被夺过的座位(每回合对同一角色只夺一次)
      gained: [],            // [{label, from}]  吕布现有的炁(罡拳用)
      given: [],             // [{label, toSeat}] 吕布死亡时交出的炁
      log: [],               // 公开事件
    };
  if (generalId === "nanhua")
    return {
      cap: 2,   // 合道上限:2(初始)/ 3(濒死后)—— 仅约束南华本人持有栏
      books: [],// [{owners:[座位…], holder:座位, uses, revealed, timing:{level,text}, effect:{level,text}}]
      log: [],  // 公开事件
    };
  if (generalId === "xunyou")
    return {
      grid: {},    // { "花色-类型": 锦囊牌名 }  百出:每格记录首次使用组合对应的一张普通锦囊
      qice: false, // 本轮是否已获得奇策
      round: 1,
      log: [],     // 公开事件(百出全程公开,无保密)
    };
  if (generalId === "huangyueying")
    return {
      bc: [],   // 并才:已添加的牌名(HYY_BC_NAMES 子集,≤3 不重复);集齐3个→理贤准备阶段可发
      lx: [],   // 理贤:使用记录(可重复;取自 无中生有+bc);去重≥3→理贤结束阶段可发
      log: [],  // 公开事件
    };
  if (generalId === "caocao")
    return {
      hp: null,   // 当前体力档:'4'|'3'|'2'|'1'|'king'
      wpn: null,  // 覆载虚拟武器 {n,r,d,sp?}(客户端按血量池随机后解析好的结果,公开)
      arm: null,  // 覆载虚拟防具 {n,d}
      log: [],    // 公开事件
    };
  if (generalId === "yuanji")
    return {
      jh: [],              // 镜花标记牌 [{id,s,r,n}]花色/点数/牌名(ownerSeatOnly:他人只见张数)
      sy: [],              // 水月标记牌 [{id,s,r,n}]
      jieyan: "ok",        // 节言状态:'ok' 有效 / 'off' 本回合失效(公开)
      seq: { jh: 0, sy: 0 },// 标记牌 id 自增计数(不依赖时间戳,worker/sim 一致)
      log: [],             // 公开事件(只记张数,不记牌名)
    };
  if (generalId === "guozhao")
    return {
      color: null,     // 椒遇本轮声明色 'black'|'red'|null(公开)
      neixun: [],      // 内训标记牌 [{id,s,r,n}]花色/点数/牌名(ownerSeatOnly:他人只见张数;离手/回合末消散)
      seq: 0,          // 内训牌 id 自增(不依赖时间戳,worker/sim 一致)
      log: [],         // 公开事件(只记张数,不记牌名)
    };
  if (generalId === "zhongyan")
    return {
      active: null,   // 当前生效技能 {id,name,text,owner:'self'|'lend',note}(公开;随机在客户端,选定才进 DO)
      history: [],    // 博览记录 [{n,name,owner,note,cand:[候选名]}](公开)
      seq: 0,         // 发动次数计数
    };
  if (generalId === "simayi")
    return {
      records: [],      // 诡伏伤害记录 [{name,type:'card'|'skill'}](公开;满3可入魔)
      flashes: 0,       // 诡伏之闪计数(公开)
      demonized: false, // 是否入魔(公开)
      dmg: false,       // 入魔后本轮是否已造成伤害(公开)
      roundNo: 1,       // 入魔后轮次(公开)
      held: null,       // 当前骤袭持有技 {skill,hero,note}(公开;随机在客户端,选定才进 DO)
      round: 0,         // 骤袭抽取次数
      history: [],      // 公开事件 [{type,...}](入魔/轮次结算/骤袭选定)
    };
  if (generalId === "dongzhao")
    return {
      rec: [],          // 先略:0或1个牌名(ownerSeatOnly→他人只见 count;暗置)
      turnUsed: false,  // 先略本回合已触发(每回合限一次,公开)
      zw: false,        // 造王已发动(限定技,公开)
      round: 1,         // 顺机轮次(公开)
      shunji: [],       // 顺机:本轮已发动过的【房间座位号】(公开;自带花名册绑房间座位环)
      names: [],        // 顺机:已触发伤害的牌名(每名限一次,公开)
      yishi: null,      // 移势花色提醒 'S'|'H'|'C'|'D'|null(公开)
      log: [],          // 公开事件(先略只记"记录了一张",不含牌名)
    };
  if (generalId === "shensunquan")
    return {
      maxHp: 4,          // 体力上限(公开)
      temp: [],          // [{id,name,text}] 驭衡当回合临时技能(客户端 roll 后送解析结果;公开)
      perm: [],          // [{id,name,text}] 驭衡失去后固化的本局永久技能(公开)
      custom: [],        // [{id,name,note}] 外来获得的技能(公开)
      hasYuheng: true,   // 是否仍有驭衡(觉醒可失去;公开)
      awakened: false,   // 帝力是否已觉醒(公开)
      gained: [],        // ['shengzhi'|'quandao'|'chigang'] 觉醒获得前 N 个(公开;客户端有全文)
      chigangYang: true, // 持纲阴阳(转换技翻面;公开)
      preAwaken: null,   // 觉醒前快照(误触回滚用;公开无妨)
      seq: 0,            // 外来技能 id 自增(worker/sim 一致,不用时间戳)
      log: [],           // 公开事件
    };
  if (generalId === "diaochan")
    return {
      entered: false,       // 倾世入魔(公开)
      round: 1,             // 轮次(公开)
      dmgThisRound: false,  // 本轮貂蝉是否已造成伤害(公开)
      dead: [],             // 已阵亡的房间座位号(工具内追踪,room 不建模死亡;公开)
      hh: { targets: [], wiz: {} }, // 幻惑:本轮目标座位号 + 各目标向导 {uses,stage,n,roll}(公开)
      qs: { batch: 0, cards: [] },  // 倾世牌台账 cards=[{owner:座位,typ,custom,s,r,status}](公开)
      log: [],              // 公开事件
    };
  if (generalId === "sunquan")
    return {
      round: 1,
      dead: [],            // 已阵亡座位号(工具内追踪;公开)
      used: {},            // { [座位]: [ei...] } 每座位已用权御效果下标(替代 Set;公开)
      phase: "idle",       // idle | picking | revealed(公开)
      picks: {},           // { [座位]: {holder,effect,revealed} } 权御暗选(secretPick:翻开前仅本人可见内容)
      lastReveal: null,    // {round,entries:[[座位,ei]],sqPick,match,draw}(reveal 后填,公开)
      te: { diff: false, same: false }, // 天恩本回合两项(公开)
      teNote: "",          // 天恩·不同项备注(公开)
      tePending: null,     // 天恩·不同项待选:{target}(孙权发起后,由目标本人在其UI选剑;公开)
      gg: false,           // 乾纲入魔(公开)
      dmgThisRound: false, // 入魔本轮是否已造成伤害(公开)
      log: [],
    };
  if (generalId === "dianwei")
    return {
      slots: 2,      // 武器栏数(捐甲:废防具栏 + 1 额外武器栏 = 2)
      round: 1,
      rolled: null,  // 本次挈挟抽出的 5 张(公开),或 null=未抽
      weapons: [],   // 已装备的武器(从 rolled 里选,≤slots;公开)
      log: [],
    };
  if (generalId === "lijue")
    return { round: 1, lastRoll: null, log: [] }; // 狼袭:lastRoll = 最近一次 0~2 掷出的伤害
  if (generalId === "caoying")
    return { round: 1, lastPeek: null, log: [] }; // 伏间:lastPeek = {phase,maxSeat,target}(target=null 表示无合法目标)
  if (generalId === "zuluyusheng")
    return { records: { S: null, H: null, C: null, D: null }, log: [] }; // 拾昔:每花色首张单目标普通锦囊的牌名(全公开,整局有效)
  if (generalId === "mouchengyu")
    return { pending: null, choice: {}, settle: null, log: [] }; // 胆持:pending={targetSeat,sourceSeat|null,revealed};choice={}|{c}(保密,见 VISIBILITY);settle={actual,diff}(公开)
  if (generalId === "zhouqun")
    return { suit: null, holder: null, log: [] }; // 天候:suit=当前生效天气的花色(H烈暑/D凝雾/S骤雨/C严霜),holder=拥有该技能的座位;到周群下一准备阶段清掉
  if (generalId === "mengda")
    return { switches: 0, log: [] }; // 苟得·变更势力:实际势力写在 seat.chosenFaction(公开,全场面板/距离/查将都按它),这里只记次数与日志
  if (generalId === "jiezuoci")
    return { cards: [], shown: null, skill: null, total: 0, log: [] }; // 化身:cards=化身牌的武将 id(保密,见 VISIBILITY);shown=展示中的那张、skill=所获技能(公开);total=累计获得张数
  if (generalId === "xizhicai")
    return { target: {}, revealed: null, log: [] }; // 先辅:target={}|{seat}(保密,见 VISIBILITY);revealed=公开后的目标座位(公开)
  if (generalId === "jiachong")
    return { round: 1, usedThisRound: 0, pending: null, guess: {}, lastReveal: null, log: [] }; // 凶竖:pending={targetSeat,cardName,cost};guess={}|{g}(保密);lastReveal=揭晓结果(公开)
  if (generalId === "shenzhangjiao")
    return { huang: 0, lastDraw: null, hist: [], log: [] }; // 异兆计数:huang=「黄」标记数;lastDraw=最近一次是否摸牌;hist=[{rank,prev}] 供撤销
  if (generalId === "xielingyu")
    return { names: ["杀", "闪", "桃"], seen: [], removed: [], drawn: false, log: [] }; // 元嫡:names=当前牌名组;seen=已进入过弃牌堆的牌名(**跨回合累计**,摸牌后清空重计);removed=已移除;drawn=本回合已触发摸牌(每回合限一次)
  if (generalId === "wangmingshan")
    return { round: 1, usedRanks: [], usedBasics: [], lastRank: null, lastDiff: null, log: [] }; // 剩墨台账:usedRanks=已选过的点数(A~K)、usedBasics=已用过的基本牌;弹雀:lastRank=上一张使用牌的点数(跨回合保留,剩墨印牌无点数需清空)、lastDiff=最近一次算出的 X
  if (generalId === "xurong")
    return { marks: 3, pending: {}, lastResolve: null, log: [] }; // marks=徐荣暴戾(0~3);pending={座位:枚数}待结算;lastResolve=最近一次三选一
  if (generalId === "xushi")
    return { longnu: 0, awakened: false, lastRoll: null, log: [] }; // longnu=龙怒(达3可觉醒);awakened=天泣已觉醒;lastRoll=最近龙鳞贝
  if (generalId === "peixiu")
    return {
      cycle: PEIXIU_NAMES.slice(), // 本轮尚未展开的州(无重复循环,16张跑完才 refill)
      active: null,     // 当前棋盘上的州名(null=未展开,点展开开始)
      token: null,      // 裴秀 token 当前格 [x,y]
      visited: {},      // 当前 active 州已走城市 {no:true}
      turnStates: [],   // 本回合展开过的州(池·州技来源)
      turnCities: [],   // 本回合走过的城市(池·城技来源)[{map,no,name,skill}]
      retained: null,   // 上回合结束保留的技能 {pt,skill}(持续到本回合结束)
      endChoices: null, // 结束阶段随机三选一候选 [{pt,skill}]
      log: [],          // 公开事件
    };
  if (generalId === "puyuan")
    return {
      cat: null,       // 当前选的副类别 武器/防具/宝物
      result: null,    // {label,n,short} 本次锻造结果
      rolled: [],      // 本次 roll 出的候选装备
      rollId: 0,       // roll 计数(换选/销毁定位)
      picked: null,    // 本次 roll 已选定的下标
      active: [],       // 锻造中(未销毁)的装备 [{id,cat,result,card,roll}],占用库存,roll 时排除
      fid: 0,          // active id 自增
      vote: null,      // 助力/妨害征集(房间投票):{cat,entries:{座位:{choice,point}},settled,helpSum,hinderSum};null=手动模式
      log: [],
    };
  return {};
}

// ② 禁将池(全局默认,按对局模式分四池):{poolKey: Set<generalId>},generalId=tool 名或 String(id),与 setGeneral 收到的一致。
// worker 启动时按 banned-generals.json + generals.json 建好并调 setBannedPools;sim 可直接设。空=不禁。
let BANNED_POOLS = {};
export function setBannedPools(map) {
  BANNED_POOLS = {};
  for (const k of Object.keys(map || {})) BANNED_POOLS[k] = new Set((map[k] || []).map(String));
}
// 武将基本信息(身份技能判定用:明忠〖明察/舍身〗看性别与体力上限,〖蔽众〗看是不是教主张角)。
// key = setGeneral 收到的 generalId(有工具→工具名,否则 String(id));由 worker / sim 灌入,RoomCore 自己不带武将库
let HERO_INFO = {};
export function setHeroInfo(map) { HERO_INFO = map || {}; }
const heroInfo = (g) => (g && HERO_INFO[g]) || null;

// 座位数 → 池:≥5 军争场 / 4 2v2 / 3 斗地主 / 2 1v1(与 banned-generals.json 各池 seats 字段一致)
export function banPoolForSeats(n) { n = Number(n); return n >= 5 ? "junzheng" : n === 4 ? "2v2" : n === 3 ? "douzhu" : "1v1"; }

// ---------- 房间权威(纯逻辑,不含 IO / WebSocket)----------
export class RoomCore extends RoomBase {
  constructor(roomCode, seatCount, rng = Math.random) {
    super(roomCode, seatCount, rng);
    this.banEnabled = true; // ② 禁将总开关(房内共享,任何玩家可切;默认开)
    this.deal = null;       // 线上发将进行中的状态(null=没在发);见 dealStart
    this.ident = null;      // 本局身份(null=没发过);见 identStart
    this.game = null;       // 本局标识 {id,t0}:历史对局记录按它 upsert(见 gameRecord);新一局/发身份/发将 换新 id,手动选将时首次落座自动开
  }

  // 新座位模板。全场状态面板字段(全公开,任意设备可改):血量/翻面/连环/阵亡;hp/hpMax=null 表示未播种(登记武将后由客户端按体力上限播种)。连环=铁索连环,物理表现即横置,合二为一只保留 chained
  // 装备区5槽(weapon/armor/atkHorse(-1马)/defHorse(+1马)/treasure)=各 {name,suit,rank,type,range?} 或 null;
  // abolished={槽名:true} 废除的槽(张绣/刘宏等);lordBonus=主公/地主/主帅 +1 体力上限
  _newSeat(i) {
    return { seatNo: i, general: null, chosenFaction: null, skin: null, genLocked: false, hidden: false, holderDevices: [], toolState: {}, // hidden:隐匿武将未登场(别人只见「隐匿」,体力 1) // genLocked:线上发将亮出的武将不可再手动改(新一局/重新发将才解)
      hp: null, hpMax: null, flipped: false, chained: false, dead: false, lordBonus: false,
      weapon: null, armor: null, atkHorse: null, defHorse: null, treasure: null, abolished: {},
      judgments: [] }; // 判定区:乐不思蜀/兵粮寸断/闪电 种类列表(同名不叠;只记种类不记花色点数)
  }

  // 座位/设备/改名/增删座位:继承 common/room-base.mjs
  // ② 禁将总开关:任何玩家可切(房内临时状态,不改 banned-generals.json)
  setBanEnabled(on) { this.banEnabled = !!on; return { ok: true, banEnabled: this.banEnabled }; }
  setGeneral(id, n, g) {
    n = Number(n);
    if (!this.devices[id]?.holds.has(n)) return { error: "NOT_HOLDER" };
    if (this.seats[n].genLocked) return { error: "GENERAL_LOCKED" }; // 线上发将选定的武将:亮出后不可改(用户 2026-10-01)
    if (g && g !== "none" && this.banEnabled !== false) { // ② 禁将:按座位数选池;房内总开关关掉则不拦。查将始终不拦
      const pool = BANNED_POOLS[banPoolForSeats(Object.keys(this.seats).length)];
      if (pool && pool.has(String(g))) return { error: "BANNED" };
    }

    this._applyGeneral(n, g);
    return { ok: true };
  }
  // 落座的实际动作(setGeneral 校验通过后 / 线上发将亮出时调用;不做持有者与禁将校验)
  _newGame() { this.game = { id: Date.now().toString(36) + Math.floor(this.rng() * 1e6).toString(36), t0: Date.now(), offered: [], banCands: [], banned: [] }; }
  // 发将统计(进历史记录,供 /stats 算 出框率/选取率/ban率):offered=出现在候选框的武将 id(含同名各版本、换来的、地主加的),banCands=临时 ban 候选,banned=被 ban
  _gameAdd(key, ids) { if (!this.game) this._newGame(); const a = this.game[key] || (this.game[key] = []); for (const id of ids) if (Number.isInteger(id) && !a.includes(id)) a.push(id); }
  // 历史对局记录(存 SgsConfigDO,由 RoomDO 在每次变更后 upsert):只记 时间/房间/模式/每座位 玩家名+武将(+全部亮明后的身份)。没人选将 → null
  gameRecord() {
    const seats = this.seatNos().map((n) => this.seats[n]).filter((s) => s.general || s.holderDevices.length);
    if (!seats.some((s) => s.general)) return null;
    if (!this.game) this._newGame();
    const over = this.ident && this.ident.over;
    return { id: this.game.id, t0: this.game.t0, t: Date.now(), room: this.roomCode,
      mode: this.ident ? (IDENT_MODES[this.ident.mode]?.label || this.ident.mode) : null,
      offered: this.game.offered || [], banCands: this.game.banCands || [], banned: this.game.banned || [],
      seats: seats.map((s) => ({ n: s.seatNo, player: s.holderDevices[0] || null, general: s.general ? (s.hidden ? "隐匿武将" : (heroInfo(s.general)?.name || s.general)) : null, // 隐匿未登场不进历史(历史实时可读)
        role: over && this.ident.roles[s.seatNo] ? (this.ident.roles[s.seatNo].title || this.ident.roles[s.seatNo].role) : null })) };
  }
  _applyGeneral(n, g, locked = false) {
    if (g && !this.game) this._newGame(); // 手动选将开局:首次有人落座即算一局开始
    this.seats[n].general = g;
    this.seats[n].toolState = g ? initToolState(g) : {};
    this.seats[n].hidden = !!(g && heroInfo(g)?.yinni); // 带隐匿技的武将:落座即隐匿(用户 2026-10-18),登场见 revealHidden
    this.seats[n].genLocked = !!locked;
    this.seats[n].skin = null;          // 改武将→皮肤回默认立绘
    this.seats[n].chosenFaction = null; // 改武将→清掉旧的自选势力(神将换将或换成非神将都该重置)
    // 换武将→重置全场面板状态。血量置 null,由客户端按新武将体力上限重新播种(panelSetHpMax)
    const ps = this.seats[n];
    ps.hp = null; ps.hpMax = null; ps.flipped = false; ps.chained = false; ps.dead = false; ps.lordBonus = false;
    if (ps.hidden) { ps.hp = 1; ps.hpMax = 1; } // 隐匿状态:体力 1(客户端不再按武将上限播种)
    ps.weapon = null; ps.armor = null; ps.atkHorse = null; ps.defHorse = null; ps.treasure = null; ps.abolished = {}; ps.judgments = [];
  }

  // ───────── 线上发将(代替线下手抽;组池规则见 shared/deal.mjs)─────────
  // deal = { mode, lordSeat|null, lordPicked, hands:{座位:{slots:[{key,opts,src,swapped}], initKeys, pick}}, pool:[剩余坑] }
  //   src: "init" 起手 6 坑(各可换一次) / "swap" 换来的(不可再换) / "lord" 君主额外主公技坑(不可换)
  //   保密:hands 明细仅该座位持有者可见(见 _roomView);君主选定即亮出并落座,其余人选定后暗置,全员选完再一起亮出。
  _dealDraw(list, pred = () => true) { // 从 list 里按 rng 抽走一个满足 pred 的坑;没有则 null
    const idx = []; for (let i = 0; i < list.length; i++) if (pred(list[i])) idx.push(i);
    if (!idx.length) return null;
    return list.splice(idx[Math.floor(this.rng() * idx.length)], 1)[0];
  }
  // tempBan = 可供「本局临时 ban」的候选 [{id,name,gid}](worker 已与将池取交集;null=不开);excluded = 「排除今日已登场」剔掉的武将名(仅展示)
  dealStart(id, { mode = "normal", lordSeat = null, pools, poolKey = null, poolLabel = null, tempBan = null, excluded = null }) {
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    if (this.deal) return { error: "DEAL_ACTIVE" };
    if (!DEAL_MODES[mode]) return { error: "BAD_MODE" };
    const players = this.seatNos().filter((n) => this.seats[n].holderDevices.length); // 已入座的座位才发
    if (!players.length) return { error: "NO_PLAYERS" };
    lordSeat = lordSeat == null || lordSeat === "" ? null : Number(lordSeat);
    // 明忠(主公是暗的)/无间道:不发主公技候选(用户 2026-10-02),但仍有「先选先亮」的人(firstSeats):
    //   明忠 = 亮明的明忠/储君本人;无间道 = 两名主帅(各自暗选,都选定后一起亮出)。其余人随后暗选、一起亮出。
    let lordExtra = true, lordTitle = DEAL_MODES[mode].lordTitle, firstSeats = null;
    const dm = DEAL_MODES[mode], hand = dm.hand || DEAL_HAND;
    if (dm.noLordPool) { lordExtra = false; firstSeats = []; } // 斗地主:无主公技候选、无先选先亮;地主由叫地主阶段决定
    if (dm.call) { // 叫地主:候选 = 传入的 lordSeat(身份局里=地主座位),默认 1 号位;不在场则取第一个玩家
      const cand = lordSeat != null && players.includes(lordSeat) ? lordSeat : (players.includes(1) ? 1 : players[0]);
      lordSeat = null; firstSeats = [];
      var callPrep = { cand, order: [...players.slice(players.indexOf(cand)), ...players.slice(0, players.indexOf(cand))], passed: [] };
    }
    if (!dm.call && this.ident && IDENT_MODES[this.ident.mode]?.noLord) {
      lordExtra = false;
      if (this.ident.mode === "mingzhong") {
        const first = players.find((n) => this.ident.roles[n]?.title);
        lordSeat = first ?? null;
        if (first != null) lordTitle = this.ident.roles[first].title;
      } else {
        lordSeat = null;
        firstSeats = players.filter((n) => this.ident.roles[n]?.shown && IDENT_MODES[this.ident.mode].lead.includes(this.ident.roles[n].role));
        lordTitle = "主帅";
      }
    }
    if (lordSeat != null && !players.includes(lordSeat)) return { error: "BAD_LORD" };
    if (!firstSeats) firstSeats = lordSeat != null ? [lordSeat] : [];
    const prep = { mode, lordSeat, lordExtra, lordTitle, firstSeats, players, poolKey, poolLabel, excluded: excluded || null, hand, call: typeof callPrep !== "undefined" ? callPrep : null,
      pools: { normal: pools?.normal || [], lord: pools?.lord || [], forced: pools?.forced || null } };
    const need = players.length * hand + (dm.lordExtraHand || 0);
    if ((prep.pools.normal.length) < need) return { error: "POOL_TOO_SMALL", need, have: prep.pools.normal.length };
    for (const n of players) this.seats[n].genLocked = false; // 重新发将 → 解锁上一局发的武将
    if (!this.ident || this.seatNos().some((n) => this.seats[n].general)) this._newGame(); // 发将=新一局(刚发完身份的那局除外,沿用同一条记录)

    // 本局临时 ban(用户 2026-10-17):每人从临时 ban 池里随机看 k 个(k=min(5, floor(池/人数)),至少 DEAL_TEMPBAN_MIN=3 才能开),各 ban n 个(人数 ≤6 → 2 个,否则 1 个;按版本),
    // 全员 ban 完再发手牌。目的是压一压高频出场的强将,而不用进黑名单永久禁。
    if (tempBan && tempBan.length) {
      const k = Math.min(DEAL_TEMPBAN_MAX, Math.floor(tempBan.length / players.length));
      if (k < DEAL_TEMPBAN_MIN) return { error: "TEMPBAN_TOO_SMALL", need: players.length * DEAL_TEMPBAN_MIN, have: tempBan.length };
      const list = tempBan.map((o) => ({ id: o.id, name: o.name, gid: o.gid })), cands = {};
      for (const n of players) { cands[n] = []; for (let i = 0; i < k; i++) cands[n].push(this._dealDraw(list)); }
      const n = players.length <= DEAL_TEMPBAN_SMALL ? 2 : 1;
      this.deal = { phase: "ban", mode, lordSeat, firstSeats, lordTitle, lordPicked: false, hands: {}, pool: [], poolKey, poolLabel, excluded: prep.excluded,
        ban: { k, n, cands, picked: {} }, prep };
      this._gameAdd("banCands", Object.values(cands).flat().map((o) => o.id));
      return { ok: true, players: players.length, phase: "ban" };
    }
    return this._dealHands(prep, []);
  }
  // 临时 ban 阶段:各人 ban n 个候选(picked[座位]=数组);全员 ban 够 → 剔除后发手牌(进入 pick 阶段)
  dealBan(id, { seatNo, heroId }) {
    seatNo = Number(seatNo); heroId = Number(heroId);
    const d = this.deal; if (!d) return { error: "NO_DEAL" };
    if (d.phase !== "ban") return { error: "NOT_BAN_PHASE" };
    if (!this.isHolder(id, seatNo)) return { error: "NOT_HOLDER" };
    const c = d.ban.cands[seatNo]; if (!c) return { error: "NOT_IN_DEAL" };
    const n = d.ban.n || 1, mine = d.ban.picked[seatNo] || [];
    if (mine.length >= n) return { error: "ALREADY_BANNED" };
    const o = c.find((x) => x.id === heroId); if (!o) return { error: "BAD_PICK" };
    if (mine.some((b) => b.heroId === o.id)) return { error: "ALREADY_BANNED" };
    d.ban.picked[seatNo] = [...mine, { heroId: o.id, name: o.name }];
    this._gameAdd("banned", [o.id]);
    const players = d.prep.players.filter((x) => this.seats[x]); // 途中被减掉的座位不等
    if (players.every((x) => (d.ban.picked[x] || []).length >= n)) {
      const banned = players.flatMap((x) => d.ban.picked[x]);
      this._dealHands(d.prep, banned);
      return { ok: true, phase: "pick" };
    }
    return { ok: true, left: n - d.ban.picked[seatNo].length };
  }
  // 叫地主(斗地主):当前候选决定 叫(多 2 坑,成为地主)/ 不叫(顺位给下家);转满一圈没人叫 → 最初候选必须当
  dealCall(id, { seatNo, call }) {
    seatNo = Number(seatNo);
    const d = this.deal; if (!d) return { error: "NO_DEAL" };
    if (d.phase !== "call") return { error: "NOT_CALL_PHASE" };
    if (!this.isHolder(id, seatNo)) return { error: "NOT_HOLDER" };
    if (d.call.cand !== seatNo) return { error: "NOT_YOUR_CALL" };
    if (call) return this._becomeLandlord(seatNo, false);
    d.call.passed.push(seatNo);
    const order = d.call.order.filter((n) => this.seats[n] && d.hands[n]);
    const next = order.find((n) => !d.call.passed.includes(n));
    if (next == null) return this._becomeLandlord(d.call.order[0], true); // 没人叫:最初候选必须当
    d.call.cand = next;
    return { ok: true, cand: next };
  }
  _becomeLandlord(seatNo, forced) {
    const d = this.deal, extra = DEAL_MODES[d.mode].lordExtraHand || 0, hand = d.hands[seatNo];
    for (let k = 0; k < extra; k++) { const g = this._dealDraw(d.pool); if (!g) break; hand.slots.push({ key: g.key, opts: g.opts, src: "init", swapped: false }); hand.initKeys.push(g.key); this._gameAdd("offered", g.opts.map((o) => o.id)); }
    d.lordSeat = seatNo; d.call = { ...d.call, done: true, landlord: seatNo, forced: !!forced }; d.phase = "pick";
    if (this.ident && this.ident.roles[seatNo]) { // 身份跟着走:地主换人
      for (const r of Object.values(this.ident.roles)) if (r.role === "地主") r.role = "农民";
      this.ident.roles[seatNo].role = "地主";
    }
    return { ok: true, landlord: seatNo, forced: !!forced, phase: "pick" };
  }
  // 真正发手牌(prep=dealStart 算好的参数;banned=临时 ban 掉的 [{heroId,name}],按版本剔除)
  _dealHands(prep, banned) {
    const { mode, lordSeat, lordExtra, lordTitle, firstSeats, poolKey, poolLabel, excluded } = prep;
    const hand = prep.hand || DEAL_HAND;
    const players = prep.players.filter((n) => this.seats[n]);
    const pools = dropIdsFromPools(prep.pools, banned.map((b) => b.heroId));
    const normal = pools.normal.map((g) => ({ key: g.key, opts: g.opts }));
    const lordPool = pools.lord.map((g) => ({ key: g.key, opts: g.opts }));
    const hands = {};
    for (const n of players) hands[n] = { slots: [], initKeys: [], pick: null };

    // 1) 君主额外候选:模式专属君主必出,其余从主公技坑里抽满;抽中的坑从普通池剔除(全场一坑一人)
    if (lordSeat != null && lordExtra) {
      const extras = [];
      if (pools.forced) extras.push({ key: pools.forced.key, opts: pools.forced.opts });
      while (extras.length < DEAL_LORD_EXTRA) { const g = this._dealDraw(lordPool); if (!g) break; extras.push(g); }
      const taken = new Set(extras.map((g) => g.key));
      for (let i = normal.length - 1; i >= 0; i--) if (taken.has(normal[i].key)) normal.splice(i, 1);
      for (const g of extras) hands[lordSeat].slots.push({ key: g.key, opts: g.opts, src: "lord", swapped: false });
    }
    // 2) 每人起手 DEAL_HAND 坑
    if (normal.length < players.length * hand) return { error: "POOL_TOO_SMALL", need: players.length * hand, have: normal.length };
    for (const n of players) {
      for (let k = 0; k < hand; k++) {
        const g = this._dealDraw(normal);
        hands[n].slots.push({ key: g.key, opts: g.opts, src: "init", swapped: false });
        hands[n].initKeys.push(g.key);
      }
    }
    // lordSeat=拿主公技候选的君主座位(明忠模式=明忠座位,无额外候选);firstSeats=先选先亮的座位(君主 / 明忠 / 无间道两主帅),lordTitle=其称谓
    // banned=本局临时 ban 掉的(公开);excluded=按「今日已登场」剔掉的武将名(公开,仅展示)
    this._gameAdd("offered", Object.values(hands).flatMap((h) => h.slots.flatMap((s) => s.opts.map((o) => o.id))));
    // call(斗地主叫地主阶段):{cand,order,passed,done?,landlord?,forced?};叫地主期间 phase="call",不能选将/换将
    const call = prep.call ? { cand: prep.call.cand, order: prep.call.order, passed: [] } : null;
    this.deal = { phase: call ? "call" : "pick", mode, lordSeat, firstSeats, lordTitle, lordPicked: false, hands, pool: normal, poolKey, poolLabel, banned, excluded, call }; // poolKey/Label:用的是哪个环境的名单(仅展示)
    return { ok: true, players: players.length, phase: this.deal.phase };
  }
  // 换将:起手坑各可换一次 —— 原坑放回将池,重抽一个不与自己起手 6 坑重复的;换来的坑不可再换
  dealSwap(id, { seatNo, slot }) {
    seatNo = Number(seatNo); slot = Number(slot);
    if (!this.deal) return { error: "NO_DEAL" };
    if (this.deal.phase === "ban") return { error: "BAN_PHASE" };
    if (this.deal.phase === "call") return { error: "CALL_PHASE" };
    if (!this.isHolder(id, seatNo)) return { error: "NOT_HOLDER" };
    const hand = this.deal.hands[seatNo]; if (!hand) return { error: "NOT_IN_DEAL" };
    if (hand.pick && hand.pick.final) return { error: "ALREADY_PICKED" };
    const cur = hand.slots[slot];
    if (!cur || cur.src !== "init") return { error: "CANT_SWAP" };
    const g = this._dealDraw(this.deal.pool, (x) => !hand.initKeys.includes(x.key));
    if (!g) return { error: "POOL_EMPTY" };
    this.deal.pool.push({ key: cur.key, opts: cur.opts }); // 放回将池(别人之后换将可能抽到)
    hand.slots[slot] = { key: g.key, opts: g.opts, src: "swap", swapped: true };
    this._gameAdd("offered", g.opts.map((o) => o.id));
    if (hand.pick && hand.pick.slot === slot) hand.pick = null; // 换掉了已暗选的坑 → 取消选择
    return { ok: true };
  }
  // 选定:君主先选(选定即亮出落座、不可改);其余人在君主亮出后暗选(亮出前可改)
  dealPick(id, { seatNo, slot, heroId }) {
    seatNo = Number(seatNo); slot = Number(slot); heroId = Number(heroId);
    const d = this.deal; if (!d) return { error: "NO_DEAL" };
    if (d.phase === "ban") return { error: "BAN_PHASE" };
    if (d.phase === "call") return { error: "CALL_PHASE" };
    if (!this.isHolder(id, seatNo)) return { error: "NOT_HOLDER" };
    const hand = d.hands[seatNo]; if (!hand) return { error: "NOT_IN_DEAL" };
    if (hand.pick && hand.pick.final) return { error: "ALREADY_PICKED" };
    const firsts = (d.firstSeats ?? (d.lordSeat != null ? [d.lordSeat] : [])).filter((n) => this.seats[n] && d.hands[n]); // 老存档无 firstSeats
    const isFirst = firsts.includes(seatNo);
    if (firsts.length && !isFirst && !d.lordPicked) return { error: "LORD_FIRST" };
    const o = hand.slots[slot]?.opts.find((x) => x.id === heroId);
    if (!o) return { error: "BAD_PICK" };
    hand.pick = { slot, heroId, gid: o.gid, name: o.name, final: false };
    // 先选的人都选定了 → 一起亮出落座、不可再改(只有一位时=选定即亮出;无间道两主帅=后选的那位选定时一起亮)
    if (isFirst && firsts.every((n) => d.hands[n].pick)) {
      for (const n of firsts) { d.hands[n].pick.final = true; this._applyGeneral(n, d.hands[n].pick.gid, true); }
      d.lordPicked = true;
    }
    return { ok: true };
  }
  // 亮出:全员选定后任何人可点 → 所有人落座,发将结束
  dealReveal(id) {
    const d = this.deal; if (!d) return { error: "NO_DEAL" };
    if (d.phase === "ban") return { error: "BAN_PHASE" };
    if (d.phase === "call") return { error: "CALL_PHASE" };
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    const seats = Object.keys(d.hands).map(Number).filter((n) => this.seats[n]); // 发将途中被减掉的座位跳过
    if (seats.some((n) => !d.hands[n].pick)) return { error: "NOT_ALL_PICKED" };
    for (const n of seats) if (!d.hands[n].pick.final) this._applyGeneral(n, d.hands[n].pick.gid, true);
    this.deal = null;
    return { ok: true };
  }
  dealCancel(id) { // 任何人可中止(已落座的君主武将保留)
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    if (!this.deal) return { error: "NO_DEAL" };
    this.deal = null;
    return { ok: true };
  }
  // ───────── 身份自动发放(模式表/配比见 shared/identity.mjs)─────────
  // ident = { id, mode, counts, lost, over, roles:{座位:{role, shown, lost?, title?}} }
  //   发放:给已入座的座位洗牌发身份 → 亮明君主(明忠=一名忠臣;无间道=两名主帅)→ 转座:君主变 1 号位,其余人按原来的环形次序顺延,
  //         没人坐的座位排到末尾(例:6 号抽到主公 → 6变1 7变2 8变3 1变4 …)。
  //   保密:身份只给该座位持有者(_identView);亮明的(shown / 整局 over)全场可见;失心=全场只见「失心」,本人也看不到真身,教主可见。
  //   转座会搬整个座位对象(持有者/武将/面板/工具状态)。默认同时清空上一局武将(clearGenerals);不清的话,工具状态里引用别的座位号的字段不会跟着改。
  _reseat(order) { // order = 旧座位号按新次序排好;返回 旧→新 映射
    const old = this.seats, next = {}, map = {};
    order.forEach((o, i) => { const s = old[o]; s.seatNo = i + 1; next[i + 1] = s; map[o] = i + 1; });
    this.seats = next;
    for (const d of Object.values(this.devices)) d.holds = new Set([...d.holds].filter((o) => map[o]).map((o) => map[o]));
    return map;
  }
  _pickOne(list) { return list[Math.floor(this.rng() * list.length)]; }
  identStart(id, { mode = "normal", counts = null, lost = null, clearGenerals = true } = {}) {
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    if (this.deal) return { error: "DEAL_ACTIVE" };
    const m = IDENT_MODES[mode]; if (!m) return { error: "BAD_MODE" };
    const all = this.seatNos(), players = all.filter((n) => this.seats[n].holderDevices.length); // 已入座的座位才发
    if (players.length < 2) return { error: "NO_PLAYERS" };
    let cfg = counts;
    if (!cfg) { const d = identDefaults(mode, players.length); if (!d) return { error: "NO_DEFAULT", players: players.length }; cfg = d.counts; lost = d.lost; }
    const chk = identCheck(mode, players.length, cfg, lost ?? 0);
    if (chk.error) return chk;

    // 1) 洗牌发身份
    const deck = [];
    for (const r of m.roles) for (let i = 0; i < chk.counts[r]; i++) deck.push(r);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const roles = {};
    players.forEach((n, i) => { roles[n] = { role: deck[i], shown: false }; });
    // 2) 失心:教主以外随机盖住 lost 张
    if (chk.lost) {
      const cand = players.filter((n) => !m.lead.includes(roles[n].role));
      for (let k = 0; k < chk.lost && cand.length; k++) roles[cand.splice(Math.floor(this.rng() * cand.length), 1)[0]].lost = true;
    }
    // 3) 亮明 + 定 1 号位
    let leadSeat;
    if (mode === "mingzhong") { // 主公暗置;随机一名忠臣亮明(忠臣不止一名时称「储君」)
      leadSeat = this._pickOne(players.filter((n) => roles[n].role === "忠臣"));
      roles[leadSeat].shown = true; roles[leadSeat].title = chk.counts["忠臣"] > 1 ? "储君" : "明忠";
    } else {
      const leads = players.filter((n) => m.lead.includes(roles[n].role));
      for (const n of leads) roles[n].shown = true;
      if (m.allShown) for (const n of players) roles[n].shown = true; // 斗地主:身份全公开
      leadSeat = this._pickOne(leads); // 无间道:两名主帅随机其一
    }
    // 4) 转座
    const k = players.indexOf(leadSeat);
    const map = this._reseat([...players.slice(k), ...players.slice(0, k), ...all.filter((n) => !players.includes(n))]);
    const moved = {};
    for (const [n, r] of Object.entries(roles)) moved[map[n]] = r;
    if (clearGenerals) { for (const n of this.seatNos()) this._applyGeneral(n, null); this._newGame(); } // 发身份=新一局
    this.ident = { id: 1 + Math.floor(this.rng() * 1e9), mode, counts: chk.counts, lost: chk.lost, over: false, roles: moved };
    return { ok: true, players: players.length, leadWas: leadSeat };
  }
  // 亮明某座位身份:本人(持有者)随时可亮;已阵亡的座位任何人可代亮
  identShow(id, { seatNo }) {
    seatNo = Number(seatNo);
    const r = this.ident?.roles[seatNo]; if (!r || !this.seats[seatNo]) return { error: "NO_IDENT" };
    if (!this.isHolder(id, seatNo) && !this.seats[seatNo].dead) return { error: "NOT_HOLDER" };
    r.shown = true;
    return { ok: true };
  }
  // 明察(明忠模式):游戏开始时秘密查看一名其他玩家的身份,整局一次。
  // 技能按所选武将给:男性且加成前体力上限 ≤ 3 → 明察,其余 → 舍身(mingzhongSkill);没选将/是舍身 → NO_SKILL
  identPeek(id, { seatNo, targetSeat }) {
    seatNo = Number(seatNo); targetSeat = Number(targetSeat);
    const d = this.ident, r = d?.roles[seatNo];
    if (!r || d.mode !== "mingzhong" || !r.title) return { error: "NO_IDENT" };
    if (!this.isHolder(id, seatNo)) return { error: "NOT_HOLDER" };
    if (mingzhongSkill(heroInfo(this.seats[seatNo]?.general)) !== "明察") return { error: "NO_SKILL" };
    if (r.peek != null) return { error: "ALREADY_PEEKED" };
    if (targetSeat === seatNo || !d.roles[targetSeat] || !this.seats[targetSeat]) return { error: "BAD_TARGET" };
    r.peek = targetSeat;
    return { ok: true };
  }
  // 蔽众(失心疯,教主选了教主张角才有):游戏开始时选一名不为失心的其他角色 → 其成为失心(本人此后看不到自己的身份);
  // 然后教主可以任意交换所有失心的身份牌(identSwapLost,可多次),点「完成」(identBizhongDone)后关闭。整局一次。
  _bzSeat(id, seatNo) {
    const d = this.ident, r = d?.roles[seatNo];
    if (!r || d.mode !== "shixin" || r.role !== "教主") return { error: "NO_IDENT" };
    if (!this.isHolder(id, seatNo)) return { error: "NOT_HOLDER" };
    if (heroInfo(this.seats[seatNo]?.general)?.name !== BIZHONG_HERO) return { error: "NO_SKILL" };
    return { r };
  }
  identBizhong(id, { seatNo, targetSeat }) {
    seatNo = Number(seatNo); targetSeat = Number(targetSeat);
    const c = this._bzSeat(id, seatNo); if (c.error) return c;
    if (c.r.bz) return { error: "ALREADY_USED" };
    const t = this.ident.roles[targetSeat];
    if (!t || !this.seats[targetSeat] || targetSeat === seatNo || t.lost || t.shown) return { error: "BAD_TARGET" };
    t.lost = true;
    c.r.bz = { target: targetSeat, done: false };
    return { ok: true };
  }
  identSwapLost(id, { seatNo, a, b }) {
    seatNo = Number(seatNo); a = Number(a); b = Number(b);
    const c = this._bzSeat(id, seatNo); if (c.error) return c;
    if (!c.r.bz || c.r.bz.done) return { error: "NO_SKILL" };
    const ra = this.ident.roles[a], rb = this.ident.roles[b];
    if (a === b || !ra || !rb || !ra.lost || !rb.lost || ra.shown || rb.shown) return { error: "BAD_TARGET" };
    [ra.role, rb.role] = [rb.role, ra.role];
    return { ok: true };
  }
  identBizhongDone(id, { seatNo }) {
    seatNo = Number(seatNo);
    const c = this._bzSeat(id, seatNo); if (c.error) return c;
    if (!c.r.bz) return { error: "NO_SKILL" };
    c.r.bz.done = true;
    return { ok: true };
  }
  identShowAll(id) { // 本局结束:全部亮明(任何人可点)
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    if (!this.ident) return { error: "NO_IDENT" };
    this.ident.over = true;
    return { ok: true };
  }
  identClear(id) {
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    this.ident = null;
    return { ok: true };
  }
  // 新一局:清空全场武将(含发将锁定)、身份、进行中的发将;座位与持有者不动
  newGame(id) {
    if (!this.devices[id]) return { error: "NO_DEVICE" };
    for (const n of this.seatNos()) this._applyGeneral(n, null);
    this.deal = null; this.ident = null; this._newGame();
    return { ok: true };
  }
  // 该设备看到的身份视图:pub=全场可见的身份(未亮明为 null;失心未亮明为「失心」);mine=仅持有者可见(真身/已知信息/胜利条件)
  _identView(holds) {
    const d = this.ident; if (!d) return null;
    const m = IDENT_MODES[d.mode], seats = {};
    const ent = Object.entries(d.roles).map(([n, r]) => [Number(n), r]).filter(([n]) => this.seats[n]);
    const at = (pred) => ent.filter(([, r]) => pred(r)).map(([n]) => n);
    for (const [n, r] of ent) {
      const open = r.shown || d.over, blind = !!r.lost && !open; // blind:失心且未亮明 → 本人也看不到
      const v = { pub: open ? (r.title || r.role) : (r.lost ? "失心" : null), lost: !!r.lost, camp: identCamp(d.mode, r.role) };
      if (holds.has(n)) {
        const knows = [];
        if (blind) knows.push("你是【失心】:不知道自己的真实身份(教主知道),要从别人的行为里推出来。");
        else {
          if (d.mode === "dazhong" && r.role === "义军") { const o = at((x) => x.role === "义军").filter((x) => x !== n); knows.push(o.length ? "义军同伴:座位 " + o.join("、") : "场上只有你一名义军。"); }
          if (d.mode === "shixin" && r.role === "教主") for (const [ln, lr] of ent) if (lr.lost) knows.push(`座位 ${ln} 的失心,真实身份是【${lr.role}】`);
          if (d.mode === "wujian" && r.role.endsWith("主帅")) { // 主帅查看对方牌背的所有身份牌 → 找到己方安插的内鬼
            const foe = r.role[0] === "龙" ? "虎" : "龙";
            for (const [fn, fr] of ent) if (fr.role[0] === foe && !fr.role.endsWith("主帅")) knows.push(`座位 ${fn}:${fr.role}` + (fr.role.endsWith("内鬼") ? "(你方安插的自己人)" : ""));
          }
          if (r.title) knows.push(`你是${r.title}:身份已亮明,坐 1 号位。`);
          if (r.peek != null && d.roles[r.peek]) knows.push(`明察:座位 ${r.peek} 的身份是【${d.roles[r.peek].role}】`);
        }
        v.mine = { role: blind ? null : r.role, title: r.title || null, shown: !!r.shown, knows, win: blind ? null : (m.win[r.role] || null) };
        const hero = heroInfo(this.seats[n].general);
        if (r.title && d.mode === "mingzhong") { // 明忠技能:选定武将后才给(needHero=还没选将)
          const sk = mingzhongSkill(hero);
          v.mine.skill = sk ? { name: sk, text: MINGZHONG_SKILLS[sk], hero: hero.name } : { needHero: true };
          v.mine.canPeek = sk === "明察" && r.peek == null && !d.over;
        }
        if (!blind && m.variant?.[r.role]) v.mine.variant = { rule: m.variantRule, lines: m.variant[r.role] }; // 大忠似奸变种规则提示
        if (d.mode === "shixin" && r.role === "教主" && hero?.name === BIZHONG_HERO && !d.over) // 蔽众:can=可发动 / swap=可交换失心身份 / done
          v.mine.bz = { stage: !r.bz ? "can" : r.bz.done ? "done" : "swap", target: r.bz?.target ?? null,
            lost: ent.filter(([, x]) => x.lost && !x.shown).map(([ln, x]) => ({ seat: ln, role: x.role })) };
      }
      seats[n] = v;
    }
    return { id: d.id, mode: d.mode, label: m.label, counts: d.counts, lost: ent.filter(([, r]) => r.lost).length, over: !!d.over, seats };
  }

  // 该设备看到的发将视图:自己持有的座位给全量候选;别人只见"几个坑 / 选没选"(君主选定后公开)
  _dealView(holds) {
    const d = this.deal; if (!d) return null;
    const seats = {}; let picked = 0, total = 0;
    if (d.phase === "ban") { // 临时 ban 阶段:自己的候选只给自己;谁 ban 了什么全场公开
      for (const n of d.prep.players.filter((x) => this.seats[x])) {
        total++; const p = d.ban.picked[n] || [], need = d.ban.n || 1; if (p.length >= need) picked++;
        seats[n] = { picked: p.length >= need, final: false, slotCount: 0, ban: p.length ? p.map((b) => ({ heroId: b.heroId, name: b.name })) : null, banLeft: need - p.length };
        if (holds.has(n)) seats[n].banCands = clone(d.ban.cands[n]);
      }
      return { phase: "ban", mode: d.mode, lordSeat: d.lordSeat, firstSeats: d.firstSeats, lordTitle: d.lordTitle ?? null, lordPicked: false, seats, picked, total, banK: d.ban.k, banN: d.ban.n || 1,
        poolLeft: 0, poolKey: d.poolKey ?? null, poolLabel: d.poolLabel ?? null, banned: [], excluded: d.excluded || null };
    }
    for (const [n, hand] of Object.entries(d.hands)) {
      if (!this.seats[n]) continue;
      total++; if (hand.pick) picked++;
      const mine = holds.has(Number(n));
      seats[n] = { picked: !!hand.pick, final: !!(hand.pick && hand.pick.final), slotCount: hand.slots.length };
      if (mine) { seats[n].slots = clone(hand.slots); seats[n].pick = hand.pick ? clone(hand.pick) : null; }
      else if (hand.pick && hand.pick.final) seats[n].pick = this.seats[n].hidden ? { heroId: null, name: "隐匿武将", final: true } : { heroId: hand.pick.heroId, name: hand.pick.name, final: true }; // 君主已亮出(隐匿武将不露名)
    }
    return { phase: d.phase || "pick", mode: d.mode, lordSeat: d.lordSeat,
      call: d.call ? { cand: d.call.cand, order: d.call.order, passed: d.call.passed, done: !!d.call.done, landlord: d.call.landlord ?? null, forced: !!d.call.forced } : null, firstSeats: d.firstSeats ?? (d.lordSeat != null ? [d.lordSeat] : []), lordTitle: d.lordTitle ?? null, lordPicked: d.lordPicked, seats, picked, total, poolLeft: d.pool.length, poolKey: d.poolKey ?? null, poolLabel: d.poolLabel ?? null,
      banned: (d.banned || []).map((b) => b.name), excluded: d.excluded || null };
  }

  // 立绘皮肤(公开:手机当武将牌用,全场看到的是同一张;只有持有者能换。skinId=OL 皮肤 id,null=默认立绘;合法性由客户端按 hero-skins.json 保证,服务端只收整数)
  setSkin(id, n, skinId) {
    n = Number(n);
    if (!this.devices[id]?.holds.has(n)) return { error: "NOT_HOLDER" };
    if (!this.seats[n].general) return { error: "NO_GENERAL" };
    if (skinId != null && !(Number.isInteger(skinId) && skinId > 0 && skinId < 1e8)) return { error: "BAD_SKIN" };
    this.seats[n].skin = skinId ?? null;
    return { ok: true };
  }
  // 隐匿武将登场(持有者点;首次受伤或自己回合开始时):亮明武将,体力上限/体力回到武将数值(受伤登场的那 1 点伤害之后再手动扣)
  revealHidden(id, n) {
    n = Number(n);
    if (!this.devices[id]?.holds.has(n)) return { error: "NOT_HOLDER" };
    const s = this.seats[n]; if (!s || !s.hidden) return { error: "NOT_HIDDEN" };
    s.hidden = false;
    const hp = Number(heroInfo(s.general)?.hp);
    if (Number.isFinite(hp) && hp > 0) { s.hpMax = hp; s.hp = hp; }
    return { ok: true, hp: s.hp };
  }
  // 神将自选势力(公开;RoomCore 不判是否神将,客户端只对 factionSelectable 的武将露出选择器)
  setFaction(id, n, faction) {
    n = Number(n);
    if (!this.devices[id]?.holds.has(n)) return { error: "NOT_HOLDER" };
    const ok = faction == null || ["魏", "蜀", "吴", "群", "晋"].includes(faction); // 神将自选势力(含晋,用户 2026-09-01 加)
    if (!ok) return { error: "BAD_FACTION" };
    this.seats[n].chosenFaction = faction ?? null;
    return { ok: true };
  }

  _log(ts, msg) { ts.log.unshift(msg); if (ts.log.length > 200) ts.log.pop(); }

  action(id, { targetSeat, bySeat, toolAction }) {
    const dev = this.devices[id];
    if (!dev) return { error: "NO_DEVICE" };
    const target = this.seats[targetSeat];
    if (!target?.general) return { error: "BAD_TARGET" };
    const ts = target.toolState;
    const t = toolAction.type;
    const iHold = (s) => dev.holds.has(s);
    const isLvbu = bySeat === targetSeat && iHold(bySeat); // 吕布本人(或代持吕布座位)

    // ───────── 全场状态面板(全公开,任意设备可改任意座位,无 holder 守卫)。与武将无关,置于工具分发之前 ─────────
    if (t === "panelSetHpMax" || t === "panelSetHp" || t === "panelToggle" || t === "panelSetDead" || t === "panelSetEquip" || t === "panelAbolish" || t === "panelSetLord" || t === "panelToggleJudge") {
      const clampInt = (v, lo, hi) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo; };
      const effMax = () => target.hpMax == null ? null : target.hpMax + (target.lordBonus ? 1 : 0); // 有效上限=基础+君主加成
      const EQ_SLOTS = ["weapon", "armor", "atkHorse", "defHorse", "treasure"];
      if (t === "panelSetHpMax") { // 播种/调基础体力上限:hp 首次播种=有效上限;调低时夹住
        target.hpMax = clampInt(toolAction.hp, 1, 20);
        const em = effMax();
        target.hp = (target.hp == null) ? em : Math.min(target.hp, em);
        return { ok: true };
      }
      if (t === "panelSetHp") { // 绝对置数当前血(0..有效上限)
        target.hp = clampInt(toolAction.hp, 0, effMax() ?? 20);
        return { ok: true };
      }
      if (t === "panelSetLord") { // 主公/地主/无间道主帅 +1 体力上限
        const was = target.lordBonus; target.lordBonus = !!toolAction.on;
        if (target.hp != null) {
          if (target.lordBonus && !was) target.hp = Math.min(target.hp + 1, effMax());       // 开启→当前血也+1(起始满)
          else if (!target.lordBonus && was) target.hp = Math.min(target.hp, effMax());        // 关闭→夹回
        }
        return { ok: true };
      }
      if (t === "panelToggle") { // 翻面/连环 布尔切换(横置并入连环)
        const f = toolAction.flag;
        if (f !== "flipped" && f !== "chained") return { error: "BAD_FLAG" };
        target[f] = !target[f];
        return { ok: true };
      }
      if (t === "panelSetDead") { target.dead = !!toolAction.dead; return { ok: true }; } // 阵亡/复生(手动确认)
      if (t === "panelSetEquip") { // 装备槽:slot∈5槽;card={name,suit,rank,type,range?}或 null 卸下
        const slot = toolAction.slot; if (!EQ_SLOTS.includes(slot)) return { error: "BAD_SLOT" };
        target[slot] = toolAction.card || null;
        return { ok: true };
      }
      if (t === "panelAbolish") { // 废除/恢复某装备槽或判定区(张绣/刘宏等)
        const slot = toolAction.slot; if (!EQ_SLOTS.includes(slot) && slot !== "judgment") return { error: "BAD_SLOT" };
        if (!target.abolished) target.abolished = {};
        if (toolAction.on) target.abolished[slot] = true; else delete target.abolished[slot];
        return { ok: true };
      }
      if (t === "panelToggleJudge") { // 判定区:乐/兵/闪电 加或移(同名不叠,toggle)
        const JK = ["乐不思蜀", "兵粮寸断", "闪电"];
        const k = toolAction.kind; if (!JK.includes(k)) return { error: "BAD_JUDGE" };
        if (!Array.isArray(target.judgments)) target.judgments = [];
        const i = target.judgments.indexOf(k);
        if (i >= 0) target.judgments.splice(i, 1); else target.judgments.push(k);
        return { ok: true };
      }
    }

    // ───────── 神典韦:挈挟 roll 池(全公开生成器)。抽 5 在 DO 跑(可 seed 复现),神典韦选任意张当武器 ─────────
    if (target.general === "dianwei") {
      const dSeat = targetSeat;
      const isDw = bySeat === dSeat && iHold(dSeat); // 神典韦本人(或代持)
      if (t === "qiexie") { // 挈挟:抽 5 张
        if (!isDw) return { error: "NOT_DW_ACTION" };
        ts.rolled = rollQiexie(this.rng);
        this._log(ts, `挈挟抽出:${ts.rolled.map((p) => p.name).join("、")}`);
        return { ok: true };
      }
      if (t === "equipToggle") { // 装备/卸下一张武器。卸下随时可(即便已不在本轮抽牌里);装备须来自本轮抽出的 5 张且未满栏
        if (!isDw) return { error: "NOT_DW_ACTION" };
        const at = ts.weapons.findIndex((w) => w.name === toolAction.name);
        if (at >= 0) { const c = ts.weapons[at]; ts.weapons.splice(at, 1); this._log(ts, `卸下武器【${c.name}】`); return { ok: true }; }
        const card = (ts.rolled || []).find((p) => p.name === toolAction.name);
        if (!card) return { error: "NOT_ROLLED" };
        if (ts.weapons.length >= ts.slots) return { error: "SLOTS_FULL" };
        ts.weapons.push(card); this._log(ts, `装备武器【${card.name}】(范围${card.range})`);
        return { ok: true };
      }
      if (t === "equipCard") { // 装备/卸下一把源生武器到武器栏(神典韦可用常规军争武器,主/副栏皆可,与武将牌共用 ≤slots)。card={name,suit,rank,range}
        if (!isDw) return { error: "NOT_DW_ACTION" };
        const c = toolAction.card; if (!c || !c.name) return { error: "BAD_CARD" };
        const ck = `${c.name}|${c.suit}|${c.rank}`;
        const at = ts.weapons.findIndex((w) => w.kind === "card" && `${w.name}|${w.suit}|${w.rank}` === ck);
        if (at >= 0) { ts.weapons.splice(at, 1); this._log(ts, `卸下源生武器【${c.name}】`); return { ok: true }; } // 再点=卸下(toggle)
        if (ts.weapons.length >= ts.slots) return { error: "SLOTS_FULL" };
        ts.weapons.push({ name: c.name, suit: c.suit, rank: c.rank, range: Number(c.range) || 1, kind: "card" }); // kind:"card" 区分武将牌(武将无 kind);去重/panel 读同一 weapons[]
        this._log(ts, `装备源生武器【${c.name}】(范围${Number(c.range) || 1})`);
        return { ok: true };
      }
      if (t === "clearWeapons") { if (!isDw) return { error: "NOT_DW_ACTION" }; ts.weapons = []; return { ok: true }; }
      if (t === "newTurn") { // 下一轮准备阶段:清掉本次抽的 5 张(武器保留),轮次+1
        if (!isDw) return { error: "NOT_DW_ACTION" };
        ts.round++; ts.rolled = null; this._log(ts, `进入第${ts.round}轮准备阶段`);
        return { ok: true };
      }
      if (t === "resetGame") { if (!isDw) return { error: "NOT_DW_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 族王明山:剩墨台账(全公开计数器,无随机)。记录已以此法选过的点数 + 已以此法使用过的基本牌 ─────────
    if (target.general === "wangmingshan") {
      const wSeat = targetSeat;
      const isWms = bySeat === wSeat && iHold(wSeat); // 族王明山本人(或代持)
      const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
      const BASICS = ["杀", "闪", "桃", "酒"];
      const toggle = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) { arr.splice(i, 1); return false; } arr.push(v); return true; };
      if (t === "wmsToggleRank") { // 点数 A~K:标记/取消"已以此法选择过"
        if (!isWms) return { error: "NOT_WMS_ACTION" };
        const r = String(toolAction.rank); if (!RANKS.includes(r)) return { error: "BAD_RANK" };
        if (!Array.isArray(ts.usedRanks)) ts.usedRanks = [];
        const on = toggle(ts.usedRanks, r);
        this._log(ts, `剩墨点数 ${r} ${on ? "已用" : "撤销"}`);
        return { ok: true, on };
      }
      if (t === "wmsToggleBasic") { // 基本牌 杀/闪/桃/酒:标记/取消"已以此法使用过"
        if (!isWms) return { error: "NOT_WMS_ACTION" };
        const b = String(toolAction.basic); if (!BASICS.includes(b)) return { error: "BAD_BASIC" };
        if (!Array.isArray(ts.usedBasics)) ts.usedBasics = [];
        const on = toggle(ts.usedBasics, b);
        this._log(ts, `剩墨基本牌【${b}】${on ? "已用" : "撤销"}`);
        return { ok: true, on };
      }
      if (t === "wmsSetRank") { // 弹雀:记录"上一张使用牌的点数",并算出本次 X=两点数之差(跨回合有效)
        if (!isWms) return { error: "NOT_WMS_ACTION" };
        const r = String(toolAction.rank); if (!RANKS.includes(r)) return { error: "BAD_RANK" };
        const val = (x) => RANKS.indexOf(x) + 1; // A=1 … K=13
        const prev = ts.lastRank ?? null;
        ts.lastDiff = prev == null ? null : Math.abs(val(r) - val(prev));
        ts.lastRank = r;
        this._log(ts, prev == null
          ? `弹雀:记下点数 ${r}(此前无点数,本次不能发动)`
          : `弹雀:${prev} → ${r},X=${ts.lastDiff}${ts.lastDiff === 0 ? "(为0,不能发动)" : `(可对体力值或手牌数为 ${ts.lastDiff} 的角色造成1点伤害)`}`);
        return { ok: true, diff: ts.lastDiff };
      }
      if (t === "wmsClearRank") { // 剩墨印出的牌无点数 → 清空上一张点数
        if (!isWms) return { error: "NOT_WMS_ACTION" };
        ts.lastRank = null; ts.lastDiff = null;
        this._log(ts, "弹雀:清空上一张点数(剩墨印牌无点数)");
        return { ok: true };
      }
      if (t === "newTurn") { if (!isWms) return { error: "NOT_WMS_ACTION" }; ts.round++; this._log(ts, `进入第${ts.round}轮(台账保留,剩墨每轮限一次)`); return { ok: true }; }
      if (t === "resetGame") { if (!isWms) return { error: "NOT_WMS_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 李傕:狼袭(全公开生成器)。掷 0~2 随机伤害,在 DO 跑(可 seed 复现) ─────────
    if (target.general === "lijue") {
      const lSeat = targetSeat;
      const isLi = bySeat === lSeat && iHold(lSeat); // 李傕本人(或代持)
      if (t === "langxi") {
        if (!isLi) return { error: "NOT_LIJUE_ACTION" };
        const dmg = Math.floor(this.rng() * 3); // 0/1/2 等概率
        ts.lastRoll = dmg;
        this._log(ts, `狼袭掷出 ${dmg} 点伤害`);
        return { ok: true, dmg };
      }
      if (t === "newTurn") { if (!isLi) return { error: "NOT_LIJUE_ACTION" }; ts.round++; ts.lastRoll = null; this._log(ts, `进入第${ts.round}轮`); return { ok: true }; }
      if (t === "resetGame") { if (!isLi) return { error: "NOT_LIJUE_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 族陆郁生:拾昔台账(全公开,无随机)。每个花色记录"首次使用的单目标普通锦囊"牌名;
    // 记录后锁定(首次语义),之后该花色所有牌都可当记录牌用 ─────────
    if (target.general === "zuluyusheng") {
      const lSeat = targetSeat;
      const isLys = bySeat === lSeat && iHold(lSeat); // 族陆郁生本人(或代持)
      const SUITS = ["S", "H", "C", "D"];
      const SN = { S: "黑桃", H: "红桃", C: "梅花", D: "方块" };
      if (t === "sxRecord") { // 记录某花色的首张单目标普通锦囊
        if (!isLys) return { error: "NOT_LYS_ACTION" };
        const su = String(toolAction.suit);
        if (!SUITS.includes(su)) return { error: "BAD_SUIT" };
        if (!ts.records) ts.records = { S: null, H: null, C: null, D: null };
        if (ts.records[su]) return { error: "ALREADY_RECORDED" }; // 首次语义:已记录不可覆盖(要改先清除)
        const nm = String(toolAction.cardName || "").trim().slice(0, 12);
        if (!nm) return { error: "NEED_CARD_NAME" };
        ts.records[su] = nm;
        this._log(ts, `拾昔记录:${SN[su]} → 【${nm}】`);
        return { ok: true };
      }
      if (t === "sxClear") { // 清除某花色记录(纠错用;线下若判定记错了)
        if (!isLys) return { error: "NOT_LYS_ACTION" };
        const su = String(toolAction.suit);
        if (!SUITS.includes(su)) return { error: "BAD_SUIT" };
        if (!ts.records || !ts.records[su]) return { error: "NOT_RECORDED" };
        const old = ts.records[su];
        ts.records[su] = null;
        this._log(ts, `清除记录:${SN[su]} (原【${old}】)`);
        return { ok: true };
      }
      if (t === "resetGame") { if (!isLys) return { error: "NOT_LYS_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 每轮花色台账(谋小乔/族荀采/谋董卓 共用;配置见 SUIT_TRACK_TOOLS)─────────
    if (SUIT_TRACK_TOOLS[target.general]) {
      const cfg = SUIT_TRACK_TOOLS[target.general], sSeat = targetSeat;
      const isMe = bySeat === sSeat && iHold(sSeat);
      if (!ts.used) ts.used = { S: false, H: false, C: false, D: false };
      if (t === "stToggle") { // 勾/取消 本轮某花色已用(取消=纠错)
        if (!isMe) return { error: "NOT_OWNER_ACTION" };
        const su = String(toolAction.suit);
        if (!(su in SUIT_CN)) return { error: "BAD_SUIT" };
        ts.used[su] = !ts.used[su];
        const all = Object.values(ts.used).every(Boolean);
        this._log(ts, `第${ts.round || 1}${cfg.period || "轮"} ${SUIT_CN[su]} ${ts.used[su] ? "已" + cfg.verb : "取消(纠错)"}${all && cfg.allDone ? " · " + cfg.allDone : ""}`);
        return { ok: true, all };
      }
      if (t === "stOnce") { // 「每轮限一次」那条(谋小乔绝颜)勾/取消
        if (!isMe) return { error: "NOT_OWNER_ACTION" };
        if (!cfg.once) return { error: "UNKNOWN_ACTION" };
        ts.once = !ts.once;
        this._log(ts, `第${ts.round || 1}${cfg.period || "轮"} ${cfg.once} ${ts.once ? "已用" : "取消(纠错)"}`);
        return { ok: true };
      }
      if (t === "newRound") { // 新一轮:四花色重开
        if (!isMe) return { error: "NOT_OWNER_ACTION" };
        ts.round = (ts.round || 1) + 1; ts.used = { S: false, H: false, C: false, D: false }; ts.once = false;
        this._log(ts, `第${ts.round}${cfg.period || "轮"}开始:花色全部重开`);
        return { ok: true };
      }
      if (t === "resetGame") { if (!isMe) return { error: "NOT_OWNER_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 神张角:异兆「黄」计数器(全公开)。使用/打出牌结算后获得等同点数的「黄」;十位数因此改变 → 摸一张。
    // 肆军(准备阶段「黄」>牌堆数时弃置所有「黄」)只提供「弃置所有黄」清零;牌堆数线下自己数 ─────────
    if (target.general === "shenzhangjiao") {
      const zSeat = targetSeat;
      const isZj = bySeat === zSeat && iHold(zSeat);
      if (!ts.hist) ts.hist = [];
      const RK = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
      if (t === "yzAdd") { // {rank:1..13}
        if (!isZj) return { error: "NOT_ZJ_ACTION" };
        const r = Number(toolAction.rank);
        if (!Number.isInteger(r) || r < 1 || r > 13) return { error: "BAD_RANK" };
        const prev = ts.huang || 0, next = prev + r;
        const draw = Math.floor(prev / 10) !== Math.floor(next / 10);
        ts.huang = next; ts.lastDraw = draw;
        ts.hist.push({ rank: r, prev }); if (ts.hist.length > 100) ts.hist.shift();
        this._log(ts, `+${r}(${RK[r]}):黄 ${prev} → ${next}${draw ? " · 十位数变了,摸一张" : ""}`);
        return { ok: true, huang: next, draw };
      }
      if (t === "yzUndo") { // 撤销最近一次
        if (!isZj) return { error: "NOT_ZJ_ACTION" };
        const last = ts.hist.pop(); if (!last) return { error: "NOTHING_TO_UNDO" };
        ts.huang = last.prev; ts.lastDraw = null;
        this._log(ts, `撤销 +${last.rank}:黄 → ${last.prev}`);
        return { ok: true };
      }
      if (t === "yzSet") { // 手动校正 {n}
        if (!isZj) return { error: "NOT_ZJ_ACTION" };
        const n = Number(toolAction.n);
        if (!Number.isInteger(n) || n < 0 || n > 999) return { error: "BAD_COUNT" };
        this._log(ts, `手动校正:黄 ${ts.huang || 0} → ${n}`);
        ts.huang = n; ts.lastDraw = null; ts.hist = [];
        return { ok: true };
      }
      if (t === "sjClear") { // 肆军:弃置所有「黄」
        if (!isZj) return { error: "NOT_ZJ_ACTION" };
        this._log(ts, `肆军:弃置所有黄(原 ${ts.huang || 0})`);
        ts.huang = 0; ts.lastDraw = null; ts.hist = [];
        return { ok: true };
      }
      if (t === "resetGame") { if (!isZj) return { error: "NOT_ZJ_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 谢灵毓:元嫡 牌名组台账(全公开)。勾「已进入过弃牌堆」的牌名,**跨回合累计**(用户 2026-12-05 更正:第一回合进了杀闪、
    // 第二回合进了桃 → 第二回合摸牌),组内全勾 → 摸一张并清空重计;每回合至多摸一次(drawn),本回合摸过之后又集齐的留到之后的回合(ydClaim);
    // 之后若满足条件可移除一个牌名(组剩 >1 时),技能描述随之改写(客户端按 names 生成) ─────────
    if (target.general === "xielingyu") {
      const xSeat = targetSeat;
      const isXly = bySeat === xSeat && iHold(xSeat);
      if (!ts.names) ts.names = ["杀", "闪", "桃"];
      if (!ts.seen) ts.seen = []; if (!ts.removed) ts.removed = [];
      const nm = String(toolAction.name || "");
      const xlyDraw = () => { ts.drawn = true; ts.seen = []; this._log(ts, `【${ts.names.join("】【")}】均已进入过弃牌堆 → 摸一张(记录清空,重新累计)`); };
      if (t === "ydMark") { // 勾/取消 该牌名已进入过弃牌堆(跨回合保留)
        if (!isXly) return { error: "NOT_XLY_ACTION" };
        if (!ts.names.includes(nm)) return { error: "BAD_NAME" };
        if (ts.seen.includes(nm)) ts.seen = ts.seen.filter((x) => x !== nm);
        else ts.seen.push(nm);
        const all = ts.names.every((x) => ts.seen.includes(x));
        const drew = all && !ts.drawn;
        if (drew) xlyDraw();
        return { ok: true, all, drew };
      }
      if (t === "ydClaim") { // 已集齐但当时本回合摸过了 → 之后的回合再有组内的牌进入弃牌堆时摸一张
        if (!isXly) return { error: "NOT_XLY_ACTION" };
        if (ts.drawn) return { error: "DRAWN_THIS_TURN" };
        if (!ts.names.every((x) => ts.seen.includes(x))) return { error: "NOT_ALL" };
        xlyDraw();
        return { ok: true, drew: true };
      }
      if (t === "ydRemove") { // 移除一个牌名(组内须剩 >1)
        if (!isXly) return { error: "NOT_XLY_ACTION" };
        if (!ts.names.includes(nm)) return { error: "BAD_NAME" };
        if (ts.names.length <= 1) return { error: "LAST_NAME" };
        ts.names = ts.names.filter((x) => x !== nm); ts.seen = ts.seen.filter((x) => x !== nm); ts.removed.push(nm);
        this._log(ts, `元嫡:移除牌名【${nm}】,现为【${ts.names.join("】【")}】`);
        return { ok: true };
      }
      if (t === "ydRestore") { // 纠错:放回一个已移除的牌名
        if (!isXly) return { error: "NOT_XLY_ACTION" };
        if (!ts.removed.includes(nm)) return { error: "BAD_NAME" };
        ts.removed = ts.removed.filter((x) => x !== nm); ts.names = ["杀", "闪", "桃"].filter((x) => ts.names.includes(x) || x === nm);
        this._log(ts, `放回牌名【${nm}】(纠错),现为【${ts.names.join("】【")}】`);
        return { ok: true };
      }
      if (t === "newTurn") { if (!isXly) return { error: "NOT_XLY_ACTION" }; ts.drawn = false; this._log(ts, "新回合:本回合可再摸一次(已勾的牌名保留)"); return { ok: true }; }
      if (t === "resetGame") { if (!isXly) return { error: "NOT_XLY_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 贾充:凶竖(秘密猜测)。发动=展示目标一张手牌(公开)+ 秘密猜"此阶段是否使用同名牌";
    // 猜测锁定不可改、仅贾充可见(VISIBILITY.guess=ownerSeatOnly);阶段结束点揭晓→公开猜测+实际+对错 ─────────
    // ───────── 周群:天候 当前天气台账(全公开)。准备阶段展示牌堆顶 → 按花色令一名角色获得天气技能直到周群下一准备阶段 ─────────
    if (target.general === "zhouqun") {
      const zSeat = targetSeat, isZq = bySeat === zSeat && iHold(zSeat);
      const WX = { H: "烈暑", D: "凝雾", S: "骤雨", C: "严霜" }, SC = { H: "红桃", D: "方片", S: "黑桃", C: "梅花" };
      if (t === "zqSet") { // {suit, targetSeat}
        if (!isZq) return { error: "NOT_ZQ_ACTION" };
        const su = String(toolAction.suit), tg = Number(toolAction.targetSeat);
        if (!WX[su]) return { error: "BAD_SUIT" };
        if (!this.seats[tg]) return { error: "BAD_SEAT" };
        ts.suit = su; ts.holder = tg;
        this._log(ts, `天候:${SC[su]} → 座位 ${tg} 获得〖${WX[su]}〗(至周群下一准备阶段)`);
        return { ok: true };
      }
      if (t === "zqClear") { if (!isZq) return { error: "NOT_ZQ_ACTION" }; ts.suit = null; ts.holder = null; this._log(ts, "天候:天气结束(周群准备阶段)"); return { ok: true }; }
      if (t === "resetGame") { if (!isZq) return { error: "NOT_ZQ_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 界左慈:化身(半私密生成器)。化身牌明细仅左慈本人/代持可见(他人只见张数);展示中的化身 + 所获技能 + 势力/性别全场公开。
    //   抽牌在 DO 跑(可 seed 复现):从 HUASHEN_POOL 里排除已有的化身和在场武将。log 只记张数不记牌名。 ─────────
    if (target.general === "jiezuoci") {
      const zSeat = targetSeat, isZc = bySeat === zSeat && iHold(zSeat);
      if (!Array.isArray(ts.cards)) ts.cards = [];
      const byId = (hid) => HUASHEN_POOL.find((h) => h.id === Number(hid)) || null;
      const draw = (n, skip = []) => { // 抽 n 张新化身;skip = 这次刚移去的(不立刻抽回来)
        const inPlay = new Set(Object.values(this.seats).map((s) => s.general).filter(Boolean));
        const no = new Set([...ts.cards, ...skip].map(Number));
        const cand = HUASHEN_POOL.filter((h) => !no.has(h.id) && !inPlay.has(h.gid));
        const got = [];
        for (let i = 0; i < n && cand.length; i++) got.push(cand.splice(Math.floor(this.rng() * cand.length), 1)[0].id);
        ts.cards.push(...got); ts.total = (ts.total || 0) + got.length;
        return got;
      };
      if (t === "hsDraw") { // {n}:游戏开始 3 张(仅当还没有化身牌);新生 1 张
        if (!isZc) return { error: "NOT_ZC_ACTION" };
        const init = ts.cards.length === 0 && Number(toolAction.n) === 3;
        const got = draw(init ? 3 : 1);
        if (!got.length) return { error: "HUASHEN_EMPTY" };
        this._log(ts, init ? `化身:游戏开始,获得 ${got.length} 张化身牌` : `新生:获得 ${got.length} 张新化身牌(现有 ${ts.cards.length} 张)`);
        return { ok: true, got: got.length };
      }
      if (t === "hsShow") { // {heroId, skill}:展示一张化身并获得其一个技能;势力 / 性别视为与之相同(势力写 seat.chosenFaction)
        if (!isZc) return { error: "NOT_ZC_ACTION" };
        const hid = Number(toolAction.heroId), h = byId(hid), sk = String(toolAction.skill || "");
        if (!h || !ts.cards.includes(hid)) return { error: "NOT_YOUR_HUASHEN" };
        if (!h.skills.includes(sk)) return { error: "BAD_HUASHEN_SKILL" };
        if (ts.shown === hid && ts.skill === sk) return { error: "SAME_HUASHEN" };
        ts.shown = hid; ts.skill = sk;
        target.chosenFaction = h.faction || null;
        this._log(ts, `化身:展示「${h.name}」,获得〖${sk}〗(${h.faction}势力 · ${h.female ? "女" : "男"}性)`);
        return { ok: true };
      }
      if (t === "hsReplace") { // {remove:[heroId]}:移去至多两张(不能是展示中的那张),获得等量新化身
        if (!isZc) return { error: "NOT_ZC_ACTION" };
        const rm = [...new Set((Array.isArray(toolAction.remove) ? toolAction.remove : []).map(Number))];
        if (rm.length < 1 || rm.length > 2) return { error: "BAD_HUASHEN_COUNT" };
        if (rm.some((x) => !ts.cards.includes(x))) return { error: "NOT_YOUR_HUASHEN" };
        if (rm.includes(ts.shown)) return { error: "HUASHEN_SHOWN" };
        ts.cards = ts.cards.filter((x) => !rm.includes(x));
        const got = draw(rm.length, rm);
        this._log(ts, `化身:移去 ${rm.length} 张,获得 ${got.length} 张新化身牌(现有 ${ts.cards.length} 张)`);
        return { ok: true, got: got.length };
      }
      if (t === "resetGame") { if (!isZc) return { error: "NOT_ZC_ACTION" }; target.chosenFaction = null; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 孟达:苟得「变更势力」。在 app 里切换当前势力(seat.chosenFaction;null=回本势力蜀),全公开 ─────────
    if (target.general === "mengda") {
      const mSeat = targetSeat, isMd = bySeat === mSeat && iHold(mSeat);
      if (t === "mdFaction") { // {faction: 魏|蜀|吴|群|晋|null}
        if (!isMd) return { error: "NOT_MD_ACTION" };
        const f = toolAction.faction == null || toolAction.faction === "" ? null : String(toolAction.faction);
        if (f != null && !["魏", "蜀", "吴", "群", "晋"].includes(f)) return { error: "BAD_FACTION" };
        const prev = target.chosenFaction || "蜀";
        target.chosenFaction = f;
        ts.switches = (ts.switches || 0) + 1;
        this._log(ts, `苟得:势力 ${prev} → ${f || "蜀(本势力)"}`);
        return { ok: true, faction: f };
      }
      if (t === "resetGame") { if (!isMd) return { error: "NOT_MD_ACTION" }; target.chosenFaction = null; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 戏志才:先辅(秘密目标)。游戏开始时秘密选一名其他角色,锁定不可改;目标受伤后戏志才点「公开」全场可见。log 措辞不泄露目标 ─────────
    if (target.general === "xizhicai") {
      const xSeat = targetSeat;
      const isXz = bySeat === xSeat && iHold(xSeat);
      if (!ts.target) ts.target = {};
      if (t === "xfChoose") { // {targetSeat} 秘密选定,一次性
        if (!isXz) return { error: "NOT_XZ_ACTION" };
        if (ts.target.seat != null) return { error: "ALREADY_CHOSEN" };
        const tg = Number(toolAction.targetSeat);
        if (!this.seats[tg] || tg === xSeat) return { error: "BAD_SEAT" };
        ts.target = { seat: tg };
        this._log(ts, "先辅:已秘密选定目标(公开前只有戏志才看得到)");
        return { ok: true };
      }
      if (t === "xfReveal") { // 目标受伤后公开
        if (!isXz) return { error: "NOT_XZ_ACTION" };
        if (ts.target.seat == null) return { error: "NOT_CHOSEN" };
        if (ts.revealed != null) return { error: "ALREADY_REVEALED" };
        ts.revealed = ts.target.seat;
        this._log(ts, `先辅公开:目标是座位 ${ts.revealed}`);
        return { ok: true, revealed: ts.revealed };
      }
      if (t === "xfClear") { // 纠错:公开前可清掉重选
        if (!isXz) return { error: "NOT_XZ_ACTION" };
        if (ts.revealed != null) return { error: "ALREADY_REVEALED" };
        ts.target = {};
        this._log(ts, "先辅:清除选定(纠错),可重选");
        return { ok: true };
      }
      if (t === "resetGame") { if (!isXz) return { error: "NOT_XZ_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    if (target.general === "jiachong") {
      const jSeat = targetSeat;
      const isJc = bySeat === jSeat && iHold(jSeat); // 贾充本人(或代持)
      const GUESS = ["use", "noUse"];
      if (t === "xsStart") { // 发动凶竖:{targetSeat, cardName}。X=本轮此前发动次数(弃牌成本,线下自行弃)
        if (!isJc) return { error: "NOT_JC_ACTION" };
        const tg = Number(toolAction.targetSeat);
        if (!this.seats[tg]) return { error: "BAD_SEAT" };
        if (tg === jSeat) return { error: "CANT_TARGET_SELF" };
        if (ts.pending) return { error: "ALREADY_PENDING" };
        const nm = String(toolAction.cardName || "").trim().slice(0, 12);
        if (!nm) return { error: "NEED_CARD_NAME" };
        const cost = ts.usedThisRound || 0; // 发动前的次数=本次弃牌数
        ts.pending = { targetSeat: tg, cardName: nm, cost };
        ts.guess = {};                       // 清空上次猜测(ownerSeatOnly)
        ts.usedThisRound = cost + 1;
        this._log(ts, `凶竖发动:对座位${tg} 展示【${nm}】(本次需弃 ${cost} 张)`);
        return { ok: true, cost };
      }
      if (t === "xsGuess") { // 秘密猜测,一旦选定不可更换
        if (!isJc) return { error: "NOT_JC_ACTION" };
        if (!ts.pending) return { error: "NO_PENDING" };
        if (ts.guess && ts.guess.g) return { error: "ALREADY_GUESSED" }; // 锁定
        const g = String(toolAction.g);
        if (!GUESS.includes(g)) return { error: "BAD_GUESS" };
        ts.guess = { g };
        this._log(ts, `已秘密猜测(内容仅你可见,揭晓前全场不可见)`);
        return { ok: true };
      }
      if (t === "xsReveal") { // 阶段结束揭晓:{actual} 实际是否使用同名牌 → 算对错并公开
        if (!isJc) return { error: "NOT_JC_ACTION" };
        if (!ts.pending) return { error: "NO_PENDING" };
        const g = ts.guess && ts.guess.g;
        if (!g) return { error: "NO_GUESS" };
        const actual = String(toolAction.actual);
        if (!GUESS.includes(actual)) return { error: "BAD_ACTUAL" };
        const correct = g === actual;
        const p = ts.pending;
        ts.lastReveal = { targetSeat: p.targetSeat, cardName: p.cardName, guess: g, actual, correct };
        ts.pending = null; ts.guess = {};
        this._log(ts, `揭晓:猜「${g === "use" ? "会用" : "不用"}」实际「${actual === "use" ? "用了" : "没用"}」→ ${correct ? `猜对,对座位${p.targetSeat}造成1点伤害` : `猜错,你获得【${p.cardName}】`}`);
        return { ok: true, correct };
      }
      if (t === "xsCancel") { // 误操作撤销(不退还本轮计数,线下自行约定)
        if (!isJc) return { error: "NOT_JC_ACTION" };
        if (!ts.pending) return { error: "NO_PENDING" };
        ts.pending = null; ts.guess = {};
        this._log(ts, "撤销本次凶竖");
        return { ok: true };
      }
      if (t === "newRound") { // 新一轮:弃牌成本 X 归零(X 按"本轮"计)
        if (!isJc) return { error: "NOT_JC_ACTION" };
        ts.round++; ts.usedThisRound = 0;
        this._log(ts, `进入第${ts.round}轮(弃牌成本归零)`);
        return { ok: true };
      }
      if (t === "resetGame") { if (!isJc) return { error: "NOT_JC_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 谋程昱:胆持(跨座位秘密选择)。每回合限一次,距离1以内的角色受到伤害后,程昱发动 → 【受伤角色本人】在其 UI
    // 秘密选一个类型(基本/锦囊/装备,锁定不可改)→ 伤害来源本回合使用下一张牌后,【受伤角色本人】点公开 → 程昱录入来源所用牌类型:
    // 视为使用【无中生有】;类型不同则可额外视为使用【杀】。回合结束程昱点「清空重来」(pending 存在即本回合已发动)─────────
    if (target.general === "mouchengyu") {
      const cSeat = targetSeat;
      const isCy = bySeat === cSeat && iHold(cSeat); // 谋程昱本人(或代持)
      const TYPES = { basic: "基本牌", trick: "锦囊牌", equip: "装备牌" };
      if (t === "dcStart") { // 发动胆持:{targetSeat 受伤角色(可为自己), sourceSeat? 伤害来源(可不指定)}
        if (!isCy) return { error: "NOT_CY_ACTION" };
        if (ts.pending) return { error: "ALREADY_PENDING" }; // 每回合限一次:回合结束清空后才能再发动
        const tg = Number(toolAction.targetSeat);
        if (!this.seats[tg]?.general) return { error: "BAD_SEAT" };
        const srcRaw = toolAction.sourceSeat;
        const src = srcRaw == null || srcRaw === "" ? null : Number(srcRaw);
        if (src != null && !this.seats[src]) return { error: "BAD_SOURCE" };
        ts.pending = { targetSeat: tg, sourceSeat: src, revealed: false };
        ts.choice = {}; ts.settle = null;
        this._log(ts, `胆持发动:座位${tg} 受到伤害${src != null ? `(来源 座位${src})` : ""},由其秘密选择一个类型`);
        return { ok: true };
      }
      if (t === "dcChoose") { // 受伤角色本人秘密选择,选定锁定
        const p = ts.pending;
        if (!p) return { error: "NO_PENDING" };
        if (bySeat !== p.targetSeat || !iHold(bySeat)) return { error: "NOT_DC_TARGET" };
        if (p.revealed) return { error: "ALREADY_REVEALED" };
        if (ts.choice && ts.choice.c) return { error: "ALREADY_CHOSEN" };
        const c = String(toolAction.c);
        if (!TYPES[c]) return { error: "BAD_TYPE" };
        ts.choice = { c };
        this._log(ts, `座位${p.targetSeat} 已秘密选择类型`); // ⚠ 不写内容
        return { ok: true };
      }
      // 公开权归【受伤角色本人】(而非程昱):程昱看不到内容,若由他按,误触泄露的是他自己都不知道的信息,
      // 且正好泄露给还没出下一张牌的伤害来源。对方迟迟不公开时程昱可用 dcReset 清空重来,不会死锁。
      if (t === "dcReveal") { // 伤害来源使用下一张牌后,受伤角色本人公开
        const p = ts.pending;
        if (!p) return { error: "NO_PENDING" };
        if (bySeat !== p.targetSeat || !iHold(bySeat)) return { error: "NOT_DC_TARGET" };
        if (!ts.choice || !ts.choice.c) return { error: "NO_CHOICE" };
        if (p.revealed) return { error: "ALREADY_REVEALED" };
        p.revealed = true;
        this._log(ts, `公开:座位${p.targetSeat} 选择了「${TYPES[ts.choice.c]}」`);
        return { ok: true, c: ts.choice.c };
      }
      if (t === "dcSettle") { // 录入伤害来源所用牌的类型 → 结算(可重录纠错)
        if (!isCy) return { error: "NOT_CY_ACTION" };
        const p = ts.pending;
        if (!p || !p.revealed) return { error: "NOT_REVEALED" };
        const actual = String(toolAction.actual);
        if (!TYPES[actual]) return { error: "BAD_TYPE" };
        const diff = actual !== ts.choice.c;
        ts.settle = { actual, diff };
        this._log(ts, `结算:来源使用「${TYPES[actual]}」→ 视为使用【无中生有】${diff ? ";类型不同,可额外视为使用【杀】" : ";类型相同,无额外【杀】"}`);
        return { ok: true, diff };
      }
      if (t === "dcReset") { // 回合结束:清空重来(保留记录)
        if (!isCy) return { error: "NOT_CY_ACTION" };
        const log = ts.log || [];
        target.toolState = initToolState(target.general);
        target.toolState.log = log;
        this._log(target.toolState, "回合结束,胆持清空");
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 曹婴:伏间(全公开生成器)。OL增强版=随机观看"手牌数不是全场唯一最多"的一名其他角色手牌。
    // 曹婴输入唯一手牌最多的座位号(平手/无则 null),DO 从「登记武将且未阵亡、非曹婴、非唯一最多」座位里随机出观看目标(可 seed 复现) ─────────
    if (target.general === "caoying") {
      const cSeat = targetSeat;
      const isCy = bySeat === cSeat && iHold(cSeat); // 曹婴本人(或代持)
      if (t === "fujian") { // { maxSeat: 座位号|null, phase: "prep"|"end" }
        if (!isCy) return { error: "NOT_CY_ACTION" };
        const maxSeat = toolAction.maxSeat == null ? null : Number(toolAction.maxSeat);
        if (maxSeat != null && !this.seats[maxSeat]) return { error: "BAD_SEAT" };
        const phase = toolAction.phase === "end" ? "end" : "prep";
        // 候选池:登记了武将且未阵亡的其他座位;唯一最多者排除(maxSeat=曹婴自己等价于只排自己)
        const pool = Object.values(this.seats)
          .filter((s) => s.general && s.general !== "none" && !s.dead && s.seatNo !== cSeat && s.seatNo !== maxSeat)
          .map((s) => s.seatNo);
        const phTxt = phase === "end" ? "结束阶段" : "准备阶段";
        const maxTxt = maxSeat == null ? "无唯一最多(平手)" : `唯一最多=座位${maxSeat}`;
        if (!pool.length) {
          ts.lastPeek = { phase, maxSeat, target: null };
          this._log(ts, `伏间(${phTxt}):${maxTxt},无合法目标`);
          return { ok: true, target: null };
        }
        const target2 = pool[Math.floor(this.rng() * pool.length)];
        ts.lastPeek = { phase, maxSeat, target: target2 };
        this._log(ts, `伏间(${phTxt}):${maxTxt},随机命中 座位${target2}(候选 ${pool.join("/")})`);
        return { ok: true, target: target2 };
      }
      if (t === "newTurn") { if (!isCy) return { error: "NOT_CY_ACTION" }; ts.round++; ts.lastPeek = null; this._log(ts, `进入第${ts.round}轮`); return { ok: true }; }
      if (t === "resetGame") { if (!isCy) return { error: "NOT_CY_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 徐荣:凶镬/杀绝(全公开计数器+生成器)。发暴戾/濒死+1/结算三选一,随机在 DO 跑 ─────────
    if (target.general === "xurong") {
      const xSeat = targetSeat;
      const isXu = bySeat === xSeat && iHold(xSeat); // 徐荣本人(或代持)
      if (t === "gainMark") { // 杀绝:他人濒死,徐荣 +1(上限3)
        if (!isXu) return { error: "NOT_XURONG_ACTION" };
        if (ts.marks >= 3) return { error: "MARK_FULL" };
        ts.marks++; this._log(ts, `杀绝:有角色濒死,徐荣获得1枚暴戾(共${ts.marks})`);
        return { ok: true };
      }
      if (t === "giveMark") { // 凶镬:给一名其他座位 1 枚暴戾
        if (!isXu) return { error: "NOT_XURONG_ACTION" };
        const to = Number(toolAction.toSeat);
        if (to === xSeat || !this.seats[to]) return { error: "BAD_TARGET" };
        if (ts.marks <= 0) return { error: "NO_MARK" };
        ts.marks--; ts.pending[to] = (ts.pending[to] || 0) + 1;
        this._log(ts, `凶镬:给座位${to}一枚暴戾(徐荣对其伤害+1;剩${ts.marks})`);
        return { ok: true };
      }
      if (t === "resolveMark") { // 收到暴戾者其出牌阶段开始:结算三选一(徐荣本人或该座位本人可点)
        const seat = Number(toolAction.seat);
        if (!(ts.pending[seat] > 0)) return { error: "NO_PENDING" };
        if (!isXu && !iHold(seat)) return { error: "NOT_ALLOWED" };
        const ei = Math.floor(this.rng() * XURONG_EFFECTS.length);
        ts.pending[seat]--; if (ts.pending[seat] <= 0) delete ts.pending[seat];
        const eff = XURONG_EFFECTS[ei];
        ts.lastResolve = { seat, i: ei, n: eff.n, d: eff.d }; // 公开:全场显示最近一次结算
        this._log(ts, `座位${seat}结算暴戾 → 【${eff.n}】${eff.d}`);
        return { ok: true, effect: ts.lastResolve };
      }
      if (t === "resetGame") { if (!isXu) return { error: "NOT_XURONG_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 徐氏:龙鳞贝(全公开生成器)。投 2 枚阴/阳定贝、自动加龙怒、天泣觉醒开关 ─────────
    if (target.general === "xushi") {
      const sSeat = targetSeat;
      const isXs = bySeat === sSeat && iHold(sSeat); // 徐氏本人(或代持)
      if (t === "rollBei") { // 投龙鳞贝:2 枚各随机阴/阳
        if (!isXs) return { error: "NOT_XUSHI_ACTION" };
        const a = this.rng() < 0.5 ? "阳" : "阴";
        const b = this.rng() < 0.5 ? "阳" : "阴";
        const yang = (a === "阳" ? 1 : 0) + (b === "阳" ? 1 : 0);
        let bei, gain, effect;
        if (yang === 1) { bei = "圣贝"; gain = 0; effect = "一阴一阳:执行两次所选效果"; }
        else if (yang === 2) { bei = "阳贝"; gain = 1; effect = "双阳:执行所选效果,获得1枚龙怒"; }
        else { bei = "阴贝"; gain = 2; effect = "双阴:不执行所选效果,获得2枚龙怒"; }
        ts.longnu += gain;
        ts.lastRoll = { coins: [a, b], bei, gain, effect };
        this._log(ts, `龙鳞贝【${bei}】(${a}${b})→ ${effect};龙怒${ts.longnu}`);
        return { ok: true, roll: ts.lastRoll };
      }
      if (t === "adjustNu") { // 手动增减龙怒(守心移去1、修正等)
        if (!isXs) return { error: "NOT_XUSHI_ACTION" };
        const d = Number(toolAction.delta) || 0;
        ts.longnu = Math.max(0, ts.longnu + d);
        this._log(ts, `龙怒 ${d > 0 ? "+" : ""}${d} → ${ts.longnu}`);
        return { ok: true };
      }
      if (t === "toggleAwaken") { // 天泣觉醒开关
        if (!isXs) return { error: "NOT_XUSHI_ACTION" };
        ts.awakened = !ts.awakened;
        this._log(ts, ts.awakened ? "天泣觉醒:减1体力上限回满、获得守心、对所有男性1雷伤" : "撤销天泣觉醒");
        return { ok: true, awakened: ts.awakened };
      }
      if (t === "resetGame") { if (!isXs) return { error: "NOT_XUSHI_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 裴秀:十六州地图(全公开生成器)。展开=随机在 DO 跑(可 seed);尽览走位=纯逻辑;结束阶段三选一随机在 DO ─────────
    if (target.general === "peixiu") {
      const pSeat = targetSeat;
      const isPx = bySeat === pSeat && iHold(pSeat); // 裴秀本人(或代持)
      const expand = (name) => { // 展开一幅地图:入池州技 + 重置走位 + 从无重复循环移除
        const m = PEIXIU_MAPS[name];
        ts.active = name; ts.token = m.start.slice(); ts.visited = {};
        if (!ts.turnStates.includes(name)) ts.turnStates.push(name);
        ts.cycle = ts.cycle.filter((x) => x !== name); if (!ts.cycle.length) ts.cycle = PEIXIU_NAMES.slice();
        this._log(ts, `展开【${name}】(州技入池)`);
      };
      if (t === "pxExpand") { // 展开地图:指定 map=手动,否则随机(DO 从 cycle 抽,可 seed 复现)
        if (!isPx) return { error: "NOT_PX_ACTION" };
        let name = toolAction.map;
        if (!name || !PEIXIU_MAPS[name]) { const pool = ts.cycle.length ? ts.cycle : PEIXIU_NAMES; name = pool[Math.floor(this.rng() * pool.length)]; }
        expand(name);
        return { ok: true, map: name };
      }
      if (t === "pxGo") { // 尽览:沿花色方向推箱子走位,经城即结算(摸/回/移)
        if (!isPx) return { error: "NOT_PX_ACTION" };
        if (!ts.active) return { error: "NO_MAP" };
        const m = PEIXIU_MAPS[ts.active];
        const res = pxComputeSlide(m, ts.token, toolAction.dir, ts.visited); // 已画过的城市滑过不触发
        if (!res.moved) return { error: "BLOCKED" }; // 贴墙/边界
        const effs = [];
        for (const ev of res.events) {
          const c = ev.city, ic = pxParseIcon(c.icon);
          if (!ts.visited[c.no]) {
            ts.visited[c.no] = true;
            if (!ts.turnCities.some((x) => x.map === ts.active && x.no === c.no))
              ts.turnCities.push({ map: ts.active, no: c.no, name: c.name, skill: c.skill });
          }
          effs.push(c.name + "(" + (ic.t === "draw" ? "摸" + ic.n : ic.t === "heal" ? "回" + ic.n : "移动" + ic.n) + ")");
        }
        ts.token = res.path[res.path.length - 1].slice();
        this._log(ts, `${PX_DIRNAME[toolAction.dir]}尽览:${effs.length ? effs.join(" / ") : "空过"},停 [${ts.token}]`);
        return { ok: true, token: ts.token, effs };
      }
      if (t === "pxResetToken") { // 回起点(不清已走/池)
        if (!isPx) return { error: "NOT_PX_ACTION" };
        if (!ts.active) return { error: "NO_MAP" };
        ts.token = PEIXIU_MAPS[ts.active].start.slice();
        return { ok: true };
      }
      if (t === "pxEndPhase") { // 结束阶段:从池随机 min(3,池) 个候选(DO rng)
        if (!isPx) return { error: "NOT_PX_ACTION" };
        const pool = [];
        ts.turnStates.forEach((n) => pool.push({ pt: "州技·" + n, skill: PEIXIU_MAPS[n].stateSkill }));
        ts.turnCities.forEach((c) => pool.push({ pt: "城技·" + c.map + c.name, skill: c.skill }));
        if (!pool.length) return { error: "EMPTY_POOL" };
        const idx = pool.map((_, i) => i);
        for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1));[idx[i], idx[j]] = [idx[j], idx[i]]; }
        ts.endChoices = idx.slice(0, Math.min(3, pool.length)).map((i) => pool[i]);
        this._log(ts, `结束阶段:随机 ${ts.endChoices.length} 选 1`);
        return { ok: true, choices: ts.endChoices };
      }
      if (t === "pxChoose") { // 三选一:选定第 k 个 → 记为保留技能
        if (!isPx) return { error: "NOT_PX_ACTION" };
        const k = Number(toolAction.k);
        if (!ts.endChoices || !ts.endChoices[k]) return { error: "BAD_CHOICE" };
        ts.retained = { pt: ts.endChoices[k].pt, skill: ts.endChoices[k].skill };
        ts.endChoices = null;
        this._log(ts, `茂著选定:${ts.retained.pt}`);
        return { ok: true, retained: ts.retained };
      }
      if (t === "pxNewTurn") { // 新回合:清池,茂著随机展开一幅新地图
        if (!isPx) return { error: "NOT_PX_ACTION" };
        ts.turnStates = []; ts.turnCities = []; ts.endChoices = null; ts.visited = {};
        this._log(ts, "—— 新回合 ——");
        const pool = ts.cycle.length ? ts.cycle : PEIXIU_NAMES;
        expand(pool[Math.floor(this.rng() * pool.length)]);
        return { ok: true };
      }
      if (t === "resetGame") { if (!isPx) return { error: "NOT_PX_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 蒲元:神工锻造库(全公开生成器)。roll 在 DO 跑(可 seed);锻造中的装备占库存,销毁回池 ─────────
    if (target.general === "puyuan") {
      const puSeat = targetSeat;
      const isPy = bySeat === puSeat && iHold(puSeat); // 蒲元本人(或代持)
      if (t === "pySelCat") { // 选副类别(=一次新的发动神工:清投票、回手动模式)
        if (!isPy) return { error: "NOT_PY_ACTION" };
        if (!PUYUAN_FORGE[toolAction.cat]) return { error: "BAD_CAT" };
        ts.cat = toolAction.cat; ts.rolled = []; ts.result = null; ts.picked = null; ts.vote = null;
        return { ok: true };
      }
      if (t === "pyStartVote") { // 发起助力/妨害征集(进入投票模式,手动禁用直到重新选类别)
        if (!isPy) return { error: "NOT_PY_ACTION" };
        if (!ts.cat) return { error: "NO_CAT" };
        ts.vote = { cat: ts.cat, entries: {}, settled: false };
        ts.rolled = []; ts.result = null; ts.picked = null;
        this._log(ts, `发起【${ts.cat}】锻造·征集助力/妨害`);
        return { ok: true };
      }
      if (t === "pyVote") { // 全场(含蒲元本人)各自表态助力/妨害/弃权(实时公开)。助力/妨害各 roll 1~13 点入池。
        if (!ts.vote || ts.vote.settled) return { error: "NO_VOTE" };
        const seat = Number(bySeat);
        if (!iHold(seat)) return { error: "NOT_YOUR_SEAT" };
        if (!this.seats[seat]?.general) return { error: "EMPTY_SEAT" };
        const choice = toolAction.choice;
        if (choice !== "help" && choice !== "hinder" && choice !== "abstain") return { error: "BAD_CHOICE" };
        if (ts.vote.entries[seat]) return { error: "ALREADY_VOTED" }; // OL 口径:选了就定,不可更改/反悔
        if (choice === "abstain") { ts.vote.entries[seat] = { choice: "abstain" }; this._log(ts, `座位${seat} 弃权`); }
        else { const point = 1 + Math.floor(this.rng() * 13); ts.vote.entries[seat] = { choice, point }; this._log(ts, `座位${seat} ${choice === "help" ? "助力" : "妨害"} 点数${point}`); }
        return { ok: true };
      }
      if (t === "pySettle") { // 蒲元手动揭示结算:比点数和定结果,按去重原则 roll 装备
        if (!isPy) return { error: "NOT_PY_ACTION" };
        if (!ts.vote || ts.vote.settled) return { error: "NO_VOTE" };
        const es = Object.values(ts.vote.entries);
        const hinder = es.filter((e) => e.choice === "hinder");
        const helpSum = es.filter((e) => e.choice === "help").reduce((s, e) => s + e.point, 0);
        const hinderSum = hinder.reduce((s, e) => s + e.point, 0);
        let label, n;
        if (hinder.length === 0) { label = "完美锻造"; n = 3; }      // 无人妨害
        else if (helpSum >= hinderSum) { label = "成功"; n = 2; }
        else { label = "失败"; n = 1; }
        const activeNames = new Set(ts.active.map((a) => a.card.name));
        const pool = PUYUAN_FORGE[ts.cat].filter((c) => !activeNames.has(c.name));
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1));[pool[i], pool[j]] = [pool[j], pool[i]]; }
        const take = Math.min(n, pool.length);
        ts.rolled = pool.slice(0, take);
        ts.result = { label, n, short: take < n, viaVote: true, helpSum, hinderSum };
        ts.rollId = (ts.rollId || 0) + 1; ts.picked = null;
        ts.vote.settled = true; ts.vote.helpSum = helpSum; ts.vote.hinderSum = hinderSum;
        this._log(ts, `结算:助力${helpSum} vs 妨害${hinderSum} → ${label}(${n}张${take < n ? `，仅剩${take}张` : ""})：${ts.rolled.map((c) => c.name).join("、") || "无可锻造"}`);
        return { ok: true };
      }
      if (t === "pyForge") { // 手动锻造:抽 n 张(排除锻造中的同名装备),DO rng 可 seed
        if (!isPy) return { error: "NOT_PY_ACTION" };
        if (!ts.cat) return { error: "NO_CAT" };
        if (ts.vote) return { error: "VOTE_MODE" }; // 已进投票模式,手动禁用,直到重新选类别
        const n = Number(toolAction.n), label = String(toolAction.label || "");
        const activeNames = new Set(ts.active.map((a) => a.card.name));
        const pool = PUYUAN_FORGE[ts.cat].filter((c) => !activeNames.has(c.name));
        for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1));[pool[i], pool[j]] = [pool[j], pool[i]]; }
        const take = Math.min(n, pool.length);
        ts.rolled = pool.slice(0, take);
        ts.result = { label, n, short: take < n };
        ts.rollId = (ts.rollId || 0) + 1; ts.picked = null;
        this._log(ts, `锻造·${ts.cat}·${label}(${n}张${take < n ? `，库内仅剩${take}张` : ""})：${ts.rolled.map((c) => c.name).join("、") || "无可锻造"}`);
        return { ok: true, rolled: ts.rolled };
      }
      if (t === "pyPick") { // 选定一张 → 锻造中(占库存)
        if (!isPy) return { error: "NOT_PY_ACTION" };
        const i = Number(toolAction.i);
        if (!ts.rolled[i]) return { error: "BAD_PICK" };
        if (ts.picked != null) ts.active = ts.active.filter((a) => a.roll !== ts.rollId); // 同 roll 换选
        ts.picked = i; const c = ts.rolled[i];
        ts.fid = (ts.fid || 0) + 1;
        ts.active.unshift({ id: "f" + ts.fid, cat: ts.cat, result: ts.result ? ts.result.label : "", card: c, roll: ts.rollId });
        this._log(ts, `锻造置入装备区：【${c.name}】`);
        return { ok: true };
      }
      if (t === "pyDestroy") { // 销毁一件锻造中的装备 → 回可锻造池
        if (!isPy) return { error: "NOT_PY_ACTION" };
        const a = ts.active.find((x) => x.id === toolAction.id);
        if (!a) return { error: "NO_ACTIVE" };
        ts.active = ts.active.filter((x) => x.id !== toolAction.id);
        if (a.roll === ts.rollId) ts.picked = null;
        this._log(ts, `销毁锻造装备：【${a.card.name}】→ 重回可锻造池`);
        return { ok: true };
      }
      if (t === "pyResetForge") { if (!isPy) return { error: "NOT_PY_ACTION" }; ts.cat = null; ts.rolled = []; ts.result = null; ts.picked = null; ts.vote = null; return { ok: true }; }
      if (t === "resetGame") { if (!isPy) return { error: "NOT_PY_ACTION" }; target.toolState = initToolState(target.general); return { ok: true, reset: true }; }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 南华老仙:天书(条件公开 ownerOnly)。随机抽牌在客户端跑,只有成册进 DO ─────────
    if (target.general === "nanhua") {
      const nSeat = targetSeat;                       // 天书工具挂在南华座位上
      const isNanhua = bySeat === nSeat && iHold(nSeat); // 南华本人(或代持南华座位)
      const ownCount = () => ts.books.filter((b) => b.holder === nSeat).length;

      if (t === "setCap") {
        if (!isNanhua) return { error: "NOT_NANHUA_ACTION" };
        ts.cap = toolAction.cap === 3 ? 3 : 2;
        // 降上限:从尾部丢弃南华自留超出的册(授出的不算在持有栏内)
        while (ownCount() > ts.cap) {
          const i = ts.books.map((b, j) => j).reverse().find((j) => ts.books[j].holder === nSeat);
          ts.books.splice(i, 1);
        }
        return { ok: true, cap: ts.cap };
      }

      if (t === "writeBook") {
        if (!isNanhua) return { error: "NOT_NANHUA_ACTION" };
        const b = toolAction.book || {};
        if (!b.timing || !b.effect) return { error: "BAD_BOOK" };
        const book = { owners: [nSeat], holder: nSeat, uses: 2, revealed: false, timing: b.timing, effect: b.effect };
        if (ownCount() >= ts.cap) {
          const ri = toolAction.replaceIndex; // 满栏必须指定替换哪一册(books 全局下标,须是自留)
          if (ri == null || ts.books[ri]?.holder !== nSeat) return { error: "NEED_REPLACE" };
          ts.books[ri] = book;
        } else {
          ts.books.push(book);
        }
        this._log(ts, "南华书写天书一册");
        return { ok: true };
      }

      if (t === "giveBook") {
        if (!isNanhua) return { error: "NOT_NANHUA_ACTION" };
        const bk = ts.books[toolAction.index];
        if (!bk || bk.holder !== nSeat) return { error: "NOT_OWN_BOOK" };
        if (bk.uses < 2) return { error: "USED_CANT_GIVE" };  // 只能授术未动用(2次)的天书
        const to = toolAction.toSeat;
        if (to === nSeat) return { error: "CANT_GIVE_SELF" };
        if (ts.books.some((b) => b.holder === to)) return { error: "TARGET_HAS_BOOK" }; // 每名他人同持一册
        bk.holder = to; bk.owners = [nSeat, to]; bk.uses = 1;
        this._log(ts, `南华授术天书给座位${to}`);
        return { ok: true };
      }

      if (t === "useBook") {
        const bk = ts.books[toolAction.index];
        if (!bk) return { error: "NO_BOOK" };
        if (!iHold(bk.holder)) return { error: "NOT_BOOK_HOLDER" }; // 操作权归持有座位本人
        bk.revealed = true; // 发动即全场公开(宣示时机+效果)
        bk.uses -= 1;
        this._log(ts, `座位${bk.holder}发动天书:${bk.timing.text} → ${bk.effect.text}`);
        if (bk.uses <= 0) ts.books.splice(toolAction.index, 1);
        return { ok: true, revealed: true };
      }

      if (t === "resetGame") {
        if (!isNanhua) return { error: "NOT_NANHUA_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }

      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 族荀攸:百出记录表(全程公开台账,无保密;pick/确认等瞬态留客户端)─────────
    if (target.general === "xunyou") {
      const xSeat = targetSeat;
      const isXunyou = bySeat === xSeat && iHold(xSeat); // 荀攸本人(或代持其座位)
      if (t === "recordCard") {
        if (!isXunyou) return { error: "NOT_XUNYOU_ACTION" };
        const { key, name } = toolAction;
        if (!key || !name) return { error: "BAD_RECORD" };
        if (ts.grid[key]) return { error: "CELL_FILLED" };                       // 该格已记录
        if (Object.values(ts.grid).includes(name)) return { error: "NAME_RECORDED" }; // 该锦囊牌名全局唯一
        ts.grid[key] = name;
        this._log(ts, `百出:首次使用${xyKeyLabel(key)},记录【${name}】`);
        return { ok: true };
      }
      if (t === "clearCell") {
        if (!isXunyou) return { error: "NOT_XUNYOU_ACTION" };
        const old = ts.grid[toolAction.key];
        if (old == null) return { error: "CELL_EMPTY" };
        delete ts.grid[toolAction.key];
        this._log(ts, `清除格${xyKeyLabel(toolAction.key)}(原记录【${old}】)`);
        return { ok: true };
      }
      if (t === "toggleQice") {
        if (!isXunyou) return { error: "NOT_XUNYOU_ACTION" };
        ts.qice = !ts.qice;
        this._log(ts, ts.qice ? "百出:非首次组合,本轮获得奇策" : "撤销:本轮奇策标记");
        return { ok: true, qice: ts.qice };
      }
      if (t === "endRound") {
        if (!isXunyou) return { error: "NOT_XUNYOU_ACTION" };
        this._log(ts, `第${ts.round}轮结束${ts.qice ? "(奇策失效)" : ""}`);
        ts.round++; ts.qice = false;
        return { ok: true, round: ts.round };
      }
      if (t === "resetGame") {
        if (!isXunyou) return { error: "NOT_XUNYOU_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 谋黄月英:并才理贤(全程公开台账,无保密)─────────
    if (target.general === "huangyueying") {
      const hSeat = targetSeat;
      const isHyy = bySeat === hSeat && iHold(hSeat); // 黄月英本人(或代持其座位)
      if (t === "bcAdd") {
        if (!isHyy) return { error: "NOT_HYY_ACTION" };
        const name = toolAction.name;
        if (!HYY_BC_NAMES.includes(name)) return { error: "BAD_BC_NAME" };  // 只能是三选之一
        if (ts.bc.includes(name)) return { error: "BC_DUP" };               // 不可重复
        if (ts.bc.length >= 3) return { error: "BC_FULL" };
        ts.bc.push(name);
        this._log(ts, `并才:为理贤添加牌名【${name}】`);
        if (ts.bc.length >= 3) this._log(ts, "达成:理贤可于准备阶段发动");
        return { ok: true };
      }
      if (t === "bcRm") {
        if (!isHyy) return { error: "NOT_HYY_ACTION" };
        const i = toolAction.index;
        if (ts.bc[i] == null) return { error: "NO_BC" };
        this._log(ts, `撤回并才牌名【${ts.bc[i]}】`);
        ts.bc.splice(i, 1);
        return { ok: true };
      }
      if (t === "lxUse") {
        if (!isHyy) return { error: "NOT_HYY_ACTION" };
        const name = toolAction.name;
        const pool = ["无中生有", ...ts.bc];              // 理贤牌池 = 无中生有 + 已添加
        if (!pool.includes(name)) return { error: "BAD_LX_NAME" };
        const before = new Set(ts.lx).size;
        ts.lx.push(name);
        this._log(ts, `理贤:将一张牌当【${name}】使用`);
        if (before < 3 && new Set(ts.lx).size >= 3) this._log(ts, "达成:理贤可于结束阶段发动");
        return { ok: true };
      }
      if (t === "lxRm") {
        if (!isHyy) return { error: "NOT_HYY_ACTION" };
        const i = toolAction.index;
        if (ts.lx[i] == null) return { error: "NO_LX" };
        this._log(ts, `删除理贤记录:第${i + 1}次【${ts.lx[i]}】`);
        ts.lx.splice(i, 1);
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isHyy) return { error: "NOT_HYY_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 魔曹操:覆载虚拟装备(公开;随机在客户端跑,只有解析好的结果进 DO)─────────
    if (target.general === "caocao") {
      const cSeat = targetSeat;
      const isCao = bySeat === cSeat && iHold(cSeat); // 曹操本人(或代持其座位)
      if (t === "setEquip") {
        if (!isCao) return { error: "NOT_CAO_ACTION" };
        const { hp, wpn, arm } = toolAction;
        if (!hp || !wpn || !arm) return { error: "BAD_EQUIP" };
        ts.hp = hp; ts.wpn = wpn; ts.arm = arm;
        this._log(ts, `覆载:${hp === "king" ? "主公/地主/5血" : hp + "血"} → 武器【${wpn.n}】(范围${wpn.r})/防具【${arm.n}】`);
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isCao) return { error: "NOT_CAO_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 袁姬:镜花水月标记牌(牌名 ownerSeatOnly,张数/节言公开;prompt 流留客户端)─────────
    if (target.general === "yuanji") {
      const ySeat = targetSeat;
      const isYuanji = bySeat === ySeat && iHold(ySeat); // 袁姬本人(或代持其座位)
      const ZN = (z) => (z === "jh" ? "镜花" : "水月");
      const okZone = (z) => z === "jh" || z === "sy";
      if (t === "addCards") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        const z = toolAction.zone;
        if (!okZone(z)) return { error: "BAD_ZONE" };
        const n = Math.max(1, Math.min(10, Math.floor(toolAction.n) || 1));
        for (let i = 0; i < n; i++) { ts.seq[z]++; ts[z].push({ id: z + ts.seq[z], s: null, r: null, n: "" }); }
        this._log(ts, `${ZN(z)} +${n}(现持有${ts[z].length})`);
        return { ok: true };
      }
      if (t === "editCard") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        const c = okZone(toolAction.zone) ? ts[toolAction.zone].find((x) => x.id === toolAction.id) : null;
        if (!c) return { error: "NO_CARD" };
        // 记录牌身份(花色/点数/牌名),均仅袁姬可见(ownerSeatOnly);像吕布一样选花色+点数再点牌名
        if ("s" in toolAction) c.s = toolAction.s || null;
        if ("r" in toolAction) c.r = toolAction.r || null;
        if ("n" in toolAction) c.n = String(toolAction.n || "").slice(0, 20);
        return { ok: true };
      }
      if (t === "dissipate") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        const z = toolAction.zone;
        if (!okZone(z)) return { error: "BAD_ZONE" };
        const before = ts[z].length;
        ts[z] = ts[z].filter((x) => x.id !== toolAction.id);
        if (ts[z].length === before) return { error: "NO_CARD" };
        this._log(ts, `${ZN(z)}牌消散(现持有${ts[z].length})`);
        return { ok: true };
      }
      if (t === "placeZone") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        const z = toolAction.zone;
        if (!okZone(z)) return { error: "BAD_ZONE" };
        const n = ts[z].length;
        ts[z] = [];
        this._log(ts, n ? `${ZN(z)} ${n} 张置于牌堆${z === "jh" ? "底" : "顶"}` : `${ZN(z)}归位:当前无标记牌`);
        // 归位恰好2张且节言有效 → 提示袁姬自身可发动节言(prompt 由客户端弹)
        return { ok: true, triggerJieyan: n === 2 && ts.jieyan === "ok" };
      }
      if (t === "jieyanResult") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        if (toolAction.same === false) { ts.jieyan = "off"; this._log(ts, "节言:花色不同,本回合失效"); }
        else this._log(ts, "节言:两端各摸一张展示,花色相同,技能保持有效");
        return { ok: true, jieyan: ts.jieyan };
      }
      if (t === "resetJieyan") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        ts.jieyan = "ok";
        this._log(ts, "新回合:节言状态重置为有效");
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isYuanji) return { error: "NOT_YUANJI_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 标郭照:椒遇声明色(公开)+ 内训牌标记(牌名 ownerSeatOnly,张数公开;离手/回合末消散)─────────
    if (target.general === "guozhao") {
      const gSeat = targetSeat;
      const isGz = bySeat === gSeat && iHold(gSeat); // 郭照本人(或代持其座位)
      if (t === "setColor") {
        if (!isGz) return { error: "NOT_GZ_ACTION" };
        const c = toolAction.color;
        if (c !== "black" && c !== "red" && c !== null) return { error: "BAD_COLOR" };
        ts.color = c;
        this._log(ts, c ? `椒遇声明本轮颜色:${c === "black" ? "黑" : "红"}` : "清除本轮声明颜色");
        return { ok: true };
      }
      if (t === "addNeixun") { // 内训获得一张牌 → 加一个待填标记
        if (!isGz) return { error: "NOT_GZ_ACTION" };
        ts.seq++; ts.neixun.push({ id: "nx" + ts.seq, s: null, r: null, n: "" });
        this._log(ts, `内训牌 +1(现持有${ts.neixun.length})`);
        return { ok: true };
      }
      if (t === "editNeixun") { // 记录牌身份(花色/点数/牌名),均仅郭照可见;像吕布/袁姬一样选花色+点数再点牌名
        if (!isGz) return { error: "NOT_GZ_ACTION" };
        const c = ts.neixun.find((x) => x.id === toolAction.id);
        if (!c) return { error: "NO_CARD" };
        if ("s" in toolAction) c.s = toolAction.s || null;
        if ("r" in toolAction) c.r = toolAction.r || null;
        if ("n" in toolAction) c.n = String(toolAction.n || "").slice(0, 20);
        return { ok: true };
      }
      if (t === "dissipateNeixun") { // 该内训牌离开手牌(使用/弃置/被拿走)→ 标记消散
        if (!isGz) return { error: "NOT_GZ_ACTION" };
        const before = ts.neixun.length;
        ts.neixun = ts.neixun.filter((x) => x.id !== toolAction.id);
        if (ts.neixun.length === before) return { error: "NO_CARD" };
        this._log(ts, `内训牌消散(现持有${ts.neixun.length})`);
        return { ok: true };
      }
      if (t === "endTurn") { // 郭照回合结束 → 所有内训标记消散(内训牌不计手牌上限"直到你回合结束")
        if (!isGz) return { error: "NOT_GZ_ACTION" };
        const n = ts.neixun.length; ts.neixun = [];
        this._log(ts, n ? `回合结束:${n} 张内训标记消散` : "回合结束:当前无内训标记");
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isGz) return { error: "NOT_GZ_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 标钟琰:博览生成技能(公开;随机在客户端跑,只有选定结果 + 候选进 DO)─────────
    if (target.general === "zhongyan") {
      const zSeat = targetSeat;
      const isZhong = bySeat === zSeat && iHold(zSeat); // 钟琰本人(或代持其座位)
      if (t === "setActive") {
        if (!isZhong) return { error: "NOT_ZHONG_ACTION" };
        const sk = toolAction.skill || {};
        if (!sk.name) return { error: "BAD_SKILL" };
        const owner = toolAction.owner === "lend" ? "lend" : "self";
        const note = owner === "lend" ? String(toolAction.note || "").slice(0, 40) : "";
        const cand = Array.isArray(toolAction.cand) ? toolAction.cand.map((x) => String(x).slice(0, 20)) : [];
        ts.seq++;
        ts.active = { id: sk.id || "", name: String(sk.name).slice(0, 20), text: String(sk.text || "").slice(0, 200), owner, note };
        ts.history.push({ n: ts.seq, name: ts.active.name, owner, note, cand });
        if (ts.history.length > 100) ts.history.shift();
        return { ok: true };
      }
      if (t === "endActive") {
        if (!isZhong) return { error: "NOT_ZHONG_ACTION" };
        ts.active = null;
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isZhong) return { error: "NOT_ZHONG_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 魔司马懿:谋变骤袭(全公开;随机在客户端跑,选定结果进 DO;技能池是本机配置)─────────
    if (target.general === "simayi") {
      const mSeat = targetSeat;
      const isSima = bySeat === mSeat && iHold(mSeat); // 司马懿本人(或代持其座位)
      const hist = (e) => { ts.history.unshift(e); if (ts.history.length > 80) ts.history.pop(); };
      if (t === "addRecord") {
        if (!isSima) return { error: "NOT_SIMA_ACTION" };
        const name = String(toolAction.name || "").trim().slice(0, 10);
        const recType = toolAction.recType === "skill" ? "skill" : "card"; // 注意:不能用 toolAction.type,它是 action 类型
        if (!name) return { error: "BAD_RECORD" };
        if (ts.records.some((r) => r.name === name)) return { error: "REC_DUP" };
        ts.records.push({ name, type: recType });
        return { ok: true, count: ts.records.length };
      }
      if (t === "removeRecord") {
        if (!isSima) return { error: "NOT_SIMA_ACTION" };
        if (ts.records[toolAction.index] == null) return { error: "NO_RECORD" };
        ts.records.splice(toolAction.index, 1);
        return { ok: true };
      }
      if (t === "enterDemon") {
        if (!isSima) return { error: "NOT_SIMA_ACTION" };
        if (ts.demonized) return { error: "ALREADY_DEMON" };
        if (ts.records.length < 3) return { error: "NEED_3_RECORDS" }; // 谋变:记录满3方可入魔
        ts.demonized = true; ts.dmg = false; ts.roundNo = 1;
        const closed = Array.isArray(toolAction.closed) ? toolAction.closed.map((x) => String(x).slice(0, 20)) : [];
        hist({ type: "demon", txt: `入魔!获得记录:${ts.records.map((r) => r.name).join("、")}` + (closed.length ? `(骤袭池关闭同名技:${closed.join("、")})` : "") });
        return { ok: true };
      }
      if (t === "flashInc") { if (!isSima) return { error: "NOT_SIMA_ACTION" }; ts.flashes++; return { ok: true, flashes: ts.flashes }; }
      if (t === "flashDec") { if (!isSima) return { error: "NOT_SIMA_ACTION" }; if (ts.flashes > 0) ts.flashes--; return { ok: true, flashes: ts.flashes }; }
      if (t === "toggleDmg") { if (!isSima) return { error: "NOT_SIMA_ACTION" }; ts.dmg = !ts.dmg; return { ok: true, dmg: ts.dmg }; }
      if (t === "endRound") {
        if (!isSima) return { error: "NOT_SIMA_ACTION" };
        if (!ts.demonized) return { error: "NOT_DEMON" };
        const lost = !ts.dmg;
        hist({ type: "round", txt: lost ? `第${ts.roundNo}轮结束:本轮未造成伤害→失去1点体力` : `第${ts.roundNo}轮结束:受你伤害的角色各视为对你使用一张【杀】` });
        ts.roundNo++; ts.dmg = false;
        return { ok: true, lostHp: lost };
      }
      if (t === "pickSkill") {
        if (!isSima) return { error: "NOT_SIMA_ACTION" };
        if (!ts.demonized) return { error: "NOT_DEMON" };  // 骤袭需先入魔解锁
        const sk = toolAction.skill || {};
        if (!sk.skill) return { error: "BAD_SKILL" };
        const drew = Array.isArray(toolAction.drew) ? toolAction.drew.map((x) => String(x).slice(0, 20)) : [];
        ts.round++;
        ts.held = { skill: String(sk.skill).slice(0, 20), hero: String(sk.hero || "").slice(0, 20), note: String(sk.note || "").slice(0, 200) };
        hist({ type: "draw", r: ts.round, drew, got: ts.held.skill });
        return { ok: true };
      }
      if (t === "clearHeld") { if (!isSima) return { error: "NOT_SIMA_ACTION" }; ts.held = null; return { ok: true }; }
      if (t === "resetGame") {
        if (!isSima) return { error: "NOT_SIMA_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 谋董昭:先略(牌名 ownerSeatOnly 暗置)+ 顺机账本/座位限次 + 造王/移势(公开)─────────
    if (target.general === "dongzhao") {
      const dSeat = targetSeat;
      const isDong = bySeat === dSeat && iHold(dSeat); // 董昭本人(或代持其座位)
      if (t === "xlRecord") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        const name = String(toolAction.name || "").trim().slice(0, 20);
        if (!name) return { error: "BAD_NAME" };
        const had = ts.rec.length > 0;
        ts.rec = [name]; // 先略始终0或1张;重记录直接覆盖(连续两次可选同一张)
        this._log(ts, had ? "先略:重新记录了一张锦囊牌" : "先略:记录了一张锦囊牌"); // 不记牌名(暗置)
        return { ok: true };
      }
      if (t === "xlTrigger") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        if (!ts.rec.length) return { error: "NO_RECORD" };
        if (ts.turnUsed) return { error: "ALREADY_TRIGGERED" }; // 每回合限一次
        ts.turnUsed = true;
        this._log(ts, "先略触发:摸两张分配给任意角色,请重新记录");
        return { ok: true };
      }
      if (t === "xlNewTurn") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        ts.turnUsed = false;
        return { ok: true };
      }
      if (t === "zwSet") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        ts.zw = !!toolAction.on;
        this._log(ts, ts.zw ? "造王发动(限定技)" : "撤销造王发动标记(纠错)");
        return { ok: true, zw: ts.zw };
      }
      if (t === "sjToggle") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        const sn = Number(toolAction.seatNo);
        if (!this.seats[sn]) return { error: "BAD_SEAT" };
        const i = ts.shunji.indexOf(sn);
        if (i >= 0) ts.shunji.splice(i, 1);
        else { ts.shunji.push(sn); this._log(ts, `顺机:本轮已对座位${sn}发动`); }
        return { ok: true };
      }
      if (t === "sjEndRound") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        this._log(ts, `顺机:第${ts.round}轮结束,限次重置`);
        ts.round++; ts.shunji = [];
        return { ok: true, round: ts.round };
      }
      if (t === "nameAdd") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        const name = String(toolAction.name || "").trim().slice(0, 20);
        if (!name) return { error: "BAD_NAME" };
        if (ts.names.includes(name)) return { error: "NAME_DUP" }; // 每个牌名限一次
        ts.names.push(name);
        this._log(ts, `顺机:牌名【${name}】触发伤害,登记`);
        return { ok: true };
      }
      if (t === "nameRm") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        if (ts.names[toolAction.index] == null) return { error: "NO_NAME" };
        this._log(ts, `删除顺机牌名【${ts.names[toolAction.index]}】`);
        ts.names.splice(toolAction.index, 1);
        return { ok: true };
      }
      if (t === "yishiSet") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        const su = toolAction.suit;
        if (!GLYPH[su]) return { error: "BAD_SUIT" };
        ts.yishi = su;
        this._log(ts, `移势:移动了${GLYPH[su]}牌,挂起"失去${GLYPH[su]}牌摸一张"提醒`);
        return { ok: true };
      }
      if (t === "yishiClear") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        ts.yishi = null;
        this._log(ts, "移势提醒结束(回合开始)");
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isDong) return { error: "NOT_DONG_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 神孙权:驭衡帝力(全公开生成器直通;随机在客户端跑,只把解析好的技能进 DO)─────────
    if (target.general === "shensunquan") {
      const sSeat = targetSeat;
      const isShen = bySeat === sSeat && iHold(sSeat); // 神孙权本人(或代持其座位)
      const GAIN_ORDER = ["shengzhi", "quandao", "chigang"];      // 圣质/权道/持纲(固定顺序;客户端有全文)
      const GAIN_NAME = { shengzhi: "圣质", quandao: "权道", chigang: "持纲" };
      if (t === "setMaxHp") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        ts.maxHp = Math.max(1, Math.min(12, Math.floor(toolAction.hp) || 1));
        return { ok: true, maxHp: ts.maxHp };
      }
      if (t === "rollYuheng") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        if (!ts.hasYuheng) return { error: "NO_YUHENG" };
        if (ts.temp.length) return { error: "TEMP_ACTIVE" };        // 先结算回合结束再下次驭衡
        const skills = Array.isArray(toolAction.skills) ? toolAction.skills : [];
        if (!skills.length) return { error: "NO_SKILLS" };
        ts.temp = skills.map((s) => ({ id: String(s.id || "").slice(0, 40), name: String(s.name || "").slice(0, 20), text: String(s.text || "").slice(0, 300) }));
        const suitTxt = (Array.isArray(toolAction.suits) ? toolAction.suits : []).map((k) => GLYPH[String(k).toUpperCase()] || "").join("");
        this._log(ts, `驭衡:弃置${ts.temp.length}张(${suitTxt})→获得${ts.temp.map((s) => "〖" + s.name + "〗").join("")}`);
        return { ok: true };
      }
      if (t === "turnEnd") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        const n = ts.temp.length;
        if (n) this._log(ts, `回合结束:失去${n}个临时技能,摸${n}张牌`);
        ts.temp = [];
        return { ok: true, drew: n };
      }
      if (t === "addExt") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        const name = String(toolAction.name || "").trim().slice(0, 20);
        if (!name) return { error: "BAD_NAME" };
        const note = String(toolAction.note || "").trim().slice(0, 40);
        ts.seq++;
        ts.custom.push({ id: "e" + ts.seq, name, note });
        this._log(ts, `外来技能 +〖${name}〗${note ? "(" + note + ")" : ""}`);
        return { ok: true };
      }
      if (t === "rmExt") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        const c = ts.custom.find((x) => x.id === toolAction.id);
        if (!c) return { error: "NO_EXT" };
        ts.custom = ts.custom.filter((x) => x.id !== toolAction.id);
        this._log(ts, `外来技能 −〖${c.name}〗`);
        return { ok: true };
      }
      if (t === "awaken") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        if (ts.awakened) return { error: "ALREADY_AWAKENED" };
        const lose = Array.isArray(toolAction.lose) ? toolAction.lose : [];
        ts.preAwaken = clone({ maxHp: ts.maxHp, temp: ts.temp, perm: ts.perm, custom: ts.custom, hasYuheng: ts.hasYuheng, gained: ts.gained, awakened: ts.awakened, chigangYang: ts.chigangYang });
        ts.maxHp = Math.max(1, ts.maxHp - 1);
        const lostNames = [];
        lose.forEach((key) => {
          if (key === "yuheng") { ts.hasYuheng = false; lostNames.push("驭衡"); }
          else if (key.slice(0, 2) === "t:") { const id = key.slice(2); const sk = ts.temp.find((x) => x.id === id); if (sk) { ts.temp = ts.temp.filter((x) => x.id !== id); lostNames.push(sk.name); } }
          else if (key.slice(0, 2) === "c:") { const id = key.slice(2); const c = ts.custom.find((x) => x.id === id); if (c) { ts.custom = ts.custom.filter((x) => x.id !== id); lostNames.push(c.name); } }
        });
        const n = Math.min(lose.length, 3);
        ts.gained = GAIN_ORDER.slice(0, n);
        ts.awakened = true; ts.chigangYang = true;
        this._log(ts, `帝力觉醒:体力上限-1(现${ts.maxHp}),失去${lose.length}个技能${lostNames.length ? "(" + lostNames.join("/") + ")" : ""},获得${ts.gained.map((id) => "〖" + GAIN_NAME[id] + "〗").join("")}`);
        if (!ts.hasYuheng && ts.temp.length) { ts.perm = ts.perm.concat(ts.temp); this._log(ts, `驭衡已失去:${ts.temp.length}个临时技能固化为本局永久技能`); ts.temp = []; }
        return { ok: true, awakened: true };
      }
      if (t === "rollbackAwaken") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        if (!ts.preAwaken) return { error: "NO_SNAPSHOT" };
        const p = ts.preAwaken;
        ts.maxHp = p.maxHp; ts.temp = p.temp; ts.perm = p.perm || []; ts.custom = p.custom;
        ts.hasYuheng = p.hasYuheng; ts.gained = p.gained; ts.awakened = p.awakened; ts.chigangYang = p.chigangYang;
        ts.preAwaken = null;
        this._log(ts, "已回滚帝力觉醒(误触撤销)");
        return { ok: true };
      }
      if (t === "flipChigang") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        ts.chigangYang = !ts.chigangYang;
        this._log(ts, `持纲翻面:现为${ts.chigangYang ? "阳(判定→摸牌)" : "阴(判定→出牌)"}`);
        return { ok: true, yang: ts.chigangYang };
      }
      if (t === "resetGame") {
        if (!isShen) return { error: "NOT_SHEN_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 魔貂蝉:幻惑倾世(全公开台账 + 花名册绑房间座位;幻惑随机在 DO,报数公开)─────────
    if (target.general === "diaochan") {
      const dSeat = targetSeat;
      const isDiao = bySeat === dSeat && iHold(dSeat); // 貂蝉本人(或代持其座位)
      const nm = (sn) => "座位" + sn;                   // 日志用座位号(名字由前端按 general 渲染)
      const wiz = (pl) => ts.hh.wiz[pl];
      const afterDiscard = (pl) => {                    // 弃置后:满2次→done,否则回下一轮"数可用牌"
        const w = wiz(pl);
        if (w.uses >= 2) { w.stage = "done"; this._log(ts, `幻惑·${nm(pl)}:结算完毕`); }
        else { w.stage = "count-usable"; w.n = 0; }
      };
      // —— 幻惑 ——
      if (t === "hhToggle") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const pl = Number(toolAction.pl);
        if (pl === dSeat || !this.seats[pl]) return { error: "BAD_TARGET" };
        const i = ts.hh.targets.indexOf(pl);
        if (i >= 0) { ts.hh.targets.splice(i, 1); delete ts.hh.wiz[pl]; this._log(ts, `取消幻惑目标:${nm(pl)}`); }
        else {
          if (ts.hh.targets.length >= 2) return { error: "HH_MAX_2" }; // 幻惑至多2名目标
          ts.hh.targets.push(pl); ts.hh.wiz[pl] = { uses: 0, stage: "idle", n: 0, roll: null };
          this._log(ts, `指定幻惑目标:${nm(pl)}`);
        }
        return { ok: true };
      }
      if (t === "hhStart") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        w.stage = "count-usable"; w.n = 0; w.roll = null;
        return { ok: true };
      }
      if (t === "hhRollUse") {   // 报"可用牌"数 → DO 随机抽位置强制使用
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        const n = Math.floor(toolAction.n);
        if (!(n >= 1)) return { error: "BAD_N" };
        w.n = n; w.roll = 1 + Math.floor(this.rng() * n); w.stage = "show-use";
        this._log(ts, `幻惑·${nm(toolAction.pl)}:${n}张可用牌中抽中第${w.roll}张,强制使用`);
        return { ok: true, roll: w.roll };
      }
      if (t === "hhNoUsable") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        w.stage = "ended"; this._log(ts, `幻惑·${nm(toolAction.pl)}:无可用手牌,幻惑终止`);
        return { ok: true };
      }
      if (t === "hhUsed") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        w.uses++; w.stage = "count-hand"; w.n = 0;
        return { ok: true, uses: w.uses };
      }
      if (t === "hhRollDiscard") { // 报"全部手牌"数 → DO 随机抽位置弃置(n=0 跳过)
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        const n = Math.floor(toolAction.n);
        if (isNaN(n) || n < 0) return { error: "BAD_N" };
        if (n === 0) { this._log(ts, `幻惑·${nm(toolAction.pl)}:使用后已无手牌,跳过随机弃置`); afterDiscard(toolAction.pl); return { ok: true, skipped: true }; }
        w.n = n; w.roll = 1 + Math.floor(this.rng() * n); w.stage = "show-discard";
        this._log(ts, `幻惑·${nm(toolAction.pl)}:${n}张手牌中随机弃置第${w.roll}张`);
        return { ok: true, roll: w.roll };
      }
      if (t === "hhDiscarded") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        afterDiscard(toolAction.pl);
        return { ok: true, stage: w.stage };
      }
      if (t === "hhReroll") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const w = wiz(toolAction.pl); if (!w) return { error: "NO_WIZ" };
        w.stage = toolAction.back === "count-hand" ? "count-hand" : "count-usable"; w.roll = null;
        this._log(ts, `幻惑·${nm(toolAction.pl)}:报数有误,重新报数`);
        return { ok: true };
      }
      // —— 倾世 ——
      if (t === "enterQingshi") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        if (ts.entered) return { error: "ALREADY_ENTERED" };
        ts.entered = true; this._log(ts, "貂蝉入魔(倾世)");
        return { ok: true };
      }
      if (t === "qsDistribute") { // 客户端填好整批(每座位一张)一次性进 DO
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        if (!ts.entered) return { error: "NOT_ENTERED" };
        const cards = Array.isArray(toolAction.cards) ? toolAction.cards : [];
        if (!cards.length) return { error: "NO_CARDS" };
        ts.qs.batch++;
        ts.qs.cards = cards.map((c) => ({ owner: Number(c.owner), typ: String(c.typ || "").slice(0, 10), custom: String(c.custom || "").slice(0, 20), s: c.s || null, r: c.r || null, status: "hand" }));
        this._log(ts, `倾世第${ts.qs.batch}批分发完毕(${ts.qs.cards.length}张)`);
        return { ok: true, batch: ts.qs.batch };
      }
      if (t === "qsUse") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const c = ts.qs.cards[toolAction.index]; if (!c) return { error: "NO_CARD" };
        c.status = "used";
        if (toolAction.dmg && c.owner === dSeat) ts.dmgThisRound = true; // 貂蝉自己用倾世牌造成伤害计入本轮
        this._log(ts, `倾世牌(${nm(c.owner)})已使用${toolAction.dmg ? ",造成伤害→貂蝉摸一张" : ",未造成伤害"}`);
        return { ok: true };
      }
      if (t === "qsGot") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const c = ts.qs.cards[toolAction.index]; if (!c) return { error: "NO_CARD" };
        c.status = "got"; this._log(ts, `倾世牌(${nm(c.owner)})非使用进弃牌堆→貂蝉获得之`);
        return { ok: true };
      }
      if (t === "qsLeft") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const c = ts.qs.cards[toolAction.index]; if (!c) return { error: "NO_CARD" };
        c.status = "left"; this._log(ts, `倾世牌(${nm(c.owner)})以其他方式离手,标记消散`);
        return { ok: true };
      }
      if (t === "qsUndo") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const c = ts.qs.cards[toolAction.index]; if (!c) return { error: "NO_CARD" };
        c.status = "hand"; this._log(ts, `撤回:倾世牌(${nm(c.owner)})恢复为"在手"`);
        return { ok: true };
      }
      // —— 轮次 / 阵亡 ——
      if (t === "toggleDmg") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        ts.dmgThisRound = !ts.dmgThisRound; return { ok: true, dmg: ts.dmgThisRound };
      }
      if (t === "endRound") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const lost = ts.entered && !ts.dmgThisRound;
        this._log(ts, `第${ts.round}轮结束` + (lost ? ":本轮未造成伤害,貂蝉失去1点体力" : ""));
        ts.round++; ts.dmgThisRound = false; ts.hh = { targets: [], wiz: {} };
        return { ok: true, lostHp: lost };
      }
      if (t === "toggleDead") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        const pl = Number(toolAction.pl);
        const i = ts.dead.indexOf(pl);
        if (i >= 0) { ts.dead.splice(i, 1); this._log(ts, `${nm(pl)}取消阵亡标记`); }
        else {
          ts.dead.push(pl); this._log(ts, `${nm(pl)}阵亡`);
          const ti = ts.hh.targets.indexOf(pl); // 阵亡即移出幻惑目标
          if (ti >= 0) { ts.hh.targets.splice(ti, 1); delete ts.hh.wiz[pl]; }
        }
        return { ok: true };
      }
      if (t === "resetGame") {
        if (!isDiao) return { error: "NOT_DIAO_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // ───────── 魔孙权:权御暗选(secretPick 密封同时揭示)+ 天恩/乾纲(公开)+ 花名册绑座位 ─────────
    if (target.general === "sunquan") {
      const sq = targetSeat;
      const isSun = bySeat === sq && iHold(sq);        // 孙权本人(或代持其座位)
      const aliveOf = (s) => !ts.dead.includes(s);
      const usedOf = (s) => (ts.used[s] || (ts.used[s] = []));
      const EFFN = SQ_EFFECTS.length;                  // 6
      const en = (ei) => SQ_EFFECTS[ei] ? SQ_EFFECTS[ei].n : "?";

      if (t === "startPick") {                         // 孙权开启本轮暗选
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        ts.phase = "picking"; ts.picks = {};
        this._log(ts, `第${ts.round}轮权御暗选开始`);
        return { ok: true };
      }
      // 任意存活座位为【自己】暗选(含孙权);内容保密到 reveal —— 跨座位写自己那份,像 registerQi
      if (t === "pick") {
        if (!iHold(bySeat)) return { error: "BYSEAT_NOT_HELD" };
        if (ts.phase !== "picking") return { error: "NOT_PICKING" };
        if (!aliveOf(bySeat)) return { error: "DEAD" };
        const ei = toolAction.effect;
        if (ei !== null) {
          if (!(ei >= 0 && ei < EFFN)) return { error: "BAD_EFFECT" };
          if (usedOf(bySeat).includes(ei)) return { error: "EFFECT_USED" }; // 每人每项限一次
        }
        ts.picks[bySeat] = { holder: bySeat, effect: ei ?? null, revealed: false };
        return { ok: true }; // 不记日志(暗选,连"谁选了"都靠占位体现,不泄露内容)
      }
      // 孙权:同时翻开 → DO 原子结算(翻开 + 写 used + 算相同数与摸牌)。孙权无法提前偷看=不弱于现状
      if (t === "reveal") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        if (ts.phase !== "picking") return { error: "NOT_PICKING" };
        const entries = Object.values(ts.picks).map((p) => [p.holder, p.effect]);
        for (const p of Object.values(ts.picks)) {
          p.revealed = true;
          if (p.effect !== null && !usedOf(p.holder).includes(p.effect)) usedOf(p.holder).push(p.effect);
        }
        const sqPick = (ts.picks[sq] && aliveOf(sq)) ? ts.picks[sq].effect : null;
        let match = 0;
        if (sqPick !== null && sqPick !== undefined) for (const [i, ei] of entries) if (i !== sq && ei === sqPick) match++;
        const draw = (sqPick !== null && sqPick !== undefined) ? Math.min(match + 1, 3) : 0;
        ts.lastReveal = { round: ts.round, entries, sqPick, match, draw };
        ts.phase = "revealed";
        this._log(ts, `第${ts.round}轮翻开:与孙权相同${match}人${sqPick != null ? `,孙权【杀】执行${en(sqPick)},摸${draw}张` : "(孙权未选/已阵亡)"}`);
        return { ok: true, match, draw };
      }
      // 天恩·不同项:孙权只发起(选目标)→ 选剑权归【目标本人】,在其自己 UI 里选(弹窗在目标那)。
      if (t === "teDiffInit") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        if (ts.gg) return { error: "GG_NO_TE" };       // 乾纲入魔后永久失去天恩
        if (ts.te.diff) return { error: "TE_DIFF_USED" };
        if (ts.tePending) return { error: "TE_PENDING" };
        const tgt = Number(toolAction.target);
        if (tgt === sq || !this.seats[tgt] || !aliveOf(tgt)) return { error: "BAD_TARGET" };
        ts.tePending = { target: tgt };
        this._log(ts, `孙权对座位${tgt}发动天恩·不同项,待其选择追加的权御`);
        return { ok: true };
      }
      // 目标本人选剑(bySeat 必须是待选目标本人;或六项已满 effect=null 仅记录)
      if (t === "teDiffChoose") {
        if (!ts.tePending) return { error: "NO_TE_PENDING" };
        const tgt = ts.tePending.target;
        if (bySeat !== tgt || !iHold(bySeat)) return { error: "NOT_TE_TARGET" };
        const ei = toolAction.effect;
        if (ei !== null && ei !== undefined) {
          if (!(ei >= 0 && ei < EFFN)) return { error: "BAD_EFFECT" };
          if (usedOf(tgt).includes(ei)) return { error: "EFFECT_USED" };
          usedOf(tgt).push(ei);
          ts.teNote = `座位${tgt}:随机弃一张牌,追加权御【${en(ei)}】`;
        } else ts.teNote = `座位${tgt}:随机弃一张牌,六项已满无可追加`;
        ts.te.diff = true; ts.tePending = null; this._log(ts, ts.teNote);
        return { ok: true };
      }
      if (t === "teCancel") {                           // 孙权撤销待选(误触/改主意)
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        ts.tePending = null; return { ok: true };
      }
      if (t === "teSame") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        if (ts.gg) return { error: "GG_NO_TE" };
        ts.te.same = !!toolAction.on; return { ok: true, same: ts.te.same };
      }
      if (t === "teReset") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        ts.te = { diff: false, same: false }; ts.teNote = ""; ts.tePending = null; return { ok: true };
      }
      if (t === "gg") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        ts.gg = !!toolAction.on;
        this._log(ts, ts.gg ? "发动乾纲:永久失去天恩并入魔" : "撤销乾纲入魔(误触回滚)");
        return { ok: true, gg: ts.gg };
      }
      if (t === "toggleDmg") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        ts.dmgThisRound = !ts.dmgThisRound; return { ok: true, dmg: ts.dmgThisRound };
      }
      if (t === "toggleAlive") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        const s = Number(toolAction.seat);
        const i = ts.dead.indexOf(s);
        if (i >= 0) { ts.dead.splice(i, 1); this._log(ts, `座位${s}取消阵亡`); }
        else { ts.dead.push(s); this._log(ts, `座位${s}阵亡`); }
        return { ok: true };
      }
      if (t === "endRound") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        const lost = ts.gg && aliveOf(sq) && !ts.dmgThisRound;
        this._log(ts, `第${ts.round}轮结束` + (lost ? ":入魔本轮未造成伤害,孙权失去1点体力" : ""));
        ts.round++; ts.dmgThisRound = false; ts.te = { diff: false, same: false }; ts.teNote = ""; ts.tePending = null; ts.phase = "idle"; ts.picks = {};
        return { ok: true, lostHp: lost };
      }
      if (t === "resetGame") {
        if (!isSun) return { error: "NOT_SUN_ACTION" };
        target.toolState = initToolState(target.general);
        return { ok: true, reset: true };
      }
      return { error: "UNKNOWN_ACTION" };
    }

    // 任意座位登记自己(或代持)那份初始炁(含吕布本人)
    if (t === "registerQi") {
      if (!iHold(bySeat)) return { error: "BYSEAT_NOT_HELD" };
      ts.qiRegister[bySeat] = { cards: toolAction.cards.map((c) => ({ s: c.s, r: c.r, n: c.n || "", taken: false })) };
      return { ok: true };
    }
    if (t === "finishReg") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      ts.phase = "game"; this._log(ts, "炁牌登记完毕,进入对局"); return { ok: true };
    }

    // 夺炁:吕布选目标座位,系统随机划走其一张未被夺的炁(本回合对同一座位只能夺一次)
    if (t === "duoqi") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      const from = toolAction.fromSeat;
      if (from === targetSeat) return { error: "CANT_STEAL_SELF" };
      if (ts.stolenThisTurn.includes(from)) return { error: "ALREADY_STOLEN_THIS_TURN" };
      const pile = ts.qiRegister[from];
      const idxs = pile ? pile.cards.map((c, i) => i).filter((i) => !pile.cards[i].taken) : [];
      if (!idxs.length) return { error: "NO_QI" };
      const chosen = (toolAction.index != null && idxs.includes(toolAction.index))
        ? toolAction.index : idxs[Math.floor(this.rng() * idxs.length)];
      pile.cards[chosen].taken = true;
      const label = cardLabel(pile.cards[chosen]);
      ts.gained.push({ label, from: "夺自座位" + from });
      ts.stolenThisTurn.push(from);
      this._log(ts, `吕布对座位${from}夺炁,取得1张`);
      return { ok: true, card: label }; // 牌面仅回吕布本人;失去方经自己 mine 的 taken 得知
    }
    if (t === "newTurn") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      ts.stolenThisTurn = [];
      return { ok: true };
    }

    // 吕布本人:入魔并指定狂角色
    if (t === "enterMo") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      ts.entered = true; ts.kuangTarget = toolAction.kuangTarget; ts.dmgThisRound = false;
      this._log(ts, `吕布入魔,指定座位${toolAction.kuangTarget}为狂角色`);
      return { ok: true };
    }

    // 狂角色被吕布击败:吕布触发,狂角色全部剩余炁进吕布 gained
    if (t === "defeatKuang") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      const k = toolAction.kuangSeat ?? ts.kuangTarget;
      if (k == null) return { error: "NO_KUANG" };
      const pile = ts.qiRegister[k];
      let moved = 0;
      if (pile) for (const c of pile.cards) if (!c.taken) { c.taken = true; ts.gained.push({ label: cardLabel(c), from: "狂魔·座位" + k }); moved++; }
      if (ts.kuangTarget === k) ts.kuangTarget = null;
      this._log(ts, `吕布击败狂角色座位${k},转移其全部剩余炁(${moved}张)`);
      return { ok: true, moved };
    }

    // 狂角色死亡后:入魔状态保持,吕布立即在存活玩家中重新指定下一个狂角色
    if (t === "repickKuang") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      if (!ts.entered) return { error: "NOT_ENTERED" };
      ts.kuangTarget = toolAction.kuangTarget;
      this._log(ts, `重新指定座位${toolAction.kuangTarget}为狂角色`);
      return { ok: true };
    }
    // 狂角色被非吕布击杀:不转移炁,清空待重新指定
    if (t === "kuangDiedByOther") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      const k = ts.kuangTarget;
      ts.kuangTarget = null;
      this._log(ts, `狂角色座位${k}阵亡(非吕布击杀),不转移炁,待重新指定`);
      return { ok: true };
    }

    // 吕布被击杀:只交出【自己初始手牌】的炁给击杀者(不含从他人夺来的 gained)
    if (t === "lvbuKilled") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      const to = toolAction.killerSeat ?? ts.kuangTarget;
      const pile = ts.qiRegister[targetSeat];
      const out = [];
      if (pile) for (const c of pile.cards) if (!c.taken) { c.taken = true; out.push(cardLabel(c)); }
      ts.given.push(...out.map((label) => ({ label, toSeat: to })));
      this._log(ts, `吕布被座位${to}击杀,交出初始炁${out.length}张(夺来的炁不交)`);
      return { ok: true, given: out.length };
    }

    // 吕布本人:每轮结算(公开)
    if (t === "toggleDmg") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      ts.dmgThisRound = !ts.dmgThisRound; return { ok: true };
    }
    if (t === "endRound") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      const lost = ts.entered && !ts.dmgThisRound;
      this._log(ts, `第${ts.round}轮结束` + (lost ? ":本轮未造成伤害,吕布失去1点体力" : ""));
      ts.round++; ts.dmgThisRound = false;
      return { ok: true, lostHp: lost };
    }

    // 重置本局:清空工具进度回到登记阶段,保留座位武将(仅吕布可发起;前端二次确认防误触)
    if (t === "resetGame") {
      if (!isLvbu) return { error: "NOT_LVBU_ACTION" };
      target.toolState = initToolState(target.general);
      return { ok: true, reset: true };
    }

    return { error: "UNKNOWN_ACTION" };
  }

  _seatView(s, holds) {
    if (s.hidden && !holds.has(s.seatNo)) // 隐匿未登场:别人只知道「这里有个隐匿武将」,武将/势力/皮肤/工具全藏
      return { seatNo: s.seatNo, general: "hidden", hidden: true, chosenFaction: null, skin: null, genLocked: !!s.genLocked, holderDevices: s.holderDevices.slice(), toolState: {},
        hp: s.hp ?? 1, hpMax: s.hpMax ?? 1, flipped: !!s.flipped, chained: !!s.chained, dead: !!s.dead, lordBonus: !!s.lordBonus,
        weapon: s.weapon ?? null, armor: s.armor ?? null, atkHorse: s.atkHorse ?? null, defHorse: s.defHorse ?? null, treasure: s.treasure ?? null, abolished: s.abolished ?? {}, judgments: s.judgments ?? [] };
    return { seatNo: s.seatNo, general: s.general, hidden: !!s.hidden, chosenFaction: s.chosenFaction ?? null, skin: s.skin ?? null, genLocked: !!s.genLocked, holderDevices: s.holderDevices.slice(), toolState: filterState(s, holds),
      // 全场状态面板字段(全公开;老房间 hydrate 无这些字段→?? 兜底为 null/false)
      hp: s.hp ?? null, hpMax: s.hpMax ?? null, flipped: !!s.flipped, chained: !!s.chained, dead: !!s.dead, lordBonus: !!s.lordBonus,
      weapon: s.weapon ?? null, armor: s.armor ?? null, atkHorse: s.atkHorse ?? null, defHorse: s.defHorse ?? null, treasure: s.treasure ?? null, abolished: s.abolished ?? {},
      judgments: s.judgments ?? [] };
  }
  // cfgRev:服务端名单(/pool)版本号,由 RoomDO.syncConfig 设置;客户端见它变了就重拉禁将面板数据(不持久化)
  _roomView(holds) { return { banEnabled: this.banEnabled !== false, banPool: banPoolForSeats(Object.keys(this.seats).length), deal: this._dealView(holds), ident: this._identView(holds), cfgRev: this.cfgRev || 0 }; }
  // ---- 持久化:通用部分见 RoomBase.serialize/hydrate ----
  _serializeExtra() { return { banEnabled: this.banEnabled, deal: this.deal, ident: this.ident, game: this.game }; }
  _hydrateExtra(data) { this.banEnabled = data.banEnabled !== false; this.deal = data.deal || null; this.ident = data.ident || null; this.game = data.game || null; } // 老房间无此字段→默认开/无发将
}

