# Builder Passport · 陈远个人工程护照

> 陈远（[`@indie-builder`](https://github.com/indie-builder)）的交互式实体护照形态在线简历——把 12 年研发与架构演进、4 枚代表项目签证与 2,551 篇公开工程策展，装订进一本铺在切割垫与流动树影下的可翻阅工程护照。

![Builder Passport Preview](public/og-cover.png)

## 参考与致谢 · References & Inspiration

- **视觉语言与物理翻页交互参考**：[Google AI Studio — Builder Passport (Wrapped 2026)](https://aistudio.google.com/apps/wrapped)
- **个人公开数据与工程归档来源**：[indie-builder/personal-sites](https://github.com/indie-builder/personal-sites)

## 核心特性 · Highlights

- **双渲染引擎无缝切换（零首屏冗余开销）**
  - 默认 **CSS 3D 轻量版**：60 FPS 实时连续拖拽翻页、回弹与速度判定、书角微抬、桌面滚轮翻页。
  - 按需懒加载 **Three.js WebGL2 曲面版**（`V` / `?engine=three`）：真实软纸抛物线弯曲与方向性拖转扭曲、程序化 PBR 荔枝纹皮革法线/粗糙度贴图、独立 3D 浮雕 24K 金箔圆章、封面 `CY` 点阵虹彩波纹与微幅桌面视差。
- **三套丝印切割垫桌面 + 流动树影光斑**
  - 原版草绿 `classic` / 低饱和深松绿 `pine` / OLFA 哑光石墨灰 `graphite`（`M` / `?mat=graphite`），丝印标尺与控制项直接印制在切割垫边距，无浮层白胶囊干扰。
  - 静态离屏烘焙树影 + 纯 GPU 合成器漂移，零每帧 JS 开销。
- **零外链程序化 Web Audio 拟真音效**
  - 全部通过 Web Audio API 实时合成（零外部 MP3 资源、严格手势解锁零浏览器自动播放警告）：皮革封面开合、棉质纸页翻动、门扉翻折、热敏小票步进吐纸、橡皮印章闷响、证件照快门与 MRZ 扫光提示音（`S` 开关）。
- **全 8 态零弹框原生纸品交互**
  - **Cover**：书角悬停微抬、银箔 / 虹彩光效与实体边缘探头贴纸。
  - **01 个人档案**：点阵证件照点击快门切换三款造型、底部 MRZ 护照码点击触发激光核验扫光、12 枚年度印章点按查阅。
  - **02 十二年四段路**：珊瑚红主跨页数字与右侧四段履历联动，搭配黑底双面门扉折页与可原地展开/重打的热敏履历小票。
  - **03 工程方法**：跨中缝虚线跑道四阶段里程碑联动、悬停微摆的薄荷绿号码布、技术栈标签直跳对应项目签证。
  - **04 项目签证**：左侧 4 层等距架构堆叠悬停爆炸视图与右侧 2×2 锯齿签证墙联动，点击签证直接在右页内展开完整项目档案（零弹窗遮罩）。
  - **05 持续输入**：左侧 24 格星盘与右侧 7 领域柱状图双向联动，附 4 篇公开开源精读直达链接与可原地 180° 翻面的复古明信片。
  - **06 入口与戳记**：四行公开外链总账、纸面指哪盖哪多款通关印章与 3D 金属金箔圆章。
  - **07 封底联络**：封底沙色卡片内置 27×13 点阵磁吸涟漪、原地问答卡片、`保存 PDF` 与 `复制链接`。
- **响应式与打印友好**
  - 移动端（`< 1024px`）自动切换为单页丝印护照卡片流，支持滑动与点按翻页。
  - 内置 `@media print` 专属 A4 简历排版（`Cmd+P` / 封底 `保存 PDF` 一键导出）。
- **零外部字体请求 & 零 PII 护栏**
  - 自托管 12 个拉丁 `.woff2` 字体文件并搭配系统中文衬线 / 无衬线栈，无 `fonts.googleapis.com` 外链。
  - `tests/resume.test.ts` 对公开数据结构与零 PII（手机号、邮箱、密钥凭据）进行自动化断言。

## 技术栈 · Tech Stack

采用纯 **Bun 1.4.5** 原生工具链（无 Vite / Webpack），所有依赖均为最新稳定版：

| 模块 | 版本 | 用途 |
| --- | --- | --- |
| `Bun` | `1.4.5` | 原生 `Bun.serve` HMR 开发、`Bun.build` 拆分打包、`Bun.file` 预览、`bun test` |
| `React` / `React DOM` | `19.3.1` | 声明式组件树与 `React.lazy` 引擎代码分割 |
| `TypeScript` | `7.0.2` | 严格类型检查（`tsc --noEmit`） |
| `Tailwind CSS` + `bun-plugin-tailwind` | `4.3.5` / `0.1.2` | CSS v4 原子样式与设计令牌 |
| `Three.js` | `0.187.0` | 可选 WebGL2 软纸曲面与 PBR 材质渲染引擎（懒加载独立 chunk） |
| `lucide-react` | `1.90.0` | 极简线性图标 |
| `@fontsource/*` | `5.3.1` | 本地自托管 `Oswald` / `Newsreader` / `JetBrains Mono` / `Caveat` WOFF2 |
| `oxlint` | `1.97.0` | 零警告静态代码检查 |

## 本地运行与构建 · Development & Deployment

要求安装 [Bun](https://bun.sh) `>= 1.4.5`：

```bash
# 安装依赖
bun install

# 启动本地开发服务（默认 http://127.0.0.1:5173，支持 HMR）
bun run dev

# 全量校验：TypeScript 7 类型检查 + oxlint 零警告检查 + bun test
bun run check

# 生产构建（输出纯静态站点至 ./dist，自动拆分 Three.js 懒加载 chunk）
bun run build

# 本地预览生产构建产物（默认 http://127.0.0.1:4173）
bun run preview
```

### 静态部署

`bun run build` 生成完全自包含的静态目录 `dist/`（含 `index.html`、哈希 JS/CSS、`/fonts/*.woff2` 与 `/og-cover.png`），可直接部署至任意静态托管平台：

- **Vercel / Cloudflare Pages**：Build Command 设为 `bun run build`，Output Directory 设为 `dist`。
- **GitHub Pages**：将 `dist/` 内容作为静态站点发布即可（所有资源路径与 Hash 路由均无需服务端重写）。

## 快捷键与 URL 参数 · Shortcuts & Query Params

### 快捷键

| 操作 | 作用 |
| --- | --- |
| `←` / `→`、鼠标滚轮、拖拽书页 | 前后翻页（拖拽未过阈值自动平滑回弹） |
| `Home` / `End` | 回到封面 / 跳至封底 |
| `V` | 切换渲染引擎（`CSS 3D` ↔ `Three.js WebGL2`） |
| `M` | 切换切割垫桌布（`classic` → `pine` → `graphite`） |
| `S` | 开 / 关拟真翻页音效 |
| `Esc` | 收起页内项目签证详情或问答卡片 |
| `Cmd+P` / `Ctrl+P` | 打开 / 导出 A4 打印版简历 |

### URL 参数与锚点

- 渲染引擎：`?engine=css`（默认）或 `?engine=three`
- 切割垫材质：`?mat=classic`、`?mat=pine` 或 `?mat=graphite`
- 章节直达锚点：`#cover`、`#identity`、`#career`、`#projects`、`#visas`、`#signal`、`#links`、`#contact`
- 组合示例：`/?engine=three&mat=graphite#visas`
