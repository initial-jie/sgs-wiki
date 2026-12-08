# sgs-wiki 协作约定

接续工作先读 `docs/HANDOFF.md` 顶部。

## 开发分工(2026-12-08 起)

这个仓库里的开发(各桌游房间 `prototype/*`、无名杀线上牌桌 `prototype/noname/`、武将库等)按下面的分工做,目的是省主模型的额度:

- **主 agent(Fable)只做三件事**:出 plan(写给子 agent 的任务说明)、review 子 agent 交回的改动和验证结果、最后把 deploy 命令给用户。
- **实现交给子 agent**:用 `Agent` 工具并指定 `model: "opus"`。读代码细节、改代码、跑 sim / 打包、浏览器验证、写 HANDOFF、commit 都由它做。
- 任务说明要自包含(子 agent 看不到主对话):目标和用户原话、涉及的文件、要遵守的约定(指到 HANDOFF 的对应段落)、怎么验证、交回时要报什么。
- 子 agent commit 但不 push;主 agent review 通过后再 push。发现问题让原来的子 agent 接着改,主 agent 不自己上手。
- 纯问答、查资料、一两行的小改,主 agent 可以直接做。
- deploy(`wrangler deploy` / `wrangler pages deploy`)一直归用户自己跑,agent 只给命令。
