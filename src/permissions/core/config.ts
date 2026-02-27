// ============================================
// 配置 Schema 定义
// ============================================

import type {
  PermissionConfig,
  RolePermissions,
  AttributePermissions,
  CustomRule,
  ResourcePermissions,
  Action,
  Role,
} from './types'

/**
 * 默认角色层次配置
 */
export const defaultRoles: PermissionConfig['roles'] = {
  admin: { level: 100 },
  author: { level: 50 },
  editor: { level: 25 },
  viewer: { level: 10 },
}

/**
 * 默认项目权限配置
 */
const defaultProjectPermissions: ResourcePermissions = {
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
}

/**
 * 默认文档权限配置
 */
const defaultDocumentPermissions: ResourcePermissions = {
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
  },
}

/**
 * 默认用户权限配置
 */
const defaultUserPermissions: ResourcePermissions = {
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
}

/**
 * 默认权限配置
 */
export const defaultPermissionConfig: PermissionConfig = {
  roles: defaultRoles,
  resources: {
    project: defaultProjectPermissions,
    document: defaultDocumentPermissions,
    user: defaultUserPermissions,
  },
}

/**
 * 定义权限配置的辅助函数
 */
export function definePermissionConfig(
  config: PermissionConfig
): PermissionConfig {
  return config
}

/**
 * 合并权限配置
 */
export function mergePermissionConfig(
  base: PermissionConfig,
  partial: Partial<PermissionConfig>
): PermissionConfig {
  return {
    roles: {
      ...base.roles,
      ...partial.roles,
    },
    resources: {
      ...base.resources,
      ...partial.resources,
    },
  }
}

/**
 * 创建角色权限配置的辅助函数
 */
export function defineRolePermissions(
  permissions: RolePermissions
): RolePermissions {
  return permissions
}

/**
 * 创建属性权限配置的辅助函数
 */
export function defineAttributePermissions(
  permissions: AttributePermissions
): AttributePermissions {
  return permissions
}

/**
 * 创建自定义规则的辅助函数
 */
export function defineCustomRules(
  rules: CustomRule
): CustomRule {
  return rules
}

/**
 * 创建资源权限配置的辅助函数
 */
export function defineResourcePermissions(
  permissions: ResourcePermissions
): ResourcePermissions {
  return permissions
}

/**
 * 获取角色的操作列表
 */
export function getActionsForRole(
  resourceConfig: ResourcePermissions,
  role: Role
): Action[] {
  if (!resourceConfig.roles) {
    return []
  }
  return (resourceConfig.roles[role] as Action[]) || []
}

/**
 * 检查角色是否有操作权限
 */
export function roleHasAction(
  resourceConfig: ResourcePermissions,
  role: Role,
  action: Action
): boolean {
  const actions = getActionsForRole(resourceConfig, role)
  return actions.includes(action)
}
