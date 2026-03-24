/**
 * SSH 控制模块类型定义
 */
export interface SSHControlConfig {
    enabled: boolean;
    port: number;
    authMethods: ('publickey' | 'password')[];
    allowedIPs: string[];
    sessionTimeout: number;
    maxAuthAttempts: number;
    banDuration: number;
}
export interface SSHConnection {
    sessionId: string;
    user: string;
    remoteIP: string;
    connectedAt: Date;
    lastActivity: Date;
}
export interface SSHLogEntry {
    timestamp: Date;
    event: 'connect' | 'disconnect' | 'auth_success' | 'auth_failure';
    user: string;
    remoteIP: string;
    details?: string;
}
export interface SSHControlStatus {
    isRunning: boolean;
    port: number;
    activeConnections: number;
    totalConnections: number;
    bannedIPs: number;
}
//# sourceMappingURL=ssh-control.d.ts.map