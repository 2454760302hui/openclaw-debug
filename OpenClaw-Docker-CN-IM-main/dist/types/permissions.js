"use strict";
/**
 * 权限管理数据模型
 * Permission Management Data Models
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PREDEFINED_ROLES = void 0;
// ============================================================================
// 预设角色
// ============================================================================
exports.PREDEFINED_ROLES = {
    admin: {
        id: 'admin',
        name: '管理员',
        description: '拥有所有权限的管理员角色',
        permissions: ['*'], // 通配符表示所有权限
    },
    developer: {
        id: 'developer',
        name: '开发者',
        description: '开发者角色，拥有大部分高级功能权限',
        permissions: [
            'ssh.access',
            'device.pair',
            'agent.communicate',
            'clawhub.install',
            'clawhub.uninstall',
            'screen.record',
            'camera.access',
            'config.read',
            'config.write',
        ],
    },
    user: {
        id: 'user',
        name: '普通用户',
        description: '普通用户角色，拥有基本功能权限',
        permissions: [
            'voice.wake',
            'agent.communicate',
            'clawhub.browse',
            'config.read',
        ],
    },
    guest: {
        id: 'guest',
        name: '访客',
        description: '访客角色，只有最基本的只读权限',
        permissions: [
            'config.read',
        ],
    },
};
//# sourceMappingURL=permissions.js.map