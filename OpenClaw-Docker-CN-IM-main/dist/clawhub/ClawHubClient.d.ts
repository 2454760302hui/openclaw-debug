/**
 * ClawHub 技能市场客户端
 * MVP 简化实现
 */
import { EventEmitter } from 'events';
import { ClawHubConfig, SkillInfo, SkillDetails, InstallResult, InstalledSkill, SkillUpdate, ClawHubStatus } from '../types/clawhub';
export declare class ClawHubClient extends EventEmitter {
    private config;
    private installedSkills;
    constructor(config: ClawHubConfig);
    initialize(): Promise<void>;
    searchSkills(query: string, filters?: any): Promise<SkillInfo[]>;
    getSkillDetails(skillId: string): Promise<SkillDetails>;
    installSkill(skillId: string, version?: string): Promise<InstallResult>;
    updateSkill(skillId: string): Promise<InstallResult>;
    uninstallSkill(skillId: string): Promise<void>;
    listInstalledSkills(): Promise<InstalledSkill[]>;
    checkUpdates(): Promise<SkillUpdate[]>;
    verifySkillPackage(packagePath: string): Promise<boolean>;
    getStatus(): ClawHubStatus;
    shutdown(): Promise<void>;
    private loadInstalledSkills;
    private startAutoUpdateCheck;
}
export declare const clawHubClient: ClawHubClient;
//# sourceMappingURL=ClawHubClient.d.ts.map