"use strict";
/**
 * OpenClaw 自定义错误类型
 *
 * 提供统一的错误处理和分类机制
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = exports.ConfigurationError = exports.NetworkError = exports.PairingError = exports.PermissionError = exports.DatabaseError = exports.OpenClawError = exports.ErrorSeverity = exports.ErrorCode = void 0;
exports.isRetryableError = isRetryableError;
exports.getHttpStatusCode = getHttpStatusCode;
/**
 * 错误代码枚举
 */
var ErrorCode;
(function (ErrorCode) {
    // 数据库错误
    ErrorCode["DB_CONNECTION_FAILED"] = "DB_CONNECTION_FAILED";
    ErrorCode["DB_QUERY_FAILED"] = "DB_QUERY_FAILED";
    ErrorCode["DB_TRANSACTION_FAILED"] = "DB_TRANSACTION_FAILED";
    ErrorCode["DB_MIGRATION_FAILED"] = "DB_MIGRATION_FAILED";
    // 权限错误
    ErrorCode["PERMISSION_DENIED"] = "PERMISSION_DENIED";
    ErrorCode["INSUFFICIENT_PRIVILEGES"] = "INSUFFICIENT_PRIVILEGES";
    ErrorCode["ROLE_NOT_FOUND"] = "ROLE_NOT_FOUND";
    // 配对错误
    ErrorCode["PAIRING_FAILED"] = "PAIRING_FAILED";
    ErrorCode["INVALID_TOKEN"] = "INVALID_TOKEN";
    ErrorCode["DEVICE_NOT_FOUND"] = "DEVICE_NOT_FOUND";
    ErrorCode["DEVICE_LIMIT_EXCEEDED"] = "DEVICE_LIMIT_EXCEEDED";
    // 网络错误
    ErrorCode["NETWORK_ERROR"] = "NETWORK_ERROR";
    ErrorCode["CONNECTION_TIMEOUT"] = "CONNECTION_TIMEOUT";
    ErrorCode["REQUEST_FAILED"] = "REQUEST_FAILED";
    // 配置错误
    ErrorCode["CONFIG_INVALID"] = "CONFIG_INVALID";
    ErrorCode["CONFIG_MISSING"] = "CONFIG_MISSING";
    ErrorCode["CONFIGURATION_ERROR"] = "CONFIGURATION_ERROR";
    // 验证错误
    ErrorCode["VALIDATION_FAILED"] = "VALIDATION_FAILED";
    ErrorCode["INVALID_INPUT"] = "INVALID_INPUT";
    // 通用错误
    ErrorCode["INTERNAL_ERROR"] = "INTERNAL_ERROR";
    ErrorCode["NOT_IMPLEMENTED"] = "NOT_IMPLEMENTED";
})(ErrorCode || (exports.ErrorCode = ErrorCode = {}));
/**
 * 错误严重级别
 */
var ErrorSeverity;
(function (ErrorSeverity) {
    ErrorSeverity["LOW"] = "LOW";
    ErrorSeverity["MEDIUM"] = "MEDIUM";
    ErrorSeverity["HIGH"] = "HIGH";
    ErrorSeverity["CRITICAL"] = "CRITICAL";
})(ErrorSeverity || (exports.ErrorSeverity = ErrorSeverity = {}));
/**
 * 基础 OpenClaw 错误类
 */
class OpenClawError extends Error {
    constructor(message, code = ErrorCode.INTERNAL_ERROR, severity = ErrorSeverity.MEDIUM, context = {}, retryable = false) {
        super(message);
        this.name = 'OpenClawError';
        this.code = code;
        this.severity = severity;
        this.context = context;
        this.timestamp = new Date();
        this.retryable = retryable;
        // 保持原型链
        Object.setPrototypeOf(this, OpenClawError.prototype);
    }
    /**
     * 序列化错误为 JSON
     */
    toJSON() {
        return {
            name: this.name,
            message: this.message,
            code: this.code,
            severity: this.severity,
            context: this.context,
            timestamp: this.timestamp.toISOString(),
            retryable: this.retryable,
            stack: this.stack
        };
    }
    /**
     * 获取用户友好的错误消息
     */
    getUserMessage() {
        const messages = {
            [ErrorCode.DB_CONNECTION_FAILED]: '数据库连接失败，请稍后重试',
            [ErrorCode.DB_QUERY_FAILED]: '数据库查询失败，请稍后重试',
            [ErrorCode.DB_TRANSACTION_FAILED]: '数据库事务失败，请稍后重试',
            [ErrorCode.DB_MIGRATION_FAILED]: '数据库迁移失败，请检查配置',
            [ErrorCode.PERMISSION_DENIED]: '权限不足，无法执行此操作',
            [ErrorCode.INSUFFICIENT_PRIVILEGES]: '权限等级不足',
            [ErrorCode.ROLE_NOT_FOUND]: '角色不存在',
            [ErrorCode.PAIRING_FAILED]: '设备配对失败',
            [ErrorCode.INVALID_TOKEN]: '无效的令牌',
            [ErrorCode.DEVICE_NOT_FOUND]: '设备不存在',
            [ErrorCode.DEVICE_LIMIT_EXCEEDED]: '已达到最大设备数量限制',
            [ErrorCode.NETWORK_ERROR]: '网络错误，请检查连接',
            [ErrorCode.CONNECTION_TIMEOUT]: '连接超时，请稍后重试',
            [ErrorCode.REQUEST_FAILED]: '请求失败，请稍后重试',
            [ErrorCode.CONFIG_INVALID]: '配置无效，请检查配置文件',
            [ErrorCode.CONFIG_MISSING]: '缺少必需的配置项',
            [ErrorCode.CONFIGURATION_ERROR]: '配置验证失败，请检查配置项',
            [ErrorCode.VALIDATION_FAILED]: '输入验证失败',
            [ErrorCode.INVALID_INPUT]: '输入无效',
            [ErrorCode.INTERNAL_ERROR]: '内部错误，请稍后重试',
            [ErrorCode.NOT_IMPLEMENTED]: '功能未实现'
        };
        return messages[this.code] || this.message;
    }
}
exports.OpenClawError = OpenClawError;
/**
 * 数据库错误
 */
