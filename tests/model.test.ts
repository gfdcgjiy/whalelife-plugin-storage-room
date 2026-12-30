import test from "node:test";
import assert from "node:assert/strict";
import { StorageRoomStore, normalizeItems } from "../lib/model.ts";
function mem() { let data: any = {}; return { get data() { return data; }, storage: { load: async () => structuredClone(data), save: async (n: any) => { data = structuredClone(n); } } }; }
test("物品登记、保修与借出状态、筛选搜索", async () => {
  const m = mem(); const s = new StorageRoomStore(m.storage); const now = new Date(2026, 11, 30, 12).getTime();
  const a = await s.create({ name: "小台灯 <img src=x>", location: "书桌抽屉", category: "电子", tags: "照明, 宿舍", warrantyEnd: "2027-01-10", note: "网购" }, now);
  const b = await s.create({ name: "数据线", location: "箱子A", lentTo: "阿明" }, now);
  const c = await s.create({ name: "旧鼠标", location: "箱子A", warrantyEnd: "2026-01-01" }, now);
  await assert.rejects(() => s.create({ name: "  " }), /名称/);
  await assert.rejects(() => s.create({ name: "x", warrantyEnd: "2026-02-30" }), /保修/);
  const all = await s.list({ today: "2026-12-30" });
  assert.equal(all.total, 3); assert.equal(all.stats.lent, 1); assert.equal(all.stats.warrantySoon, 2);
  const lent = await s.list({ status: "lent", today: "2026-12-30" }); assert.equal(lent.items[0].id, b.id); assert.equal(lent.items[0].lent, true);
  const war = await s.list({ status: "warranty", today: "2026-12-30" }); assert.equal(war.total, 2);
  const q = await s.list({ query: "宿舍", today: "2026-12-30" }); assert.equal(q.total, 1); assert.equal(q.items[0].id, a.id);
  assert.equal((await s.list({ location: "箱子A", today: "2026-12-30" })).total, 2);
  assert.equal((await s.list({ tag: "照明", today: "2026-12-30" })).total, 1);
  assert.equal((await s.list({ limit: 2, offset: 2, today: "2026-12-30" })).items.length, 1);
  assert.equal((await s.get(a.id)).name, "小台灯 <img src=x>");
  const returned = await s.update(b.id, { lentTo: "" }, now);
  assert.equal(returned.lentTo, ""); assert.equal(returned.lentAt, null);
  const moved = await s.update(c.id, { location: "抽屉B", warrantyEnd: "" }, now);
  assert.equal(moved.location, "抽屉B"); assert.equal(moved.warrantyEnd, null);
  await assert.rejects(() => s.update("it_missing", { location: "x" }), /没有找到/);
  await assert.rejects(() => s.remove(a.id, false), /确认/);
  await assert.rejects(() => s.remove("it_missing", true), /没有找到/);
  await s.remove(a.id, true); assert.equal((await s.list({ today: "2026-12-30" })).total, 2);
});
test("导入导出与损坏数据归一化", async () => {
  const m = mem(); const s = new StorageRoomStore(m.storage);
  await s.create({ name: "改锥", location: "工具箱", tags: ["工具"] });
  const exp = await s.exportData(); assert.equal(exp.format, "whalelife-storage-room"); assert.equal(exp.items.length, 1);
  assert.deepEqual(await s.importData(exp, "merge"), { added: 0, skipped: 1, total: 1 });
  assert.deepEqual(await s.importData({ items: [{ name: "扳手" }] }, "merge"), { added: 1, skipped: 0, total: 2 });
  await assert.rejects(() => s.importData({ items: [{ name: "好的" }, { name: "" }] }, "merge"), /整批未导入/);
  assert.equal((await s.list({})).total, 2);
  await assert.rejects(() => s.importData({}, "merge"), /缺少物品列表/);
  const r = await s.importData({ items: [{ name: "仅此一件" }] }, "replace"); assert.equal(r.total, 1);
  const norm = normalizeItems({ revision: -1, items: [{ id: "bad", name: "可用" }, { name: "" }, null] }); assert.equal(norm.revision, 0); assert.equal(norm.items.length, 1);
});
test("并发创建与 XSS 字符串保存", async () => {
  const m = mem(); const s = new StorageRoomStore(m.storage);
  await Promise.all(Array.from({ length: 15 }, (_, i) => s.create({ name: "<script>x</script>物品" + i })));
  const all = await s.list({ limit: 100 }); assert.equal(all.total, 15); assert.equal(m.data.revision, 15); assert.equal(all.items.some((i: any) => i.name.includes("<script>")), true);
});