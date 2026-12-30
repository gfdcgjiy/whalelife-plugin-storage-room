(() => {
  const API = "/plugins/storage-room/api/"; const $ = (id) => document.getElementById(id);
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = String(x); return n; };
  const msg = (n, s) => { n.textContent = s; n.hidden = !s; };
  const fields = ["itemId", "name", "location", "category", "tags", "warranty", "lentTo", "note"];
  const state = { query: "", location: "", category: "", status: "all", editId: "" };
  async function api(p, b) { const r = await fetch(API + p, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }); const d = await r.json().catch(() => null); if (!r.ok || !d?.ok) throw new Error(d?.message || "操作失败"); return d; }
  function reset() { state.editId = ""; for (const f of fields) $(f).value = ""; $("formTitle").textContent = "登记物品"; $("saveBtn").textContent = "保存物品"; $("cancelBtn").hidden = true; }
  function edit(it) { state.editId = it.id; $("itemId").value = it.id; $("name").value = it.name; $("location").value = it.location; $("category").value = it.category; $("tags").value = (it.tags || []).join(", "); $("warranty").value = it.warrantyEnd || ""; $("lentTo").value = it.lentTo || ""; $("note").value = it.note || ""; $("formTitle").textContent = "编辑物品"; $("saveBtn").textContent = "保存修改"; $("cancelBtn").hidden = false; msg($("notice"), ""); msg($("error"), ""); }
  function fill(sel, arr, ph) { sel.replaceChildren(new Option(ph, "")); for (const v of arr || []) sel.append(new Option(v, v)); }
  async function load() {
    try {
      const d = await api("list", { query: state.query, location: state.location, category: state.category, status: state.status, limit: 100 });
      $("badge").textContent = d.stats.total + " 件"; $("stTotal").textContent = d.stats.total; $("stLent").textContent = d.stats.lent; $("stWar").textContent = d.stats.warrantySoon;
      fill($("locationFilter"), d.locations, "全部位置"); $("locationFilter").value = d.locations.includes(state.location) ? state.location : "";
      fill($("categoryFilter"), d.categories, "全部分类"); $("categoryFilter").value = d.categories.includes(state.category) ? state.category : "";
      const list = $("list"); list.replaceChildren();
      if (!d.items.length) list.append(el("p", "room-empty", "没有符合条件的物品。"));
      for (const it of d.items) {
        const row = el("article", "room-item"); const top = el("div", "room-top"); top.append(el("div", "room-name", it.name));
        const actions = el("div", "room-actions");
        const eb = el("button", "wl-btn wl-btn-ghost", "编辑"); eb.type = "button"; eb.addEventListener("click", () => edit(it));
        const db = el("button", "wl-btn wl-btn-ghost", "删除"); db.type = "button"; db.addEventListener("click", async () => { if (!window.confirm("确定删除「" + it.name + "」吗？")) return; try { msg($("error"), ""); await api("delete", { id: it.id, confirm: true }); if (state.editId === it.id) reset(); await load(); msg($("notice"), "已删除。"); } catch (e) { msg($("error"), e.message); } });
        actions.append(eb, db); top.append(actions); row.append(top);
        if (it.note) row.append(el("p", "wl-hint", it.note));
        const meta = el("div", "room-meta");
        if (it.location) meta.append(el("span", "room-pill", "位置：" + it.location));
        if (it.category) meta.append(el("span", "room-pill", it.category));
        if (it.lentTo) meta.append(el("span", "room-pill warn", "借给：" + it.lentTo));
        if (it.warrantyEnd) meta.append(el("span", "room-pill" + (it.warrantyExpired || it.warrantySoon ? " warn" : ""), "保修至 " + it.warrantyEnd + (it.warrantyExpired ? "（已过期）" : it.warrantySoon ? "（快到期）" : "")));
        for (const t of it.tags || []) meta.append(el("span", "room-pill", "#" + t));
        row.append(meta); list.append(row);
      }
    } catch (e) { msg($("error"), e.message || "加载失败。"); }
  }
  async function save() {
    const name = $("name").value.trim(); if (!name) { msg($("error"), "请填写物品名称。"); return; }
    const payload = { name, location: $("location").value.trim(), category: $("category").value.trim(), tags: $("tags").value.split(/[,，]/).map((s) => s.trim()).filter(Boolean), warrantyEnd: $("warranty").value, lentTo: $("lentTo").value.trim(), note: $("note").value.trim() };
    try { msg($("error"), ""); const editing = !!state.editId; await api("save", editing ? { id: state.editId, ...payload } : payload); reset(); await load(); msg($("notice"), editing ? "已保存修改。" : "已登记物品。"); } catch (e) { msg($("error"), e.message); }
  }
  let timer = null;
  $("search").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { state.query = $("search").value.trim(); load(); }, 250); });
  $("status").addEventListener("change", () => { state.status = $("status").value; load(); });
  $("locationFilter").addEventListener("change", () => { state.location = $("locationFilter").value; load(); });
  $("categoryFilter").addEventListener("change", () => { state.category = $("categoryFilter").value; load(); });
  $("saveBtn").addEventListener("click", save); $("cancelBtn").addEventListener("click", reset);
  $("exportBtn").addEventListener("click", async () => { try { const d = await api("export", {}); const blob = new Blob([JSON.stringify({ format: d.format, version: d.version, exportedAt: d.exportedAt, items: d.items }, null, 2)], { type: "application/json" }); const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = "杂物间-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); msg($("notice"), "已导出 JSON。"); } catch (e) { msg($("error"), e.message); } });
  $("importFile").addEventListener("change", async () => { const f = $("importFile").files?.[0]; if (!f) return; try { msg($("error"), ""); const parsed = JSON.parse(await f.text()); const r = await api("import", { data: parsed, mode: "merge" }); await load(); msg($("notice"), "导入完成：新增 " + r.result.added + " 件，跳过 " + r.result.skipped + " 件。"); } catch (e) { msg($("error"), e.message || "导入失败。"); } finally { $("importFile").value = ""; } });
  load();
})();