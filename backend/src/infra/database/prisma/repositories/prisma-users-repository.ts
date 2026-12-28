import { prisma } from "../../../../shared/infra/database/prisma.js";
import { UserAlreadyExistsError } from "../../../../domain/errors/user-already-exists-error.js";
import { isUniqueViolation } from "../errors.js";
import { User } from "../../../../domain/entities/user.js";
import { UsersRepository } from "../../../../domain/repositories/users-repository.js";

export class PrismaUsersRepository implements UsersRepository {
  async create(user: User): Promise<User> {
    try {
      await prisma.user.create({
        data: {
          id: user.id,
          username: user.username,
          email: user.email,
          passwordHash: user.passwordHash,
          avatarUrl: user.avatarUrl,
          createdAt: user.createdAt,
        },
      });
    } catch (error) {
      throw isUniqueViolation(error) ? new UserAlreadyExistsError(user.username) : error;
    }

    return user;
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    await prisma.user.updateMany({ where: { id: userId }, data: { passwordHash } });
  }

  async findById(id: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    return user && new User(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    return user && new User(user);
  }

  async findByUsername(username: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { username },
    });

    return user && new User(user);
  }
}
