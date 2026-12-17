import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getPermissionsForRole,
  hasPermission,
  ROLE_PERMISSIONS,
} from "@/lib/permissions";

describe("RBAC / Permission Engine", () => {
  it("grants SUPER_ADMIN all 10 permissions", () => {
    const perms = getPermissionsForRole("SUPER_ADMIN");
    assert.equal(perms.length, 10);
    assert.equal(hasPermission("SUPER_ADMIN", "admin:manage"), true);
    assert.equal(hasPermission("SUPER_ADMIN", "audit:read"), true);
    assert.equal(hasPermission("SUPER_ADMIN", "article:delete"), true);
    assert.equal(hasPermission("SUPER_ADMIN", "settings:manage"), true);
    assert.equal(hasPermission("SUPER_ADMIN", "ads:manage"), true);
  });

  it("restricts EDITOR from deleting articles, managing admins, ads, and reading audit logs", () => {
    assert.equal(hasPermission("EDITOR", "article:read"), true);
    assert.equal(hasPermission("EDITOR", "article:create"), true);
    assert.equal(hasPermission("EDITOR", "article:edit"), true);
    assert.equal(hasPermission("EDITOR", "article:publish"), true);
    assert.equal(hasPermission("EDITOR", "article:reject"), true);
    assert.equal(hasPermission("EDITOR", "settings:manage"), true);

    assert.equal(hasPermission("EDITOR", "article:delete"), false);
    assert.equal(hasPermission("EDITOR", "admin:manage"), false);
    assert.equal(hasPermission("EDITOR", "audit:read"), false);
    assert.equal(hasPermission("EDITOR", "ads:manage"), false);
  });

  it("restricts STAFF to read and create articles only", () => {
    assert.deepEqual(ROLE_PERMISSIONS.STAFF, ["article:read", "article:create"]);
    assert.equal(hasPermission("STAFF", "article:publish"), false);
    assert.equal(hasPermission("STAFF", "article:reject"), false);
    assert.equal(hasPermission("STAFF", "article:edit"), false);
    assert.equal(hasPermission("STAFF", "article:delete"), false);
    assert.equal(hasPermission("STAFF", "settings:manage"), false);
  });

  it("returns false for null or undefined roles", () => {
    assert.equal(hasPermission(null, "article:read"), false);
    assert.equal(hasPermission(undefined, "article:read"), false);
    assert.deepEqual(getPermissionsForRole(null), []);
  });
});
