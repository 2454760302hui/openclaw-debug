"use strict";
/**
 * OpenClaw Admin Web Server
 *
 * 轻量级 Web 管理界面
 * 端口: 3000
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminWebServer = void 0;
exports.getAdminWebServer = getAdminWebServer;
exports.initializeAdminWebServer = initializeAdminWebServer;
const http = __importStar(require("http"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const events_1 = require("events");
const crypto = __importStar(require("crypto"));
const PerformanceAlerts_1 = require("../monitoring/PerformanceAlerts");
const uuid_1 = require("uuid");
/**
 * Web 管理服务器
 */
class AdminWebServer extends events_1.EventEmitter {
    constructor(configManager, metricsCollector, config) {
        super();
        this.server = null;
        this.sessions = new Map();
        this.users = new Map();
        this.permissionManager = null;
        this.devicePairingService = null;
        this.cacheManager = null;
        this.tokenProxyServer = null;
        this.wsServer = null;
        this.db = null;
        // 速率限制
        this.loginAttempts = new Map();
        this.MAX_LOGIN_ATTEMPTS = 5;
        this.LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15分钟
        this.configManager = configManager;
        this.metricsCollector = metricsCollector;
        this.performanceAlerts = new PerformanceAlerts_1.PerformanceAlerts();
        this.publicPath = path.join(__dirname, 'public');
        this.config = {
            port: config?.port ?? 3000,
            host: config?.host ?? '0.0.0.0',
            authEnabled: config?.authEnabled ?? true,
            defaultUsername: config?.defaultUsername ?? 'admin',
            defaultPassword: config?.defaultPassword ?? 'admin123',
            sessionTimeout: config?.sessionTimeout ?? 3600000, // 1小时
            ...config
        };
        this.initializeUsers();
    }
    /**
     * 初始化默认用户
     */
    initializeUsers() {
        const defaultUser = {
            id: (0, uuid_1.v4)(),
            username: this.config.defaultUsername,
            passwordHash: this.hashPassword(this.config.defaultPassword),
            role: 'admin',
            createdAt: new Date()
        };
        this.users.set(defaultUser.username, defaultUser);
    }
    /**
     * 使用 PBKDF2 安全密码哈希
     */
    hashPassword(password) {
        const salt = crypto.randomBytes(32).toString('hex');
        const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');
        return `${salt}:${hash.toString('hex')}`;
    }
    /**
     * 验证密码
     */
    verifyPassword(password, storedHash) {
        try {
            const [salt, hash] = storedHash.split(':');
            const computedHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');
            return hash === computedHash.toString('hex');
        }
        catch {
            return false;
        }
    }
    /**
     * 清理敏感信息（用于日志记录）
     */
    sanitizeForLog(obj) {
        if (!obj)
            return obj;
        const sanitized = { ...obj };
        const sensitiveFields = ['apiKey', 'password', 'token', 'secret', 'key', 'accessToken'];
        for (const field of sensitiveFields) {
            if (sanitized[field]) {
                sanitized[field] = '***REDACTED***';
            }
        }
        return sanitized;
    }
    /**
     * 启动服务器
     */
    async start() {
        return new Promise((resolve, reject) => {
            console.log(`[AdminWeb] Starting admin web server on ${this.config.host}:${this.config.port}...`);
            this.server = http.createServer((req, res) => {
                this.handleRequest(req, res);
            });
            this.server.on('error', (error) => {
                console.error('[AdminWeb] Server error:', error);
                reject(error);
            });
            this.server.listen(this.config.port, this.config.host, () => {
                console.log(`[AdminWeb] Admin web server started on http://${this.config.host}:${this.config.port}`);
                this.emit('started');
                resolve();
            });
            // 清理过期会话
            setInterval(() => this.cleanupSessions(), 60000);
        });
    }
    /**
     * 停止服务器
     */
    async stop() {
        return new Promise((resolve) => {
            if (this.server) {
                this.server.close(() => {
                    console.log('[AdminWeb] Admin web server stopped');
                    this.emit('stopped');
                    resolve();
                });
            }
            else {
                resolve();
            }
        });
    }
    /**
     * 清理过期会话
     */
    cleanupSessions() {
        const now = new Date();
        for (const [sessionId, session] of this.sessions) {
            if (session.expiresAt < now) {
                this.sessions.delete(sessionId);
            }
        }
    }
    /**
     * 处理请求
     */
    async handleRequest(req, res) {
        const url = new URL(req.url || '/', `http://${req.headers.host}`);
        const pathname = url.pathname;
        const method = req.method || 'GET';
        // CORS 头 - 限制允许的来源
        const allowedOrigins = process.env.ADMIN_WEB_CORS_ORIGINS?.split(',') || ['http://localhost:3000'];
        const origin = req.headers.origin || '';
        if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
            res.setHeader('Access-Control-Allow-Origin', origin || allowedOrigins[0]);
        }
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Max-Age', '86400'); // 24小时缓存预检请求
        if (method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }
        // 静态文件服务
        if (pathname.startsWith('/static/')) {
            this.serveStaticFile(pathname, res);
            return;
        }
        // API 路由
        if (pathname.startsWith('/api/')) {
            await this.handleApiRequest(pathname, method, req, res);
            return;
        }
        // 登录页面
        if (pathname === '/login' || pathname === '/') {
            this.serveLoginPage(res);
            return;
        }
        // 管理页面（需要认证）
        if (pathname === '/admin' || pathname === '/dashboard') {
            this.serveAdminPage(res);
            return;
        }
        // 其他页面
        this.servePage(pathname, res);
    }
    /**
     * 服务静态文件
     */
    serveStaticFile(pathname, res) {
        const filePath = path.join(this.publicPath, pathname);
        const ext = path.extname(filePath);
        const contentTypes = {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'application/javascript',
            '.json': 'application/json',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.svg': 'image/svg+xml',
            '.ico': 'image/x-icon'
        };
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('Not Found');
                return;
            }
            res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'application/octet-stream' });
            res.end(data);
        });
    }
    /**
     * 服务登录页面
     */
    serveLoginPage(res) {
        const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OpenClaw Admin - ���录</title>
  <link rel="stylesheet" href="/static/css/style.css">
</head>
<body class="login-page">
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h1>🚀 OpenClaw</h1>
        <p>管理控制台</p>
      </div>
      <form id="loginForm">
        <div class="form-group">
          <label for="username">用户名</label>
          <input type="text" id="username" name="username" required placeholder="请输入用户名">
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input type="password" id="password" name="password" required placeholder="请输入密码">
        </div>
        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="remember"> 记住登录状态
          </label>
        </div>
        <button type="submit" class="btn btn-primary btn-block">登录</button>
        <div id="errorMessage" class="error-message"></div>
      </form>
      <div class="login-footer">
        <p>默认账号: admin / admin123</p>
      </div>
    </div>
  </div>
  <script src="/static/js/login.js"></script>
</body>
</html>`;
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
    }
    /**
     * 服务管理页面
     */
    serveAdminPage(res) {
        const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OpenClaw Admin - 管理控制台</title>
  <link rel="stylesheet" href="/static/css/style.css">
</head>
<body>
  <div class="app-container">
    <aside class="sidebar">
      <div class="sidebar-header">
        <h1>🚀 OpenClaw</h1>
        <p>管理控制台</p>
      </div>
      <nav class="sidebar-nav">
        <a href="#" class="nav-item active" data-page="dashboard">
          <span class="icon">📊</span> 仪表盘
        </a>
        <a href="#" class="nav-item" data-page="config">
          <span class="icon">⚙️</span> 配置管理
        </a>
        <a href="#" class="nav-item" data-page="advanced">
          <span class="icon">🔧</span> 高级功能
        </a>
        <a href="#" class="nav-item" data-page="devices">
          <span class="icon">📱</span> 设备配对
        </a>
        <a href="#" class="nav-item" data-page="monitor">
          <span class="icon">📈</span> 系统监控
        </a>
        <a href="#" class="nav-item" data-page="logs">
          <span class="icon">📋</span> 日志查看
        </a>
        <a href="#" class="nav-item" data-page="settings">
          <span class="icon">👤</span> 用户设置
        </a>
      </nav>
      <div class="sidebar-footer">
        <button id="logoutBtn" class="btn btn-outline btn-block">退出登录</button>
      </div>
    </aside>
    <main class="main-content">
      <header class="main-header">
        <div class="header-left">
          <button id="menuToggle" class="menu-toggle">☰</button>
          <h2 id="pageTitle">仪表盘</h2>
        </div>
        <div class="header-right">
          <span id="serverStatus" class="status-badge status-online">运行中</span>
          <span id="currentTime"></span>
        </div>
      </header>
      <div class="content-area" id="contentArea">
        <!-- 页面内容将动态加载 -->
      </div>
    </main>
  </div>
  <script src="/static/js/app.js"></script>
</body>
</html>`;
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
    }
    /**
     * 服务其他页面
     */
    servePage(pathname, res) {
        const pagePath = pathname === '/' ? '/dashboard.html' : pathname;
        const filePath = path.join(this.publicPath, 'pages', pagePath);
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('Not Found');
                return;
            }
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });
    }
    /**
     * 处理 API 请求
     */
    async handleApiRequest(pathname, method, req, res) {
        // 验证会话
        const authHeader = req.headers.authorization;
        if (this.config.authEnabled && !authHeader) {
            res.writeHead(401, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Unauthorized' }));
            return;
        }
        let body = '';
        req.on('data', chunk => { body += chunk; });
        await new Promise((resolve) => {
            req.on('end', async () => {
                try {
                    const result = await this.processApiRequest(pathname, method, body, authHeader, req);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(result));
                }
                catch (error) {
                    res.writeHead(error.statusCode || 500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: error.message }));
                }
                resolve();
            });
        });
    }
    /**
     * 处理 API 请求
     */
    async processApiRequest(pathname, method, body, authHeader, req) {
        const action = pathname.replace('/api/', '');
        // 登录
        if (action === 'auth/login' && method === 'POST') {
            const { username, password } = JSON.parse(body);
            // 速率限制检查 - 支持代理头
            const clientIP = req?.headers['x-forwarded-for']?.toString().split(',')[0]
                || req?.socket.remoteAddress
                || 'unknown';
            const now = new Date();
            const attempts = this.loginAttempts.get(clientIP);
            if (attempts && attempts.count >= this.MAX_LOGIN_ATTEMPTS) {
                const timeSinceLastAttempt = now.getTime() - attempts.lastAttempt.getTime();
                if (timeSinceLastAttempt < this.LOGIN_WINDOW_MS) {
                    const waitTime = Math.ceil((this.LOGIN_WINDOW_MS - timeSinceLastAttempt) / 1000);
                    throw { statusCode: 429, message: `登录尝试过于频繁，请等待 ${waitTime} 秒后重试` };
                }
                // 窗口期已过，重置计数
                this.loginAttempts.delete(clientIP);
            }
            const user = this.users.get(username);
            if (!user || !this.verifyPassword(password, user.passwordHash)) {
                // 记录失败的登录尝试
                const currentAttempts = this.loginAttempts.get(clientIP) || { count: 0, lastAttempt: now };
                currentAttempts.count++;
                currentAttempts.lastAttempt = now;
                this.loginAttempts.set(clientIP, currentAttempts);
                throw { statusCode: 401, message: '用户名或密码错误' };
            }
            // 登录成功，清除速率限制
            this.loginAttempts.delete(clientIP);
            const sessionId = (0, uuid_1.v4)();
            this.sessions.set(sessionId, {
                id: sessionId,
                userId: user.id,
                expiresAt: new Date(Date.now() + this.config.sessionTimeout)
            });
            user.lastLogin = new Date();
            return {
                success: true,
                token: sessionId,
                user: { id: user.id, username: user.username, role: user.role }
            };
        }
        // 验证会话
        if (authHeader) {
            const session = this.sessions.get(authHeader.replace('Bearer ', ''));
            if (!session || session.expiresAt < new Date()) {
                throw { statusCode: 401, message: '会话已过期' };
            }
        }
        // 配置相关 API
        if (action === 'config') {
            if (method === 'GET') {
                return this.getSystemConfig();
            }
            else if (method === 'PUT') {
                return this.updateConfig(JSON.parse(body));
            }
        }
        // 状态相关 API
        if (action === 'status') {
            return this.getStatus();
        }
        // 指标相关 API
        if (action === 'metrics') {
            return this.getMetrics();
        }
        // 告警相关 API
        if (action === 'alerts') {
            return this.getAlerts();
        }
        // 设备配对相关 API
        if (action === 'devices') {
            return this.handleDevices(action, method, JSON.parse(body || '{}'));
        }
        // 权限管理相关 API
        if (action.startsWith('permissions/')) {
            return this.handlePermissions(action.replace('permissions/', ''), method, JSON.parse(body || '{}'));
        }
        // 用户相关 API
        if (action === 'user') {
            return this.getCurrentUser(authHeader);
        }
        // 密码修改
        if (action === 'user/password' && method === 'PUT') {
            return this.changePassword(JSON.parse(body), authHeader);
        }
        throw { statusCode: 404, message: 'API not found' };
    }
    /**
     * 获取配置 (API)
     */
    getSystemConfig() {
        return this.configManager.getConfig();
    }
    /**
     * 更新配置
     */
    updateConfig(config) {
        // 验证配置
        const validationResult = this.configManager.validateConfig(config);
        if (!validationResult.valid) {
            throw { statusCode: 400, message: '配置验证失败', errors: validationResult.errors };
        }
        this.configManager.updateFullConfig(config);
        return { success: true, message: '配置已更新' };
    }
    /**
     * 获取状态
     */
    getStatus() {
        const health = this.metricsCollector.getHealthStatus();
        return {
            running: true,
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            health: health,
            timestamp: new Date().toISOString()
        };
    }
    /**
     * 获取指标
     */
    getMetrics() {
        return {
            prometheus: this.metricsCollector.getPrometheusMetrics(),
            health: this.metricsCollector.getHealthStatus()
        };
    }
    /**
     * 获取告警
     */
    getAlerts() {
        return this.performanceAlerts.getAlertHistory();
    }
    /**
     * 处理设备配对请求
     */
    async handleDevices(action, method, data) {
        if (!this.devicePairingService) {
            throw { statusCode: 503, message: '设备配对服务未初始化' };
        }
        if (method === 'GET') {
            return await this.devicePairingService.listPairedDevices();
        }
        if (method === 'POST') {
            const token = await this.devicePairingService.generatePairingToken(data);
            return { success: true, token };
        }
        if (method === 'DELETE') {
            await this.devicePairingService.revokeDevice(data.deviceId);
            return { success: true, message: '设备已撤销' };
        }
        throw { statusCode: 404, message: 'API not found' };
    }
    /**
     * 处理权限请求
     */
    async handlePermissions(action, method, data) {
        if (!this.permissionManager) {
            throw { statusCode: 503, message: '权限管理服务未初始化' };
        }
        if (action === 'roles' && method === 'GET') {
            return await this.permissionManager.getAllRoles();
        }
        if (action === 'roles' && method === 'POST') {
            await this.permissionManager.createRoleFromData(data);
            return { success: true, message: '角色已创建' };
        }
        if (action === 'check' && method === 'POST') {
            const hasPermission = await this.permissionManager.checkPermission(data.userId, data.permission);
            return { hasPermission };
        }
        throw { statusCode: 404, message: 'API not found' };
    }
    /**
     * 获取当前用户
     */
    getCurrentUser(authHeader) {
        if (!authHeader) {
            throw { statusCode: 401, message: '未登录' };
        }
        const sessionId = authHeader.replace('Bearer ', '');
        const session = this.sessions.get(sessionId);
        if (!session) {
            throw { statusCode: 401, message: '会话已过期' };
        }
        for (const user of this.users.values()) {
            if (user.id === session.userId) {
                return { id: user.id, username: user.username, role: user.role };
            }
        }
        throw { statusCode: 404, message: '用户不存在' };
    }
    /**
     * 修改密码
     */
    changePassword(data, authHeader) {
        const { oldPassword, newPassword } = data;
        const sessionId = authHeader?.replace('Bearer ', '');
        const session = this.sessions.get(sessionId || '');
        for (const user of this.users.values()) {
            if (user.id === session?.userId) {
                if (!this.verifyPassword(oldPassword, user.passwordHash)) {
                    throw { statusCode: 400, message: '原密码错误' };
                }
                user.passwordHash = this.hashPassword(newPassword);
                return { success: true, message: '密码已修改' };
            }
        }
        throw { statusCode: 404, message: '用户不存在' };
    }
    /**
     * 初始化服务引用
     */
    initializeServices(permissionManager, devicePairingService, cacheManager, tokenProxyServer, wsServer, db) {
        this.permissionManager = permissionManager;
        this.devicePairingService = devicePairingService;
        this.cacheManager = cacheManager;
        this.tokenProxyServer = tokenProxyServer;
        this.wsServer = wsServer;
        this.db = db;
    }
    /**
     * 获取配置
     */
    getConfig() {
        return { ...this.config };
    }
}
exports.AdminWebServer = AdminWebServer;
// 导出单例
let adminWebServer = null;
function getAdminWebServer() {
    if (!adminWebServer) {
        throw new Error('AdminWebServer not initialized');
    }
    return adminWebServer;
}
function initializeAdminWebServer(configManager, metricsCollector, config) {
    adminWebServer = new AdminWebServer(configManager, metricsCollector, config);
    return adminWebServer;
}
//# sourceMappingURL=AdminWebServer.js.map