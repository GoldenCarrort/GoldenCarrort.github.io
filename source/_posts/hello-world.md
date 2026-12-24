---
title: 站点上线了
date: 2026-12-24 08:00:00
updated: 2026-12-24 08:00:00
categories:
  - 随笔
tags:
  - 建站
  - Hexo
description: 第一篇笔记：这个博客是怎么跑起来的，以及以后怎么写文章。
toc: true
---

这个站点由 [Hexo](https://hexo.io/) 把 `source/_posts/` 里的 Markdown 渲染成静态 HTML，再由 GitHub Actions 部署到 GitHub Pages。没有服务器、没有数据库、没有费用，一次 `git push` 就是一次发布。

<!-- more -->

## 一篇文章是怎么变成网页的

```
写 Markdown → git commit → git push
     ↓
GitHub Actions 触发 npm ci && hexo generate
     ↓
public/ 打包成 Pages artifact → deploy-pages
     ↓
https://GoldenCarrort.github.io
```

整条链路里，你只需要关心第一行的 Markdown。其余部分已经写死在 `.github/workflows/deploy.yml` 里，不需要每次手动构建或上传。

## 日常写作

```bash
npm run new -- "新文章标题"   # 生成 source/_posts/新文章标题.md
npm run dev                  # 本地预览 http://localhost:4000
git add . && git commit -m "post: 新文章" && git push
```

写完后推上去，等一两分钟 Actions 跑完，文章就在线上了。所有内容都是纯文本，散落在 Git 历史里，随时可以回滚、比对、搬迁——这是静态博客最让人安心的地方。

> 内容归你，URL 归 GitHub，构建归 Actions。三边都不欠谁的钱。

## 接下来

- {% post_link markdown-writing-guide 'Markdown 写作速查' %} —— front-matter、图片、代码块怎么用
- {% post_link hexo-github-pages-deploy '部署与排错笔记' %} —— 踩过的坑都记在这里
