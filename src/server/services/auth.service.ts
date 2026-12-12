import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { userRepository } from "@/server/repositories/user.repository";

const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-secret",
);

export type SessionPayload = {
  userId: string;
  email: string;
  role: string;
};

export const authService = {
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  },

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  },

  async authenticate(email: string, password: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) return null;
    const valid = await this.comparePassword(password, user.passwordHash);
    if (!valid) return null;
    return { id: user.id, email: user.email, role: user.role };
  },

  async signSession(payload: SessionPayload): Promise<string> {
    return new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(SESSION_SECRET);
  },

  async verifySession(token: string): Promise<SessionPayload | null> {
    try {
      const { payload } = await jwtVerify(token, SESSION_SECRET);
      return payload as unknown as SessionPayload;
    } catch {
      return null;
    }
  },
};
