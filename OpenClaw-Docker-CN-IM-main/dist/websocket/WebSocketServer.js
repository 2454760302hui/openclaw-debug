"use strict";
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
exports.WebSocketServer = void 0;
const http = __importStar(require("http"));
const https = __importStar(require("https"));
const ws_1 = require("ws");
const uuid_1 = require("uuid");
const Logger_1 = require("../utils/Logger");
/**
 * WebSocket服务器
 * 支持Agent间的实时通信
 */
class WebSocketServer {
    constructor(config) {
        this.server = null;
        this.wsServer = null;
        this.sessions = new Map();
        this.connections = new Map();
        this.agentConnections = new Map(); // agentId -> sessionId
        this.heartbeatInterval = null;
        this.config = {
            host: 'localhost',
            heartbeatInterval: 10000, // 10秒
            heartbeatTimeout: 30000, // 30秒
            ...config,
        };
        this.logger = new Logger_1.Logger('WebSocketServer');
    }
    /**
     * 初始化WebSocket服务器
     */
    async initialize() {
        console.log('[WebSocketServer] Initializing WebSocket server...');
        // 设置WebSocket服务器
        // 配置消息大小限制
        // 初始化连接处理器
        console.log('[WebSocketServer] WebSocket server initialized');
    }
    /**
     * 启动WebSocket服务器
     */
    async start() {
        return new Promise((resolve, reject) => {
            try {
                if (this.config.https && this.config.certPath && this.config.keyPath) {
                    const fs = require('fs');
                    const cert = fs.readFileSync(this.config.certPath);
                    const key = fs.readFileSync(this.config.keyPath);
                    this.server = https.createServer({ cert, key });
                }
                else {
                    this.server = http.createServer();
                }
                this.wsServer = new ws_1.WebSocketServer({ server: this.server });
                this.wsServer.on('connection', (ws, req) => {
                    this.handleConnection(ws, req);
                });
                this.server.on('error', (error) => {
                    this.logger.error('Server error', error);
                    reject(error);
                });
                this.server.listen(this.config.port, this.config.host, () => {
                    this.logger.info(`WebSocket server listening on ${this.config.host}:${this.config.port}`);
                    this.startHeartbeat();
                    resolve();
                });
            }
            catch (error) {
                reject(error);
            }
        });
    }
    /**
     * 停止WebSocket服务器
     */
    async stop() {
        return new Promise((resolve, reject) => {
            this.stopHeartbeat();
            // 关闭所有连接
            for (const [sessionId, ws] of this.connections) {
                ws.close(1000, 'Server shutting down');
            }
            if (this.wsServer) {
                this.wsServer.close((error) => {
                    if (error) {
                        reject(error);
                    }
                    else {
                        this.logger.info('WebSocket server stopped');
                        resolve();
                    }
                });
            }
            else {
                resolve();
            }
        });
    }
    /**
     * 处理新连接
     */
    handleConnection(ws, req) {
        const sessionId = (0, uuid_1.v4)();
        const sessionData = {
            sessionId,
            connectedAt: new Date(),
            lastHeartbeat: new Date(),
            messageCount: 0,
        };
        this.sessions.set(sessionId, sessionData);
        this.connections.set(sessionId, ws);
        this.logger.info(`New connection: ${sessionId}`);
        // 发送欢迎消息
        this.sendWelcomeMessage(ws, sessionId);
        // 处理消息
        ws.on('message', (data) => {
            this.handleMessage(sessionId, data);
        });
        // 处理关闭
        ws.on('close', () => {
            this.handleClose(sessionId);
        });
        // 处理错误
        ws.on('error', (error) => {
            this.logger.error(`WebSocket error for ${sessionId}`, error);
        });
    }
    /**
     * 发送欢迎消息
     */
    sendWelcomeMessage(ws, sessionId) {
        const message = {
            type: 'welcome',
            sessionId,
            timestamp: new Date().toISOString(),
        };
        ws.send(JSON.stringify(message));
    }
    /**
     * 处理消息
     */
    handleMessage(sessionId, data) {
        try {
            const message = JSON.parse(data.toString());
            const session = this.sessions.get(sessionId);
            if (!session) {
                this.logger.warn(`Session not found: ${sessionId}`);
                return;
            }
            session.messageCount++;
            session.lastHeartbeat = new Date();
            // 验证消息格式
            if (!this.validateMessage(message)) {
                this.sendError(sessionId, 'Invalid message format');
                return;
            }
            // 处理不同的消息类型
            switch (message.type) {
                case 'register':
                    this.handleRegister(sessionId, message);
                    break;
                case 'message':
                    this.handleRouteMessage(sessionId, message);
                    break;
                case 'heartbeat':
                    this.handleHeartbeat(sessionId);
                    break;
                default:
                    this.sendError(sessionId, `Unknown message type: ${message.type}`);
            }
        }
        catch (error) {
            this.logger.error(`Error handling message for ${sessionId}`, error);
            this.sendError(sessionId, 'Message processing error');
        }
    }
    /**
     * 验证消息格式
     */
    validateMessage(message) {
        if (!message || typeof message !== 'object') {
            return false;
        }
        if (!message.type || typeof message.type !== 'string') {
            return false;
        }
        return true;
    }
    /**
     * 处理注册消息
     */
    handleRegister(sessionId, message) {
        const agentId = message.agentId;
        if (!agentId) {
            this.sendError(sessionId, 'agentId is required');
            return;
        }
        const session = this.sessions.get(sessionId);
        if (session) {
            session.agentId = agentId;
            this.agentConnections.set(agentId, sessionId);
            this.logger.info(`Agent registered: ${agentId} (${sessionId})`);
            // 发送确认
            const ws = this.connections.get(sessionId);
            if (ws) {
                ws.send(JSON.stringify({
                    type: 'registered',
                    agentId,
                    timestamp: new Date().toISOString(),
                }));
            }
        }
    }
    /**
     * 处理消息路由
     */
    handleRouteMessage(sessionId, message) {
        const targetAgentId = message.targetAgentId;
        if (!targetAgentId) {
            this.sendError(sessionId, 'targetAgentId is required');
            return;
        }
        const targetSessionId = this.agentConnections.get(targetAgentId);
        if (!targetSessionId) {
            this.sendError(sessionId, `Target agent offline: ${targetAgentId}`);
            return;
        }
        const targetWs = this.connections.get(targetSessionId);
        if (!targetWs) {
            this.sendError(sessionId, `Target connection not found: ${targetAgentId}`);
            return;
        }
        // 转发消息
        const forwardedMessage = {
            type: 'message',
            fromAgentId: this.sessions.get(sessionId)?.agentId,
            data: message.data,
            timestamp: new Date().toISOString(),
        };
        targetWs.send(JSON.stringify(forwardedMessage));
    }
    /**
     * 处理心跳
     */
    handleHeartbeat(sessionId) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.lastHeartbeat = new Date();
        }
        const ws = this.connections.get(sessionId);
        if (ws) {
            ws.send(JSON.stringify({
                type: 'heartbeat_ack',
                timestamp: new Date().toISOString(),
            }));
        }
    }
    /**
     * 处理连接关闭
     */
    handleClose(sessionId) {
        const session = this.sessions.get(sessionId);
        if (session?.agentId) {
            this.agentConnections.delete(session.agentId);
            this.logger.info(`Agent disconnected: ${session.agentId}`);
        }
        this.sessions.delete(sessionId);
        this.connections.delete(sessionId);
        this.logger.info(`Connection closed: ${sessionId}`);
    }
    /**
     * 发送错误消息
     */
    sendError(sessionId, error) {
        const ws = this.connections.get(sessionId);
        if (ws) {
            ws.send(JSON.stringify({
                type: 'error',
                error,
                timestamp: new Date().toISOString(),
            }));
        }
    }
    /**
     * 启动心跳检测
     */
    startHeartbeat() {
        this.heartbeatInterval = setInterval(() => {
            const now = new Date();
            const timeout = this.config.heartbeatTimeout || 30000;
            for (const [sessionId, session] of this.sessions) {
                const timeSinceLastHeartbeat = now.getTime() - session.lastHeartbeat.getTime();
                if (timeSinceLastHeartbeat > timeout) {
                    this.logger.warn(`Heartbeat timeout for ${sessionId}`);
                    const ws = this.connections.get(sessionId);
                    if (ws) {
                        ws.close(1000, 'Heartbeat timeout');
                    }
                }
                else {
                    // 发送心跳请求
                    const ws = this.connections.get(sessionId);
                    if (ws) {
                        ws.send(JSON.stringify({
                            type: 'heartbeat',
                            timestamp: new Date().toISOString(),
                        }));
                    }
                }
            }
        }, this.config.heartbeatInterval);
    }
    /**
     * 停止心跳检测
     */
    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
    /**
     * 获取服务器统计信息
     */
    getStatistics() {
        return {
            totalSessions: this.sessions.size,
            activeConnections: this.connections.size,
            registeredAgents: this.agentConnections.size,
            sessions: Array.from(this.sessions.values()).map((session) => ({
                sessionId: session.sessionId,
                agentId: session.agentId,
                connectedAt: session.connectedAt,
                messageCount: session.messageCount,
            })),
        };
    }
    /**
     * 获取服务器状态
     */
    getStatus() {
        return {
            running: this.wsServer !== null,
            port: this.config.port,
            host: this.config.host,
            totalSessions: this.sessions.size,
            registeredAgents: this.agentConnections.size,
        };
    }
    /**
     * 广播消息到所有连接
     */
    broadcast(message) {
        const data = JSON.stringify(message);
        for (const ws of this.connections.values()) {
            if (ws.readyState === ws_1.WebSocket.OPEN) {
                ws.send(data);
            }
        }
    }
    /**
     * 发送消息到特定Agent
     */
    sendToAgent(agentId, message) {
        const sessionId = this.agentConnections.get(agentId);
        if (!sessionId) {
            return false;
        }
        const ws = this.connections.get(sessionId);
        if (!ws || ws.readyState !== ws_1.WebSocket.OPEN) {
            return false;
        }
        ws.send(JSON.stringify(message));
        return true;
    }
}
exports.WebSocketServer = WebSocketServer;
//# sourceMappingURL=WebSocketServer.js.map