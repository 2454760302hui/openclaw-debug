interface RoutingEntry {
    agentId: string;
    sessionId: string;
    connectedAt: Date;
    messageCount: number;
}
interface RoutingStatistics {
    totalMessages: number;
    successfulRoutes: number;
    failedRoutes: number;
    averageRoutingTime: number;
    agentStats: Record<string, any>;
}
/**
 * 消息路由器
 * 负责将消息路由到目标Agent
 */
export declare class MessageRouter {
    private agentMap;
    private sessionMap;
    private logger;
    private totalMessages;
    private successfulRoutes;
    private failedRoutes;
    private totalRoutingTime;
    private agentStats;
    constructor();
    /**
     * 初始化消息路由器
     */
    initialize(): Promise<void>;
    /**
     * 注册Agent
     */
    registerAgent(agentId: string, sessionId: string): void;
    /**
     * 注销Agent
     */
    unregisterAgent(agentId: string): void;
    /**
     * 通过sessionId注销Agent
     */
    unregisterBySessionId(sessionId: string): void;
    /**
     * 路由消息到单个Agent
     */
    routeToAgent(targetAgentId: string, message: any): boolean;
    /**
     * 广播消息到所有Agent
     */
    broadcastToAll(message: any): number;
    /**
     * 组播消息到指定Agent组
     */
    multicastToGroup(agentIds: string[], message: any): number;
    /**
     * 获取Agent状态
     */
    getAgentStatus(agentId: string): RoutingEntry | null;
    /**
     * 获取所有Agent
     */
    getAllAgents(): RoutingEntry[];
    /**
     * 检查Agent是否在线
     */
    isAgentOnline(agentId: string): boolean;
    /**
     * 获取在线Agent数
     */
    getOnlineAgentCount(): number;
    /**
     * 获取路由统计
     */
    getStatistics(): RoutingStatistics;
    /**
     * 重置统计信息
     */
    resetStatistics(): void;
    /**
     * 关闭消息路由器
     */
    shutdown(): Promise<void>;
}
export {};
//# sourceMappingURL=MessageRouter.d.ts.map