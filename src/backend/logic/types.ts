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
  findUser(nickname: string): User | undefined;
  findUserById(id: number): User | undefined;
  createUser(nickname: string, passwordHash: string, timezone: string): User;
  listHabits(userId: number, today: string): Habit[];
  createHabit(userId: number, name: string): void;
  completeHabit(userId: number, id: number, today: string): boolean;
  deleteHabit(userId: number, id: number): boolean;
}

export interface RequestContext {
  store: Store;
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

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
  }
}
