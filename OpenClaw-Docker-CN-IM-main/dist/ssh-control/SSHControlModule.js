"use strict";
/**
 * SSH 控制模块 (SSH Control Module)
 * MVP 简化实现
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sshControlModule = exports.SSHControlModule = void 0;
const events_1 = require("events");
class SSHControlModule extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.isRunning = false;
        this.connections = new Map();
        this.bannedIPs = new Set();
        this.authAttempts = new Map();
        this.connectionLog = [];
        this.totalConnections = 0;
        this.config = config;
    }
    async start() {
        if (!this.config.enabled) {
            console.log('[SSHControl] SSH 控制功能已禁用');
            return;
        }
        console.log(`[SSHControl] 启动 SSH 服务器 (端口: ${this.config.port})...`);
        // MVP 占位符：模拟 SSH 服务器启动
        await new Promise(resolve => setTimeout(resolve, 100));
        this.isRunning = true;
        this.startSessionTimeoutCheck();
        this.startBanCleanup();
        console.log('[SSHControl] SSH 服务器已启动');
    }
    async stop() {
        if (!this.isRunning) {
            return;
        }
        console.log('[SSHControl] 停止 SSH 服务器...');
        // 断开所有连接
        for (const sessionId of this.connections.keys()) {
            await this.disconnectSession(sessionId);
        }
        this.isRunning = false;
        console.log('[SSHControl] SSH 服务器已停止');
    }
    async addAuthorizedKey(publicKey, user) {
        console.log(`[SSHControl] 添加授权密钥: ${user}`);
        // MVP 占位符
    }
    async removeAuthorizedKey(keyId) {
        console.log(`[SSHControl] 移除授权密钥: ${keyId}`);
        // MVP 占位符
    }
    getActiveConnections() {
        return Array.from(this.connections.values());
    }
    async disconnectSession(sessionId) {
        const connection = this.connections.get(sessionId);
        if (connection) {
            console.log(`[SSHControl] 断开会话: ${sessionId}`);
            this.connections.delete(sessionId);
            this.logEvent('disconnect', connection.user, connection.remoteIP);
        }
    }
    async getConnectionLog(limit) {
        return limit ? this.connectionLog.slice(-limit) : [...this.connectionLog];
    }
    getStatus() {
        return {
            isRunning: this.isRunning,
            port: this.config.port,
            activeConnections: this.connections.size,
            totalConnections: this.totalConnections,
            bannedIPs: this.bannedIPs.size
        };
    }
    startSessionTimeoutCheck() {
        setInterval(() => {
            const now = new Date();
            for (const [sessionId, conn] of this.connections.entries()) {
                const idle = now.getTime() - conn.lastActivity.getTime();
                if (idle > this.config.sessionTimeout * 1000) {
                    console.log(`[SSHControl] 会话超时: ${sessionId}`);
                    this.disconnectSession(sessionId);
                }
            }
        }, 60000); // 每分钟检查一次
    }
    startBanCleanup() {
        setInterval(() => {
            // MVP 简化：清理过期的封禁
            this.bannedIPs.clear();
        }, this.config.banDuration * 1000);
    }
    logEvent(event, user, remoteIP, details) {
        const entry = {
            timestamp: new Date(),
            event,
            user,
            remoteIP,
            details
        };
        this.connectionLog.push(entry);
        this.emit('ssh-event', entry);
    }
}
exports.SSHControlModule = SSHControlModule;
exports.sshControlModule = new SSHControlModule({
    enabled: false,
    port: 2222,
    authMethods: ['publickey'],
    allowedIPs: [],
    sessionTimeout: 3600,
    maxAuthAttempts: 3,
    banDuration: 600
});
//# sourceMappingURL=SSHControlModule.js.map