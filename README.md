# 星屿大宅 · Starlight Manor

一款基于 **Electron + React + Phaser 3 + TypeScript** 构建的 2D 温馨像素风 AI 生活模拟桌面游戏。

玩家将扮演大宅主人 **「惑格（Hoge）」**，在包含 10 大互通房间（温馨卧室、静谧书房、像素游戏厅、元气健身房、暖香厨房、阳光客厅、泡泡浴室、整洁厕所、欢聚餐厅、星光花园）的星屿大宅中自由探索，与 12 位性格鲜明、各有独立人设与长期记忆的少女随时开启实时 AI 对话。


<img width="2022" height="1251" alt="a2baa7a979f164494915a9fdd406cf4f" src="https://github.com/user-attachments/assets/fa21d647-5ccb-4f44-b271-caee601c8f0e" />



---

## 核心特性

- **10 大互通房间像素大宅**：自绘温馨暖色调像素家具与地板瓷砖、碰撞边界、白昼/黄昏/夜晚光影切换、壁炉/灯具夜间暖光晕、飘落花瓣与柔和八音盒背景旋律。
- **12 位少女智能漫步与对话联动**：12 位少女平时在各自偏好的房间之间自由散步或驻足，靠近并按下 `E` / `空格` 或点击即可立刻让对方停步面向你开启对话，每位少女独立保存历史记忆。
- **双模式 AI 对话引擎**：
  - **外部 API 模式（OpenAI 兼容协议）**：支持在设置内填写任意服务商 Base URL 与 API Key，支持小米 MiMo、OpenAI、DeepSeek、本地 Ollama 等协议，点击「测试连接并拉取可用模型列表」即可自动获取模型列表。
  - **本地小模型免 API 模式**：内置 `node-llama-cpp` 本地推理引擎（支持 `Qwen2.5-0.5B-Instruct` GGUF 模型）与瞬时离线轻语兜底，断网或不配置外网 API 也能随时聊天。
- **全套自定义设定工坊**：可在游戏设置面板随时编辑每位少女的姓名、昵称、性格、背景、说话风格、偏好房间与开场白，实时生效。

---

## 快速游玩（推荐普通玩家）

1. 前往右侧 **[Releases](../../releases)** 下载最新的 `Starlight-Manor-v1.0.0-Win64.zip`。
2. 解压到任意文件夹（需保留完整目录与 `resources/models/` 内的本地模型文件）。
3. 双击 `Starlight Manor.exe` 即可进入星屿大宅！

### 操作快捷键
- `WASD` / `方向键`：在大宅内自由移动
- `E` / `空格` / `鼠标点击少女`：开始对话
- `M`：打开「住户手册」，查看 12 位少女实时所在房间并支持一键前往她身边
- `Esc`：打开设置界面（AI 引擎、人设工坊、画面与音效）

---

## 开发者本地运行与打包

```powershell
# 1. 安装依赖（Windows PowerShell 请使用 npm.cmd）
npm.cmd install

# 2. 处理原始像素角色立绘与头像（生成至 public/assets/sprites/）
npm.cmd run process-sprites

# 3. 下载内置 Qwen2.5-0.5B-Instruct Q4_K_M 本地模型至 models/
npm.cmd run download-model

# 4. 开发模式启动
npm.cmd run dev

# 5. 打包独立 Windows 桌面应用（输出到 release/win-unpacked/）
npm.cmd run package:win
```

---

## 隐私与安全说明

- 源码仓库（包括 `data/settings.default.json`）**不包含任何 API 密钥或个人凭证**。
- 玩家在游戏内填写的 API 密钥、自定义角色档案与聊天记录均仅保存在本机系统用户目录（`%APPDATA%\starlight-manor\starlight-manor-data\`）。
