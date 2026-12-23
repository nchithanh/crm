"use client";

import { create } from "zustand";
import {
  defaultAllRoleAccess,
  defaultRoleAccess,
  isBuiltinMatrixRole,
  mergeWithDefaults,
  type AccessNavKey,
  type MatrixRole,
  MATRIX_ROLES,
} from "@/lib/access-defaults";
import {
  createMaCustomRole,
  deleteMaCustomRole,
  fetchMaAccessMatrix,
  putMaAccessMatrix,
  renameMaCustomRole,
} from "@/lib/api/crm-access";
import { getStoredAuthMode } from "@/lib/auth-mode";
import type { TabKey } from "@/lib/tabs";
import { db } from "@/lib/db";
import type {
  CourseAccess,
  CourseAccessKey,
  CustomRoleMeta,
  Role,
  RoleAccess,
  TaskAccess,
  TaskAccessKey,
  TaskVisibility,
} from "@/types";

type AccessState = {
  byRole: Record<string, RoleAccess>;
  /** Role tùy chỉnh merchant (MA). Demo: []. */
  customRoles: CustomRoleMeta[];
  revision: number;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  refreshMa: () => Promise<void>;
  matrixRoleIds: () => string[];
  baseOf: (role: string) => MatrixRole | null;
  setNav: (role: string, key: AccessNavKey, on: boolean) => Promise<void>;
  setTab: (role: string, key: TabKey, on: boolean) => Promise<void>;
  setTaskVisibility: (role: string, visibility: TaskVisibility) => Promise<void>;
  setTaskAction: (role: string, key: TaskAccessKey, on: boolean) => Promise<void>;
  setCourseAction: (role: string, key: CourseAccessKey, on: boolean) => Promise<void>;
  setGiftEdit: (role: string, on: boolean) => Promise<void>;
  resetDefaults: () => Promise<void>;
  createCustomRole: (input: { name: string; base: MatrixRole; id?: string }) => Promise<void>;
  renameCustomRole: (id: string, name: string) => Promise<void>;
  deleteCustomRole: (id: string) => Promise<void>;
  hasNav: (role: Role | undefined, key: AccessNavKey) => boolean;
  hasTab: (role: Role | undefined, key: TabKey) => boolean;
  taskPack: (role: Role | undefined) => TaskAccess | null;
  hasTaskAction: (role: Role | undefined, key: TaskAccessKey) => boolean;
  hasCourseAction: (role: Role | undefined, key: CourseAccessKey) => boolean;
  taskVisibility: (role: Role | undefined) => TaskVisibility;
  canEditMatrix: (role: Role | undefined) => boolean;
};

function emptyMap(): Record<string, RoleAccess> {
  return Object.fromEntries(MATRIX_ROLES.map((r) => [r, defaultRoleAccess(r)]));
}

function isMaMode() {
  return getStoredAuthMode() === "ma";
}

function baseOfRole(role: string, custom: CustomRoleMeta[]): MatrixRole | null {
  if (isBuiltinMatrixRole(role)) return role;
  const hit = custom.find((c) => c.id === role);
  return hit ? hit.base : null;
}

function packFor(role: Role | undefined, get: () => AccessState): TaskAccess | null {
  if (!role) return null;
  if (role === "boss") {
    return {
      visibility: "all",
      actions: {
        create: true,
        delete: true,
        changeStatus: true,
        comment: true,
        markDone: true,
        manageParents: true,
        editFields: true,
      },
    };
  }
  const base = get().baseOf(role);
  if (!base) return null;
  const row = get().byRole[role] ?? defaultRoleAccess(base);
  return row.tasks ?? defaultRoleAccess(base).tasks!;
}

function coursePackFor(role: Role | undefined, get: () => AccessState): CourseAccess | null {
  if (!role) return null;
  if (role === "boss") {
    return {
      actions: {
        create: true,
        edit: true,
        generate: true,
        activate: true,
        delete: true,
      },
    };
  }
  const base = get().baseOf(role);
  if (!base) return null;
  const row = get().byRole[role] ?? defaultRoleAccess(base);
  return row.courses ?? defaultRoleAccess(base).courses!;
}

