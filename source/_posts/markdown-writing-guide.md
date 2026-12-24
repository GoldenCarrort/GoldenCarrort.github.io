---
title: Markdown 写作速查
date: 2026-12-24 08:20:00
categories:
  - 工具
tags:
  - Markdown
  - Hexo
description: 在这个博客里写文章需要知道的一切：front-matter、摘要、图片、代码块与站内链接。
toc: true
---

文章就是 `source/_posts/` 下的 `.md` 文件，文件头一段 YAML 叫 front-matter，用来告诉 Hexo 标题、时间、分类和标签。

## Front-matter

```yaml
---
title: 文章标题
date: 2026-12-24 09:00:00
categories:
  - 随笔
tags:
  - 建站
description: 首页摘要，不写则自动截取正文
cover: /img/cover.svg       # 首页封面，可选
toc: true                    # 是否显示目录
sticky: 1                    # 置顶，数值越大越靠前，可选
---
```

`categories` 是树状的（一篇文章属于一个分类路径），`tags` 是平铺的。写多个标签就用 YAML 列表，别写成逗号分隔的字符串——那样会被当成一个长标签。

## 摘要分割

正文里插入一个 HTML 注释作为摘要标记（`&lt;!-- more --&gt;`），首页只显示它之前的内容，点进文章才看全文。不写的话，主题会从正文自动截取前 300 字。

## 图片

推荐用「文章资源文件夹」：`post_asset_folder: true` 已在主配置里开启，`npm run new` 会自动建一个和文章同名的文件夹。把图片丢进去，然后：

```markdown
![示意图](screenshot.png)
```

也可以放 `source/img/` 下，用绝对路径 `![](/img/cover.svg)` 引用。注意 Hexo 默认不处理相对路径跳转，`relative_link` 保持 `false` 就好。

## 代码与表格

````markdown
```js
const site = { generator: 'Hexo', host: 'GitHub Pages' }
console.log(site.generator)
```
````

```js
const site = { generator: 'Hexo', host: 'GitHub Pages' }
console.log(site.generator)
```

| 工具 | 作用 | 是否收费 |
| --- | --- | --- |
| Hexo | Markdown → HTML | 免费 |
| GitHub Actions | 自动构建部署 | 公开仓库免费 |
| GitHub Pages | 静态托管 | 免费 |

## 站内链接

用 Hexo 的 `post_link` 标签，它会随 permalink 变化自动更新，不会写死 URL：

````markdown
{% raw %}{% post_link hello-world '第一篇文章' %}{% endraw %}
````

渲染结果：{% post_link hello-world '第一篇文章' %}。

## 草稿与定时

`npm run new -- draft "未完成" --path source/_drafts` 之类不常用；简单做法是 `hexo new draft "标题"`，草稿放在 `source/_drafts/`，本地预览加 `--draft` 才可见。主配置里 `future: true`，所以写了未来时间的文章也会照常生成，不用担心时区导致文章「消失」。
