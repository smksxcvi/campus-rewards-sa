import { Injectable } from "@nestjs/common";
import { generateSecret, generateURI, verify } from "otplib";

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
}
