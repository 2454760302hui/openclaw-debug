"use strict";
/**
 * 熔断器模式
 *
 * 职责：
 * - 实现熔断器状态管理（CLOSED, OPEN, HALF_OPEN）
 * - 统计跟踪失败和成功
 * - 自动恢复机制
 * - 熔断器日志记录
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalCircuitBreaker = exports.CircuitBreaker = exports.CircuitBreakerState = void 0;
exports.executeWithCircuitBreaker = executeWithCircuitBreaker;
exports.executeWithCircuitBreakerSync = executeWithCircuitBreakerSync;
/**
 * 熔断器状态
 */
var CircuitBreakerState;
(function (CircuitBreakerState) {
    CircuitBreakerState["CLOSED"] = "CLOSED";
    CircuitBreakerState["OPEN"] = "OPEN";
    CircuitBreakerState["HALF_OPEN"] = "HALF_OPEN";
})(CircuitBreakerState || (exports.CircuitBreakerState = CircuitBreakerState = {}));
/**
 * 熔断器
 */
class CircuitBreaker {
    constructor(config = {}) {
        this.state = CircuitBreakerState.CLOSED;
        this.stats = {
            state: CircuitBreakerState.CLOSED,
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            rejectedRequests: 0,
            consecutiveFailures: 0,
            consecutiveSuccesses: 0
        };
        this.nextAttemptTime = 0;
        this.config = {
            failureThreshold: config.failureThreshold ?? 5,
            successThreshold: config.successThreshold ?? 2,
            timeout: config.timeout ?? 60000,
            onStateChange: config.onStateChange ?? this.defaultOnStateChange.bind(this)
        };
    }
    /**
     * 执行带熔断器的异步操作
     */
    async executeAsync(fn) {
        // 检查熔断器状态
        if (this.state === CircuitBreakerState.OPEN) {
            // 检查是否应该尝试恢复
            if (Date.now() >= this.nextAttemptTime) {
                this.setState(CircuitBreakerState.HALF_OPEN);
            }
            else {
                // 熔断器打开，拒绝请求
                this.stats.rejectedRequests++;
                throw new Error(`Circuit breaker is OPEN. Next attempt at ${new Date(this.nextAttemptTime).toISOString()}`);
            }
        }
        this.stats.totalRequests++;
        try {
            const result = await fn();
            this.recordSuccess();
            return result;
        }
        catch (error) {
            this.recordFailure();
            throw error;
        }
    }
    /**
     * 执行带熔断器的同步操作
     */
    executeSync(fn) {
        // 检查熔断器状态
        if (this.state === CircuitBreakerState.OPEN) {
            // 检查是否应该尝试恢复
            if (Date.now() >= this.nextAttemptTime) {
                this.setState(CircuitBreakerState.HALF_OPEN);
            }
            else {
                // 熔断器打开，拒绝请求
                this.stats.rejectedRequests++;
                throw new Error(`Circuit breaker is OPEN. Next attempt at ${new Date(this.nextAttemptTime).toISOString()}`);
            }
        }
        this.stats.totalRequests++;
        try {
            const result = fn();
            this.recordSuccess();
            return result;
        }
        catch (error) {
            this.recordFailure();
            throw error;
        }
    }
    /**
     * 获取熔断器状态
     */
    getState() {
        return this.state;
    }
    /**
     * 获取熔断器统计
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * 重置熔断器
     */
    reset() {
        this.setState(CircuitBreakerState.CLOSED);
        this.stats = {
            state: CircuitBreakerState.CLOSED,
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            rejectedRequests: 0,
            consecutiveFailures: 0,
            consecutiveSuccesses: 0
        };
        this.nextAttemptTime = 0;
    }
    /**
     * 手动打开熔断器
     */
    open() {
        this.setState(CircuitBreakerState.OPEN);
    }
    /**
     * 手动关闭熔断器
     */
    close() {
        this.setState(CircuitBreakerState.CLOSED);
    }
    /**
     * 获取成功率
     */
    getSuccessRate() {
        if (this.stats.totalRequests === 0) {
            return 1;
        }
        return this.stats.successfulRequests / this.stats.totalRequests;
    }
    /**
     * 获取失败率
     */
    getFailureRate() {
        if (this.stats.totalRequests === 0) {
            return 0;
        }
        return this.stats.failedRequests / this.stats.totalRequests;
    }
    // ========== 私有方法 ==========
    /**
     * 记录成功
     */
    recordSuccess() {
        this.stats.successfulRequests++;
        this.stats.consecutiveSuccesses++;
        this.stats.consecutiveFailures = 0;
        this.stats.lastSuccessTime = new Date();
        // 如果在 HALF_OPEN 状态，检查是否应该关闭
        if (this.state === CircuitBreakerState.HALF_OPEN) {
            if (this.stats.consecutiveSuccesses >= this.config.successThreshold) {
                this.setState(CircuitBreakerState.CLOSED);
                this.stats.consecutiveSuccesses = 0;
            }
        }
    }
    /**
     * 记录失败
     */
    recordFailure() {
        this.stats.failedRequests++;
        this.stats.consecutiveFailures++;
        this.stats.consecutiveSuccesses = 0;
        this.stats.lastFailureTime = new Date();
        // 如果在 CLOSED 状态，检查是否应该打开
        if (this.state === CircuitBreakerState.CLOSED) {
            if (this.stats.consecutiveFailures >= this.config.failureThreshold) {
                this.setState(CircuitBreakerState.OPEN);
                this.nextAttemptTime = Date.now() + this.config.timeout;
            }
        }
        // 如果在 HALF_OPEN 状态，立即打开
        if (this.state === CircuitBreakerState.HALF_OPEN) {
            this.setState(CircuitBreakerState.OPEN);
            this.nextAttemptTime = Date.now() + this.config.timeout;
            this.stats.consecutiveFailures = 0;
        }
    }
    /**
     * 设置状态
     */
    setState(newState) {
        if (this.state !== newState) {
            const oldState = this.state;
            this.state = newState;
            this.stats.state = newState;
            this.stats.stateChangeTime = new Date();
            // 调用状态变化回调
            this.config.onStateChange(oldState, newState);
        }
    }
    /**
     * 默认状态变化回调
     */
    defaultOnStateChange(oldState, newState) {
        console.warn(`[CircuitBreaker] 状态变化: ${oldState} -> ${newState}`, {
            stats: this.stats
        });
    }
}
exports.CircuitBreaker = CircuitBreaker;
/**
 * 全局熔断器实例
 */
exports.globalCircuitBreaker = new CircuitBreaker({
    failureThreshold: 5,
    successThreshold: 2,
    timeout: 60000
});
/**
 * 便捷函数：执行带熔断器的异步操作
 */
async function executeWithCircuitBreaker(fn, circuitBreaker) {
    const cb = circuitBreaker || exports.globalCircuitBreaker;
    return cb.executeAsync(fn);
}
/**
 * 便捷函数：执行带熔断器的同步操作
 */
function executeWithCircuitBreakerSync(fn, circuitBreaker) {
    const cb = circuitBreaker || exports.globalCircuitBreaker;
    return cb.executeSync(fn);
}
//# sourceMappingURL=CircuitBreaker.js.map