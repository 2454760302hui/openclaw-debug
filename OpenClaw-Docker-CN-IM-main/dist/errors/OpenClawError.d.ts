/**
 * OpenClaw 自定义错误类型
 *
 * 提供统一的错误处理和分类机制
 */
/**
 * 错误代码枚举
 */
export declare enum ErrorCode {
    DB_CONNECTION_FAILED = "DB_CONNECTION_FAILED",
    DB_QUERY_FAILED = "DB_QUERY_FAILED",
    DB_TRANSACTION_FAILED = "DB_TRANSACTION_FAILED",
    DB_MIGRATION_FAILED = "DB_MIGRATION_FAILED",
    PERMISSION_DENIED = "PERMISSION_DENIED",
    INSUFFICIENT_PRIVILEGES = "INSUFFICIENT_PRIVILEGES",
    ROLE_NOT_FOUND = "ROLE_NOT_FOUND",
    PAIRING_FAILED = "PAIRING_FAILED",
    INVALID_TOKEN = "INVALID_TOKEN",
    DEVICE_NOT_FOUND = "DEVICE_NOT_FOUND",
    DEVICE_LIMIT_EXCEEDED = "DEVICE_LIMIT_EXCEEDED",
    NETWORK_ERROR = "NETWORK_ERROR",
    CONNECTION_TIMEOUT = "CONNECTION_TIMEOUT",
    REQUEST_FAILED = "REQUEST_FAILED",
    CONFIG_INVALID = "CONFIG_INVALID",
    CONFIG_MISSING = "CONFIG_MISSING",
    CONFIGURATION_ERROR = "CONFIGURATION_ERROR",
    VALIDATION_FAILED = "VALIDATION_FAILED",
    INVALID_INPUT = "INVALID_INPUT",
    INTERNAL_ERROR = "INTERNAL_ERROR",
    NOT_IMPLEMENTED = "NOT_IMPLEMENTED"
}
/**
 * 错误严重级别
 */
export declare enum ErrorSeverity {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    CRITICAL = "CRITICAL"
}
/**
 * 基础 OpenClaw 错误类
 */
export declare class OpenClawError extends Error {
    readonly code: ErrorCode;
    readonly severity: ErrorSeverity;
    readonly context: Record<string, any>;
    readonly timestamp: Date;
    readonly retryable: boolean;
    constructor(message: string, code?: ErrorCode, severity?: ErrorSeverity, context?: Record<string, any>, retryable?: boolean);
    /**
     * 序列化错误为 JSON
     */
    toJSON(): Record<string, any>;
    /**
     * 获取用户友好的错误消息
     */
    getUserMessage(): string;
}
/**
 * 数据库错误
 */
export declare class DatabaseError extends OpenClawError {
    constructor(message: string, code?: ErrorCode, context?: Record<string, any>, retryable?: boolean);
}
/**
 * 权限错误
 */
export declare class PermissionError extends OpenClawError {
    constructor(message: string, code?: ErrorCode, context?: Record<string, any>);
}
/**
 * 配对错误
 */
export declare class PairingError extends OpenClawError {
    constructor(message: string, code?: ErrorCode, context?: Record<string, any>, retryable?: boolean);
}
/**
 * 网络错误
 */
export declare class NetworkError extends OpenClawError {
    constructor(message: string, code?: ErrorCode, context?: Record<string, any>, retryable?: boolean);
}
/**
 * 配置错误
 */
export declare class ConfigurationError extends OpenClawError {
    constructor(message: string, code?: ErrorCode, context?: Record<string, any>);
}
/**
 * 验证错误
 */
export declare class ValidationError extends OpenClawError {
    constructor(message: string, code?: ErrorCode, context?: Record<string, any>);
}
/**
 * 检查错误是否可重试
 */
export declare function isRetryableError(error: any): boolean;
/**
 * 获取错误的 HTTP 状态码
 */
export declare function getHttpStatusCode(error: any): number;
//# sourceMappingURL=OpenClawError.d.ts.map