---
title: 静态博客上线之后：sitemap、canonical 与 IndexNow 收录实战
date: 2026-12-24 23:20:00
categories:
  - 工具
tags:
  - SEO
  - IndexNow
  - GitHub Pages
  - Hexo
  - Bing Webmaster Tools
description: 网站能打开不等于能被搜到。记录把 Hexo + GitHub Pages 站点交给搜索引擎的完整过程：robots.txt、sitemap、站长平台验证、canonical 排错，以及用 GitHub Actions 自动通知 IndexNow。
toc: true
---

站点上线那天很容易产生一个错觉：浏览器里能打开，就等于别人能搜到。实际上这是三件独立的事 —— **可访问**、**被抓取**、**被索引**。静态站点把第一件做得极好，后两件默认没人管。这篇按踩坑顺序把整条链路记下来。

<!-- more -->

## 一、先分清三个层次

| 层次 | 谁负责 | 典型信号 |
| --- | --- | --- |
| 可访问 | GitHub Pages | 首页返回 200 |
| 被抓取 | 搜索引擎爬虫 | 站长后台显示「最后一次爬行」 |
| 被索引 | 搜索引擎索引库 | `site:` 查询出现你的页面 |

抓取和索引之间还有排队，新域名通常要几天到几周。**「刚提交就去搜，搜不到」是常态，不是故障**。

## 二、给爬虫一张地图

Hexo 用 `hexo-generator-sitemap` 生成 `sitemap.xml`，再手写一个 `source/robots.txt`：

```text
User-agent: *
Allow: /
Sitemap: https://<用户名>.github.io/sitemap.xml
```

Hexo 会把 `source/` 下不需要渲染的文件**逐字节复制**到产物根目录，所以验证文件、`robots.txt`、key 文件都可以直接放这里，`git push` 后由 Actions 自动带上。

一个真实踩过的坑：`sitemap.template` 只能填**本地文件路径**，插件内部用 `readFileSync` 读取；填远程 URL 会直接 `ENOENT` 导致构建失败。不填、用插件自带模板就好。

顺带确认 sitemap 是合法 XML（根标签 `urlset`、标准命名空间）、每条 `<loc>` 都能返回 200，比看页面长什么样有用得多。

## 三、验证站点所有权：只能放文件

想在 Bing Webmaster Tools 或百度搜索资源平台看收录数据，先要证明站点归你。选项一般有 DNS 记录、HTML 元标签、上传文件三种。

`*.github.io` 是 GitHub 分配的子域，**你改不了它的 DNS 记录**，所以 DNS TXT / CNAME 验证必然走不通。最省事的是「上传验证文件」：下载平台给的 `BingSiteAuth.xml` 或 `baidu_verify_xxx.html`，放进 `source/` 根目录再 push，线上就能通过根路径访问，回平台点验证即可。

这类文件里只有一串公开校验码，不是密钥，放公开仓库没问题。

## 四、最隐蔽的坑：canonical 指向了 index.html

站长后台的 **URL 检查** 给出了关键线索：

- 探索 ✓、爬行 ✓、页面获取成功、允许索引 = 是的
- 索引 ✗：**「未被索引，因为本页面是规范页面的替代版本」**
- 规范 URL 指向 `.../posts/xxx/index.html`

也就是说，页面里那行 `<link rel="canonical">` 把带 `index.html` 的地址声明成了正本，而我们提交和分享的是干净的 `/` 结尾地址。搜索引擎认为后者只是副本，**礼貌地拒绝索引**。

根因在 Butterfly 主题的 `layout/includes/head.pug`：

```pug
link(rel="canonical" href=urlNoIndex(null,config.pretty_urls.trailing_index,config.pretty_urls.trailing_html))
```

它把站点的 `pretty_urls` 配置透传给 `urlNoIndex` 辅助函数。Hexo 默认 `trailing_index: true`、`trailing_html: true`，于是 canonical 带上了 `index.html`。修法只有两行：

```yaml
pretty_urls:
  trailing_index: false
  trailing_html: false
```

改完不能只看 canonical，要做三项回归验证：

1. canonical 变成干净的 `/` 结尾，**两种访问地址的 canonical 都指向它**
2. 页面内部链接清单逐项 diff —— 本次实测完全一致，没有破坏站内导航
3. sitemap 里所有 `index.html` 后缀消失，构建产物数量不变、无报错

这个 bug 影响全站每一页，修一次全部受益。如果一直放着不修，sitemap 提交得再勤也只是让爬虫反复看到「副本」，白等。

## 五、IndexNow：让「发文章」自动喊一声

