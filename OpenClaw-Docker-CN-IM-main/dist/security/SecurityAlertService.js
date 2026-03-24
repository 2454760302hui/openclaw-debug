"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.securityAlertService = exports.SecurityAlertService = exports.AlertLevel = void 0;
const events_1 = require("events");
const axios_1 = __importDefault(require("axios"));
var AlertLevel;
(function (AlertLevel) {
    AlertLevel["LOW"] = "low";
    AlertLevel["MEDIUM"] = "medium";
    AlertLevel["HIGH"] = "high";
    AlertLevel["CRITICAL"] = "critical";
})(AlertLevel || (exports.AlertLevel = AlertLevel = {}));
class SecurityAlertService extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.config = config;
    }
    /**
     * 发送安全告警
     */
    async sendAlert(alert) {
        if (!this.config.enabled) {
            console.log('[SecurityAlert] Service is disabled, skipping alert');
            return;
        }
        console.log(`[SecurityAlert] Sending ${alert.level} alert: ${alert.title}`);
        const promises = [];
        // 发送邮件通知
        if (this.config.email) {
            promises.push(this.sendEmailAlert(alert));
        }
        // 发送 Slack 通知
        if (this.config.slack) {
            promises.push(this.sendSlackAlert(alert));
        }
        // 发送钉钉通知
        if (this.config.dingtalk) {
            promises.push(this.sendDingTalkAlert(alert));
        }
        try {
            await Promise.allSettled(promises);
            this.emit('alert-sent', alert);
        }
        catch (error) {
            console.error('[SecurityAlert] Failed to send alerts:', error);
            this.emit('alert-failed', { alert, error });
        }
    }
    /**
     * 发送邮件告警
     */
    async sendEmailAlert(alert) {
        if (!this.config.email)
            return;
        const config = this.config.email;
        try {
            const nodemailer = require('nodemailer');
            // 创建邮件传输器
            const transporter = nodemailer.createTransport({
                host: config.smtpHost,
                port: config.smtpPort,
                secure: config.smtpPort === 465,
                auth: {
                    user: config.username,
                    pass: config.password
                }
            });
            // 构建邮件选项
            const mailOptions = {
                from: config.from,
                to: config.to.join(','),
                subject: `[${alert.level.toUpperCase()}] ${alert.title}`,
                text: this.formatAlertAsText(alert),
                html: this.formatAlertAsHtml(alert)
            };
            // 发送邮件
            await transporter.sendMail(mailOptions);
            console.log('[SecurityAlert] Email alert sent successfully');
        }
        catch (error) {
            console.error('[SecurityAlert] Failed to send email alert:', error.message);
            throw error;
        }
    }
    /**
     * 发送 Slack 告警
     */
    async sendSlackAlert(alert) {
        if (!this.config.slack)
            return;
        const webhookUrl = this.config.slack.webhookUrl;
        const color = this.getAlertColor(alert.level);
        const payload = {
            channel: this.config.slack.channel || '#security-alerts',
            username: this.config.slack.username || 'Security Bot',
            attachments: [{
                    color,
                    title: alert.title,
                    text: alert.message,
                    fields: [
                        {
                            title: 'Level',
                            value: alert.level.toUpperCase(),
                            short: true
                        },
                        {
                            title: 'Type',
                            value: alert.type,
                            short: true
                        },
                        {
                            title: 'Timestamp',
                            value: alert.timestamp.toISOString(),
                            short: false
                        }
                    ],
                    footer: 'OpenClaw Security Alert System',
                    ts: Math.floor(alert.timestamp.getTime() / 1000)
                }]
        };
        try {
            await axios_1.default.post(webhookUrl, payload, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 5000
            });
            console.log('[SecurityAlert] Slack alert sent successfully');
        }
        catch (error) {
            console.error('[SecurityAlert] Failed to send Slack alert:', error.message);
            throw error;
        }
    }
    /**
     * 发送钉钉告警
     */
    async sendDingTalkAlert(alert) {
        if (!this.config.dingtalk)
            return;
        const webhookUrl = this.config.dingtalk.webhookUrl;
        const color = this.getAlertColor(alert.level);
        const markdown = this.formatAlertAsMarkdown(alert);
        const payload = {
            msgtype: 'markdown',
            markdown: {
                title: alert.title,
                text: markdown
            }
        };
        // 如果有签名密钥，添加签名
        if (this.config.dingtalk.secret) {
            const timestamp = Date.now();
            const sign = this.generateDingTalkSignature(timestamp, this.config.dingtalk.secret);
            payload.markdown.text += `\n\n---\n🔐 签名验证：${sign}`;
        }
        try {
            await axios_1.default.post(webhookUrl, payload, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 5000
            });
            console.log('[SecurityAlert] DingTalk alert sent successfully');
        }
        catch (error) {
            console.error('[SecurityAlert] Failed to send DingTalk alert:', error.message);
            throw error;
        }
    }
    /**
     * 生成钉钉签名
     */
    generateDingTalkSignature(timestamp, secret) {
        const crypto = require('crypto');
        const stringToSign = `${timestamp}\n${secret}`;
        const hmac = crypto.createHmac('sha256', secret);
        hmac.update(stringToSign, 'utf8');
        const digest = hmac.digest('base64');
        return encodeURIComponent(digest);
    }
    /**
     * 获取告警颜色
     */
    getAlertColor(level) {
        switch (level) {
            case AlertLevel.LOW:
                return '#36a64f'; // green
            case AlertLevel.MEDIUM:
                return '#ff9800'; // orange
            case AlertLevel.HIGH:
                return '#ff5722'; // deep orange
            case AlertLevel.CRITICAL:
                return '#f44336'; // red
            default:
                return '#808080'; // gray
        }
    }
    /**
     * 格式化为 Markdown（钉钉）
     */
    formatAlertAsMarkdown(alert) {
        const emoji = {
            [AlertLevel.LOW]: 'ℹ️',
            [AlertLevel.MEDIUM]: '⚠️',
            [AlertLevel.HIGH]: '🔴',
            [AlertLevel.CRITICAL]: '🚨'
        };
        return `## ${emoji[alert.level]} ${alert.title}

**级别**: ${alert.level.toUpperCase()}  
**类型**: ${alert.type}  
**时间**: ${alert.timestamp.toISOString()}

### 详情
${alert.message}

${alert.metadata ? '\n### 元数据\n```json\n' + JSON.stringify(alert.metadata, null, 2) + '\n```' : ''}
`;
    }
    /**
     * 格式化为文本
     */
    formatAlertAsText(alert) {
        let text = `SECURITY ALERT - ${alert.level.toUpperCase()}\n\n`;
        text += `Title: ${alert.title}\n`;
        text += `Type: ${alert.type}\n`;
        text += `Time: ${alert.timestamp.toISOString()}\n\n`;
        text += `Details:\n${alert.message}\n`;
        if (alert.metadata) {
            text += `\nMetadata:\n${JSON.stringify(alert.metadata, null, 2)}\n`;
        }
        return text;
    }
    /**
     * 格式化为 HTML
     */
    formatAlertAsHtml(alert) {
        const color = this.getAlertColor(alert.level);
        let html = `
<div style="font-family: Arial, sans-serif; border-left: 4px solid ${color}; padding: 10px; margin: 10px 0;">
  <h3 style="color: ${color}; margin-top: 0;">${alert.title}</h3>
  <table style="border-collapse: collapse;">
    <tr>
      <td style="padding: 5px; font-weight: bold;">Level:</td>
      <td style="padding: 5px;">${alert.level.toUpperCase()}</td>
    </tr>
    <tr>
      <td style="padding: 5px; font-weight: bold;">Type:</td>
      <td style="padding: 5px;">${alert.type}</td>
    </tr>
    <tr>
      <td style="padding: 5px; font-weight: bold;">Time:</td>
      <td style="padding: 5px;">${alert.timestamp.toISOString()}</td>
    </tr>
  </table>
  <h4>Details</h4>
  <p>${alert.message.replace(/\n/g, '<br>')}</p>
`;
        if (alert.metadata) {
            html += `
  <h4>Metadata</h4>
  <pre style="background: #f5f5f5; padding: 10px; overflow: auto;">${JSON.stringify(alert.metadata, null, 2)}</pre>
`;
        }
        html += `</div>`;
        return html;
    }
}
exports.SecurityAlertService = SecurityAlertService;
// 导出单例实例（便于直接使用）
exports.securityAlertService = new SecurityAlertService({
    enabled: false,
    email: undefined,
    slack: undefined,
    dingtalk: undefined
});
//# sourceMappingURL=SecurityAlertService.js.map