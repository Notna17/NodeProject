export interface AuthUser {
  id: number;
  nickname: string;
  password_hash: string;
  timezone: string;
}

export interface AuthStore {
  findUserById(context: AuthRequestContext, id: number): AuthUser | undefined;
}

export interface AuthRequestContext {
  requestId: string;
  store: AuthStore;
  log: {
    trace(message: string): void;
    debug(message: string): void;
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
    fatal(message: string): void;
  };
}

export class AuthError extends Error {
  constructor(statusCode: number, message: string);
  statusCode: number;
}

export interface AuthDependencies {
  randomBytes?: (size: number) => Buffer;
  scryptSync?: (password: string, salt: Buffer, keyLength: number) => Buffer;
  createHmac?: (secret: Buffer) => (value: string) => string;
  timingSafeEqual?: (left: Buffer, right: Buffer) => boolean;
  secret?: Buffer;
}

export interface AuthService {
  hashPassword(password: string): string;
  verifyPassword(password: string, hash: string): boolean;
  issueToken(user: AuthUser): string;
  authenticate(context: AuthRequestContext, header?: string): AuthUser;
}

export function createAuthService(dependencies?: AuthDependencies): AuthService;

export const authService: AuthService;
