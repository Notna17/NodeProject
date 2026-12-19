import { authService } from '@dailyhabit/auth';

export const hashPassword = authService.hashPassword;
export const verifyPassword = authService.verifyPassword;
export const issueToken = authService.issueToken;
export const authenticate = authService.authenticate;
