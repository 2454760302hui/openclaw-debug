/**
 * Token 代理
 * Token Proxy
 *
 * 与 AIClient-2-API 集成，实现无限 Token 调用
 * 支持负载均衡、健康检查和故障转移
 */
import { TokenProxyConfig, AIClientInstance } from '../types/advanced-features';
export interface APIRequest {
    method: string;
    path: string;
    headers: Record<string, string>;
    body?: any;
}
export interface APIResponse {
    statusCode: number;
    headers: Record<string, string>;
    body: any;
    stream?: any;
}
export interface InstanceStatus {
    instanceId: string;
    name: string;
    status: 'healthy' | 'unhealthy' | 'unknown';
    lastCheck: Date;
    responseTime: number;
    activeConnections: number;
    totalRequests: number;
    successRate: number;
}
export interface ProxyStatistics {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageResponseTime: number;
    totalTokensUsed: number;
    instanceStats: Record<string, InstanceStatistics>;
}
export interface InstanceStatistics {
    requests: number;
    successes: number;
    failures: number;
    averageResponseTime: number;
    tokensUsed: number;
}
export declare class TokenProxy {
    private config;
    private instances;
    private instanceClients;
    private instanceStatus;
    private instanceStats;
    private healthCheckInterval;
    private currentIndex;
    private tokenCache;
    private totalRequests;
    private successfulRequests;
    private failedRequests;
    private totalResponseTime;
    private totalTokensUsed;
    constructor(config: TokenProxyConfig);
    /**
     * 初始化代理
     */
    initialize(): Promise<void>;
    /**
     * 添加 AIClient-2-API 实例
     */
    addInstance(instance: AIClientInstance): Promise<void>;
    /**
     * 移除实例
     */
    removeInstance(instanceId: string): Promise<void>;
    /**
     * 代理 API 请求
     */
    proxyRequest(request: APIRequest): Promise<APIResponse>;
    /**
     * 选择实例（负载均衡）
     */
    private selectInstance;
    /**
     * 转发请求到实例
     */
    private forwardRequest;
    /**
     * 直接 API 调用（回退）
     */
    private directAPICall;
    /**
     * 重试请求（使用指数退避策略）
     */
    private retryRequest;
    /**
     * 更新统计信息
     */
    private updateStats;
    /**
     * 健康检查
     */
    healthCheck(instanceId: string): Promise<boolean>;
    /**
     * 启动健康检查
     */
    private startHealthCheck;
    /**
     * 停止健康检查
     */
    private stopHealthCheck;
    /**
     * 获取实例状态
     */
    getInstanceStatus(instanceId: string): InstanceStatus | undefined;
    /**
     * 获取所有实例状态
     */
    getAllInstancesStatus(): Promise<InstanceStatus[]>;
    /**
     * 获取统计信息
     */
    getStatistics(): ProxyStatistics;
    /**
     * 更新实例配置（热重载）
     */
    updateInstances(newInstances: AIClientInstance[]): Promise<void>;
    /**
     * 关闭代理
     */
    close(): Promise<void>;
}
//# sourceMappingURL=TokenProxy.d.ts.map