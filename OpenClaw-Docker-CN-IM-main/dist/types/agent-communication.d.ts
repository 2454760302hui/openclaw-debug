/**
 * Agent 通信层类型定义
 * Agent Communication Layer Type Definitions
 */
/**
 * Agent 元数据
 */
export interface AgentMetadata {
    name: string;
    capabilities: string[];
    version: string;
    description?: string;
}
/**
 * Agent 消息
 */
export interface AgentMessage {
    id: string;
    type: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    payload: any;
    timestamp: Date;
    ttl?: number;
}
/**
 * Agent 信息
 */
export interface AgentInfo {
    agentId: string;
    metadata: AgentMetadata;
    status: 'online' | 'offline';
    lastSeen: Date;
    connectedAt?: Date;
}
/**
 * 消息处理器
 */
export type MessageHandler = (message: AgentMessage) => Promise<void>;
/**
 * Agent 通信配置
 */
export interface AgentCommunicationConfig {
    enabled: boolean;
    maxMessageSize: number;
    encryption: boolean;
    offlineMessageRetention: number;
    heartbeatInterval: number;
}
/**
 * Agent 通信状态
 */
export interface AgentCommunicationStatus {
    totalAgents: number;
    onlineAgents: number;
    offlineAgents: number;
    totalMessages: number;
    queuedMessages: number;
}
//# sourceMappingURL=agent-communication.d.ts.map