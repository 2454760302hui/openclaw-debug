import { TokenProxy } from './TokenProxy';
interface TokenProxyServerConfig {
    port?: number;
    host?: string;
    https?: boolean;
    certPath?: string;
    keyPath?: string;
    requestTimeout?: number;
    maxRequestSize?: number;
    enableLoadBalancing?: boolean;
    loadBalancing?: boolean;
    loadBalancingStrategy?: 'round-robin' | 'least-connections' | 'weighted';
    healthCheckInterval?: number;
    retryAttempts?: number;
    retryDelay?: number;
    fallbackToDirect?: boolean;
    maxRequestBodySize?: number;
}
/**
 * Token代理HTTP服务器
 * 负责接收HTTP请求，转发到AIClient-2-API，并返回响应
 * 支持负载均衡、流式响应、故障转移
 */
export declare class TokenProxyServer {
    private server;
    private tokenProxy;
    private streamHandler;
    private loadBalancer;
    private config;
    private logger;
    private requestCount;
    private errorCount;
    private activeConnections;
    constructor(tokenProxy: TokenProxy, config: TokenProxyServerConfig);
    /**
     * 初始化Token代理服务器
     */
    initialize(): Promise<void>;
    /**
     * 启动HTTP服务器
     */
    start(): Promise<void>;
    /**
     * 停止HTTP服务器
     */
    stop(): Promise<void>;
    /**
     * 处理HTTP请求
     */
    private handleRequest;
    /**
     * 读取请求体
     */
    private readRequestBody;
    /**
     * 转发请求到AIClient-2-API
     */
    private forwardRequest;
    /**
     * 发送响应
     */
    private sendResponse;
    /**
     * 发送错误响应
     */
    private sendError;
    /**
     * 获取服务器统计信息
     */
    getStatistics(): {
        requestCount: number;
        errorCount: number;
        errorRate: number;
        activeConnections: number;
        loadBalancer: {
            totalInstances: number;
            healthyInstances: number;
            totalRequests: number;
            totalSuccessful: number;
            totalFailed: number;
            successRate: number;
            averageResponseTime: number;
            instances: {
                instanceId: string;
                healthy: boolean;
                activeConnections: number;
                successRate: number;
            }[];
        } | undefined;
    };
    /**
     * 获取服务器状态
     */
    getStatus(): {
        running: boolean;
        port: number | undefined;
        host: string | undefined;
        activeConnections: number;
        requestCount: number;
        errorCount: number;
    };
}
export {};
//# sourceMappingURL=TokenProxyServer.d.ts.map