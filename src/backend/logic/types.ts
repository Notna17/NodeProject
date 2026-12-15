export interface User {
  id: number;
  nickname: string;
  password_hash: string;
  timezone: string;
}

export interface Habit {
  id: number;
  user_id: number;
  name: string;
  last_completion: string | null;
}

export interface Store {
  findUser(context: RequestLogContext, nickname: string): User | undefined;
  findUserById(context: RequestLogContext, id: number): User | undefined;
  createUser(
    context: RequestLogContext,
    nickname: string,
    passwordHash: string,
    timezone: string,
  ): User;
  listHabits(ctx: RequestLogContext, userId: number, today: string): Habit[];
  createHabit(context: RequestLogContext, userId: number, name: string): void;
  completeHabit(ctx: RequestLogContext, userId: number, id: number, today: string): boolean;
  deleteHabit(context: RequestLogContext, userId: number, id: number): boolean;
}

export interface RequestLogContext {
  requestId: string;
  log: {
    trace: (message: string) => void;
    debug: (message: string) => void;
    info: (message: string) => void;
    warn: (message: string) => void;
    error: (message: string) => void;
    fatal: (message: string) => void;
  };
}

export interface RequestContext extends RequestLogContext {
  store: Store;
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}
