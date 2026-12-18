# 梦幻西游工具箱

[打开工具箱](https://chenboyu789.github.io/mhxy-tools/) · [直达梦幻币换算器](https://chenboyu789.github.io/mhxy-tools/tools/exchange.html)

手机和电脑都可以用。电脑上打开首页，点击「手机打开」即可用手机扫码访问。

## 梦幻币换算器

在首页点「梦幻币换算器」，输入所在服务器 3000W 梦幻币的人民币售价。默认售价为 210 元，1W 代表 1 万梦幻币。

- 首页预览 3000W、1000W、500W 和 1W 四个档位。换算器内可查全部九档，支持复制整张价格表。
- 自定义换算支持两个方向。按默认售价输入 850W，可得到 59.50 元。输入 70 元，可得到 1000W。
- 每档都直接按 3000W 售价计算，未扣除手续费。1W 单价最多显示六位小数，其余档位四舍五入到分。

允许本地存储时，网页会在当前浏览器记住上次输入的有效售价。价格由你输入，不会上传到服务器，也不会跨设备同步。

## 离线使用

[下载项目压缩包](https://github.com/Chenboyu789/mhxy-tools/archive/refs/heads/main.zip)，完整解压后用浏览器打开 `index.html`。请保留同目录下的资源文件夹。网页无需安装编程环境，离线打开时不同浏览器对价格记忆的支持可能有所差异。

## 目录结构

```text
mhxy-tools/
├── index.html           工具箱首页和工具入口
├── tools/
│   └── exchange.html    梦幻币换算器
├── css/
│   ├── style.css        公共样式
│   ├── home.css         首页样式
│   └── exchange.css     换算器样式
├── js/
│   ├── common.js        金额解析、精确计算、售价读写
│   ├── home.js          价格预览、手机扫码
│   └── exchange.js      换算器交互
└── assets/              图标、山水插画和首页二维码
```

## 新增工具

1. 在 `tools/` 下新建独立页面。引用 `../css/style.css`，并保留指向 `../index.html` 的返回链接。
2. 在 `index.html` 的 `.tool-list` 内添加一个 `.tool` 链接。复用 `.tool-info` 布局，更换图标、标题、简介、链接和对应的无障碍标识。只有需要价格预览的工具才需要 `.rates` 区块。
3. 将工具专用样式和脚本放到 `css/` 和 `js/`，使用相对路径引用。要读取当前币价时，在工具脚本前加载 `../js/common.js`，调用 `MHXY.loadPrice()` 获取以元为单位的售价字符串。

本站使用原生 HTML、CSS 和 JavaScript。GitHub Pages 从 `main` 分支根目录发布。
