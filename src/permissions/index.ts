// ============================================
// 权限系统模块 - 主入口
// ============================================

// ========== 核心类型 ==========
export type {
  User,
  Role,
  CustomRole,
  Action,
  CustomAction,
  Resource,
  CustomResource,
  ResourceEntity,
  PermissionContext,
  PermissionResult,
  RoleLevelConfig,
  RolePermissions,
  AttributeChecker,
  AttributePermissions,
  CustomRule,
  ResourcePermissions,
  PermissionConfig,
  IPermissionEngine,
} from './core/types'

// ========== 核心引擎 ==========
export {
  PermissionEngine,
  createPermissionEngine,
  getPermissionEngine,
  resetPermissionEngine,
  type CheckMode,
} from './core/engine'

// ========== 配置 ==========
export {
  defaultRoles,
  defaultPermissionConfig,
  definePermissionConfig,
  mergePermissionConfig,
  defineRolePermissions,
  defineAttributePermissions,
  defineCustomRules,
  defineResourcePermissions,
  getActionsForRole,
  roleHasAction,
} from './core/config'

// ========== 项目配置 ==========
export { permissionConfig } from './config'

// ========== RBAC ==========
export { RBACChecker } from './rbac/role-checker'

// ========== ABAC ==========
export { ABACChecker } from './abac/attribute-checker'

// ========== ReBAC ==========
export {
  ReBACChecker,
  type RelationType,
  type RelationTuple,
} from './rebac/relation-checker'

// ========== Next.js 集成 ==========
export {
  requirePermission,
  withPermission,
  createSecureAction,
  createPermissionMiddleware,
  useServerPermission,
  can,
  cannot,
  type MiddlewarePermissionConfig,
  PermissionDeniedError,
} from './integrations/nextjs'

// ========== React 集成 ==========
export {
  usePermission,
  Permission,
  MatchPermissions,
  PermissionButton,
  type PermissionCheckResult,
  type PermissionProps,
  type MatchPermissionsItem,
  type MatchPermissionsProps,
  type PermissionButtonProps,
} from './integrations/react'

// ========== Drizzle 集成 ==========
export {
  DrizzlePermissionBuilder,
  createPermissionBuilder,
  getAccessibleProjectCondition,
  getAccessibleDocumentCondition,
  PermissionQuery,
  createPermissionQuery,
} from './integrations/drizzle'
