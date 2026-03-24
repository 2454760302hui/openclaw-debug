"use strict";
/**
 * 统一错误处理器
 *
 * 职责：
 * - 统一处理所有错误
 * - 记录错误日志
 * - 错误上报和监控
 * - 错误恢复建议
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalErrorHandler = exports.ErrorHandler = void 0;
exports.handleError = handleError;
exports.handleAsyncError = handleAsyncError;
exports.handleSyncError = handleSyncError;
exports.getErrorRecoveryAdvice = getErrorRecoveryAdvice;
const OpenClawError_1 = require("./OpenClawError");
const SecurityAlertService_1 = require("../security/SecurityAlertService");
/**
 * 错误处理器
 */
class ErrorHandler {
    constructor(config = {}) {
        this.stats = {
            totalErrors: 0,
            errorsByCode: {},
            errorsBySeverity: {},
            retryableErrors: 0
        };
        this.config = {
            enableLogging: true,
            enableMetrics: true,
            enableAlerts: true,
            logLevel: 'info',
            ...config
        };
        // 初始化统计
        Object.values(OpenClawError_1.ErrorCode).forEach(code => {
            this.stats.errorsByCode[code] = 0;
        });
        Object.values(OpenClawError_1.ErrorSeverity).forEach(severity => {
            this.stats.errorsBySeverity[severity] = 0;
        });
    }
    /**
     * 处理错误
     */
    handle(error, context) {
        let openClawError;
        // 转换为 OpenClawError
        if (error instanceof OpenClawError_1.OpenClawError) {
            openClawError = error;
        }
        else if (error instanceof Error) {
            openClawError = new OpenClawError_1.OpenClawError(error.message, OpenClawError_1.ErrorCode.INTERNAL_ERROR, OpenClawError_1.ErrorSeverity.HIGH, { originalError: error.name, stack: error.stack, ...context });
        }
        else {
            openClawError = new OpenClawError_1.OpenClawError(String(error), OpenClawError_1.ErrorCode.INTERNAL_ERROR, OpenClawError_1.ErrorSeverity.HIGH, { originalError: error, ...context });
        }
        // 更新统计
        this.updateStats(openClawError);
        // 记录日志
        if (this.config.enableLogging) {
            this.logError(openClawError);
        }
        // 发送告警
        if (this.config.enableAlerts && this.shouldAlert(openClawError)) {
            this.sendAlert(openClawError);
        }
        return openClawError;
    }
    /**
     * 处理异步错误
     */
    async handleAsync(fn, context) {
        try {
            return await fn();
        }
        catch (error) {
            throw this.handle(error, context);
        }
    }
    /**
     * 处理同步错误
     */
    handleSync(fn, context) {
        try {
            return fn();
        }
        catch (error) {
            throw this.handle(error, context);
        }
    }
    /**
     * 获取错误统计
     */
    getStats() {
        return { ...this.stats };
    }
    /**
     * 重置统计
     */
    resetStats() {
        this.stats = {
            totalErrors: 0,
            errorsByCode: {},
            errorsBySeverity: {},
            retryableErrors: 0
        };
        Object.values(OpenClawError_1.ErrorCode).forEach(code => {
            this.stats.errorsByCode[code] = 0;
        });
        Object.values(OpenClawError_1.ErrorSeverity).forEach(severity => {
            this.stats.errorsBySeverity[severity] = 0;
        });
    }
    /**
     * 获取错误恢复建议
     */
    getRecoveryAdvice(error) {
        const adviceMap = {
            [OpenClawError_1.ErrorCode.DB_CONNECTION_FAILED]: '请检查数据库连接配置，确保数据库服务正在运行',
            [OpenClawError_1.ErrorCode.DB_QUERY_FAILED]: '请检查数据库查询语句，确保表结构正确',
            [OpenClawError_1.ErrorCode.DB_TRANSACTION_FAILED]: '请检查数据库事务逻辑，确保没有死锁',
            [OpenClawError_1.ErrorCode.DB_MIGRATION_FAILED]: '请检查数据库迁移脚本，确保迁移顺序正确',
            [OpenClawError_1.ErrorCode.PERMISSION_DENIED]: '请检查用户权限配置，确保用户有足够的权限',
            [OpenClawError_1.ErrorCode.INSUFFICIENT_PRIVILEGES]: '请提升用户权限等级或联系管理员',
            [OpenClawError_1.ErrorCode.ROLE_NOT_FOUND]: '请检查角色配置，确保角色存在',
            [OpenClawError_1.ErrorCode.PAIRING_FAILED]: '请检查设备配对配置，确保设备信息正确',
            [OpenClawError_1.ErrorCode.INVALID_TOKEN]: '请重新生成令牌，确保令牌未过期',
            [OpenClawError_1.ErrorCode.DEVICE_NOT_FOUND]: '请检查设备 ID，确保设备已配对',
            [OpenClawError_1.ErrorCode.DEVICE_LIMIT_EXCEEDED]: '请撤销不需要的设备，或增加最大设备数量限制',
            [OpenClawError_1.ErrorCode.NETWORK_ERROR]: '请检查网络连接，确保网络正常',
            [OpenClawError_1.ErrorCode.CONNECTION_TIMEOUT]: '请检查网络连接和服务器状态，稍后重试',
            [OpenClawError_1.ErrorCode.REQUEST_FAILED]: '请检查请求参数，确保请求格式正确',
            [OpenClawError_1.ErrorCode.CONFIG_INVALID]: '请检查配置文件，确保配置格式正确',
            [OpenClawError_1.ErrorCode.CONFIG_MISSING]: '请添加缺少的配置项',
            [OpenClawError_1.ErrorCode.CONFIGURATION_ERROR]: '请检查配置文件，确保所有必需的配置项都已正确设置',
            [OpenClawError_1.ErrorCode.VALIDATION_FAILED]: '请检查输入数据，确保数据格式正确',
            [OpenClawError_1.ErrorCode.INVALID_INPUT]: '请提供有效的输入数据',
            [OpenClawError_1.ErrorCode.INTERNAL_ERROR]: '请联系技术支持，提供错误日志',
            [OpenClawError_1.ErrorCode.NOT_IMPLEMENTED]: '此功能尚未实现，请等待后续版本'
        };
        return adviceMap[error.code] || '请检查错误日志获取更多信息';
    }
    // ========== 私有方法 ==========
    /**
     * 更新错误统计
     */
    updateStats(error) {
        this.stats.totalErrors++;
        this.stats.errorsByCode[error.code]++;
        this.stats.errorsBySeverity[error.severity]++;
        if (error.retryable) {
            this.stats.retryableErrors++;
        }
        this.stats.lastError = error;
        this.stats.lastErrorTime = new Date();
    }
    /**
     * 记录错误日志
     */
    logError(error) {
        const logLevel = this.config.logLevel || 'info';
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] [${error.name}] [${error.code}] [${error.severity}] ${error.message}`;
        switch (error.severity) {
            case OpenClawError_1.ErrorSeverity.CRITICAL:
                console.error(logMessage, error.context);
                break;
            case OpenClawError_1.ErrorSeverity.HIGH:
                if (logLevel !== 'debug') {
                    console.error(logMessage, error.context);
                }
                else {
                    console.warn(logMessage, error.context);
                }
                break;
            case OpenClawError_1.ErrorSeverity.MEDIUM:
                if (logLevel === 'debug' || logLevel === 'info') {
                    console.warn(logMessage, error.context);
                }
                break;
            case OpenClawError_1.ErrorSeverity.LOW:
                if (logLevel === 'debug') {
                    console.log(logMessage, error.context);
                }
                break;
        }
    }
    /**
     * 判断是否应该发送告警
     */
    shouldAlert(error) {
        // 只对高严重级别的错误发送告警
        return error.severity === OpenClawError_1.ErrorSeverity.CRITICAL || error.severity === OpenClawError_1.ErrorSeverity.HIGH;
    }
    /**
     * 设置告警服务
     */
    setAlertService(alertService) {
        this.alertService = alertService;
        console.log('[ErrorHandler] Security alert service configured');
    }
    /**
     * 发送告警
     */
    sendAlert(error) {
        if (!this.alertService) {
            // 降级处理：仅记录日志
            console.warn(`[ALERT] 严重错误：${error.message}`, {
                code: error.code,
                severity: error.severity,
                context: error.context
            });
            return;
        }
        // 使用安全告警服务发送通知
        const alert = {
            level: this.mapSeverityToAlertLevel(error.severity),
            type: 'system_error',
            title: `OpenClaw ${error.severity} Error`,
            message: error.message,
            timestamp: new Date(),
            metadata: {
                code: error.code,
                context: error.context,
                stack: error.stack
            }
        };
        this.alertService.sendAlert(alert).catch(err => {
            console.error('[ErrorHandler] Failed to send security alert:', err);
        });
    }
    /**
     * 映射错误严重级别到告警级别
     */
    mapSeverityToAlertLevel(severity) {
        switch (severity) {
            case OpenClawError_1.ErrorSeverity.CRITICAL:
                return SecurityAlertService_1.AlertLevel.CRITICAL;
            case OpenClawError_1.ErrorSeverity.HIGH:
                return SecurityAlertService_1.AlertLevel.HIGH;
            case OpenClawError_1.ErrorSeverity.MEDIUM:
                return SecurityAlertService_1.AlertLevel.MEDIUM;
            case OpenClawError_1.ErrorSeverity.LOW:
                return SecurityAlertService_1.AlertLevel.LOW;
            default:
                return SecurityAlertService_1.AlertLevel.MEDIUM;
        }
    }
}
exports.ErrorHandler = ErrorHandler;
/**
 * 全局错误处理器实例
 */
exports.globalErrorHandler = new ErrorHandler({
    enableLogging: true,
    enableMetrics: true,
    enableAlerts: true,
    logLevel: 'info'
});
/**
 * 便捷函数：处理错误
 */
function handleError(error, context) {
    return exports.globalErrorHandler.handle(error, context);
}
/**
 * 便捷函数：处理异步错误
 */
async function handleAsyncError(fn, context) {
    return exports.globalErrorHandler.handleAsync(fn, context);
}
/**
 * 便捷函数：处理同步错误
 */
function handleSyncError(fn, context) {
    return exports.globalErrorHandler.handleSync(fn, context);
}
/**
 * 便捷函数：获取错误恢复建议
 */
function getErrorRecoveryAdvice(error) {
    return exports.globalErrorHandler.getRecoveryAdvice(error);
}
//# sourceMappingURL=ErrorHandler.js.map