// ============================================
// 默认权限配置
// ============================================

import { definePermissionConfig, type PermissionConfig } from './core/config'

/**
 * 默认权限配置导出
 * 可以被项目覆盖
 */
export const permissionConfig = definePermissionConfig({
  roles: {
    admin: { level: 100 },
    author: { level: 50 },
    editor: { level: 25 },
    viewer: { level: 10 },
  },
  resources: {
    project: {
      roles: {
        viewer: ['read', 'list'],
        editor: ['read', 'list'],
        author: ['read', 'list', 'create'],
        admin: ['read', 'list', 'create', 'update', 'delete'],
      },
      attributes: {
        // 部门匹配或全局项目
        department: (user, resource) => {
          return (
            user.department === resource.department ||
            resource.department === null ||
            resource.department === undefined
          )
        },
        // 所有者
        owner: (user, resource) => {
          return user.id === resource.ownerId
        },
      },
    },
    document: {
      roles: {
        viewer: ['read', 'list'],
        editor: ['read', 'list', 'update'],
        author: ['read', 'list', 'create', 'update'],
        admin: ['read', 'list', 'create', 'update', 'delete'],
      },
      attributes: {
        // 锁定的文档不可编辑
        locked: (user, resource) => {
          return !resource.isLocked
        },
      },
      custom: {
        // 自定义更新规则：需要同时满足角色和锁定检查
        update: async (user, resource) => {
          if (resource.isLocked) return false
          return true
        },
        // 自定义删除规则：只有 admin 可以删除
        delete: async (user, resource) => {
          return user.role === 'admin'
        },
      },
    },
    user: {
      roles: {
        viewer: ['read', 'list'],
        editor: ['read', 'list'],
        author: ['read', 'list'],
        admin: ['read', 'list', 'create', 'update', 'delete'],
      },
      attributes: {
        // 用户只能管理自己
        self: (user, resource) => {
          return user.id === resource.id
        },
      },
    },
  },
} satisfies PermissionConfig)
