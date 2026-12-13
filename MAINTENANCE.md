# 主页维护指南

本站基于 [al-folio](https://github.com/alshedivat/al-folio) Jekyll 模板构建，通过 Docker 本地预览、GitHub Actions 自动部署到 `xinwuchn.github.io`。

---

## 目录

1. [快速启动本地预览](#1-快速启动本地预览)
2. [常见更新操作](#2-常见更新操作)
3. [项目文件结构说明](#3-项目文件结构说明)
4. [发布到线上](#4-发布到线上)
5. [常见问题](#5-常见问题)
6. [引用次数是怎么更新的](#6-引用次数是怎么更新的)
7. [视觉样式维护](#7-视觉样式维护clean-设计系统2026-12)

---

## 1. 快速启动本地预览

需要一个 Docker daemon。本机用 **OrbStack**（比 Docker Desktop 省内存、启动快）：

```bash
open -a OrbStack            # 启动，等菜单栏图标就绪
docker context use orbstack # 一次性设置，之后持久生效
```

> OrbStack 设置 → General 勾选 "Start at login" 可省掉第一步。
> 想换回 Docker Desktop：`docker context use desktop-linux`（注意两者镜像存储独立，切换后需重新构建）。

### 方式一：VSCode Container Tools 扩展（推荐）

装扩展 `ms-azuretools.vscode-containers`，然后：

1. 右键 `compose.yaml` → **Compose Up**（首次会自动构建镜像）
2. 浏览器访问 <http://localhost:8080>
3. 收工：侧边栏鲸鱼图标 → Containers → 右键容器 → **Compose Down**

侧边栏里右键容器还能 `View Logs` 看 Jekyll 构建输出和报错，`Attach Shell` 进容器调试。

> 不要用镜像上的 `Run` / `Run Interactive`——它不带端口映射和目录挂载，容器起来了也访问不到。只有 Compose Up 才会读 `compose.yaml` 里的完整参数。

### 方式二：命令行

```bash
docker compose up          # 首次自动构建；Ctrl-C 停止
docker compose up -d --build   # 改了 Dockerfile / Gemfile 后强制重建
```

### 热重载行为

- **源文件改动**（`_pages/`、`_posts/`、`_data/` 等）自动触发增量重建，浏览器**自动刷新**（livereload 走 35729 端口，已在 `compose.yaml` 里映射）
- **`_config.yml` 改动**也会自动重启 Jekyll——`bin/entry_point.sh` 里有个 `inotifywait` 循环盯着它。重启约需十几秒，看容器日志确认
- 极少数情况下 watcher 漏事件，`touch` 任一 `_pages/*.md` 强制重建，或 Compose Down 再 Up

---

## 2. 常见更新操作

### 2.1 修改个人信息（关于页）

- 文件：`_pages/about.md`
- 头像图片：`assets/img/Imagephoto.jpg`（frontmatter 的 `profile.image`）
- subtitle、职位等写在 frontmatter 里，正文用 HTML/Markdown 自由编辑
- 姓名上方的小标题（眉标）写在 frontmatter 的 `eyebrow`，不写时显示 “Computational materials science”

### 2.2 添加 News（主页 News 列表）

- 目录：`_news/`
- 新建文件 `announcement_N.md`：
  ```yaml
  ---
  layout: post
  date: 2025-06-01
  inline: true
  related_posts: false
  ---
  One-line news content here. :sparkles:
  ```
- 显示数量在 `_config.yml` 的 `announcements.limit` 控制

### 2.3 添加 / 更新论文

- 文件：`_bibliography/papers.bib`（标准 BibTeX 格式）
- `selected={true}` 的条目会显示在首页 "Selected Publications"
- 可选字段（al-folio 扩展）：
  - `abbr`：期刊缩写徽章（左侧显示）
  - `abstract`：展开按钮
  - `pdf`：PDF 文件名（放 `assets/pdf/`）或 URL
  - `preview`：缩略图（放 `assets/img/publication_preview/`）
  - `html`：论文网页
  - `bibtex_show={true}`：显示 BibTeX 按钮
  - `selected={true}`：标记为 selected paper

### 2.4 添加会议报告（Presentations 页）

- **数据文件**：`_data/presentations.yml`
- **渲染模板**：`_pages/teaching.md`（即 `/presentations/` 页面）
- 直接在 YAML 里追加条目即可（**最新的放最上面**）：
  ```yaml
  - type: invited          # invited | contributed | poster
    title: "Talk title"
    conference: "Conference full name"
    location: "City, Country"
    date: 2025-06-15       # YYYY-MM-DD
    year: 2025             # 用于分组
    lat: 35.6762           # 可选，用于世界地图标记
    lng: 139.6503          # 可选，配合 lat 一起写
    url: https://...       # 可选，会议官网（会议名称变超链接）
    slides: /assets/pdf/talks/xxx.pdf  # 可选
    authors: "Xin Wu, Collaborator"    # 可选，"Xin Wu" 自动加下划线
    abstract: "One-line summary."      # 可选
  ```
- **Invited 报告使用深蓝实心标签和深蓝左侧细线**；Contributed 为浅蓝标签，Poster 为灰色标签。三者同属蓝色系，靠深浅区分
- 页面顶部有一张 **世界地图**，按 `lat`/`lng` 显示参会位置，按类型着色。坐标可从 [latlong.net](https://www.latlong.net/) 或 Google Maps 右键获取
- Slides PDF 放 `assets/pdf/talks/`（按需 `mkdir`）

### 2.5 写博客

- 目录：`_posts/`
- 文件名格式：`YYYY-MM-DD-slug.md`
- Frontmatter 示例：
  ```yaml
  ---
  layout: post
  title: 你的标题
  date: 2025-06-01
  description: 一句话摘要
  tags: [MD, DFT]          # 显示在 Blog 首页的标签
  categories: Research     # 显示分类
  ---
  ```
- `_posts/to-post-list.md` 是待写文章清单（个人备忘，不会发布）

### 2.6 更新 CV

- 模式一：**通过 YAML 数据文件**（推荐）
  - 编辑 `assets/json/resume.json`，页面会自动渲染
- 模式二：**直接 PDF**
  - 把 PDF 放 `assets/pdf/my_cv.pdf`，在 `_pages/cv.md` frontmatter 设 `cv_pdf: my_cv.pdf`

### 2.7 更改导航栏顺序或隐藏页面

- 编辑各 `_pages/*.md` 的 frontmatter：
  - `nav: true` / `false` 控制是否显示
  - `nav_order: N` 控制顺序
- 当前导航（`nav: true`）：About(1) → Publications(2) → Presentations(3) → CV(4) → Blog(5)

### 2.8 开关站点功能

编辑 `_config.yml` 后容器会**自动重启 Jekyll**，等十几秒生效。常用开关：

| 选项 | 作用 |
|---|---|
| `enable_darkmode` | 暗黑模式切换 |
| `enable_math` | MathJax 数学公式 |
| `enable_medium_zoom` | 图片放大查看 |
| `enable_publication_badges.google_scholar` | Google Scholar 引用徽章（容易限流，已关闭）|
| `giscus_comments`（在 defaults 里）| 所有页面底部的评论区 |
| `giscus.reactions_enabled` | 评论区顶部 emoji 反应 |
| `search_enabled` | 顶部搜索框 |

---

## 3. 项目文件结构说明

### 根目录

| 文件 / 目录 | 作用 | 你需要动吗？ |
|---|---|---|
| `_config.yml` | **站点全局配置**：标题、作者信息、导航、插件开关、Giscus、社交链接、Scholar ID 等 | 偶尔改 |
| `Dockerfile` | Docker 镜像构建定义（Ruby + Jekyll + ImageMagick） | 基本不动 |
| `compose.yaml` | 本地预览的容器编排（端口映射 + 目录挂载） | 基本不动 |
| `Gemfile` | Ruby 依赖声明 | 加插件时改 |
| `Gemfile.lock` | 依赖锁定版本。**容器会重写它，不要提交**，见 [4. 发布到线上](#4-发布到线上) | 不要动 |
| `package.json` / `package-lock.json` | 少量 npm 工具（purgecss 等） | 基本不动 |
| `purgecss.config.js` | 生产构建时清理无用 CSS 的配置 | 基本不动 |
| `robots.txt` | 搜索引擎爬虫规则 | 基本不动 |
| `LICENSE` | MIT 许可证 | 不动 |
| `README.md` | 仓库 README | 按需 |
| `MAINTENANCE.md` | **本文件** | — |
| `.github/workflows/deploy.yml` | GitHub Actions 自动部署工作流 | 基本不动 |
| `.dockerignore` / `.gitignore` | 构建和版本控制忽略规则 | 基本不动 |
| `bin/entry_point.sh` | Docker 容器入口脚本，启动 Jekyll serve | 基本不动 |

### 内容目录（**这些才是你经常要改的**）

| 目录 | 作用 |
|---|---|
| `_pages/` | 各独立页面（about / publications / teaching / cv / blog / news / 404） |
| `_posts/` | 博客文章（文件名必须 `YYYY-MM-DD-*.md`）|
| `_news/` | 主页滚动的 news/announcements |
| `_bibliography/papers.bib` | 论文数据（BibTeX）|
| `_data/` | YAML 数据文件，见下 |
| `assets/` | 所有静态资源，见下 |

### `_data/` — 结构化数据

| 文件 | 作用 |
|---|---|
| `coauthors.yml` | 合作者信息，papers.bib 里引用名会自动链接 |
| `cv.yml` | CV 页面的结构化数据（如果 cv.md 用数据模式）|
| `venues.yml` | 期刊/会议的全名到缩写映射（显示 abbr 徽章）|
| `presentations.yml` | **会议报告数据**（你主要更新的文件之一）|
| `scholar_stats.yml` | 总引用数 / h-index / i10-index，**CI 自动生成，勿手改** |
| `citations.yml` | 每篇论文的引用数，**CI 自动生成，勿手改** |

### `assets/` — 静态资源

| 子目录 | 作用 |
|---|---|
| `img/` | 图片（头像、封面、博客插图）|
| `img/publication_preview/` | 论文缩略图 |
| `pdf/` | 可下载 PDF（论文、CV、slides）|
| `pdf/talks/` | 会议报告 slides |
| `bibliography/` | bib 文件的额外资源（al-folio 内部）|
| `css/` | 自定义 CSS（极少需要改）|
| `js/` | 自定义 JavaScript |
| `fonts/` / `webfonts/` | 字体 |
| `json/` / `plotly/` / `jupyter/` / `audio/` / `video/` / `html/` | 嵌入到博客/页面的多媒体素材 |

### 模板和插件（**一般不需要改**）

| 目录 | 作用 |
|---|---|
| `_layouts/*.liquid` | 页面布局模板（default / page / post / about / bib / cv / distill / page 等）|
| `_includes/*.liquid` | 可复用的模板片段（header、footer、figure、giscus、news 等）|
| `_sass/` | SCSS 样式源文件（主题、变量、响应式等）|
| `_plugins/*.rb` | 自定义 Jekyll 插件（引用数抓取、文件存在检查、下载第三方库等）|

### 生成产物和缓存（**勿手动修改**）

| 目录 | 作用 |
|---|---|
| `_site/` | Jekyll 构建输出（本地预览用），已 gitignore |
| `.jekyll-cache/` | 增量构建缓存，已 gitignore |
| `node_modules/` | npm 依赖，已 gitignore |

---

## 4. 发布到线上

`.github/workflows/deploy.yml` 会在你 `git push` 到 `master` 分支时自动构建并部署到 GitHub Pages。

### ⚠️ 两个必须知道的坑

**坑一：`Gemfile.lock` 会被容器改坏，绝对不能提交。**

`bin/entry_point.sh` 每次启动都 `rm -f Gemfile.lock` 再让 Jekyll 重新生成，而容器里只有 `aarch64-linux-gnu` 一个平台。生成出来的 lock 文件会**丢掉 `x86_64-linux`**（GitHub Actions runner 的平台）**和 `arm64-darwin`**，还会静默升级 nokogiri、sass-embedded 等 gem 的版本。

一旦提交，CI 的 `bundle install` 很可能因为锁文件不含 runner 平台而直接报错；即使侥幸装上，用的也是一批没在本地测过的 gem 版本。**风险是线上部署挂掉，而你本地一切正常。**

> 注意：`Gemfile.lock` 虽然写在 `.gitignore` 里，但它是**被跟踪的文件**，`.gitignore` 对已跟踪文件无效。所以 `git add .` 照样会把它带上——这就是为什么下面不用 `git add .`。

**坑二：远端有机器人提交。**

GitHub Actions 每天会推 `chore: update Google Scholar stats`（改 `_data/scholar_stats.yml` 和 `_data/citations.yml`）。所以 `git push` 经常被拒（`! [rejected] ... fetch first`）。详见 [6. 引用次数是怎么更新的](#6-引用次数是怎么更新的)。

### 常规流程

```bash
# 1. 本地预览确认无误后，先看清楚要提交什么
git status

# 2. 逐个添加，不要用 git add .
git add _pages/ _posts/ _news/ _bibliography/ _data/ assets/
git commit -m "update: ..."

# 3. 拉取远端机器人提交并变基（机器人只动 scholar_stats.yml，不会冲突）
git pull --rebase origin master

# 4. 推送
git push origin master
```

> `Gemfile.lock` 已被 skip-worktree 忽略（见下），不会再混进来。
> `_data/scholar_stats.yml` 和 `_data/citations.yml` 由 CI 每日自动生成并提交，本地不要手改，也不用 `git add`（见 [6. 引用次数是怎么更新的](#6-引用次数是怎么更新的)）。

几分钟后 <https://xinwuchn.github.io> 自动刷新。在 GitHub 仓库的 Actions 标签页可查看部署进度。

### 推送被拒怎么办

```bash
git status                        # 确认工作区干净
git pull --rebase origin master   # 把你的提交挪到远端提交之上
git push origin master
```

如果 rebase 报冲突（罕见，只有你也改了 `_data/scholar_stats.yml` 时才会），直接采用远端版本：

```bash
git checkout --theirs _data/scholar_stats.yml
git add _data/scholar_stats.yml
git rebase --continue
```

### Gemfile.lock 的本地改动已被忽略

本工作副本已执行过：

```bash
git update-index --skip-worktree Gemfile.lock
```

所以容器怎么改它 `git status` 都不会显示，`git add .` 也带不上，上面流程里的第 1 步可以省。用 `git ls-files -v Gemfile.lock` 确认，输出开头是 `S` 就是生效状态。

> **这是本地索引标志，不随仓库走。** 换台电脑或重新 clone 之后要再执行一次。

**副作用**：将来远端如果真的更新了 `Gemfile.lock`（比如你改了 `Gemfile` 加插件），`git pull` 会报错拒绝覆盖。那时先撤销再拉：

```bash
git update-index --no-skip-worktree Gemfile.lock
git checkout -- Gemfile.lock
git pull
```

### 不该提交的文件

| 文件 | 原因 |
|---|---|
| `Gemfile.lock` | 容器每次启动重新生成，平台信息会丢失（见上） |
| `.claude/settings.local.json` | 本机私有的 Claude Code 配置，与站点无关 |
| `_site/` `.jekyll-cache/` `node_modules/` | 构建产物，已正确 gitignore |

---

## 5. 常见问题

### Q: 改了 `_data/presentations.yml` 页面没更新？

Docker on macOS 的文件监听偶尔漏事件。解决：
```bash
touch _pages/teaching.md
```
或直接重启容器。

### Q: 改了 `_config.yml` 没效果？

正常情况下 `bin/entry_point.sh` 会检测到并自动重启 Jekyll，等十几秒即可。先看日志确认：
```bash
docker compose logs -f site   # 应出现 "Change detected to _config.yml, restarting Jekyll"
```
没出现就手动重启：
```bash
docker compose restart site
```

### Q: 构建报 `Could not locate the included file 'xxx.md'`？

某个 layout 引用了不存在的文件。通常是模板示例页面遗留，检查对应 `_pages/*.md` 和 `_layouts/*.liquid`。

### Q: Google Scholar 报 429 Too Many Requests？

被 Scholar 限流了。本站已关闭自动抓取引用数（`_config.yml` 里 `enable_publication_badges.google_scholar: false`）。如需开启自行评估风险。

### Q: 首次构建很慢？

分两层：

- **镜像构建**（装 Ruby gems 和 ImageMagick）首次几分钟，之后走 Docker 层缓存，除非改了 `Dockerfile` / `Gemfile`
- **Jekyll 站点构建**首次要生成所有响应式图片，约 100 秒。之后有 `.jekyll-cache/` 缓存，一般 7–10 秒

`_site/` 和 `.jekyll-cache/` 挂载在宿主机上，Compose Down 也不会丢，所以重开容器通常十几秒就能访问。

### Q: 想添加新的顶层页面？

1. 在 `_pages/` 新建 `yourpage.md`
2. frontmatter 设置：
   ```yaml
   ---
   layout: page
   permalink: /yourpage/
   title: Your Page
   nav: true
   nav_order: 6
   ---
   ```
3. 正文用 Markdown + Liquid 编写

---

## 6. 引用次数是怎么更新的

一句话：**每天 UTC 06:00，CI 抓一次你的 Google Scholar 主页，同时更新总指标和每篇论文的引用数。本地构建完全不联网。**

### 数据流

```
Google Scholar 主页
  └─ scripts/fetch_scholar_stats.py   （每天由 CI 跑一次）
       ├─ _data/scholar_stats.yml     总引用数 / h-index / i10-index
       │    └─ _pages/publications.md 页面顶部的统计卡片
       └─ _data/citations.yml         每篇引用数，键为 google_scholar_id
            └─ _layouts/bib.liquid    论文条目上的 Citations 徽章
```

一次 HTTP 请求同时拿到两样东西，因为 Scholar 主页本来就同时列出总指标和文章列表。

### 关键约定

- **`_bibliography/papers.bib` 里每条论文的 `google_scholar_id` 必须正确**，否则引用数对不上号。这个 ID 是 Scholar 文章链接里 `citation_for_view=<用户ID>:<文章ID>` 的后半段
- 引用数为 0 的论文不显示 Citations 徽章
- 两个 `_data/*.yml` 都是**自动生成的**，开头有 `do not edit by hand` 注释。本地不要改，也不要 `git add`
- 抓取失败（Scholar 限流）时脚本返回非零且**不覆盖任何文件**，保留上一次的值。workflow 里 `continue-on-error: true`，所以不会让 CI 变红

### 控制点

| 想做什么 | 改哪里 |
|---|---|
| 改抓取频率 | `.github/workflows/update-scholar-stats.yml` 的 `cron: '0 6 * * *'` |
| 立刻手动抓一次 | GitHub 仓库 Actions 页面 → Update Google Scholar stats → Run workflow |
| 本地试跑（会覆盖数据文件）| `python3 scripts/fetch_scholar_stats.py` |
| 本地试跑但不覆盖 | `SCHOLAR_STATS_PATH=/tmp/a.yml SCHOLAR_CITES_PATH=/tmp/b.yml python3 scripts/fetch_scholar_stats.py` |
| 换 Scholar 账号 | workflow 里的 `SCHOLAR_USERID` **和** `_config.yml` 的 `scholar_userid`，两处都要改 |

### 机器人提交

抓到变化时，CI 会以 `github-actions[bot]` 身份提交 `chore: update Google Scholar stats` 并推到 `master`。这就是你 `git push` 偶尔被拒的原因，处理见 [4. 发布到线上](#4-发布到线上)。

因为用 `GITHUB_TOKEN` 推的提交不会触发其他 workflow，它还会显式调用 `gh workflow run deploy.yml` 重新部署站点。

### 已废弃的机制

- `_plugins/semantic-scholar-citations.rb`（**已删除**）：原先在构建时从 Semantic Scholar API 抓单篇引用数。数据源和 Google Scholar 不一致，且会和 CI 争抢改写 `_data/citations.yml`
- `_config.yml` 的 `enable_publication_badges.google_scholar`（**保持 `false`**）：对应 `_plugins/google-scholar-citations.rb`，那是直接爬 Scholar 页面的老方案，容易被 429 限流

---

_最后更新：2026-07-09_


## 7. 视觉样式维护（Clean 设计系统，2026-12）

设计依据是 `.claude/skills/clean`（SKILL.md + DESIGN.md）：白底、留白充足、易读，只用一个蓝色强调色；Poppins 标题 + Roboto 正文 + Inconsolata 等宽；8pt 间距；WCAG 2.2 AA。

### 文件分工

- `_sass/_tokens.scss`：唯一的设计令牌来源（颜色、字体、字号、间距、圆角、动效、深色主题），同时把 al-folio 原有的 `--global-*` 变量桥接到这些令牌。
- `_sass/_academic.scss`：全站组件（导航、按钮、首页、News、论文、CV、博客、正文、弹窗、页脚、响应式、动效、打印）。
- `_sass/_presentations.scss`：报告页（地图、图例、报告列表、地图弹窗）。
- `assets/fonts/clean/`：自托管字体（woff2，只含 latin / latin-ext 子集）和 OFL 许可证；`_includes/head.liquid` 预加载 Roboto 与 Poppins 600。中文使用系统字体回退（PingFang SC、Hiragino Sans 等）。
- 组件里只用语义令牌（如 `var(--color-text-muted)`、`var(--space-24)`），不写裸色值或像素值；需要新值时先加到 `_tokens.scss`。
- al-folio 原有样式文件（如 `_sass/_tabs.scss`）保持不动，覆盖写在 `_academic.scss`，它在 `assets/css/main.scss` 中最后引入。
- 正文宽度仍由 `_config.yml` 的 `max_width` 控制；博客正文阅读栏为 `--measure`（720px）。

### 令牌速查

| 类别 | 取值 |
| --- | --- |
| 字号 | 12 / 14 / 16 / 20 / 24 / 32 px（`--text-12` … `--text-32`）；正文 16px，长文行高 28px |
| 字体 | 标题 Poppins 600；正文 Roboto；日期、标签、计数用 Inconsolata |
| 间距 | 8pt 网格：`--space-8/16/24/32/40/48/64/96`；4 和 12 只用于紧凑控件 |
| 圆角 | `--radius-sm` 4px（徽章、代码），`--radius-md` 8px（按钮、卡片、图片） |
| 颜色 | 主色 #3B82F6、辅色 #8B5CF6、成功 #16A34A、警告 #D97706、危险 #DC2626、背景 #FFFFFF、正文 #111827 |

### 颜色与可访问性的取舍

- #3B82F6 在白底上的对比度只有 3.68:1，达不到正文 AA 要求（4.5:1）。所以它只用于非文字元素（焦点环、导航当前项下划线、地图标记、选中边框）；链接和蓝色文字用 `--color-primary-text`（#2563EB，5.17:1）。
- 辅色、成功色、警告色同理：文字使用更深一级（violet-700 / green-700 / amber-700）。
- 深色主题由同一调色板推导（背景 #111827、正文 #F9FAFB、链接 #60A5FA），在 `html[data-theme='dark']` 下覆盖语义令牌，组件不用单独写深色样式。
- 正文、News、博客中的链接保留下划线，不只靠颜色区分。

### 组件约定

- 首页（`_layouts/about.liquid`）：眉标 → 姓名 → 职位 / 机构 → 操作按钮 → 简介 → 研究方向 → News。Email 是唯一的主按钮（实心蓝），Google Scholar 和 CV 为描边按钮；ORCID / ResearchGate / GitHub / 微信为 44×44 图标按钮（`social.liquid` 用 `skip_primary=true` 避免重复显示 Email 和 Scholar）。职位与机构仍在 `_pages/about.md` 的 `subtitle` 和 `affiliation` 中维护。
- `_pages/about.md` 研究方向列表后的 `{: .interest-grid}` 把列表排成两列卡片（手机上为一列）；删掉这一行即恢复普通列表。
- News（`_includes/news.liquid`）是 `<ol class="news-list">`，左列为等宽字体日期；没有新闻时显示空状态文案。
- 论文页：统计数字是 `<dl class="pub-stats">`，引用次数整块链接到 Google Scholar。筛选按钮同步 `aria-pressed`，计数为 0 时自动禁用。Abstract / BibTeX / Award 是 `<button>` 并同步 `aria-expanded`（逻辑在 `assets/js/common.js`）。论文、报告、CV 的原始数据不需要为样式调整而改写。
- 报告页：三种报告类型都用主色蓝，靠深浅区分，灰度下和色弱读者也能分清。Invited 是深蓝实心标签加左侧细线（`--color-talk-invited`，深色模式改为浅蓝），Contributed 是浅蓝标签，Poster 是灰色标签；地图图钉、图例和弹窗沿用同一套颜色。地图颜色读取 `--color-map-*` 令牌。地图底图始终是浅色，所以地图弹窗也固定为浅色。地图脚本加载失败时显示提示，下方列表照常可用。
- 博客：顶部标签和分类入口由 `_config.yml` 的 `display_tags` / `display_categories` 控制，只添加已有文章用到的标签和分类，避免链接到未生成的归档页。文章内的 tabs 使用与导航一致的下划线样式。
- 导航：宽度小于 768px 时折叠成菜单按钮；当前页带 `aria-current="page"`。页脚跟随内容，不固定在屏幕底部。
- 焦点与触控：全站统一 2px 蓝色焦点环（`:focus-visible`）；触屏设备（`pointer: coarse`）上所有可点击元素至少 44px 高。
- 动效：只有 150ms 的颜色过渡；系统开启“减少动态效果”时全部关闭。

### 已知陷阱

- **不要在 `calc()` 里写 `var(--…)`。** 构建时 jekyll-minifier（cssminify2）会把 calc 中的 `--nav-h` 改成 `- - nav - h`，整条声明失效。本地 Docker 预览同样经过压缩，可以复现。需要组合令牌时，在 `_tokens.scss` 顶部的 Sass 变量中计算（例如 `--nav-offset`、`--sticky-top`）。
- 线上部署会用 PurgeCSS 删除 HTML / JS 中没有出现的类名。只由第三方脚本（如 Leaflet）动态添加的类，不要依赖它写样式；需要的类名必须在 HTML 或内联 JS 中原样出现（如报告页的 `typeClass`）。
- al-folio 的 `_base.scss` 给所有 `span` 设了正文颜色。第三方组件里的 `span` 在深色模式下可能变成白底白字（Leaflet 的缩放按钮和弹窗关闭按钮就出过这个问题）。修复时用组件容器的 id 限定范围，写 `color: inherit`（见 `_presentations.scss` 中的 `#presentations-map a span`），不要用第三方类名，否则会被 PurgeCSS 删掉。
- 样式缓存标识由 `_plugins/cache-bust.rb` 根据 `_sass/`、`assets/css/main.scss` 与 `_config.yml` 生成，修改样式后浏览器会自动请求新版 CSS。
- **只改 `_sass/` 的推送不会触发部署。** `deploy.yml` 的触发路径不包含 `.scss` 文件。可以和其他文件一起提交，或者推送后在 GitHub 的 Actions 页面手动运行 “Deploy site”。

### 修改后的检查清单

1. `docker compose up -d`，打开 <http://localhost:8080>，等待 Jekyll 重建（约 10 秒）。
2. 检查桌面（≥1280px）、平板（约 768px）、手机（360–390px）三种宽度，以及深色模式。
3. 只用键盘 Tab 走一遍：每个可交互元素都有可见焦点环；微信二维码弹窗可用 Esc 关闭，关闭后焦点回到按钮。
4. 新增颜色前先算对比度：文字至少 4.5:1，图标、边框等非文字元素至少 3:1。
5. 搜索编译后的 CSS，确认没有 `calc(` 中出现 `var( -  -` 这样的损坏写法。
