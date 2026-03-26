# Dynamic Maze

一个纯前端静态网页迷宫项目，打开浏览器即可游玩。

## 项目特点

- 随机生成可解迷宫
- 玩家可在迷宫中移动寻找出口
- 支持开始、暂停/继续、结束游戏
- 迷宫每 15 秒发生一次明显变化
- 地图变化时出口会同步更换位置
- 系统始终保证从玩家当前位置到出口仍然存在可解路线

## 项目结构

```text
youxisheji/
├─ index.html
├─ styles.css
├─ script.js
├─ site.webmanifest
├─ assets/
│  ├─ images/
│  ├─ audio/
│  └─ icons/
│     ├─ favicon.svg
│     ├─ icon-192.svg
│     └─ og-card.svg
└─ README.md
```

## 本地运行

这是一个静态网页项目，不需要安装依赖。

### 方式 1

直接双击 `index.html`，浏览器会自动打开。

### 方式 2

在 PowerShell 中进入项目目录后运行：

```powershell
Start-Process index.html
```

## 操作说明

- 点击“开始游戏”生成迷宫
- 使用方向键或 `WASD` 移动玩家
- 点击“暂停游戏”可以暂停，再次点击可继续
- 点击“结束游戏”结束当前对局
- 迷宫每 15 秒会进行一次重构，出口也会更换位置

## 后续部署

因为这是纯静态项目，所以适合直接部署到以下平台：

- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages

部署时通常只需要上传整个项目目录，或者把仓库连接到静态托管平台即可。

## 站点化补充

当前版本已经补充了更正式的网站基础文件：

- favicon 图标
- Web App Manifest
- Open Graph 分享卡片素材
- 页面描述和主题色元信息
- 更完整的站点头部与页脚布局
