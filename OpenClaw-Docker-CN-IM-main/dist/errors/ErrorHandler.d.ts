/**
 * 统一错误处理器
 *
 * 职责：
 * - 统一处理所有错误
 * - 记录错误日志
 * - 错误上报和监控
 * - 错误恢复建议
 */
import { OpenClawError, ErrorCode, ErrorSeverity } from './OpenClawError';
import { SecurityAlertService } from '../security/SecurityAlertService';
/**
 * 错误处理器配置
 */
export interface ErrorHandlerConfig {
    enableLogging?: boolean;
    enableMetrics?: boolean;
    enableAlerts?: boolean;
    logLevel?: 'debug' | 'info' | 'warn' | 'error';
}
/**
 * 错误统计信息
 */
export interface ErrorStats {
    totalErrors: number;
    errorsByCode: Record<ErrorCode, number>;
    errorsBySeverity: Record<ErrorSeverity, number>;
    retryableErrors: number;
    lastError?: OpenClawError;
    lastErrorTime?: Date;
}
/**
 * 错误处理器
 */
export declare class ErrorHandler {
    private config;
    private alertService?;
    private stats;
    constructor(config?: ErrorHandlerConfig);
    /**
     * 处理错误
     */
    handle(error: any, context?: Record<string, any>): OpenClawError;
    /**
     * 处理异步错误
     */
    handleAsync(fn: () => Promise<any>, context?: Record<string, any>): Promise<any>;
    /**
     * 处理同步错误
     */
    handleSync(fn: () => any, context?: Record<string, any>): any;
    /**
     * 获取错误统计
     */
    getStats(): ErrorStats;
    /**
     * 重置统计
     */
    resetStats(): void;
    /**
     * 获取错误恢复建议
     */
    getRecoveryAdvice(error: OpenClawError): string;
    /**
     * 更新错误统计
     */
    private updateStats;
    /**
     * 记录错误日志
     */
    private logError;
    /**
     * 判断是否应该发送告警
     */
    private shouldAlert;
    /**
     * 设置告警服务
     */
    setAlertService(alertService: SecurityAlertService): void;
    /**
     * 发送告警
     */
    private sendAlert;
    /**
     * 映射错误严重级别到告警级别
     */
    private mapSeverityToAlertLevel;
}
/**
 * 全局错误处理器实例
 */
export declare const globalErrorHandler: ErrorHandler;
/**
 * 便捷函数：处理错误
 */
export declare function handleError(error: any, context?: Record<string, any>): OpenClawError;
/**
 * 便捷函数：处理异步错误
 */
export declare function handleAsyncError(fn: () => Promise<any>, context?: Record<string, any>): Promise<any>;
/**
 * 便捷函数：处理同步错误
 */
export declare function handleSyncError(fn: () => any, context?: Record<string, any>): any;
/**
 * 便捷函数：获取错误恢复建议
 */
export declare function getErrorRecoveryAdvice(error: OpenClawError): string;
//# sourceMappingURL=ErrorHandler.d.ts.map