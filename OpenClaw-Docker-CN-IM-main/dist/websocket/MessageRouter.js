"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageRouter = void 0;
const Logger_1 = require("../utils/Logger");
/**
 * 消息路由器
 * 负责将消息路由到目标Agent
 */
class MessageRouter {
    constructor() {
        this.agentMap = new Map();
        this.sessionMap = new Map(); // sessionId -> agentId
        this.totalMessages = 0;
        this.successfulRoutes = 0;
        this.failedRoutes = 0;
        this.totalRoutingTime = 0;
        this.agentStats = new Map();
        this.logger = new Logger_1.Logger('MessageRouter');
    }
    /**
     * 初始化消息路由器
     */
    async initialize() {
        console.log('[MessageRouter] Initializing message router...');
        // 初始化路由表
        // 设置消息处理器
        // 建立模块间通信通道
        console.log('[MessageRouter] Message router initialized');
    }
    /**
     * 注册Agent
     */
    registerAgent(agentId, sessionId) {
        const entry = {
            agentId,
            sessionId,
            connectedAt: new Date(),
            messageCount: 0,
        };
        this.agentMap.set(agentId, entry);
        this.sessionMap.set(sessionId, agentId);
        if (!this.agentStats.has(agentId)) {
            this.agentStats.set(agentId, {
                messageCount: 0,
                successCount: 0,
                failureCount: 0,
                averageRoutingTime: 0,
            });
        }
        this.logger.info(`Agent registered: ${agentId}`);
    }
    /**
     * 注销Agent
     */
    unregisterAgent(agentId) {
        const entry = this.agentMap.get(agentId);
        if (entry) {
            this.sessionMap.delete(entry.sessionId);
            this.agentMap.delete(agentId);
            this.logger.info(`Agent unregistered: ${agentId}`);
        }
    }
    /**
     * 通过sessionId注销Agent
     */
    unregisterBySessionId(sessionId) {
        const agentId = this.sessionMap.get(sessionId);
        if (agentId) {
            this.unregisterAgent(agentId);
        }
    }
    /**
     * 路由消息到单个Agent
     */
    routeToAgent(targetAgentId, message) {
        const startTime = Date.now();
        this.totalMessages++;
        const entry = this.agentMap.get(targetAgentId);
        if (!entry) {
            this.failedRoutes++;
            this.logger.warn(`Target agent not found: ${targetAgentId}`);
            return false;
        }
        try {
            // 这里应该通过WebSocket发送消息
            // 实际实现需要与WebSocketServer集成
            entry.messageCount++;
            const routingTime = Date.now() - startTime;
            this.totalRoutingTime += routingTime;
            this.successfulRoutes++;
            const stats = this.agentStats.get(targetAgentId);
            if (stats) {
                stats.messageCount++;
                stats.successCount++;
                stats.averageRoutingTime =
                    (stats.averageRoutingTime * (stats.successCount - 1) + routingTime) /
                        stats.successCount;
            }
            this.logger.debug(`Message routed to ${targetAgentId} in ${routingTime}ms`);
            return true;
        }
        catch (error) {
            this.failedRoutes++;
            this.logger.error(`Error routing to ${targetAgentId}`, error);
            return false;
        }
    }
    /**
     * 广播消息到所有Agent
     */
    broadcastToAll(message) {
        let count = 0;
        for (const agentId of this.agentMap.keys()) {
            if (this.routeToAgent(agentId, message)) {
                count++;
            }
        }
        this.logger.info(`Broadcast message to ${count} agents`);
        return count;
    }
    /**
     * 组播消息到指定Agent组
     */
    multicastToGroup(agentIds, message) {
        let count = 0;
        for (const agentId of agentIds) {
            if (this.routeToAgent(agentId, message)) {
                count++;
            }
        }
        this.logger.info(`Multicast message to ${count} agents`);
        return count;
    }
    /**
     * 获取Agent状态
     */
    getAgentStatus(agentId) {
        return this.agentMap.get(agentId) || null;
    }
    /**
     * 获取所有Agent
     */
    getAllAgents() {
        return Array.from(this.agentMap.values());
    }
    /**
     * 检查Agent是否在线
     */
    isAgentOnline(agentId) {
        return this.agentMap.has(agentId);
    }
    /**
     * 获取在线Agent数
     */
    getOnlineAgentCount() {
        return this.agentMap.size;
    }
    /**
     * 获取路由统计
     */
    getStatistics() {
        const avgRoutingTime = this.successfulRoutes > 0 ? this.totalRoutingTime / this.successfulRoutes : 0;
        return {
            totalMessages: this.totalMessages,
            successfulRoutes: this.successfulRoutes,
            failedRoutes: this.failedRoutes,
            averageRoutingTime: avgRoutingTime,
            agentStats: Object.fromEntries(this.agentStats),
        };
    }
    /**
     * 重置统计信息
     */
    resetStatistics() {
        this.totalMessages = 0;
        this.successfulRoutes = 0;
        this.failedRoutes = 0;
        this.totalRoutingTime = 0;
        for (const stats of this.agentStats.values()) {
            stats.messageCount = 0;
            stats.successCount = 0;
            stats.failureCount = 0;
            stats.averageRoutingTime = 0;
        }
    }
    /**
     * 关闭消息路由器
     */
    async shutdown() {
        this.logger.info('Shutting down MessageRouter...');
        this.agentMap.clear();
        this.sessionMap.clear();
        this.agentStats.clear();
        console.log('[MessageRouter] Shutdown complete');
    }
}
exports.MessageRouter = MessageRouter;
//# sourceMappingURL=MessageRouter.js.map