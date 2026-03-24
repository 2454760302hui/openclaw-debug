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
import { EventEmitter } from 'events';
import { AgentMetadata, AgentMessage, AgentInfo, MessageHandler, AgentCommunicationConfig, AgentCommunicationStatus } from '../types/agent-communication';
export declare class AgentCommunicationLayer extends EventEmitter {
    private config;
    private agents;
    private messageHistory;
    private totalMessages;
    constructor(config: AgentCommunicationConfig);
    /**
     * 初始化通信层
     */
    initialize(): Promise<void>;
    /**
     * 注册 Agent
     */
    registerAgent(agentId: string, metadata: AgentMetadata): Promise<void>;
    /**
     * 注销 Agent
     */
    unregisterAgent(agentId: string): Promise<void>;
    /**
     * 发送点对点消息
     */
    sendMessage(from: string, to: string, message: AgentMessage): Promise<void>;
    /**
     * 广播消息
     */
    broadcastMessage(from: string, message: AgentMessage): Promise<void>;
    /**
     * 订阅消息
     */
    onMessage(agentId: string, handler: MessageHandler): void;
    /**
     * 获取在线 Agent 列表
     */
    getOnlineAgents(): Promise<AgentInfo[]>;
    /**
     * 获取离线消息
     */
    getOfflineMessages(agentId: string): Promise<AgentMessage[]>;
    /**
     * 获取通信状态
     */
    getStatus(): AgentCommunicationStatus;
    /**
     * 关闭通信层
     */
    shutdown(): Promise<void>;
    /**
     * 初始化 WebSocket 服务器（占位符）
     */
    private initializeWebSocketServer;
    /**
     * 投递消息（占位符）
     */
    private deliverMessage;
    /**
     * 投递离线消息
     */
    private deliverOfflineMessages;
    /**
     * 启动心跳检查
     */
    private startHeartbeatCheck;
    /**
     * 启动离线消息清理
     */
    private startOfflineMessageCleanup;
}
export declare const agentCommunicationLayer: AgentCommunicationLayer;
//# sourceMappingURL=AgentCommunicationLayer.d.ts.map