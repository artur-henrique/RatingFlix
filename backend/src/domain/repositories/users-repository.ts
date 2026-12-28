import { User } from "../entities/user.js";

export interface UsersRepository {
  create(user: User): Promise<User>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
}
