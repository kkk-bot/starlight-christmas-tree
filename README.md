# 星光成树

3:4 竖版的粒子圣诞树。蓝金星尘逐层聚成树，选好的照片会挂在树上，并在展开星云时随粒子移动。

[打开网页版](https://kkk-bot.github.io/starlight-christmas-tree/)

## 下载分享

[下载单文件 HTML](https://kkk-bot.github.io/starlight-christmas-tree/starlight.html)。也可以从网页版点击「下载 HTML」。用 Chrome 或 Edge 打开下载的文件，五款动画、字体和照片功能可离线使用。摄像头手势需要联网加载 MediaPipe，并获得浏览器授权。

修改源文件后，安装 esbuild 再用 `python3 tools/export_html.py starlight.html` 重新生成下载版。

## 本地运行

在项目目录执行：

```sh
python3 -m http.server 8000
```

打开 [星光成树](http://localhost:8000/)。部署时可直接托管这些静态文件，摄像头需要 HTTPS 或 localhost。

## 操作

- 打开页面会自动播放所选天空的成树开场，点击「重播开场」可再看一次。

- 点击「星空」「银河」「极光」「流星雨」或「玫瑰星尘」切换天空。每次切换都会在新背景下重播对应的开场：星空逐点连线，银河星臂旋拢，极光光幕垂落，流星雨多颗流星依次落地，玫瑰星尘由心形粒子落地、粉金光带成树。已选照片会在树长出时重新出现。

- 「选照片」可以一次选择最多 12 张，重新选择会替换本次照片。「清空照片」可移除这些照片。
- 点击树上的照片可放大，关闭按钮或 Esc 可退出。
- 点击「开启手势」并允许访问摄像头。握拳聚成树，张开手掌散成星云，张掌左右移动可转动星云，捏合食指和拇指可放大正面照片。
- 「聚成树」和「散成星云」按钮可直接控制粒子。

照片只在当前页面内使用，刷新后清空。手势在浏览器中识别，首次开启需要联网加载 MediaPipe。

## 来源与许可

基于 [Grand Luxury Tree](https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo) 改编，保留原项目的 [MIT 许可](LICENSE)。

手写字体 Great Vibes 采用 [SIL Open Font License 1.1](assets/GreatVibes-OFL.txt)。
