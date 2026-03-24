/**
 * 配置验证器
 *
 * 职责：
 * - 验证配置文件格式
 * - 检查必需配置项
 * - 验证配置值类型和范围
 * - 提供详细的错误信息
 */
/**
 * 配置验证结果
 */
export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
    warnings: ValidationWarning[];
}
/**
 * 验证错误
 */
export interface ValidationError {
    path: string;
    message: string;
    value?: any;
}
/**
 * 验证警告
 */
export interface ValidationWarning {
    path: string;
    message: string;
    suggestion?: string;
}
/**
 * 配置验证规则
 * 注意：path 属性在 addRule 方法中自动设置，此处不需要重复定义
 */
export interface ValidationRule {
    type?: 'string' | 'number' | 'boolean' | 'object' | 'array';
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: RegExp;
    enum?: any[];
    items?: ValidationRule;
    properties?: Record<string, ValidationRule>;
}
/**
 * 配置验证器
 */
export declare class ConfigValidator {
    private rules;
    private requiredPaths;
    constructor();
    /**
     * 初始化验证规则
     */
    private initializeRules;
    /**
     * 添加验证规则
     */
    addRule(path: string, rule: ValidationRule): void;
    /**
     * 验证配置
     */
    validate(config: any): ValidationResult;
    /**
     * 验证单个规则
     */
    private validateRule;
    /**
     * 根据路径获取配置值
     */
    private getValueByPath;
    /**
     * 验证并返回结果，如果无效则抛出错误
     */
    validateOrThrow(config: any): void;
}
export declare const configValidator: ConfigValidator;
//# sourceMappingURL=ConfigValidator.d.ts.map