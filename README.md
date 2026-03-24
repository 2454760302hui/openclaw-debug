# OpenClaw-Docker-CN-IM

OpenClaw 是一个功能丰富的 AI 助��框架，支持多种高级功能和模块化扩展。

## 已实现的功能

### 1. 配置管理系统 ✅
- IM 机器人命令：/setkey、/getkey、/testkey、/addmodel 等
- 命令行配置向导：交互式引导配置
- 配置加密：AES-256-GCM 加密敏感字段
- 热重载：环境变量覆盖、动态更新

### 2. 权限管理系统 ✅
- 基于角色的访问控制（RBAC）
- 预设角色：admin、developer、user、guest
- 权限继承、临时权限提升、权限委托
- 审计日志记录（SQLite 数据库）

### 3. Token 代理服务 ✅
- 多实例管理（AIClient-2-API 集成）
- 三种负载均衡策略：轮询、随机、最少连接
- 自动健康检查和故障转移
- 失败自动重试（最多 3 次）
- 详细统计信息（成功率、延迟、Token 使用量）

### 4. 语音唤醒模块 ✅
- Porcupine 引擎集成（真实唤醒词检测）
- 支持中英文唤醒词
- 灵敏度配置（低/中/高）
- 模拟模式（无硬件时测试用）
- 音频捕获（ALSA/PulseAudio 设备）

### 5. Agent 通信层 ✅
- WebSocket 服务器（支持 TLS 加密）
- SQLite 消息持久化
- 离线消息队列
- 心跳检测和自动清理
- 点对点和广播消息

### 6. ClawHub 技能市场 ✅
- 技能搜索和浏览
- 技能安装/更新/卸载
- 技能包签名验证（SHA256 + RSA）
- 离线模式（模拟数据）
- 自动更新检查

### 7. 设备配对服务 ✅
- 安全设备��对令牌
- 设备节点管理
- 分布式 OpenClaw 网络支持

### 8. SSH 远程控制 ✅
- 密钥和密码认证
- IP 白名单限制
- 安全命令执行

### 9. 屏幕录制 ✅
- 多格式支持（MP4、WebM 等）
- FPS 和质量配置
- X11/Wayland 显示服务器支持

### 10. 摄像头访问 ✅
- 静态图像捕获
- 视频流获取
- 分辨率和格式配置

## 项目结构

```
OpenClaw-Docker-CN-IM-main/
├── dist/                    # 编译后的代码
│   ├── admin-web/           # 管理 Web 界面
│   ├── agent-communication/ # Agent 通信层
│   ├── cache/               # 缓存管理
│   ├── camera-access/       # 摄像头访问
│   ├── circuit-breaker/     # 熔断器
│   ├── clawhub/             # ClawHub 客户端
│   ├── cli/                 # 命令行工具
│   ├── commands/            # IM 命令
│   ├── config/              # 配置管理
│   ├── core/                # 核心模块
│   ├── database/            # 数据库管理
│   ├── device-pairing/      # 设备配对
│   ├── errors/              # 错误处理
│   ├── monitoring/          # 监控指标
│   ├── permissions/         # 权限管理
│   ├── proxy/               # Token 代理
│   ├── retry/               # 重试机制
│   ├── screen-recorder/     # 屏幕录制
│   ├── security/            # 安全存储
│   ├── ssh-control/         # SSH 控制
│   ├── types/               # 类型定义
│   ├── utils/               # 工具函数
│   ├── voice-wake/          # 语音唤醒
│   └── websocket/           # WebSocket 服务
├── tests/                   # 测试文件
├── logs/                    # 日志目录
├── coverage/                # 测试覆盖率
└── .env                     # 环境变量配置
```

## 技术栈

- **TypeScript/Node.js** - 主要开发语言
- **SQLite** - 本地数据存储
- **WebSocket** - 实时通信
- **AES-256-GCM** - 加密算法
- **Porcupine** - 语音唤醒引擎
- **FFmpeg** - 音视频处理

## 安全特性

- AES-256-GCM 加密敏感数据
- PBKDF2 密钥派生
- 移除硬编码密码
- 生产环境强制使用安全密码
- 技能包 SHA256 + RSA 签名验证

## 使用场景

1. **AI 助手**: 通过 IM 机器人与 AI 交互
2. **语音控制**: 语音唤醒和语音命令
3. **分布式系统**: 多设备协同工作
4. **远程管理**: SSH 远程控制和监控
5. **技能扩展**: 通过 ClawHub 安装新技能

## 许可证

MIT License
