import { eq } from "drizzle-orm";

import { hashPassword } from "../auth/password.js";
import { closeDb, db } from "./client.js";
import "./load-env.js";
import { users } from "./schema.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function seedAdmin(): Promise<void> {
  const email = (process.env["ADMIN_EMAIL"] ?? "").trim().toLowerCase();
  const password = process.env["ADMIN_PASSWORD"] ?? "";
  const displayName = (process.env["ADMIN_NAME"] ?? "").trim() || "管理员";

  if (!EMAIL_PATTERN.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  }

  const [existing] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    if (existing.role === "admin") {
      console.log(`管理员已存在：${email}`);
      return;
    }

    await db
      .update(users)
      .set({ role: "admin", passwordHash: await hashPassword(password), updatedAt: new Date() })
      .where(eq(users.id, existing.id));
    console.log(`已将 ${email} 升级为管理员并更新密码`);
    return;
  }

  await db.insert(users).values({
    email,
    passwordHash: await hashPassword(password),
    displayName,
    role: "admin",
    status: "active",
  });

  console.log(`管理员已创建：${email}`);
  console.log("现在可以运行 npm run dev，用该邮箱和 ADMIN_PASSWORD 登录。");
}

seedAdmin()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
