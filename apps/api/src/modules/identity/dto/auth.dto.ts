import { IsEmail, IsString, MinLength, IsOptional, MaxLength } from "class-validator";

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class MfaVerifyDto {
  @IsString()
  @MinLength(1)
  mfaToken!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(12)
  code!: string;
}

export class MfaEnrolDto {
  @IsString()
  @MinLength(1)
  enrolToken!: string;
}

export class MfaActivateDto extends MfaEnrolDto {
  @IsString()
  @MinLength(6)
  @MaxLength(12)
  code!: string;
}

export class MfaRecoveryDto {
  @IsString()
  @MinLength(1)
  mfaToken!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(64)
  code!: string;
}

export class RefreshDto {
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(256)
  newPassword!: string;
}
