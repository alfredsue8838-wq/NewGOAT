# Find the Hidden GOAT! · 快来找找小羊！

![Festival title art](public/art/cover.jpg)

A mobile-first, English / 简体中文 Spring Festival hidden-object game. Five detailed festival scenes, 25 hidden goats per tour, and 15 illustrated culture cards. All gameplay, audio, artwork, progress and poster generation run in the browser.

## 试玩与部署

手机试玩时，打开当前云环境提供的 HTTPS 预览链接，按 **Play → Let’s go!** 开始。首次进入默认为英文，左上角 **EN → 简体中文** 可切换语言。预览仅供环境所有者使用。若 App 内置浏览器无法进入，用手机浏览器打开同一链接并登录相同账号。直接点开 HTML 附件可能只显示源代码。

- 使用 Node.js 24。先运行 `npm ci`，再用 `npm run dev` 启动本地开发服务器。无需账号、密钥、数据库或外部素材服务。
- `npm run build` 先执行 TypeScript 严格检查，再输出 `dist/`。将该目录的**内容**部署到静态 HTTPS 站点。支持子目录。用 `npm run preview` 在本机验证构建。
- `npm run offline` 另行生成 `release/Find-the-Hidden-GOAT-v1.0.1.html`。下载后用允许本地 HTML 和 JavaScript 的浏览器打开。手机文件预览器可能只显示静态内容，移动端优先使用 HTTPS 站点。
- 分享链接基于当前网页地址。仅能访问内网、预览环境或本机的地址不会自动变成公网地址。部署时可将 `index.html` 的 `og:image` 替换为站点的绝对 HTTPS 图片地址。
- 在网页端，海报包含二维码和挑战码。离线文件不分享本机文件路径，使用挑战码复现同局。让朋友在 **Scenes → Enter challenge code** 输入六位数字或带 `GOAT-` 前缀的完整编码。挑战时间精确到 0.1 秒，挑战重试保留藏点。原生分享取决于浏览器支持和安全上下文，可改用复制或保存图片。

## 玩法

| 关卡 | 文化卡 |
| --- | --- |
| Dunhuang · 丝路灯火 | 三羊开泰、飞天鼓乐、打铁花 |
| Guangzhou · 花街醒狮 | 岭南醒狮、花街桃花、年桔大吉 |
| Nanchang · 滕阁唐风 | 滕王阁、汉服巡游、新春银票 |
| Taiyuan · 庙会社火 | 清徐背棍、划旱船、迎春剪纸 |
| Supernight · 春晚舞台 | 光影巨龙、团花扇舞、琵琶新声 |

每关从 30 秒开始。点击五只探头的白色小羊，找到最后一只就通关。先点击场景中闪光的节庆物件，每张卡每局首次收集加时 10 秒。每关最多有 60 秒有效搜索时间。阅读、手动暂停和页面转到后台均停止计时。已发现的文化卡即使超时也保留。

通关获得一星，本局集齐三卡和未使用提示各加一星。提示冷却 5 秒。每张原画设五组二选一藏点，共 32 组布局，普通重玩会改变布局。场景均可直接进入。每关最高星数、最短有效用时、图鉴、语言与声音偏好存在当前浏览器的 `localStorage` 里。没有账户或跨设备同步。挑战码用于朋友间娱乐，成绩由本机生成。

- 手机可以点按、拖动、双指缩放或使用底部滑条和缩放按钮。
- 桌面可鼠标拖动、滚轮缩放。方向键移动准星，Shift 加快，Enter 或空格确认，+ / − 缩放，Esc 暂停或返回。
- 英文为首次进入的默认语言。首页左上切换语言，右上开关声音和查看玩法。遵循系统减少动态效果偏好。浏览器通常需要一次用户交互才会播放音频。

## 测试和维护

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 计时、暂停、去重、星级、所有 160 个布局与挑战码 |
| `npm run test:browser` | 先构建。Chromium 实际通关五关，验证超时、触控、旋转、存档、二维码与链接。结果截图在 `test-results/` |
| `npm run test:portrait` | Chromium 和 WebKit 全程竖屏触控通关五关，检查文化卡弹窗、加时、三星结算和图鉴保存 |
| `npm run test:portrait -- --spots` | 开启减少动态效果，以二倍像素密度检查每关两套互补布局中的所有 50 个候选藏点 |
| `npm run test:engines` | 在 WebKit、Firefox、Chromium 中完成一关并验证海报和挑战码。加 `-- release/Find-the-Hidden-GOAT-v1.0.1.html` 测试单文件版本 |
| `npm run brand` | 从游戏主界面重新生成社交封面和方形主屏图标 |
| `npm run format` | 格式化 TypeScript、CSS、构建脚本与测试 |

网页测试默认自行启动并关闭本机预览服务。若要测试已在本机运行的实例，可设置 `TEST_PORT`，例如 `TEST_PORT=3000 npm run test:portrait`。测试结束后已有服务会继续运行。

自动化浏览器使用 Playwright。系统没有兼容浏览器时可运行 `npx playwright install --with-deps chromium firefox webkit`。基础测试可用系统 Chromium，`CHROMIUM_PATH` 可指定路径。跨引擎脚本支持 `ENGINE=webkit` 等单引擎选择。

内容与位置统一在 `src/scenes.ts`。原画坐标系 1536 × 1024，切换设备时由 `src/camera.ts` 负责屏幕映射。修改关卡时保持文化卡顺序、挑战码藏点顺序与现有存档兼容。`src/game.ts` 管理有效时长和奖励，`src/search.ts` 管理命中与反馈，`src/share.ts` 在本地生成 1080 × 1440 PNG。

美术包含为本项目生成的节庆插画、标题和吉祥物，以及代码绘制的小羊、灯光、天气和道具。画面是节日主题的艺术创作。`scripts/score.py` 是六段原创音乐的离线合成源码，重新渲染需要 Python、NumPy、SciPy 和 FFmpeg。已提交 MP3，运行游戏无需安装这些工具。字体、图标及二维码库许可见 [第三方声明](public/THIRD-PARTY-NOTICES.txt)。

## 版本

当前版本为 `v1.0.1`，沿用 `v1.0.0` 的本机存档与挑战码。源码与音画资源使用 Git 管理。依赖以 `package-lock.json` 锁定。详见 [CHANGELOG.md](CHANGELOG.md)。
