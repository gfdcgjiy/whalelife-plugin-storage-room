import type { Context } from "whalelife";
import { StorageRoomStore, type StorageRoomStorage } from "./lib/model.ts";
import { registerTools } from "./lib/tools.ts";
import { registerWeb } from "./lib/web.ts";

export async function apply(ctx: Context): Promise<void> {
  const storage: StorageRoomStorage = {
    load: () => ctx.config.read<unknown>("items.json").catch(() => ({})),
    save: (data) => ctx.config.save("items.json", data),
  };
  const store = new StorageRoomStore(storage);
  registerTools(ctx, store);
  registerWeb(ctx, store);
  ctx.logger.info("杂物间已启用", { storage: "data/items.json" });
}