"use strict";
/**
 * 重试机制
 *
 * 职责：
 * - 实现指数退避策略
 * - 支持自定义重试条件
 * - 记录重试日志
 * - 支持重试统计
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalRetryMechanism = exports.RetryMechanism = void 0;
exports.retryAsync = retryAsync;
exports.retrySync = retrySync;
const OpenClawError_1 = require("../errors/OpenClawError");
/**
 * 重试机制
 */
class RetryMechanism {
    constructor(config = {}) {
        this.stats = {
            totalAttempts: 0,
            successfulAttempts: 0,
            failedAttempts: 0,
            totalRetries: 0,
            totalDelayMs: 0
        };
        this.config = {
            maxRetries: config.maxRetries ?? 3,
            initialDelayMs: config.initialDelayMs ?? 100,
            maxDelayMs: config.maxDelayMs ?? 30000,
            backoffMultiplier: config.backoffMultiplier ?? 2,
            jitterFactor: config.jitterFactor ?? 0.1,
            shouldRetry: config.shouldRetry ?? this.defaultShouldRetry.bind(this),
            onRetry: config.onRetry ?? this.defaultOnRetry.bind(this)
        };
    }
    /**
     * 执行带重试的异步操作
     */
    async executeAsync(fn, operationName = 'operation') {
        let lastError;
        let attempt = 0;
        while (attempt <= this.config.maxRetries) {
            attempt++;
            this.stats.totalAttempts++;
            try {
                const result = await fn();
                this.stats.successfulAttempts++;
                return result;
            }
            catch (error) {
                lastError = error;
                this.stats.failedAttempts++;
                this.stats.lastError = error;
                this.stats.lastRetryTime = new Date();
                // 检查是否应该重试
                if (attempt <= this.config.maxRetries && this.config.shouldRetry(error, attempt)) {
                    this.stats.totalRetries++;
                    // 计算延迟
                    const delayMs = this.calculateDelay(attempt);
                    this.stats.totalDelayMs += delayMs;
                    // 调用重试回调
                    this.config.onRetry(error, attempt, delayMs);
                    // 等待
                    await this.sleep(delayMs);
                }
                else {
                    // 不重试，抛出错误
                    throw error;
                }
            }
        }
        throw lastError;
    }
    /**
     * 执行带重试的同步操作
     */
    executeSync(fn, operationName = 'operation') {
        let lastError;
        let attempt = 0;
        while (attempt <= this.config.maxRetries) {
            attempt++;
            this.stats.totalAttempts++;
            try {
                const result = fn();
                this.stats.successfulAttempts++;
                return result;
            }
            catch (error) {
                lastError = error;
                this.stats.failedAttempts++;
                this.stats.lastError = error;
                this.stats.lastRetryTime = new Date();
                // 检查是否应该重试
                if (attempt <= this.config.maxRetries && this.config.shouldRetry(error, attempt)) {
                    this.stats.totalRetries++;
                    // 计算延迟
                    const delayMs = this.calculateDelay(attempt);
                    this.stats.totalDelayMs += delayMs;
                    // 调用重试回调
                    this.config.onRetry(error, attempt, delayMs);
                    // 同步等待（使用忙轮询）
                    const startTime = Date.now();
                    while (Date.now() - startTime < delayMs) {
                        // 忙轮询
                    }
                }
                else {
                    // 不重试，抛出错误
                    throw error;
                }
            }
        }
        throw lastError;
    }
    /**
     * 获取重试统计
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * 重置统计
     */
    resetStats() {
        this.stats = {
            totalAttempts: 0,
            successfulAttempts: 0,
            failedAttempts: 0,
            totalRetries: 0,
            totalDelayMs: 0
        };
    }
    /**
     * 获取成功率
     */
    getSuccessRate() {
        if (this.stats.totalAttempts === 0) {
            return 0;
        }
        return this.stats.successfulAttempts / this.stats.totalAttempts;
    }
    /**
     * 获取平均重试次数
     */
    getAverageRetries() {
        if (this.stats.successfulAttempts === 0) {
            return 0;
        }
        return this.stats.totalRetries / this.stats.successfulAttempts;
    }
    // ========== 私有方法 ==========
    /**
     * 默认重试条件
     */
    defaultShouldRetry(error, attempt) {
        // 只重试可重试的错误
        return (0, OpenClawError_1.isRetryableError)(error);
    }
    /**
     * 默认重试回调
     */
    defaultOnRetry(error, attempt, nextDelayMs) {
        console.warn(`[Retry] 第 ${attempt} 次重试失败，${nextDelayMs}ms 后重试`, {
            error: error.message,
            code: error.code
        });
    }
    /**
     * 计算延迟时间（指数退避 + 抖动）
     */
    calculateDelay(attempt) {
        // 指数退避
        let delay = this.config.initialDelayMs * Math.pow(this.config.backoffMultiplier, attempt - 1);
        // 限制最大延迟
        delay = Math.min(delay, this.config.maxDelayMs);
        // 添加抖动
        const jitter = delay * this.config.jitterFactor * (Math.random() * 2 - 1);
        delay = Math.max(0, delay + jitter);
        return Math.round(delay);
    }
    /**
     * 睡眠函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
exports.RetryMechanism = RetryMechanism;
/**
 * 全局重试机制实例
 */
exports.globalRetryMechanism = new RetryMechanism({
    maxRetries: 3,
    initialDelayMs: 100,
    maxDelayMs: 30000,
    backoffMultiplier: 2,
    jitterFactor: 0.1
});
/**
 * 便捷函数：执行带重试的异步操作
 */
async function retryAsync(fn, config, operationName) {
    const retryMechanism = new RetryMechanism(config);
    return retryMechanism.executeAsync(fn, operationName);
}
/**
 * 便捷函数：执行带重试的同步操作
 */
function retrySync(fn, config, operationName) {
    const retryMechanism = new RetryMechanism(config);
    return retryMechanism.executeSync(fn, operationName);
}
//# sourceMappingURL=RetryMechanism.js.map