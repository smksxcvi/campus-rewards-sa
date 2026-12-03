import { Injectable } from "@nestjs/common";
import { generateSecret, generateURI, verify } from "otplib";
import { createHash, randomBytes } from "node:crypto";

@Injectable()
export class MfaService {
  generateSecret(label: string): { secret: string; otpauthUrl: string } {
    const secret = generateSecret();
    const otpauthUrl = generateURI({ issuer: process.env.MFA_ISSUER_NAME ?? "Campus Rewards SA", label, secret });
    return { secret, otpauthUrl };
  }

  verify(token: string, secret: string): boolean {
    try {
      const res = verify({ token, secret });
      return (res as { valid?: boolean })?.valid === true;
    } catch {
      return false;
    }
  }

  /** Generate one-time recovery codes; returns plaintext (shown once) + hashes (stored). */
  generateRecoveryCodes(count = 8): { plaintext: string[]; hashes: string[] } {
    const plaintext: string[] = [];
    const hashes: string[] = [];
    for (let i = 0; i < count; i++) {
      const code = randomBytes(5).toString("hex"); // 10-char code
      plaintext.push(code);
      hashes.push(createHash("sha256").update(code).digest("hex"));
    }
    return { plaintext, hashes };
  }

  hashRecoveryCode(code: string): string {
    return createHash("sha256").update(code).digest("hex");
  }
}
