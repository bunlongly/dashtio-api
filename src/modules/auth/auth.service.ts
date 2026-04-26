import { prisma }          from "@/lib/prisma";
import { hashPassword, comparePassword } from "@/lib/hash";
import { signToken }        from "@/lib/jwt";
import { AppError }         from "@/lib/app-error";
import { firebaseAdmin }    from "@/lib/firebase";
import type { RegisterInput, LoginInput } from "./auth.schema";

const SAFE_USER_SELECT = {
  id:          true,
  name:        true,
  email:       true,
  phoneNumber: true,
  avatar:      true,
  role:        true,
  createdAt:   true,
} as const;

export const authService = {
  async register(input: RegisterInput) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw new AppError("Email already in use", 409);

    const hashed = await hashPassword(input.password);
    const user   = await prisma.user.create({
      data:   { name: input.name, email: input.email, password: hashed, role: input.role },
      select: SAFE_USER_SELECT,
    });

    const token = signToken({ userId: user.id, role: user.role });
    return { user, token };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where:  { email: input.email },
      select: { password: true, ...SAFE_USER_SELECT },
    });
    if (!user) throw new AppError("Invalid email or password", 401);
    if (!user.password) throw new AppError("This account was created with Google. Please sign in with Google instead.", 401);

    const valid = await comparePassword(input.password, user.password);
    if (!valid) throw new AppError("Invalid email or password", 401);

    const { password: _, ...safeUser } = user;
    const token = signToken({ userId: safeUser.id, role: safeUser.role });
    return { user: safeUser, token };
  },

  async firebaseLogin(idToken: string) {
    const decoded = await firebaseAdmin.auth().verifyIdToken(idToken).catch(() => {
      throw new AppError("Invalid or expired sign-in token. Please try again.", 400);
    });
    const { uid, email, name, picture, phone_number } = decoded;

    // Build upsert key — prefer email, fall back to phone
    if (!email && !phone_number) throw new AppError("Firebase account has no email or phone", 400);

    const user = email
      ? await prisma.user.upsert({
          where:  { email },
          update: { googleId: uid, avatar: picture ?? undefined, name: name ?? undefined },
          create: { email, googleId: uid, name: name ?? "User", avatar: picture ?? undefined },
          select: SAFE_USER_SELECT,
        })
      : await prisma.user.upsert({
          where:  { phoneNumber: phone_number },
          update: { googleId: uid },
          create: { phoneNumber: phone_number, googleId: uid, name: name ?? "User" },
          select: SAFE_USER_SELECT,
        });

    const token = signToken({ userId: user.id, role: user.role });
    return { user, token };
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where:  { id: userId },
      select: {
        ...SAFE_USER_SELECT,
        staffOf: {
          select: {
            id:        true,
            staffRole: true,
            shop: { select: { id: true, name: true, status: true } },
          },
        },
      },
    });
    if (!user) throw new AppError("User not found", 404);
    return user;
  },
};
