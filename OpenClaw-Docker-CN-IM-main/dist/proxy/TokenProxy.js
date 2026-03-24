"use strict";
/**
 * Token 代理
 * Token Proxy
 *
 * 与 AIClient-2-API 集成，实现无限 Token 调用
 * 支持负载均衡、健康检查和故障转移
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenProxy = void 0;
const axios_1 = __importDefault(require("axios"));
class TokenProxy {
    constructor(config) {
        this.instances = new Map();
        this.instanceClients = new Map();
        this.instanceStatus = new Map();
        this.instanceStats = new Map();
        this.healthCheckInterval = null;
        this.currentIndex = 0; // 用于轮询负载均衡
        this.tokenCache = new Map();
        // 全局统计
        this.totalRequests = 0;
        this.successfulRequests = 0;
        this.failedRequests = 0;
        this.totalResponseTime = 0;
        this.totalTokensUsed = 0;
        this.config = config;
    }
    /**
     * 初始化代理
     */
    async initialize() {
        if (!this.config.enabled) {
            console.log('[TokenProxy] Token proxy is disabled');
            return;
        }
        // 添加所有实例
        for (const instance of this.config.instances) {
            await this.addInstance(instance);
        }
        // 启动健康检查
        this.startHealthCheck();
        console.log(`[TokenProxy] Token proxy initialized with ${this.instances.size} instances`);
    }
    /**
     * 添加 AIClient-2-API 实例
     */
    async addInstance(instance) {
        this.instances.set(instance.id, instance);
        // 创建 Axios 客户端
        const client = axios_1.default.create({
            baseURL: instance.baseUrl,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                ...(instance.apiKey && { 'Authorization': `Bearer ${instance.apiKey}` }),
            },
        });
        this.instanceClients.set(instance.id, client);
        // 初始化状态
        this.instanceStatus.set(instance.id, {
            instanceId: instance.id,
            name: instance.name,
            status: 'unknown',
            lastCheck: new Date(),
            responseTime: 0,
            activeConnections: 0,
            totalRequests: 0,
            successRate: 0,
        });
        // 初始化统计
        this.instanceStats.set(instance.id, {
            requests: 0,
            successes: 0,
            failures: 0,
            averageResponseTime: 0,
            tokensUsed: 0,
        });
        // 立即执行一次健康检查
        await this.healthCheck(instance.id);
        console.log(`[TokenProxy] Instance added: ${instance.name} (${instance.id})`);
    }
    /**
     * 移除实例
     */
    async removeInstance(instanceId) {
        this.instances.delete(instanceId);
        this.instanceClients.delete(instanceId);
        this.instanceStatus.delete(instanceId);
        this.instanceStats.delete(instanceId);
        console.log(`[TokenProxy] Instance removed: ${instanceId}`);
    }
    /**
     * 代理 API 请求
     */
    async proxyRequest(request) {
        if (!this.config.enabled) {
            throw new Error('Token proxy is disabled');
        }
        this.totalRequests++;
        const startTime = Date.now();
        try {
            // 选择实例（负载均衡）
            const instance = this.selectInstance();
            if (!instance) {
                // 没有可用实例，回退到直接调用
                if (this.config.fallbackToDirect) {
                    console.log('[TokenProxy] No healthy instances, falling back to direct API call');
                    return await this.directAPICall(request);
                }
                else {
                    throw new Error('No healthy AIClient-2-API instances available');
                }
            }
            // 转发请求
            const response = await this.forwardRequest(instance, request);
            // 更新统计
            const responseTime = Date.now() - startTime;
            this.updateStats(instance.id, true, responseTime, response.body);
            this.successfulRequests++;
            this.totalResponseTime += responseTime;
            return response;
        }
        catch (error) {
            this.failedRequests++;
            // 重试逻辑
            if (this.config.retryAttempts > 0) {
                return await this.retryRequest(request, this.config.retryAttempts);
            }
            throw error;
        }
    }
    /**
     * 选择实例（负载均衡）
     */
    selectInstance() {
        const healthyInstances = Array.from(this.instances.values()).filter((instance) => {
            const status = this.instanceStatus.get(instance.id);
            return status && status.status === 'healthy';
        });
        if (healthyInstances.length === 0) {
            return null;
        }
        // 按优先级排序
        healthyInstances.sort((a, b) => a.priority - b.priority);
        switch (this.config.loadBalancing) {
            case 'round-robin':
                // 轮询
                const instance = healthyInstances[this.currentIndex % healthyInstances.length];
                this.currentIndex++;
                return instance;
            case 'random':
                // 随机
                const randomIndex = Math.floor(Math.random() * healthyInstances.length);
                return healthyInstances[randomIndex];
            case 'least-connections':
                // 最少连接
                healthyInstances.sort((a, b) => {
                    const statusA = this.instanceStatus.get(a.id);
                    const statusB = this.instanceStatus.get(b.id);
                    return statusA.activeConnections - statusB.activeConnections;
                });
                return healthyInstances[0];
            default:
                return healthyInstances[0];
        }
    }
    /**
     * 转发请求到实例
     */
    async forwardRequest(instance, request) {
        const client = this.instanceClients.get(instance.id);
        if (!client) {
            throw new Error(`Client not found for instance: ${instance.id}`);
        }
        // 更新活动连接数
        const status = this.instanceStatus.get(instance.id);
        status.activeConnections++;
        try {
            // 构建请求配置
            const config = {
                method: request.method,
                url: request.path,
                headers: request.headers,
                data: request.body,
            };
            // 发送请求
            const response = await client.request(config);
            return {
                statusCode: response.status,
                headers: response.headers,
                body: response.data,
            };
        }
        finally {
            // 减少活动连接数
            status.activeConnections--;
        }
    }
    /**
     * 直接 API 调用（回退）
     */
    async directAPICall(request) {
        // 这里应该调用原始的 API（例如 OpenAI 或 Claude）
        // 为了简化，这里只是抛出错误
        throw new Error('Direct API call not implemented. Please configure AIClient-2-API instances.');
    }
    /**
     * 重试请求（使用指数退避策略）
     */
    async retryRequest(request, attemptsLeft) {
        if (attemptsLeft <= 0) {
            throw new Error('Max retry attempts reached');
        }
        const attemptNumber = this.config.retryAttempts - attemptsLeft + 1;
        // 计算延迟时间：指数退避 + 随机抖动
        // 基础延迟：retryDelay * 2^(attempt-1)
        // 例如：100ms, 200ms, 400ms, 800ms...
        const baseDelay = this.config.retryDelay || 100;
        const exponentialDelay = baseDelay * Math.pow(2, attemptNumber - 1);
        // 添加随机抖动（±25%）避免多个客户端同时重试
        const jitter = exponentialDelay * 0.25 * (Math.random() * 2 - 1);
        const delayWithJitter = Math.max(0, exponentialDelay + jitter);
        console.log(`[TokenProxy] Retrying request (attempt ${attemptNumber}/${this.config.retryAttempts}), ` +
            `delay: ${Math.round(delayWithJitter)}ms`);
        // 等待延迟
        await new Promise((resolve) => setTimeout(resolve, delayWithJitter));
        try {
            return await this.proxyRequest(request);
        }
        catch (error) {
            const axiosError = error;
            // 如果是 429（Rate Limit），使用更长的延迟
            if (axiosError.response?.status === 429) {
                const retryAfter = axiosError.response.headers['retry-after'];
                if (retryAfter) {
                    const serverDelay = parseInt(retryAfter, 10) * 1000;
                    console.log(`[TokenProxy] Rate limited, waiting ${serverDelay}ms as suggested by server`);
                    await new Promise((resolve) => setTimeout(resolve, serverDelay));
                }
            }
            return await this.retryRequest(request, attemptsLeft - 1);
        }
    }
    /**
     * 更新统计信息
     */
    updateStats(instanceId, success, responseTime, responseBody) {
        const stats = this.instanceStats.get(instanceId);
        if (!stats)
            return;
        stats.requests++;
        if (success) {
            stats.successes++;
        }
        else {
            stats.failures++;
        }
        // 更新平均响应时间
        stats.averageResponseTime =
            (stats.averageResponseTime * (stats.requests - 1) + responseTime) / stats.requests;
        // 更新 Token 使用量（如果响应中包含）
        if (responseBody && responseBody.usage) {
            const tokens = responseBody.usage.total_tokens || 0;
            stats.tokensUsed += tokens;
            this.totalTokensUsed += tokens;
        }
        // 更新实例状态
        const status = this.instanceStatus.get(instanceId);
        if (status) {
            status.totalRequests = stats.requests;
            status.successRate = stats.requests > 0 ? stats.successes / stats.requests : 0;
            status.responseTime = stats.averageResponseTime;
        }
    }
    /**
     * 健康检查
     */
    async healthCheck(instanceId) {
        const instance = this.instances.get(instanceId);
        if (!instance) {
            return false;
        }
        const client = this.instanceClients.get(instanceId);
        if (!client) {
            return false;
        }
        const status = this.instanceStatus.get(instanceId);
        const startTime = Date.now();
        try {
            // 发送健康检查请求（通常是 GET /health 或 GET /）
            const response = await client.get('/health', { timeout: 5000 });
            const responseTime = Date.now() - startTime;
            status.status = response.status === 200 ? 'healthy' : 'unhealthy';
            status.lastCheck = new Date();
            status.responseTime = responseTime;
            if (status.status === 'healthy') {
                console.log(`[TokenProxy] Health check passed for ${instance.name} (${responseTime}ms)`);
            }
            return status.status === 'healthy';
        }
        catch (error) {
            status.status = 'unhealthy';
            status.lastCheck = new Date();
            console.error(`[TokenProxy] Health check failed for ${instance.name}:`, error.message);
            return false;
        }
    }
    /**
     * 启动健康检查
     */
    startHealthCheck() {
        if (this.healthCheckInterval) {
            return; // 已经在运行
        }
        this.healthCheckInterval = setInterval(async () => {
            for (const instanceId of this.instances.keys()) {
                await this.healthCheck(instanceId);
            }
        }, this.config.healthCheckInterval * 1000);
        console.log(`[TokenProxy] Health check started (interval: ${this.config.healthCheckInterval}s)`);
    }
    /**
     * 停止健康检查
     */
    stopHealthCheck() {
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = null;
            console.log('[TokenProxy] Health check stopped');
        }
    }
    /**
     * 获取实例状态
     */
    getInstanceStatus(instanceId) {
        return this.instanceStatus.get(instanceId);
    }
    /**
     * 获取所有实例状态
     */
    async getAllInstancesStatus() {
        return Array.from(this.instanceStatus.values());
    }
    /**
     * 获取统计信息
     */
    getStatistics() {
        const instanceStats = {};
        for (const [id, stats] of this.instanceStats.entries()) {
            instanceStats[id] = { ...stats };
        }
        return {
            totalRequests: this.totalRequests,
            successfulRequests: this.successfulRequests,
            failedRequests: this.failedRequests,
            averageResponseTime: this.totalRequests > 0 ? this.totalResponseTime / this.totalRequests : 0,
            totalTokensUsed: this.totalTokensUsed,
            instanceStats,
        };
    }
    /**
     * 更新实例配置（热重载）
     */
    async updateInstances(newInstances) {
        console.log('[TokenProxy] Updating instances configuration...');
        // 获取当前实例 ID 列表
        const currentInstanceIds = new Set(this.instances.keys());
        const newInstanceIds = new Set(newInstances.map(i => i.id));
        // 删除不再存在的实例
        for (const id of currentInstanceIds) {
            if (!newInstanceIds.has(id)) {
                console.log(`[TokenProxy] Removing instance: ${id}`);
                await this.removeInstance(id);
            }
        }
        // 添加或更新实例
        for (const instance of newInstances) {
            if (currentInstanceIds.has(instance.id)) {
                // 更新现有实例
                console.log(`[TokenProxy] Updating instance: ${instance.id}`);
                // 先删除再添加，确保配置更新
                await this.removeInstance(instance.id);
                await this.addInstance(instance);
            }
            else {
                // 添加新实例
                console.log(`[TokenProxy] Adding new instance: ${instance.id}`);
                await this.addInstance(instance);
            }
        }
        console.log(`[TokenProxy] Instances updated. Total instances: ${this.instances.size}`);
    }
    /**
     * 关闭代理
     */
    async close() {
        this.stopHealthCheck();
        this.instances.clear();
        this.instanceClients.clear();
        this.instanceStatus.clear();
        this.instanceStats.clear();
        this.tokenCache.clear();
        console.log('[TokenProxy] Token proxy closed');
    }
}
exports.TokenProxy = TokenProxy;
//# sourceMappingURL=TokenProxy.js.map