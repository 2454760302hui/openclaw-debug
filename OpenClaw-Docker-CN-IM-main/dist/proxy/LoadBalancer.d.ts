export interface LoadBalancerConfig {
    strategy: 'round-robin' | 'least-connections' | 'weighted';
    healthCheckInterval?: number;
    healthCheckTimeout?: number;
}
export interface InstanceMetrics {
    instanceId: string;
    activeConnections: number;
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageResponseTime: number;
    weight?: number;
    healthy: boolean;
}
/**
 * 负载均衡器
 * 支持轮询、最少连接、加权等策略
 */
export declare class LoadBalancer {
    private config;
    private instances;
    private currentIndex;
    private logger;
    constructor(config: LoadBalancerConfig);
    /**
     * 注册实例
     */
    registerInstance(metrics: InstanceMetrics): void;
    /**
     * 注销实例
     */
    unregisterInstance(instanceId: string): void;
    /**
     * 更新实例指标
     */
    updateInstanceMetrics(instanceId: string, metrics: Partial<InstanceMetrics>): void;
    /**
     * 选择下一个实例
     */
    selectInstance(): InstanceMetrics | null;
    /**
     * 轮询策略
     */
    private selectByRoundRobin;
    /**
     * 最少连接策略
     */
    private selectByLeastConnections;
    /**
     * 加权策略
     */
    private selectByWeighted;
    /**
     * 获取所有实例指标
     */
    getAllInstances(): InstanceMetrics[];
    /**
     * 获取健康实例数
     */
    getHealthyInstanceCount(): number;
    /**
     * 获取总实例数
     */
    getTotalInstanceCount(): number;
    /**
     * 获取负载均衡统计
     */
    getStatistics(): {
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
    };
}
//# sourceMappingURL=LoadBalancer.d.ts.map