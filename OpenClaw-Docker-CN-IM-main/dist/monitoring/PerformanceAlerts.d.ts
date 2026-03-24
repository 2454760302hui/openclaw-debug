/**
 * 性能监控告警系统
 *
 * 职责：
 * - 实现性能阈值告警
 * - 保留24小时指标历史
 * - 发送告警通知
 */
import { EventEmitter } from 'events';
/**
 * 告警级别
 */
export declare enum AlertSeverity {
    INFO = "info",
    WARNING = "warning",
    ERROR = "error",
    CRITICAL = "critical"
}
/**
 * 告警信息
 */
export interface Alert {
    id: string;
    severity: AlertSeverity;
    metric: string;
    message: string;
    currentValue: number;
    threshold: number;
    timestamp: Date;
    labels?: Record<string, string>;
}
/**
 * 告警配置
 */
export interface AlertConfig {
    enabled: boolean;
    checkInterval: number;
    thresholds: {
        apiResponseTimeP95: number;
        dbQueryTimeP95: number;
        cacheHitRateMin: number;
        memoryUsageMB: number;
        cpuUsagePercent: number;
        activeConnectionsMax: number;
        errorRatePercent: number;
    };
    alertCooldown: number;
    notificationChannels?: string[];
}
/**
 * 性能告警器
 */
export declare class PerformanceAlerts extends EventEmitter {
    private config;
    private metricsCollector;
    private alertHistory;
    private lastAlertTime;
    private checkInterval;
    constructor(config?: Partial<AlertConfig>);
    /**
     * 启动告警监控
     */
    start(): Promise<void>;
    /**
     * 停止告警监控
     */
    stop(): Promise<void>;
    /**
     * 检查所有阈值
     */
    private checkThresholds;
    /**
     * 检查单个指标
     */
    private checkMetric;
    /**
     * 创建告警
     */
    private createAlert;
    /**
     * 发送告警
     */
    private sendAlert;
    /**
     * 获取告警历史
     */
    getAlertHistory(): Alert[];
    /**
     * 获取告警历史（按时间范围过滤）
     */
    getAlertHistorySince(since: Date): Alert[];
    /**
     * 清除告警历史
     */
    clearAlertHistory(): void;
    /**
     * 获取配置
     */
    getConfig(): AlertConfig;
    /**
     * 更新阈值配置
     */
    updateThresholds(thresholds: Partial<AlertConfig['thresholds']>): void;
    /**
     * 手动触发告警检查
     */
    checkNow(): Promise<void>;
}
export declare function getPerformanceAlerts(): PerformanceAlerts;
export declare function initializePerformanceAlerts(config?: Partial<AlertConfig>): PerformanceAlerts;
//# sourceMappingURL=PerformanceAlerts.d.ts.map