function mapFromPayload(data: RoleAccess[], custom: CustomRoleMeta[]): Record<string, RoleAccess> {
  const map = emptyMap();
  for (const role of MATRIX_ROLES) {
    const found = data.find((r) => r.id === role);
    map[role] = mergeWithDefaults(found, role);
  }
  for (const meta of custom) {
    const found = data.find((r) => r.id === meta.id);
    map[meta.id] = mergeWithDefaults(found, meta.base, meta.id);
  }
  return map;
}

async function persistMa(byRole: Record<string, RoleAccess>, custom: CustomRoleMeta[]) {
  const ids = [...MATRIX_ROLES, ...custom.map((c) => c.id)];
  const rows = ids.map((id) => byRole[id]).filter(Boolean);
  const saved = await putMaAccessMatrix(rows);
  return {
    map: mapFromPayload(saved.data, saved.custom_roles),
    custom: saved.custom_roles,
  };
}

export const useAccessStore = create<AccessState>((set, get) => ({
  byRole: emptyMap(),
  customRoles: [],
  revision: 0,
  hydrated: false,

  matrixRoleIds: () => [...MATRIX_ROLES, ...get().customRoles.map((c) => c.id)],

  baseOf: (role) => baseOfRole(role, get().customRoles),

  hydrate: async () => {
    if (isMaMode()) {
      try {
        const remote = await fetchMaAccessMatrix();
        const map = mapFromPayload(remote.data, remote.custom_roles);
        set({
          byRole: map,
          customRoles: remote.custom_roles,
          hydrated: true,
          revision: get().revision + 1,
        });
        return;
      } catch {
        set({ byRole: emptyMap(), customRoles: [], hydrated: true, revision: get().revision + 1 });
        return;
      }
    }

    const rows = await db.roleAccess.toArray();
    const map = emptyMap();
    for (const role of MATRIX_ROLES) {
      const found = rows.find((r) => r.id === role);
      map[role] = mergeWithDefaults(found, role);
      if (!found) await db.roleAccess.put(map[role]);
      else if (!found.tasks || !found.courses) await db.roleAccess.put(map[role]);
    }
    set({ byRole: map, customRoles: [], hydrated: true, revision: get().revision + 1 });
  },

  refreshMa: async () => {
    if (!isMaMode()) return;
    try {
      const remote = await fetchMaAccessMatrix({ silentError: true });
      const map = mapFromPayload(remote.data, remote.custom_roles);
      const prev = get().byRole;
      if (
        JSON.stringify(prev) === JSON.stringify(map) &&
        JSON.stringify(get().customRoles) === JSON.stringify(remote.custom_roles)
      ) {
        if (!get().hydrated) set({ hydrated: true });
        return;
      }
      set({
        byRole: map,
        customRoles: remote.custom_roles,
        hydrated: true,
        revision: get().revision + 1,
      });
    } catch {
      // giữ matrix cũ
    }
  },

  setNav: async (role, key, on) => {
    const base = get().baseOf(role);
    if (!base) return;
    const current = mergeWithDefaults(get().byRole[role], base, role);
    const next: RoleAccess = { ...current, items: { ...current.items, [key]: on } };
    const byRole = { ...get().byRole, [role]: next };
    if (isMaMode()) {
      const saved = await persistMa(byRole, get().customRoles);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.roleAccess.put(next);
    set({ byRole, revision: get().revision + 1 });
  },

  setTab: async (role, key, on) => {
    const base = get().baseOf(role);
    if (!base) return;
    const current = mergeWithDefaults(get().byRole[role], base, role);
    const next: RoleAccess = { ...current, tabs: { ...current.tabs, [key]: on } };
    const byRole = { ...get().byRole, [role]: next };
    if (isMaMode()) {
      const saved = await persistMa(byRole, get().customRoles);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.roleAccess.put(next);
    set({ byRole, revision: get().revision + 1 });
  },

  setTaskVisibility: async (role, visibility) => {
    const base = get().baseOf(role);
    if (!base) return;
    const current = mergeWithDefaults(get().byRole[role], base, role);
    const tasks = { ...(current.tasks as TaskAccess), visibility };
    const next: RoleAccess = { ...current, tasks };
    const byRole = { ...get().byRole, [role]: next };
    if (isMaMode()) {
      const saved = await persistMa(byRole, get().customRoles);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.roleAccess.put(next);
    set({ byRole, revision: get().revision + 1 });
  },

  setTaskAction: async (role, key, on) => {
    const base = get().baseOf(role);
    if (!base) return;
    const current = mergeWithDefaults(get().byRole[role], base, role);
    const tasks: TaskAccess = {
      ...(current.tasks as TaskAccess),
      actions: { ...(current.tasks as TaskAccess).actions, [key]: on },
    };
    const next: RoleAccess = { ...current, tasks };
    const byRole = { ...get().byRole, [role]: next };
    if (isMaMode()) {
      const saved = await persistMa(byRole, get().customRoles);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.roleAccess.put(next);
    set({ byRole, revision: get().revision + 1 });
  },

  setGiftEdit: async (role, on) => {
    const base = get().baseOf(role);
    if (!base) return;
    const current = mergeWithDefaults(get().byRole[role], base, role);
    const next: RoleAccess = { ...current, gifts: { edit: on } };
    const byRole = { ...get().byRole, [role]: next };
    if (isMaMode()) {
      const saved = await persistMa(byRole, get().customRoles);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.roleAccess.put(next);
    set({ byRole, revision: get().revision + 1 });
  },

  setCourseAction: async (role, key, on) => {
    const base = get().baseOf(role);
    if (!base) return;
    const current = mergeWithDefaults(get().byRole[role], base, role);
    const courses: CourseAccess = {
      ...(current.courses as CourseAccess),
      actions: { ...(current.courses as CourseAccess).actions, [key]: on },
    };
    const next: RoleAccess = { ...current, courses };
    const byRole = { ...get().byRole, [role]: next };
    if (isMaMode()) {
      const saved = await persistMa(byRole, get().customRoles);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.roleAccess.put(next);
    set({ byRole, revision: get().revision + 1 });
  },

  resetDefaults: async () => {
    const rows = defaultAllRoleAccess();
    const custom = get().customRoles;
    // Builtin về default; custom giữ row hiện tại (không xóa role merchant).
    const byRole: Record<string, RoleAccess> = Object.fromEntries(rows.map((r) => [r.id, r]));
    for (const meta of custom) {
      byRole[meta.id] = get().byRole[meta.id] ?? mergeWithDefaults(undefined, meta.base, meta.id);
    }
    if (isMaMode()) {
      const saved = await persistMa(byRole, custom);
      set({ byRole: saved.map, customRoles: saved.custom, revision: get().revision + 1 });
      return;
    }
    await db.transaction("rw", db.roleAccess, async () => {
      await db.roleAccess.clear();
      await db.roleAccess.bulkPut(rows);
    });
    set({ byRole, customRoles: [], revision: get().revision + 1 });
  },

  createCustomRole: async (input) => {
    if (!isMaMode()) throw new Error("Chỉ MA hỗ trợ role tùy chỉnh");
    await createMaCustomRole(input);
    await get().refreshMa();
  },

  renameCustomRole: async (id, name) => {
    if (!isMaMode()) throw new Error("Chỉ MA hỗ trợ role tùy chỉnh");
    await renameMaCustomRole(id, name);
    await get().refreshMa();
  },

  deleteCustomRole: async (id) => {
    if (!isMaMode()) throw new Error("Chỉ MA hỗ trợ role tùy chỉnh");
    await deleteMaCustomRole(id);
    await get().refreshMa();
  },

  hasNav: (role, key) => {
    if (!role) return false;
    if (role === "boss") return true;
    const base = get().baseOf(role);
    if (!base) return false;
    const row = get().byRole[role] ?? defaultRoleAccess(base);
    return row.items[key] !== false;
  },

  hasTab: (role, key) => {
    if (!role) return false;
    if (role === "boss") return true;
    const base = get().baseOf(role);
    if (!base) return false;
    const row = get().byRole[role] ?? defaultRoleAccess(base);
    return row.tabs[key] !== false;
  },

  taskPack: (role) => packFor(role, get),

  hasTaskAction: (role, key) => {
    const pack = packFor(role, get);
    if (!pack) return false;
    return pack.actions[key] !== false;
  },

  hasCourseAction: (role, key) => {
    const pack = coursePackFor(role, get);
    if (!pack) return false;
    return pack.actions[key] !== false;
  },

  taskVisibility: (role) => {
    const pack = packFor(role, get);
    if (!pack) return "mine";
    return pack.visibility;
  },

  canEditMatrix: (role) => role === "boss",
}));
