# 杂物间 storage-room

记录物品名称、位置、分类、标签、保修到期、借给谁和备注；支持关键词/位置/分类/标签/状态筛选、保修到期提醒、borrow/归还与 JSON 导入导出。数据保存在本插件 data/items.json，最多 5000 件。v1 不保存照片，只记录文字信息。4 个模型工具：storage_add / storage_search / storage_update / storage_remove；页面 /plugins/storage-room/。

## 安装与使用

把发行包 .wlpkg.gz 通过 WhaleLife 控制台的插件管理安装并启用，打开左侧导航里的「杂物间」页面即可。本插件只使用 WhaleLife 公开契约（ctx.tools / ctx.web / ctx.config），不直接读写主干或其他插件数据。

## 测试

单元测试位于 tests/，使用：

```powershell
& 'C:\dafeiyu\tools\node24\node.exe' --test tests\model.test.ts
```

