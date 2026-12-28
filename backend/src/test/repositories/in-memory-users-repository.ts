import { UserAlreadyExistsError } from "../../domain/errors/user-already-exists-error.js";
import { User } from "../../domain/entities/user.js";
import { UsersRepository } from "../../domain/repositories/users-repository.js";

export class InMemoryUsersRepository implements UsersRepository {
  public items: User[] = [];

  async create(user: User): Promise<User> {
    if ((await this.findByEmail(user.email)) || (await this.findByUsername(user.username))) {
      throw new UserAlreadyExistsError(user.username);
    }
    this.items.push(user);
    return user;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const index = this.items.findIndex((item) => item.id === userId);
    if (index < 0) return;

    const { id, username, email, avatarUrl, createdAt } = this.items[index];
    this.items[index] = new User({ id, username, email, avatarUrl, createdAt, passwordHash });
  }

  async findById(id: string): Promise<User | null> {
    const user = this.items.find((item) => item.id === id);
    return user ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = this.items.find((item) => item.email.toLowerCase() === email.toLowerCase());
    return user ?? null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const user = this.items.find((item) => item.username.toLowerCase() === username.toLowerCase());
    return user ?? null;
  }
}