sitemap 是**被动清单**，爬虫自己决定什么时候来看；IndexNow 是**主动 ping**：内容新增、更新或删除时，把变动的 URL 直接告诉搜索引擎，让它优先抓这批地址。一次提交会同步给 Bing、Yandex、Naver、Seznam、Yep 等参与方。

### key 文件规则

- key 是 8–128 位的字母、数字、短横线字符串
- 站点根目录放一个 `<key>.txt`，**文件内容只有 key 本身**（UTF-8，无多余文字）
- 提交时带上 `host`、`key`、`keyLocation`、`urlList`
- 协议靠这个文件验证域名所有权，**key 不需要在任何后台注册**，所以自己用随机数生成与在菜单里点「生成」完全等价
- 轮换 key：替换根目录的旧文件、改用新 key 提交，下一次提交会自动触发重新验证

官网和站长后台的「生成 API 密钥」只是发一个合规随机串给你，是便利功能，不是开通开关。

### 提交方式

单个 URL 可以用 GET：

```text
https://api.indexnow.org/indexnow?url=<编码后的完整URL>&key=<key>
```

批量用 POST `https://api.indexnow.org/indexnow`：

```json
{
  "host": "<用户名>.github.io",
  "key": "<key>",
  "keyLocation": "https://<用户名>.github.io/<key>.txt",
  "urlList": ["https://<用户名>.github.io/posts/new-post/"]
}
```

返回码含义：**200** 已受理，**202** key 待验证（首次提交常见），**429** 触发限流。注意 200 只代表受理，不承诺一定进索引。

### 接到部署流程里

在 `deploy.yml` 里加一个 `needs: deploy` 的 job，部署成功后才运行，并用 `continue-on-error: true` 保证通知失败不拖垮站点发布。脚本做增量，不要把 sitemap 当推送源反复倒全站：

1. `git diff --name-status <before> <after>` 取本次变动文件
2. 文章 `source/_posts/<slug>.md` → `posts/<encodeURI(slug)>/`；静态页 → `/about/` 之类
3. 配置、主题、工作流变动视为全站变更，补上首页、归档、分类、标签与全部文章
4. 文章增删会改变首页列表，一并通知
5. 无内容变动就跳过

两个实现细节容易写错：`--name-status` 是「状态 + 路径」**两列**（重命名时三列），稳妥做法是取最后一列；环境变量显式设为空字符串用于本地调试时，`x || 'HEAD'` 会把空串吞掉，要用 `!== undefined` 判断。

验证闭环：三个 job 全 success → 根目录 key 文件 200 且内容一致 → 手动打一次 API 看返回 200。之后每次 `git push` 都会自动带上这一步。

## 六、看后台状态时别被缓存骗了

URL 检查页显示的是**上一次抓取的快照**，不是实时页面。判断依据看「最后一次爬取尝试」的时间：如果修复部署发生在这次抓取之后，页面当然还显示旧的规范 URL。右上角的「请求索引」被接受后，也要等重新抓取才会刷新。

另外几个节奏问题：

- 重新提交 sitemap 会把状态从「成功」重置成「处理」，属正常；别因为看到「处理」就反复提交
- 「实时网址」标签会现场抓一次当前页面，适合立刻确认修复是否被识别
- 「必应索引」标签要等重爬才更新
- 带 `index.html` 的旧地址不用单独处理，canonical 修好后引擎会自然合并淘汰

## 七、检查清单

- [ ] `source/robots.txt` 指向线上 sitemap
- [ ] sitemap 是合法 XML，所有 `<loc>` 返回 200，无 `index.html` 后缀
- [ ] 验证文件放在 `source/` 根目录并已上线
- [ ] `pretty_urls` 两项为 `false`，canonical 与提交地址一致
- [ ] key 文件在站点根目录可访问，内容仅 key
- [ ] 部署工作流有增量 IndexNow 通知，且失败不影响部署
- [ ] 提交后看「最后一次爬行」时间，而不是反复刷新搜索结果

## 八、边界与期望

- **抓取 ≠ 索引**：站长后台显示「成功」「发现 N 个 URL」只说明地图读到了，离搜索结果还有排队
- **Google 不参与 IndexNow**：它靠 sitemap、公开外链和自然抓取，站长后台只是加速和观测工具，不是收录的前提
- **公开外链有用**：公开仓库的 README、Discussions、个人资料页贴一次站点地址，被发现的速度通常比空等明显更快
- **网络差异**：不同搜索引擎的后台在国内可达性不同，验证方式也可能被验证码拦住，这不影响站点本身
- **别反复重置**：重复提交 sitemap、反复点请求索引不会加速，反而可能触发限流

整条链路做完，日常只剩一件事：写 Markdown → push。构建、部署、给搜索引擎发通知都在云端自动完成，电脑关机也照常运行。
