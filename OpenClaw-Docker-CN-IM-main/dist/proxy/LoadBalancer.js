"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoadBalancer = void 0;
const Logger_1 = require("../utils/Logger");
/**
 * 负载均衡器
 * 支持轮询、最少连接、加权等策略
 */
class LoadBalancer {
    constructor(config) {
        this.instances = new Map();
        this.currentIndex = 0;
        this.config = {
            healthCheckInterval: 30000,
            healthCheckTimeout: 5000,
            ...config,
        };
        this.logger = new Logger_1.Logger('LoadBalancer');
    }
    /**
     * 注册实例
     */
    registerInstance(metrics) {
        this.instances.set(metrics.instanceId, metrics);
        this.logger.info(`Instance registered: ${metrics.instanceId}`);
    }
    /**
     * 注销实例
     */
    unregisterInstance(instanceId) {
        this.instances.delete(instanceId);
        this.logger.info(`Instance unregistered: ${instanceId}`);
    }
    /**
     * 更新实例指标
     */
    updateInstanceMetrics(instanceId, metrics) {
        const instance = this.instances.get(instanceId);
        if (instance) {
            Object.assign(instance, metrics);
        }
    }
    /**
     * 选择下一个实例
     */
    selectInstance() {
        const healthyInstances = Array.from(this.instances.values()).filter((instance) => instance.healthy);
        if (healthyInstances.length === 0) {
            this.logger.warn('No healthy instances available');
            return null;
        }
        switch (this.config.strategy) {
            case 'round-robin':
                return this.selectByRoundRobin(healthyInstances);
            case 'least-connections':
                return this.selectByLeastConnections(healthyInstances);
            case 'weighted':
                return this.selectByWeighted(healthyInstances);
            default:
                return healthyInstances[0];
        }
    }
    /**
     * 轮询策略
     */
    selectByRoundRobin(instances) {
        const instance = instances[this.currentIndex % instances.length];
        this.currentIndex++;
        return instance;
    }
    /**
     * 最少连接策略
     */
    selectByLeastConnections(instances) {
        return instances.reduce((prev, current) => prev.activeConnections < current.activeConnections ? prev : current);
    }
    /**
     * 加权策略
     */
    selectByWeighted(instances) {
        const totalWeight = instances.reduce((sum, instance) => sum + (instance.weight || 1), 0);
        let random = Math.random() * totalWeight;
        for (const instance of instances) {
            random -= instance.weight || 1;
            if (random <= 0) {
                return instance;
            }
        }
        return instances[0];
    }
    /**
     * 获取所有实例指标
     */
    getAllInstances() {
        return Array.from(this.instances.values());
    }
    /**
     * 获取健康实例数
     */
    getHealthyInstanceCount() {
        return Array.from(this.instances.values()).filter((instance) => instance.healthy).length;
    }
    /**
     * 获取总实例数
     */
    getTotalInstanceCount() {
        return this.instances.size;
    }
    /**
     * 获取负载均衡统计
     */
    getStatistics() {
        const instances = Array.from(this.instances.values());
        const totalRequests = instances.reduce((sum, i) => sum + i.totalRequests, 0);
        const totalSuccessful = instances.reduce((sum, i) => sum + i.successfulRequests, 0);
        const totalFailed = instances.reduce((sum, i) => sum + i.failedRequests, 0);
        const avgResponseTime = instances.length > 0
            ? instances.reduce((sum, i) => sum + i.averageResponseTime, 0) / instances.length
            : 0;
        return {
            totalInstances: this.instances.size,
            healthyInstances: this.getHealthyInstanceCount(),
            totalRequests,
            totalSuccessful,
            totalFailed,
            successRate: totalRequests > 0 ? totalSuccessful / totalRequests : 0,
            averageResponseTime: avgResponseTime,
            instances: instances.map((i) => ({
                instanceId: i.instanceId,
                healthy: i.healthy,
                activeConnections: i.activeConnections,
                successRate: i.totalRequests > 0 ? i.successfulRequests / i.totalRequests : 0,
            })),
        };
    }
}
exports.LoadBalancer = LoadBalancer;
//# sourceMappingURL=LoadBalancer.js.map