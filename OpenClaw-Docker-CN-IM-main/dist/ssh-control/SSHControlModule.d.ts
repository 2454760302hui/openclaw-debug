/**
 * SSH 控制模块 (SSH Control Module)
 * MVP 简化实现
 */
import { EventEmitter } from 'events';
import { SSHControlConfig, SSHConnection, SSHLogEntry, SSHControlStatus } from '../types/ssh-control';
export declare class SSHControlModule extends EventEmitter {
    private config;
    private isRunning;
    private connections;
    private bannedIPs;
    private authAttempts;
    private connectionLog;
    private totalConnections;
    constructor(config: SSHControlConfig);
    start(): Promise<void>;
    stop(): Promise<void>;
    addAuthorizedKey(publicKey: string, user: string): Promise<void>;
    removeAuthorizedKey(keyId: string): Promise<void>;
    getActiveConnections(): SSHConnection[];
    disconnectSession(sessionId: string): Promise<void>;
    getConnectionLog(limit?: number): Promise<SSHLogEntry[]>;
    getStatus(): SSHControlStatus;
    private startSessionTimeoutCheck;
    private startBanCleanup;
    private logEvent;
}
export declare const sshControlModule: SSHControlModule;
//# sourceMappingURL=SSHControlModule.d.ts.map