import type { UserRole, StaffRole } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role:   UserRole;
      };
      shopAccess?: {
        role: "owner" | StaffRole;
      };
    }
  }
}