class DatabaseError extends OpenClawError {
    constructor(message, code = ErrorCode.DB_QUERY_FAILED, context = {}, retryable = true) {
        super(message, code, ErrorSeverity.HIGH, context, retryable);
        this.name = 'DatabaseError';
        Object.setPrototypeOf(this, DatabaseError.prototype);
    }
}
exports.DatabaseError = DatabaseError;
/**
 * 权限错误
 */
class PermissionError extends OpenClawError {
    constructor(message, code = ErrorCode.PERMISSION_DENIED, context = {}) {
        super(message, code, ErrorSeverity.MEDIUM, context, false);
        this.name = 'PermissionError';
        Object.setPrototypeOf(this, PermissionError.prototype);
    }
}
exports.PermissionError = PermissionError;
/**
 * 配对错误
 */
class PairingError extends OpenClawError {
    constructor(message, code = ErrorCode.PAIRING_FAILED, context = {}, retryable = false) {
        super(message, code, ErrorSeverity.MEDIUM, context, retryable);
        this.name = 'PairingError';
        Object.setPrototypeOf(this, PairingError.prototype);
    }
}
exports.PairingError = PairingError;
/**
 * 网络错误
 */
class NetworkError extends OpenClawError {
    constructor(message, code = ErrorCode.NETWORK_ERROR, context = {}, retryable = true) {
        super(message, code, ErrorSeverity.HIGH, context, retryable);
        this.name = 'NetworkError';
        Object.setPrototypeOf(this, NetworkError.prototype);
    }
}
exports.NetworkError = NetworkError;
/**
 * 配置错误
 */
class ConfigurationError extends OpenClawError {
    constructor(message, code = ErrorCode.CONFIG_INVALID, context = {}) {
        super(message, code, ErrorSeverity.CRITICAL, context, false);
        this.name = 'ConfigurationError';
        Object.setPrototypeOf(this, ConfigurationError.prototype);
    }
}
exports.ConfigurationError = ConfigurationError;
/**
 * 验证错误
 */
class ValidationError extends OpenClawError {
    constructor(message, code = ErrorCode.VALIDATION_FAILED, context = {}) {
        super(message, code, ErrorSeverity.LOW, context, false);
        this.name = 'ValidationError';
        Object.setPrototypeOf(this, ValidationError.prototype);
    }
}
exports.ValidationError = ValidationError;
/**
 * 检查错误是否可重试
 */
function isRetryableError(error) {
    if (error instanceof OpenClawError) {
        return error.retryable;
    }
    return false;
}
/**
 * 获取错误的 HTTP 状态码
 */
function getHttpStatusCode(error) {
    if (!(error instanceof OpenClawError)) {
        return 500;
    }
    const statusMap = {
        [ErrorCode.DB_CONNECTION_FAILED]: 503,
        [ErrorCode.DB_QUERY_FAILED]: 500,
        [ErrorCode.DB_TRANSACTION_FAILED]: 500,
        [ErrorCode.DB_MIGRATION_FAILED]: 500,
        [ErrorCode.PERMISSION_DENIED]: 403,
        [ErrorCode.INSUFFICIENT_PRIVILEGES]: 403,
        [ErrorCode.ROLE_NOT_FOUND]: 404,
        [ErrorCode.PAIRING_FAILED]: 400,
        [ErrorCode.INVALID_TOKEN]: 401,
        [ErrorCode.DEVICE_NOT_FOUND]: 404,
        [ErrorCode.DEVICE_LIMIT_EXCEEDED]: 429,
        [ErrorCode.NETWORK_ERROR]: 503,
        [ErrorCode.CONNECTION_TIMEOUT]: 504,
        [ErrorCode.REQUEST_FAILED]: 500,
        [ErrorCode.CONFIG_INVALID]: 500,
        [ErrorCode.CONFIG_MISSING]: 500,
        [ErrorCode.CONFIGURATION_ERROR]: 500,
        [ErrorCode.VALIDATION_FAILED]: 400,
        [ErrorCode.INVALID_INPUT]: 400,
        [ErrorCode.INTERNAL_ERROR]: 500,
        [ErrorCode.NOT_IMPLEMENTED]: 501
    };
    return statusMap[error.code] || 500;
}
//# sourceMappingURL=OpenClawError.js.map