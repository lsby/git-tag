/*
  Warnings:

  - You are about to drop the column `updated_at` on the `system_config` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `user` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `user_config` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_system_config" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'SYSTEM_DEFAULT',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_initialized" BOOLEAN NOT NULL DEFAULT false,
    "enable_register" BOOLEAN NOT NULL,
    "enable_get_interface_type" BOOLEAN NOT NULL DEFAULT false,
    "version" TEXT NOT NULL,
    "jwt_secret" TEXT NOT NULL
);
INSERT INTO "new_system_config" ("created_at", "enable_get_interface_type", "enable_register", "id", "is_initialized", "jwt_secret", "version") SELECT "created_at", "enable_get_interface_type", "enable_register", "id", "is_initialized", "jwt_secret", "version" FROM "system_config";
DROP TABLE "system_config";
ALTER TABLE "new_system_config" RENAME TO "system_config";
CREATE TABLE "new_user" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "pwd" TEXT NOT NULL,
    "is_admin" BOOLEAN NOT NULL
);
INSERT INTO "new_user" ("created_at", "id", "is_admin", "name", "pwd") SELECT "created_at", "id", "is_admin", "name", "pwd" FROM "user";
DROP TABLE "user";
ALTER TABLE "new_user" RENAME TO "user";
CREATE UNIQUE INDEX "user_name_key" ON "user"("name");
CREATE TABLE "new_user_config" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "clone_protocol" TEXT,
    "default_clone_path" TEXT,
    CONSTRAINT "user_config_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
INSERT INTO "new_user_config" ("clone_protocol", "created_at", "default_clone_path", "id", "theme", "user_id") SELECT "clone_protocol", "created_at", "default_clone_path", "id", "theme", "user_id" FROM "user_config";
DROP TABLE "user_config";
ALTER TABLE "new_user_config" RENAME TO "user_config";
CREATE UNIQUE INDEX "user_config_user_id_key" ON "user_config"("user_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
