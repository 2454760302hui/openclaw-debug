"use strict";
/**
 * Agent 通信层 (Agent Communication Layer)
 *
 * 职责：实现多个 Agent 之间的消息传递和协作
 *
 * 技术选型：
 * - 使用 WebSocket 实现实时通信
 * - 使用内存队列缓存离线消息
 * - 支持消息加密传输
 *
 * 注意：当前为 MVP 简化实现，使用内存存储和占位符模拟核心功能
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.agentCommunicationLayer = exports.AgentCommunicationLayer = void 0;
const events_1 = require("events");
const crypto_1 = require("crypto");
class AgentCommunicationLayer extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.agents = new Map();
        this.messageHistory = [];
        this.totalMessages = 0;
        this.config = config;
    }
    /**
     * 初始化通信层
     */
    async initialize() {
        console.log('[AgentComm] 初始化 Agent 通信层...');
        if (!this.config.enabled) {
            console.log('[AgentComm] Agent 通信功能已禁用');
            return;
        }
        try {
            // MVP 简化实现：初始化 WebSocket 服务器（占位符）
            await this.initializeWebSocketServer();
            // 启动心跳检查
            this.startHeartbeatCheck();
            // 启动离线消息清理
            this.startOfflineMessageCleanup();
            console.log('[AgentComm] Agent 通信层初始化成功');
            console.log(`[AgentComm] 心跳间隔: ${this.config.heartbeatInterval}s`);
            console.log(`[AgentComm] 离线消息保留: ${this.config.offlineMessageRetention}s`);
        }
        catch (error) {
            console.error('[AgentComm] 初始化失败:', error);
            throw error;
        }
    }
    /**
     * 注册 Agent
     */
    async registerAgent(agentId, metadata) {
        if (!this.config.enabled) {
            throw new Error('Agent communication is disabled');
        }
        console.log(`[AgentComm] 注册 Agent: ${agentId} (${metadata.name})`);
        const agent = {
            agentId,
            metadata,
            status: 'online',
            lastSeen: new Date(),
            connectedAt: new Date(),
            messageQueue: []
        };
        this.agents.set(agentId, agent);
        this.emit('agent-registered', agentId, metadata);
        // 如果有离线消息，投递给 Agent
        if (agent.messageQueue.length > 0) {
            console.log(`[AgentComm] 投递 ${agent.messageQueue.length} 条离线消息给 ${agentId}`);
            await this.deliverOfflineMessages(agentId);
        }
    }
    /**
     * 注销 Agent
     */
    async unregisterAgent(agentId) {
        if (!this.config.enabled) {
            throw new Error('Agent communication is disabled');
        }
        const agent = this.agents.get(agentId);
        if (!agent) {
            throw new Error(`Agent not found: ${agentId}`);
        }
        console.log(`[AgentComm] 注销 Agent: ${agentId}`);
        agent.status = 'offline';
        agent.lastSeen = new Date();
        this.emit('agent-unregistered', agentId);
    }
    /**
     * 发送点对点消息
     */
    async sendMessage(from, to, message) {
        if (!this.config.enabled) {
            throw new Error('Agent communication is disabled');
        }
        // 验证消息大小
        const messageSize = JSON.stringify(message).length;
        if (messageSize > this.config.maxMessageSize) {
            throw new Error(`Message size (${messageSize}) exceeds maximum (${this.config.maxMessageSize})`);
        }
        // 确保消息有 ID 和时间戳
        if (!message.id) {
            message.id = (0, crypto_1.randomUUID)();
        }
        if (!message.timestamp) {
            message.timestamp = new Date();
        }
        console.log(`[AgentComm] 发送消息: ${from} -> ${to} (${message.type})`);
        const targetAgent = this.agents.get(to);
        if (!targetAgent) {
            throw new Error(`Target agent not found: ${to}`);
        }
        // 如果目标 Agent 在线，直接投递
        if (targetAgent.status === 'online') {
            await this.deliverMessage(to, message);
        }
        else {
            // 如果目标 Agent 离线，缓存消息
            console.log(`[AgentComm] Agent ${to} 离线，缓存消息`);
            targetAgent.messageQueue.push(message);
        }
        this.totalMessages++;
        this.messageHistory.push(message);
        this.emit('message-sent', from, to, message);
    }
    /**
     * 广播消息
     */
    async broadcastMessage(from, message) {
        if (!this.config.enabled) {
            throw new Error('Agent communication is disabled');
        }
        console.log(`[AgentComm] 广播消息: ${from} (${message.type})`);
        const onlineAgents = Array.from(this.agents.values())
            .filter(agent => agent.status === 'online' && agent.agentId !== from);
        for (const agent of onlineAgents) {
            try {
                await this.deliverMessage(agent.agentId, message);
            }
            catch (error) {
                console.error(`[AgentComm] 广播消息失败 (${agent.agentId}):`, error);
            }
        }
        this.totalMessages += onlineAgents.length;
        this.emit('message-broadcast', from, message, onlineAgents.length);
    }
    /**
     * 订阅消息
     */
    onMessage(agentId, handler) {
        const agent = this.agents.get(agentId);
        if (!agent) {
            throw new Error(`Agent not found: ${agentId}`);
        }
        agent.messageHandler = handler;
        console.log(`[AgentComm] Agent ${agentId} 订阅消息`);
    }
    /**
     * 获取在线 Agent 列表
     */
    async getOnlineAgents() {
        return Array.from(this.agents.values())
            .filter(agent => agent.status === 'online')
            .map(agent => ({
            agentId: agent.agentId,
            metadata: agent.metadata,
            status: agent.status,
            lastSeen: agent.lastSeen,
            connectedAt: agent.connectedAt
        }));
    }
    /**
     * 获取离线消息
     */
    async getOfflineMessages(agentId) {
        const agent = this.agents.get(agentId);
        if (!agent) {
            throw new Error(`Agent not found: ${agentId}`);
        }
        return [...agent.messageQueue];
    }
    /**
     * 获取通信状态
     */
    getStatus() {
        const agents = Array.from(this.agents.values());
        const onlineAgents = agents.filter(a => a.status === 'online').length;
        const offlineAgents = agents.filter(a => a.status === 'offline').length;
        const queuedMessages = agents.reduce((sum, a) => sum + a.messageQueue.length, 0);
        return {
            totalAgents: this.agents.size,
            onlineAgents,
            offlineAgents,
            totalMessages: this.totalMessages,
            queuedMessages
        };
    }
    /**
     * 关闭通信层
     */
    async shutdown() {
        console.log('[AgentComm] 关闭 Agent 通信层...');
        // 通知所有在线 Agent
        for (const agent of this.agents.values()) {
            if (agent.status === 'online') {
                this.emit('agent-disconnected', agent.agentId);
            }
        }
        this.agents.clear();
        this.messageHistory = [];
        this.removeAllListeners();
        console.log('[AgentComm] Agent 通信层已关闭');
    }
    // ========== 私有方法（MVP 占位符实现） ==========
    /**
     * 初始化 WebSocket 服务器（占位符）
     */
    async initializeWebSocketServer() {
        // MVP 简化实现：模拟 WebSocket 服务器初始化
        // 实际实现需要：
        // 1. 创建 WebSocket 服务器
        // 2. 处理连接、断开、消息事件
        // 3. 实现 TLS 加密
        console.log('[AgentComm] 初始化 WebSocket 服务器（占位符）');
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    /**
     * 投递消息（占位符）
     */
    async deliverMessage(agentId, message) {
        // MVP 简化实现：模拟消息投递
        // 实际实现需要：
        // 1. 通过 WebSocket 发送消息
        // 2. 等待确认
        // 3. 处理投递失败
        const agent = this.agents.get(agentId);
        if (!agent) {
            throw new Error(`Agent not found: ${agentId}`);
        }
        // 如果有消息处理器，调用它
        if (agent.messageHandler) {
            try {
                await agent.messageHandler(message);
            }
            catch (error) {
                console.error(`[AgentComm] 消息处理失败 (${agentId}):`, error);
            }
        }
        agent.lastSeen = new Date();
    }
    /**
     * 投递离线消息
     */
    async deliverOfflineMessages(agentId) {
        const agent = this.agents.get(agentId);
        if (!agent || agent.messageQueue.length === 0) {
            return;
        }
        const messages = [...agent.messageQueue];
        agent.messageQueue = [];
        for (const message of messages) {
            try {
                await this.deliverMessage(agentId, message);
            }
            catch (error) {
                console.error(`[AgentComm] 投递离线消息失败:`, error);
                // 重新加入队列
                agent.messageQueue.push(message);
            }
        }
    }
    /**
     * 启动心跳检查
     */
    startHeartbeatCheck() {
        // MVP 简化实现：定期检查 Agent 心跳
        setInterval(() => {
            const now = new Date();
            const timeout = this.config.heartbeatInterval * 3 * 1000; // 3 倍心跳间隔
            for (const agent of this.agents.values()) {
                if (agent.status === 'online') {
                    const timeSinceLastSeen = now.getTime() - agent.lastSeen.getTime();
                    if (timeSinceLastSeen > timeout) {
                        console.log(`[AgentComm] Agent ${agent.agentId} 心跳超时，标记为离线`);
                        agent.status = 'offline';
                        this.emit('agent-timeout', agent.agentId);
                    }
                }
            }
        }, this.config.heartbeatInterval * 1000);
    }
    /**
     * 启动离线消息清理
     */
    startOfflineMessageCleanup() {
        // MVP 简化实现：定期清理过期的离线消息
        setInterval(() => {
            const now = new Date();
            const retention = this.config.offlineMessageRetention * 1000;
            for (const agent of this.agents.values()) {
                const originalLength = agent.messageQueue.length;
                agent.messageQueue = agent.messageQueue.filter(msg => {
                    const age = now.getTime() - msg.timestamp.getTime();
                    return age < retention;
                });
                const removed = originalLength - agent.messageQueue.length;
                if (removed > 0) {
                    console.log(`[AgentComm] 清理 ${removed} 条过期离线消息 (${agent.agentId})`);
                }
            }
        }, 3600000); // 每小时清理一次
    }
}
exports.AgentCommunicationLayer = AgentCommunicationLayer;
// 导出单例实例
exports.agentCommunicationLayer = new AgentCommunicationLayer({
    enabled: false,
    maxMessageSize: 10485760,
    encryption: true,
    offlineMessageRetention: 604800,
    heartbeatInterval: 30
});
//# sourceMappingURL=AgentCommunicationLayer.js.map