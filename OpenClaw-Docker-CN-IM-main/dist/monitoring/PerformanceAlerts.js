"use strict";
/**
 * 性能监控告警系统
 *
 * 职责：
 * - 实现性能阈值告警
 * - 保留24小时指标历史
 * - 发送告警通知
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PerformanceAlerts = exports.AlertSeverity = void 0;
exports.getPerformanceAlerts = getPerformanceAlerts;
exports.initializePerformanceAlerts = initializePerformanceAlerts;
const events_1 = require("events");
const MetricsCollector_1 = require("./MetricsCollector");
/**
 * 告警级别
 */
var AlertSeverity;
(function (AlertSeverity) {
    AlertSeverity["INFO"] = "info";
    AlertSeverity["WARNING"] = "warning";
    AlertSeverity["ERROR"] = "error";
    AlertSeverity["CRITICAL"] = "critical";
})(AlertSeverity || (exports.AlertSeverity = AlertSeverity = {}));
/**
 * 性能告警器
 */
class PerformanceAlerts extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.alertHistory = [];
        this.lastAlertTime = new Map();
        this.checkInterval = null;
        this.config = {
            enabled: config?.enabled ?? true,
            checkInterval: config?.checkInterval ?? 10000,
            alertCooldown: config?.alertCooldown ?? 300000, // 5分钟冷却
            thresholds: {
                apiResponseTimeP95: config?.thresholds?.apiResponseTimeP95 ?? 500,
                dbQueryTimeP95: config?.thresholds?.dbQueryTimeP95 ?? 100,
                cacheHitRateMin: config?.thresholds?.cacheHitRateMin ?? 80,
                memoryUsageMB: config?.thresholds?.memoryUsageMB ?? 2048,
                cpuUsagePercent: config?.thresholds?.cpuUsagePercent ?? 50,
                activeConnectionsMax: config?.thresholds?.activeConnectionsMax ?? 1000,
                errorRatePercent: config?.thresholds?.errorRatePercent ?? 5,
                ...config?.thresholds
            },
            notificationChannels: config?.notificationChannels
        };
        this.metricsCollector = new MetricsCollector_1.MetricsCollector();
    }
    /**
     * 启动告警监控
     */
    async start() {
        if (!this.config.enabled) {
            console.log('[PerformanceAlerts] Alert monitoring is disabled');
            return;
        }
        console.log('[PerformanceAlerts] Starting performance alert monitoring...');
        // 启动定期检查
        this.checkInterval = setInterval(() => {
            this.checkThresholds();
        }, this.config.checkInterval);
        // 立即执行一次检查
        await this.checkThresholds();
        console.log('[PerformanceAlerts] Performance alert monitoring started');
        this.emit('started');
    }
    /**
     * 停止告警监控
     */
    async stop() {
        console.log('[PerformanceAlerts] Stopping performance alert monitoring...');
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
        }
        console.log('[PerformanceAlerts] Performance alert monitoring stopped');
        this.emit('stopped');
    }
    /**
     * 检查所有阈值
     */
    async checkThresholds() {
        const health = this.metricsCollector.getHealthStatus();
        const metrics = health.metrics;
        // 检查 API 响应时间
        await this.checkMetric('apiResponseTimeP95', metrics.apiResponseTimeP95, this.config.thresholds.apiResponseTimeP95, AlertSeverity.WARNING, 'API P95 响应时间超过阈值');
        // 检查数据库查询时间
        await this.checkMetric('dbQueryTimeP95', metrics.dbQueryTimeP95, this.config.thresholds.dbQueryTimeP95, AlertSeverity.WARNING, '数据库查询 P95 时间超过阈值');
        // 检查缓存命中率
        await this.checkMetric('cacheHitRate', metrics.cacheHitRate, this.config.thresholds.cacheHitRateMin, AlertSeverity.WARNING, '缓存命中率低于阈值', true // 反向检查（值越小越严重）
        );
        // 检查内存使用
        await this.checkMetric('memoryUsageMB', metrics.memoryUsageMB, this.config.thresholds.memoryUsageMB, AlertSeverity.ERROR, '内存使用超过阈值');
        // 检查 CPU 使用
        await this.checkMetric('cpuUsagePercent', metrics.cpuUsagePercent, this.config.thresholds.cpuUsagePercent, AlertSeverity.WARNING, 'CPU 使用率超过阈值');
    }
    /**
     * 检查单个指标
     */
    async checkMetric(metricName, currentValue, threshold, severity, message, reverseCheck = false) {
        if (currentValue === undefined) {
            return;
        }
        // 检查是否在冷却期内
        const lastAlert = this.lastAlertTime.get(metricName);
        if (lastAlert) {
            const cooldownEnd = lastAlert.getTime() + this.config.alertCooldown;
            if (Date.now() < cooldownEnd) {
                return;
            }
        }
        // 判断是否触发告警
        const shouldAlert = reverseCheck
            ? currentValue < threshold
            : currentValue > threshold;
        if (shouldAlert) {
            const alert = this.createAlert(metricName, currentValue, threshold, severity, message);
            this.sendAlert(alert);
            this.lastAlertTime.set(metricName, new Date());
        }
    }
    /**
     * 创建告警
     */
    createAlert(metric, currentValue, threshold, severity, message) {
        return {
            id: `${metric}-${Date.now()}`,
            severity,
            metric,
            message: `${message}: 当前值 ${currentValue.toFixed(2)}，阈值 ${threshold}`,
            currentValue,
            threshold,
            timestamp: new Date()
        };
    }
    /**
     * 发送告警
     */
    sendAlert(alert) {
        // 添加到告警历史
        this.alertHistory.push(alert);
        // 限制历史记录数量（保留最近100条）
        if (this.alertHistory.length > 100) {
            this.alertHistory = this.alertHistory.slice(-100);
        }
        // 记录告警日志
        const severityPrefix = {
            [AlertSeverity.INFO]: '[INFO]',
            [AlertSeverity.WARNING]: '[WARNING]',
            [AlertSeverity.ERROR]: '[ERROR]',
            [AlertSeverity.CRITICAL]: '[CRITICAL]'
        };
        console.log(`${severityPrefix[alert.severity]} [PerformanceAlerts] ${alert.message}`);
        // 发送告警事件
        this.emit('alert', alert);
        // 根据严重级别处理
        if (alert.severity === AlertSeverity.CRITICAL) {
            this.emit('critical', alert);
        }
        else if (alert.severity === AlertSeverity.ERROR) {
            this.emit('error', alert);
        }
    }
    /**
     * 获取告警历史
     */
    getAlertHistory() {
        return [...this.alertHistory];
    }
    /**
     * 获取告警历史（按时间范围过滤）
     */
    getAlertHistorySince(since) {
        return this.alertHistory.filter(alert => alert.timestamp >= since);
    }
    /**
     * 清除告警历史
     */
    clearAlertHistory() {
        this.alertHistory = [];
        this.lastAlertTime.clear();
    }
    /**
     * 获取配置
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * 更新阈值配置
     */
    updateThresholds(thresholds) {
        this.config.thresholds = {
            ...this.config.thresholds,
            ...thresholds
        };
    }
    /**
     * 手动触发告警检查
     */
    async checkNow() {
        await this.checkThresholds();
    }
}
exports.PerformanceAlerts = PerformanceAlerts;
// 导出单例
let performanceAlerts = null;
function getPerformanceAlerts() {
    if (!performanceAlerts) {
        performanceAlerts = new PerformanceAlerts();
    }
    return performanceAlerts;
}
function initializePerformanceAlerts(config) {
    performanceAlerts = new PerformanceAlerts(config);
    return performanceAlerts;
}
//# sourceMappingURL=PerformanceAlerts.js.map