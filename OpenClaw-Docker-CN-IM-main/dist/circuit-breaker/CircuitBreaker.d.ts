/**
 * 熔断器模式
 *
 * 职责：
 * - 实现熔断器状态管理（CLOSED, OPEN, HALF_OPEN）
 * - 统计跟踪失败和成功
 * - 自动恢复机制
 * - 熔断器日志记录
 */
/**
 * 熔断器状态
 */
export declare enum CircuitBreakerState {
    CLOSED = "CLOSED",
    OPEN = "OPEN",
    HALF_OPEN = "HALF_OPEN"
}
/**
 * 熔断器配置
 */
export interface CircuitBreakerConfig {
    failureThreshold?: number;
    successThreshold?: number;
    timeout?: number;
    onStateChange?: (oldState: CircuitBreakerState, newState: CircuitBreakerState) => void;
}
/**
 * 熔断器统计
 */
export interface CircuitBreakerStats {
    state: CircuitBreakerState;
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    rejectedRequests: number;
    lastFailureTime?: Date;
    lastSuccessTime?: Date;
    stateChangeTime?: Date;
    consecutiveFailures: number;
    consecutiveSuccesses: number;
}
/**
 * 熔断器
 */
export declare class CircuitBreaker {
    private config;
    private state;
    private stats;
    private nextAttemptTime;
    constructor(config?: CircuitBreakerConfig);
    /**
     * 执行带熔断器的异步操作
     */
    executeAsync<T>(fn: () => Promise<T>): Promise<T>;
    /**
     * 执行带熔断器的同步操作
     */
    executeSync<T>(fn: () => T): T;
    /**
     * 获取熔断器状态
     */
    getState(): CircuitBreakerState;
    /**
     * 获取熔断器统计
     */
    getStats(): CircuitBreakerStats;
    /**
     * 重置熔断器
     */
    reset(): void;
    /**
     * 手动打开熔断器
     */
    open(): void;
    /**
     * 手动关闭熔断器
     */
    close(): void;
    /**
     * 获取成功率
     */
    getSuccessRate(): number;
    /**
     * 获取失败率
     */
    getFailureRate(): number;
    /**
     * 记录成功
     */
    private recordSuccess;
    /**
     * 记录失败
     */
    private recordFailure;
    /**
     * 设置状态
     */
    private setState;
    /**
     * 默认状态变化回调
     */
    private defaultOnStateChange;
}
/**
 * 全局熔断器实例
 */
export declare const globalCircuitBreaker: CircuitBreaker;
/**
 * 便捷函数：执行带熔断器的异步操作
 */
export declare function executeWithCircuitBreaker<T>(fn: () => Promise<T>, circuitBreaker?: CircuitBreaker): Promise<T>;
/**
 * 便捷函数：执行带熔断器的同步操作
 */
export declare function executeWithCircuitBreakerSync<T>(fn: () => T, circuitBreaker?: CircuitBreaker): T;
//# sourceMappingURL=CircuitBreaker.d.ts.map