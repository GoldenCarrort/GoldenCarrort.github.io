// 部署完成后，把本次 push 真正变动的页面通知给 IndexNow（Bing / Yandex / Naver / Seznam / Yep）。
// 协议规定 key 文件必须放在站点根目录、内容只有 key 本身；脚本会自动从 source/ 里找到它。
// 只推增量 URL，不把整站 sitemap 当推送源，避免触发 429 限流。

import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'

const HOST = 'goldencarrort.github.io'
const SITE = `https://${HOST}`
const ENDPOINT = 'https://api.indexnow.org/indexnow'
const SOURCE = 'source'

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

// 1. 找到 key 文件（32 位十六进制；轮换 key 只需替换文件，无需改代码）
const keyFile = readdirSync(SOURCE).find(f => /^[a-zA-Z0-9-]{8,128}\.txt$/.test(f) && /^[a-zA-Z0-9-]{8,128}$/.test(readFileSync(`${SOURCE}/${f}`, 'utf8').trim()))
if (!keyFile) {
  console.log('IndexNow: no key file found in source/, skip')
  process.exit(0)
}
const key = readFileSync(`${SOURCE}/${keyFile}`, 'utf8').trim()
const keyLocation = `${SITE}/${keyFile}`

// 2. 本次 push 变更的文件（push 事件用 event.before/after，手动触发用 HEAD^）
const base = process.env.INDEXNOW_BASE || 'HEAD^'
// 显式设为空字符串时对比工作区（本地调试用），未设置才使用 HEAD
const head = process.env.INDEXNOW_HEAD !== undefined ? process.env.INDEXNOW_HEAD : 'HEAD'
let changed
try {
  // head 省略时对比工作区，方便本地手动运行
  changed = git('diff', '--name-status', ...(head ? [base, head] : [base])).split('\n').filter(Boolean)
} catch {
  changed = git('ls-tree', '-r', '--name-only', 'HEAD').split('\n') // 首次提交：视作全量
}
console.log(`IndexNow: ${changed.length} changed file(s) from ${base}${head ? `..${head}` : ' (worktree)'}`)

// 3. 把改动文件映射成规范 URL
const urls = new Set()
let siteWideChange = false
const staticPages = new Set()

for (const line of changed) {
  // --name-status 格式为 "状态\t路径"（重命名时是三列）
  const cols = line.split('\t')
  const path = cols[cols.length - 1]
  if (!path) continue
  if (/^(_config[^/]*\.yml|scaffolds\/|\.github\/|package(?:-lock)?\.json)/.test(path)) {
    siteWideChange = true // 配置/构建变动会影响全站页面
    continue
  }
  if (/^source\/_posts\/.+\.md$/.test(path)) {
    const slug = path.replace(/^source\/_posts\//, '').replace(/\.md$/, '')
    urls.add(`${SITE}/posts/${encodeURI(slug)}/`)
  } else if (/^source\/.+\/index\.md$/.test(path)) {
    urls.add(`${SITE}/${path.slice('source/'.length, -'/index.md'.length)}/`)
  } else if (/^source\/[^/]+\.md$/.test(path)) {
    urls.add(`${SITE}/${encodeURI(path.slice('source/'.length, -3))}/`)
  }
  if (/^source\//.test(path)) staticPages.add(path)
}

if (siteWideChange) {
  for (const f of readdirSync(`${SOURCE}/_posts`)) {
    if (f.endsWith('.md')) urls.add(`${SITE}/posts/${encodeURI(f.slice(0, -3))}/`)
  }
  for (const p of ['about', 'message', 'tags', 'categories', 'archives']) {
    urls.add(`${SITE}/${p}/`)
  }
}
// 文章增删或全站配置变动都会改变首页列表，一并通知
if (urls.size || staticPages.size || siteWideChange) urls.add(`${SITE}/`)

const urlList = [...urls].sort()
if (!urlList.length) {
  console.log('IndexNow: no content changes, skip')
  process.exit(0)
}

const payload = { host: HOST, key, keyLocation, urlList }
console.log('IndexNow: submitting', urlList.length, 'URL(s)')
for (const u of urlList) console.log('  -', u)

if (process.env.INDEXNOW_DRY_RUN === '1') {
  console.log('IndexNow: dry run, no request sent')
  process.exit(0)
}

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload)
})
const text = await res.text()
console.log(`IndexNow: HTTP ${res.status} ${text.slice(0, 200)}`)
// 200 = 已受理，202 = key 待验证（首次提交常见）；429 限流也不让部署失败
if (![200, 202].includes(res.status)) process.exitCode = 1
