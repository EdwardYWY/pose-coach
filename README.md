# 健身动作实时提醒（网页版）

**打开网页 / Open the app: https://edwardywy.github.io/pose-coach/**

用手机浏览器打开即可，不用下载。Open it in the phone's browser. Nothing to install.

- `site/`：网页本体。`index.html` 页面，`app.js` 页面代码，`coach.js` 判断逻辑（网页和测试共用），MediaPipe 模型与运行库。
- 示范动作的人：`site/person.js` 和 `site/figure/`。深蹲动作取自 Dai Zhiqiang，[Zenodo 18859797](https://zenodo.org/records/18859797)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，6 个人的平均，有改动；身体来自 [Blender Studio Human Base Meshes](https://download.blender.org/demo/asset-bundles/human-base-meshes/)，作者 Dan Ulrich，CC0。衣服和骨架是自己做的，弓步和平板的动作参考了 [free-exercise-3d](https://github.com/webmatehq/free-exercise-3d)（CC0）。
- `test/`：离线测试。用 EC3D 数据集（ACCV 2022）的真实 OpenPose 检测结果与专家标注，直接调用 `site/coach.js`。

## 安全检查
`node test/security/check_page.cjs`：在真的浏览器里确认不向别的网站发送任何东西、粘贴的文字不能运行代码、按结束后摄像头真的关掉。

## 示范动作检查
`node test/check_figure.cjs`：把网页上示范的样子拍下来，交给 `coach.js` 判断，每一次都要算对、不能有提醒；人物文件下载不了时，要显示原来的简单小人。

## 重新跑测试
1. 下载 EC3D 原始数据（作者 Google Drive，见 github.com/Jacoo-Zhao/3D-Pose-Based-Feedback-For-Physical-Exercises）：`data.pickle`、`data_3D.pickle`
2. `python3 -I test/convert_ec3d.py data.pickle data_3D.pickle ec3d.json`
3. `node test/eval_ec3d.js ec3d.json && node test/summarize.js test`
4. `node test/eval_plank.js ec3d.json test`

调参只用了 Hugues、Sena 两人（dev）；Vidit、Isinsu（test）只用于最终检验。结果见 `test/RESULTS_test.txt`。

## 第二个测试集：Zenodo 18859797（CC-BY 4.0）
17 人 226 次深蹲（标准 / 蹲太浅 / 早安式前倾），MediaPipe 关节点。完全没参与调参。
`node test/eval_zenodo.js <解压目录>`，结果见 `test/RESULTS_zenodo.txt`。
