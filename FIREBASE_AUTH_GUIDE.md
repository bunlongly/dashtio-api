# Firebase Google Sign-In — Setup Guide for `dashtio-api`

> **Important:** This guide is specifically written for your **Express + Prisma + TypeScript** stack.  
> The flow: **Frontend (Google Sign-In) → sends ID token → your API verifies it with Firebase Admin SDK → issues your own JWT.**

---

## Overview of the Flow

```
User clicks "Sign in with Google"
  → Frontend opens Google popup via Firebase client SDK
  → Firebase returns an ID Token to the frontend
  → Frontend sends: POST /api/auth/google { idToken }
  → Your API verifies the token using Firebase Admin SDK
  → Firebase confirms: email, name, googleId (uid)
  → Your API upserts the user in PostgreSQL
  → Your API issues your own JWT
  → Frontend stores JWT, uses it for all future API requests
```

---

## Step 1 — Create a Firebase Project

1. Go to https://console.firebase.google.com
2. Click "Add project"
3. Give it a name (e.g., `dashtio`) → continue
4. Disable Google Analytics if you don't need it → Create project

---

## Step 2 — Enable Google Sign-In

1. In your Firebase project sidebar, go to **Build → Authentication**
2. Click "Get started" if it's your first time
3. Go to the "Sign-in method" tab
4. Click **Google** → toggle **Enable**
5. Set a **Project support email** (your Gmail)
6. Click **Save**

---

## Step 3 — Get Your Firebase Admin SDK Credentials

> The **Admin SDK** is used on your **backend** (server-side) to securely verify tokens.

1. Go to **Project Settings** (gear icon ⚙️ top-left)
2. Click the "Service accounts" tab
3. Click "Generate new private key" → Generate key
4. A `.json` file downloads — **NEVER commit this file to Git!**

---

## Step 4 — Add Credentials to `.env`

```env
# ─── Firebase Admin SDK ───────────────────────────────────
FIREBASE_PROJECT_ID=dashtio-xxxxx
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@dashtio-xxxxx.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

> **Important:** Wrap `FIREBASE_PRIVATE_KEY` in double quotes. Copy the ENTIRE key including BEGIN/END lines.

Also add to `.env.example`:
```env
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_client_email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

---

## Step 5 — Install Firebase Admin SDK

```bash
yarn add firebase-admin
```

---

## Step 6 — Update `src/config/env.ts`

Add these to your Zod env schema:

```typescript
FIREBASE_PROJECT_ID:   z.string(),
FIREBASE_CLIENT_EMAIL: z.string(),
FIREBASE_PRIVATE_KEY:  z.string(),
```

---

## Step 7 — Create `src/lib/firebase.ts`

```typescript
import * as admin from "firebase-admin";
import { env } from "@/config/env";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId:   env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey:  env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });
}

export const firebaseAdmin = admin;
```

---

## Step 8 — Update Prisma Schema

Edit `prisma/schema.prisma` — make `password` optional, add `googleId` and `avatar`:

```prisma
model User {
  id        String   @id @default(cuid())
  name      String
  email     String   @unique
  password  String?          // ← now optional (Google users have no password)
  googleId  String?  @unique // ← NEW: stores Firebase UID
  avatar    String?          // ← NEW: profile picture from Google
  role      UserRole @default(owner)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  shops   Shop[]
  staffOf ShopStaff[]

  @@index([email])
  @@index([googleId])
}
```

Then run:
```bash
yarn db:migrate
# Enter migration name: add_google_auth
```

---

## Step 9 — Update `src/modules/auth/auth.service.ts`

Add import and the `googleLogin` method:

```typescript
import { firebaseAdmin } from "@/lib/firebase";  // ← ADD

// Update SAFE_USER_SELECT to include avatar:
const SAFE_USER_SELECT = {
  id:        true,
  name:      true,
  email:     true,
  avatar:    true,   // ← ADD
  role:      true,
  createdAt: true,
} as const;

// Add inside authService object:
async googleLogin(idToken: string) {
  const decoded = await firebaseAdmin.auth().verifyIdToken(idToken);
  const { uid, email, name, picture } = decoded;

  if (!email) throw new AppError("Google account has no email", 400);

  const user = await prisma.user.upsert({
    where:  { email },
    update: { name: name ?? undefined, avatar: picture ?? undefined, googleId: uid },
    create: {
      name:     name    ?? "Google User",
      email,
      googleId: uid,
      avatar:   picture ?? undefined,
    },
    select: SAFE_USER_SELECT,
  });

  const token = signToken({ userId: user.id, role: user.role });
  return { user, token };
},
```

---

## Step 10 — Update `src/modules/auth/auth.schema.ts`

Add:

```typescript
export const googleLoginSchema = z.object({
  body: z.object({
    idToken: z.string().min(1, "ID token is required"),
  }),
});

export type GoogleLoginInput = z.infer<typeof googleLoginSchema>["body"];
```

---

## Step 11 — Update `src/modules/auth/auth.controller.ts`

Add:

```typescript
async googleLogin(req: Request, res: Response) {
  const { idToken } = req.body as GoogleLoginInput;
  const result = await authService.googleLogin(idToken);
  sendSuccess(res, result, "Google login successful", 200);
},
```

---

## Step 12 — Update `src/modules/auth/auth.router.ts`

Add:

```typescript
import { googleLoginSchema } from "./auth.schema";

router.post("/google", validate(googleLoginSchema), authController.googleLogin);
```

Final auth routes:
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Email/password registration |
| POST | `/api/auth/login` | Email/password login |
| POST | `/api/auth/google` | Google Sign-In ← NEW |
| GET | `/api/auth/me` | Get current user |

---

## Step 13 — Frontend Usage (Quick Reference)

Install Firebase client SDK on your frontend:
```bash
npm install firebase
```

`firebase.ts`:
```typescript
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const app = initializeApp({
  apiKey:     "YOUR_WEB_API_KEY",        // Project Settings > Your apps > Web app
  authDomain: "dashtio-xxx.firebaseapp.com",
  projectId:  "dashtio-xxx",
});

export const auth     = getAuth(app);
export const provider = new GoogleAuthProvider();
```

Login function:
```typescript
import { signInWithPopup } from "firebase/auth";
import { auth, provider }  from "./firebase";

async function loginWithGoogle() {
  const result  = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();

  const response = await fetch("http://localhost:5000/api/auth/google", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ idToken }),
  });

  const { data } = await response.json();
  // data.user = { id, name, email, avatar, role, createdAt }
  // data.token = your JWT for future API calls
  localStorage.setItem("token", data.token);
}
```

> **Note:** The Web API Key (for frontend) is different from the Admin SDK credentials (for backend)!

---

## Files Changed Summary

| File | Action |
|------|--------|
| `.env` | Add 3 Firebase variables |
| `.env.example` | Add 3 Firebase example variables |
| `prisma/schema.prisma` | Make `password` optional, add `googleId` + `avatar` |
| `src/config/env.ts` | Add Firebase env validation |
| `src/lib/firebase.ts` | **Create new** — Admin SDK init |
| `src/modules/auth/auth.service.ts` | Add `googleLogin()`, update select |
| `src/modules/auth/auth.schema.ts` | Add `googleLoginSchema` |
| `src/modules/auth/auth.controller.ts` | Add `googleLogin` handler |
| `src/modules/auth/auth.router.ts` | Add `POST /google` route |
