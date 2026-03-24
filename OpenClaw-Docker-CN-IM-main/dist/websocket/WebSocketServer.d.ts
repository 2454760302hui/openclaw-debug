interface WebSocketServerConfig {
    port: number;
    host?: string;
    https?: boolean;
    certPath?: string;
    keyPath?: string;
    heartbeatInterval?: number;
    heartbeatTimeout?: number;
    maxMessageSize?: number;
}
/**
 * WebSocket服务器
 * 支持Agent间的实时通信
 */
export declare class WebSocketServer {
    private server;
    private wsServer;
    private config;
    private logger;
    private sessions;
    private connections;
    private agentConnections;
    private heartbeatInterval;
    constructor(config: WebSocketServerConfig);
    /**
     * 初始化WebSocket服务器
     */
    initialize(): Promise<void>;
    /**
     * 启动WebSocket服务器
     */
    start(): Promise<void>;
    /**
     * 停止WebSocket服务器
     */
    stop(): Promise<void>;
    /**
     * 处理新连接
     */
    private handleConnection;
    /**
     * 发送欢迎消息
     */
    private sendWelcomeMessage;
    /**
     * 处理消息
     */
    private handleMessage;
    /**
     * 验证消息格式
     */
    private validateMessage;
    /**
     * 处理注册消息
     */
    private handleRegister;
    /**
     * 处理消息路由
     */
    private handleRouteMessage;
    /**
     * 处理心跳
     */
    private handleHeartbeat;
    /**
     * 处理连接关闭
     */
    private handleClose;
    /**
     * 发送错误消息
     */
    private sendError;
    /**
     * 启动心跳检测
     */
    private startHeartbeat;
    /**
     * 停止心跳检测
     */
    private stopHeartbeat;
    /**
     * 获取服务器统计信息
     */
    getStatistics(): {
        totalSessions: number;
        activeConnections: number;
        registeredAgents: number;
        sessions: {
            sessionId: string;
            agentId: string | undefined;
            connectedAt: Date;
            messageCount: number;
        }[];
    };
    /**
     * 获取服务器状态
     */
    getStatus(): {
        running: boolean;
        port: number;
        host: string | undefined;
        totalSessions: number;
        registeredAgents: number;
    };
    /**
     * 广播消息到所有连接
     */
    broadcast(message: any): void;
    /**
     * 发送消息到特定Agent
     */
    sendToAgent(agentId: string, message: any): boolean;
}
export {};
//# sourceMappingURL=WebSocketServer.d.ts.map