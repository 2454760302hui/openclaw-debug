/**
 * 安全告警服务 (Security Alert Service)
 *
 * 职责：发送安全相关的告警通知
 * - 邮件通知
 * - Slack 通知
 * - 钉钉机器人通知
 *
 * 使用场景：
 * - 登录失败超过阈值
 * - 权限变更
 * - 敏感操作审计
 * - 系统异常
 */
import { EventEmitter } from 'events';
export interface SecurityAlertConfig {
    enabled: boolean;
    email?: EmailConfig;
    slack?: SlackConfig;
    dingtalk?: DingTalkConfig;
}
export interface EmailConfig {
    smtpHost: string;
    smtpPort: number;
    username: string;
    password: string;
    from: string;
    to: string[];
}
export interface SlackConfig {
    webhookUrl: string;
    channel?: string;
    username?: string;
}
export interface DingTalkConfig {
    webhookUrl: string;
    secret?: string;
}
export declare enum AlertLevel {
    LOW = "low",
    MEDIUM = "medium",
    HIGH = "high",
    CRITICAL = "critical"
}
export interface SecurityAlert {
    level: AlertLevel;
    type: string;
    title: string;
    message: string;
    timestamp: Date;
    metadata?: Record<string, any>;
}
export declare class SecurityAlertService extends EventEmitter {
    private config;
    constructor(config: SecurityAlertConfig);
    /**
     * 发送安全告警
     */
    sendAlert(alert: SecurityAlert): Promise<void>;
    /**
     * 发送邮件告警
     */
    private sendEmailAlert;
    /**
     * 发送 Slack 告警
     */
    private sendSlackAlert;
    /**
     * 发送钉钉告警
     */
    private sendDingTalkAlert;
    /**
     * 生成钉钉签名
     */
    private generateDingTalkSignature;
    /**
     * 获取告警颜色
     */
    private getAlertColor;
    /**
     * 格式化为 Markdown（钉钉）
     */
    private formatAlertAsMarkdown;
    /**
     * 格式化为文本
     */
    private formatAlertAsText;
    /**
     * 格式化为 HTML
     */
    private formatAlertAsHtml;
}
export declare const securityAlertService: SecurityAlertService;
//# sourceMappingURL=SecurityAlertService.d.ts.map