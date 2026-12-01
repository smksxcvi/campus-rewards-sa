import { Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { db } from "../../database/db.js";
import { userAccounts } from "../../database/schema/02-identity.js";

@Injectable()
export class UsersService {
  async findById(id: string) {
    const rows = await db.select().from(userAccounts).where(eq(userAccounts.id, id)).limit(1);
    if (rows.length === 0) throw new NotFoundException("user not found");
    return rows[0];
  }

  async findByEmail(email: string) {
    const rows = await db.select().from(userAccounts).where(eq(userAccounts.contactEmail, email)).limit(1);
    return rows[0] ?? null;
  }
}
