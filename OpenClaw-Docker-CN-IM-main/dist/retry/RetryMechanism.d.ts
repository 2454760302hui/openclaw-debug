/**
 * 重试机制
 *
 * 职责：
 * - 实现指数退避策略
 * - 支持自定义重试条件
 * - 记录重试日志
 * - 支持重试统计
 */
/**
 * 重试配置
 */
export interface RetryConfig {
    maxRetries?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    backoffMultiplier?: number;
    jitterFactor?: number;
    shouldRetry?: (error: any, attempt: number) => boolean;
    onRetry?: (error: any, attempt: number, nextDelayMs: number) => void;
}
/**
 * 重试统计
 */
export interface RetryStats {
    totalAttempts: number;
    successfulAttempts: number;
    failedAttempts: number;
    totalRetries: number;
    totalDelayMs: number;
    lastError?: any;
    lastRetryTime?: Date;
}
/**
 * 重试机制
 */
export declare class RetryMechanism {
    private config;
    private stats;
    constructor(config?: RetryConfig);
    /**
     * 执行带重试的异步操作
     */
    executeAsync<T>(fn: () => Promise<T>, operationName?: string): Promise<T>;
    /**
     * 执行带重试的同步操作
     */
    executeSync<T>(fn: () => T, operationName?: string): T;
    /**
     * 获取重试统计
     */
    getStats(): RetryStats;
    /**
     * 重置统计
     */
    resetStats(): void;
    /**
     * 获取成功率
     */
    getSuccessRate(): number;
    /**
     * 获取平均重试次数
     */
    getAverageRetries(): number;
    /**
     * 默认重试条件
     */
    private defaultShouldRetry;
    /**
     * 默认重试回调
     */
    private defaultOnRetry;
    /**
     * 计算延迟时间（指数退避 + 抖动）
     */
    private calculateDelay;
    /**
     * 睡眠函数
     */
    private sleep;
}
/**
 * 全局重试机制实例
 */
export declare const globalRetryMechanism: RetryMechanism;
/**
 * 便捷函数：执行带重试的异步操作
 */
export declare function retryAsync<T>(fn: () => Promise<T>, config?: RetryConfig, operationName?: string): Promise<T>;
/**
 * 便捷函数：执行带重试的同步操作
 */
export declare function retrySync<T>(fn: () => T, config?: RetryConfig, operationName?: string): T;
//# sourceMappingURL=RetryMechanism.d.ts.map