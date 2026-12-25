# GoldenCarrort.github.io

用 **Hexo 8 + Butterfly 主题** 生成静态博客，由 **GitHub Actions** 自动部署到 **GitHub Pages**。
全程免费，Markdown 写作，`git push` 即发布，所有内容都在 Git 里可回滚。

- 线上地址：https://goldencarrort.github.io/
- 主题：Butterfly 5.7.3（暗色模式、目录、本地搜索、字数统计）
- Node 要求：>= 20.19.0（本仓库工作流固定用 22）

## 想搭一个同款？

这个仓库本身就是完整模板，按这个顺序看就能复现：

1. [线上站点](https://goldencarrort.github.io/) —— 先看成品
2. [部署链路与排错笔记](https://goldencarrort.github.io/posts/hexo-github-pages-deploy/) —— 从 push 到上线的完整链路和报错速查表
3. [Markdown 写作速查](https://goldencarrort.github.io/posts/markdown-writing-guide/) —— front-matter、图片、代码块、站内链接
4. 源码与提交历史：`git clone https://github.com/GoldenCarrort/GoldenCarrort.github.io.git`

克隆后改 `_config.yml` 里的 `title` / `url` / `author`，以及 `_config.butterfly.yml` 里的菜单和社交链接，再按下面的「首次部署清单」走一遍即可。Giscus 评论的 `repo_id` / `category_id` 与账号绑定，需要到 https://giscus.app/ 重新生成。

## 日常写作

```bash
npm ci                        # 首次 clone 后装依赖（用 ci，别用 install）
npm run new -- "新文章标题"     # 生成 source/_posts/新文章标题.md 及同名资源文件夹
npm run dev                   # 本地预览 http://localhost:4000
git add . && git commit -m "post: 新文章" && git push
```

推上去之后 Actions 自动跑 `npm ci` → `hexo generate` → 部署，约 1–2 分钟上线。

文章 front-matter、图片、代码块、站内链接的写法见 [`source/_posts/markdown-writing-guide.md`](source/_posts/markdown-writing-guide.md)；
构建链路和排错表见 [`source/_posts/hexo-github-pages-deploy.md`](source/_posts/hexo-github-pages-deploy.md)。

## 首次部署清单（只需做一次）

本地代码、工作流、文章和首次提交都已经准备好了，剩下三步：

### 1. 在 GitHub 建空仓库

打开 https://github.com/new：

- Repository name 填 **`GoldenCarrort.github.io`**（必须和用户名完全一致，大小写不敏感但建议全小写：`goldencarrort.github.io`）
- 选 **Public**
- **不要**勾选 Add a README / .gitignore / license —— 空仓库才不会和本地提交冲突

点 Create repository。

### 2. 推送代码

```bash
cd C:/Users/Golde/WorkBuddy/2026-12-24-07-12-45/GoldenCarrort.github.io
git remote add origin https://github.com/GoldenCarrort/GoldenCarrort.github.io.git
git push -u origin main
```

GitHub 已不支持用账号密码推送，需要一个 **Personal Access Token** 当密码：

1. 打开 https://github.com/settings/tokens/new
2. Note 随便填，Expiration 建议选 7 days，勾选 **`repo`**
3. Generate token → 复制（只显示一次）
4. push 时 Username 填 `GoldenCarrort`，Password 粘贴 token（不是账号密码）
5. 用完建议到 https://github.com/settings/tokens 撤销它

> 你的 git 已配置 `user.name=GoldenCarrort`、`user.email=3964326799@qq.com`。若这个邮箱没在 GitHub 验证过，只是提交不显示头像，不影响部署。

### 3. 把 Pages 构建源切成 GitHub Actions

仓库 → **Settings** → **Pages** → Build and deployment → **Source** 选 **GitHub Actions**。

这一步是必须的：工作流用 `actions/deploy-pages` 上传构建产物，Pages 必须知道要从 Actions 取内容，而不是从分支根目录读。选完之后 Actions 会自动跑一次（也可以在 Actions 页点 Run workflow 手动触发）。

完成的标志：Actions 里 `Deploy Hexo to GitHub Pages` 变绿，然后打开 https://GoldenCarrort.github.io 就能看到首页。

## 常见报错

| 现象 | 处理 |
| --- | --- |
| `hexo: command not found` | Hexo 是本地依赖，用 `npm run dev` / `npx hexo` |
| `npm ci` 在 Actions 失败 | `package-lock.json` 必须提交（本仓库已提交） |
| `Get Pages site failed` / 部署 404 | 上面的第 3 步没做，Source 没选 GitHub Actions |
| 页面打开但样式全丢 | `_config.yml` 的 `url` / `root` 不对；用户级 Pages 固定 `root: /` |
| `Password authentication was removed` | 用 PAT 当密码，别用账号密码 |
| `CONNECT tunnel failed, response 502` | 本机走代理但 git 没读到：<br>`echo $HTTPS_PROXY` 查看代理地址，再执行<br>`git config --global http.proxy $HTTPS_PROXY`<br>或只对本次生效：`git -c http.proxy=<代理地址> push` |
| `YAMLException` | 检查 `_config.yml` / `_config.butterfly.yml` 缩进、冒号后空格、中文引号 |
| 文章不显示 | 检查 front-matter 的 `date` 与 `future: true`、时区 `Asia/Shanghai` |
| 下划线开头目录丢失 | 工作流里已 `touch public/.nojekyll` 绕过 Jekyll |

完整排错笔记：`source/_posts/hexo-github-pages-deploy.md`。

## 搜索引擎收录（已配置）

- `source/robots.txt`：`Allow: /` + 指向 `https://goldencarrort.github.io/sitemap.xml`
- `source/BingSiteAuth.xml`：Bing Webmaster Tools 所有权验证文件（公开校验码，非密钥）
- `_config.yml` 的 `pretty_urls.trailing_index/trailing_html` 必须为 `false`，否则 canonical 会带 `index.html`，Bing 会把 `/` 判为备用版本而拒绝索引
- **IndexNow 自动通知**：`scripts/indexnow.mjs` 会在每次部署完成后，把本次 push 变动的 URL POST 到 `https://api.indexnow.org/indexnow`，通知 Bing / Yandex / Naver / Seznam / Yep。只推增量，不重复推全站
- key 文件 `source/<32位key>.txt` 内容为 key 本身，必须能通过 `https://goldencarrort.github.io/<key>.txt` 公开访问。轮换 key 只需替换该文件，脚本会自动识别新 key，无需改代码
- 本地调试：`INDEXNOW_DRY_RUN=1 INDEXNOW_BASE=HEAD^ node scripts/indexnow.mjs`
- 通知失败不会让部署变红（工作流里 `continue-on-error: true`）；到 Bing Webmaster Tools 左侧 **IndexNow** 看提交统计与失败原因

## 目录结构

```
.
├── .github/workflows/deploy.yml   # push → 构建 → 部署 → IndexNow 通知
├── scripts/indexnow.mjs          # 按本次 push 的 diff 推送变更 URL
├── source/
│   ├── _posts/                   # 所有 Markdown 文章
│   ├── about|tags|categories/    # 独立页面
│   ├── img/                      # 本地图片（SVG，无外链图床）
│   ├── <key>.txt                 # IndexNow key 文件
│   ├── robots.txt / BingSiteAuth.xml
│   └── message/index.md          # 留言板
├── scaffolds/post.md             # 新文章 front-matter 模板
├── _config.yml                   # Hexo 站点配置
├── _config.butterfly.yml          # 主题覆盖配置（不要改 node_modules）
├── package.json / package-lock.json
└── public/                        # 构建产物，已 gitignore
```

改站名、简介、作者：编辑 `_config.yml` 的 `title` / `subtitle` / `description` / `author`。
改菜单、头像、社交链接、暗色模式：编辑 `_config.butterfly.yml`。
