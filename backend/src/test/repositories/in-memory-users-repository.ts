import { User } from "../../domain/entities/user.js";
import { UsersRepository } from "../../domain/repositories/users-repository.js";

export class InMemoryUsersRepository implements UsersRepository {
  public items: User[] = [];

  async create(user: User): Promise<User> {
    this.items.push(user);
    return user;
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
