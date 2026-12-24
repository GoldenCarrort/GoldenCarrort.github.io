---
title: 部署链路与排错笔记
date: 2026-12-24 09:00:00
categories:
  - 工具
tags:
  - GitHub Actions
  - GitHub Pages
  - Hexo
description: 从一次 git push 到网页上线的完整链路，以及配置过程中真实会遇到的报错。
toc: true
---

搭这套东西，真正花时间的不是写文章，是把构建链路里的每个环节对齐。这里把关键配置和踩过的坑按「现象 → 原因 → 处理」记下来。

## 链路拆解

`.github/workflows/deploy.yml` 里的 `build` 任务做四件事：拉代码、装 Node 22 与依赖、`npm run build` 生成 `public/`、把 `public/` 打包上传成 Pages artifact。`deploy` 任务再用 `actions/deploy-pages` 发布。

三个容易忽略的细节：

1. **`public/.nojekyll`** —— 工作流里用 `touch` 生成。GitHub Pages 默认会跑 Jekyll，遇到下划线开头的目录会跳过；加这个空文件就彻底绕开 Jekyll，Hexo 的产物才能完整落地。
2. **`npm ci` 而非 `npm install`** —— 严格按 `package-lock.json` 装，保证本地和云端依赖完全一致，所以 lock 文件必须提交。
3. **工作流权限** —— `permissions` 里声明了 `pages: write` 和 `id-token: write`，`actions/deploy-pages` 靠内置的 `GITHUB_TOKEN` 完成发布，不需要配置任何 Secret。

`url` 和 `root` 也要对齐：仓库是 `<用户名>.github.io` 这种用户级 Pages，站点挂在域名根，所以 `root: /`。如果换成项目级 Pages（`<用户名>.github.io/仓库名/`），就必须把 `root` 和 `url` 都带上仓库名，否则 CSS 和 JS 全部 404。

## 常见报错速查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `hexo: command not found` | Hexo 是项目本地依赖，没装全局 CLI | 用 `npm run build` / `npm run dev`，或 `npx hexo` |
| `Cannot find module 'hexo-renderer-pug'` | Butterfly 用 Pug + Stylus，缺渲染器 | 确认 `hexo-renderer-pug`、`hexo-renderer-stylus` 在 `package.json` 里 |
| `YAMLException: ...` | 配置缩进不对、冒号后缺空格、中文引号 | 用 YAML 校验器过一遍 `_config.yml` 和 `_config.butterfly.yml` |
| Actions 里 `npm ci` 失败 | `package-lock.json` 没提交 | 把 lock 文件 add 并 commit |
| `Get Pages site failed` / 部署任务报 404 | Pages 构建源没设成 GitHub Actions | 仓库 Settings → Pages → Source 选 GitHub Actions |
| 页面能开但样式全丢 | `url` / `root` 与仓库类型不匹配 | 用户级仓库保持 `root: /` |
| push 报 `Password authentication was removed` | GitHub 不接受账号密码推送 | 改用 Personal Access Token 当密码 |
| `CONNECT tunnel failed, response 502` | 本机走代理但 git 没配 proxy | `git config --global http.proxy http://127.0.0.1:<代理端口>` |
| 文章「消失」不显示 | 时间写在未来且 `future: false`，或时区不对 | 主配置已设 `future: true` 与 `Asia/Shanghai` |
| 首页只显示前半段 | 正文里有摘要标记，或主题自动截取 | 检查摘要注释的位置与 `index_post_content.length` |
| 图片 404 | 用了相对路径却没开资源文件夹 | 把图放进文章同名目录，或放 `source/img/` 用绝对路径 |

## 本地自查顺序

碰到构建失败，按这个顺序查最省时间：

```bash
npm ci                 # 1. 依赖是否干净
npm run build          # 2. 本地能否生成 public/
npm run dev            # 3. localhost:4000 看渲染是否正常
git status             # 4. 确认 lock 文件、配置、文章都已提交
```

本地能跑通再 push，Actions 里几乎不会出意外。剩下的线上问题基本只有两类：Pages 构建源没选对，或者 `url`/`root` 写错。
