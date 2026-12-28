import { z } from "zod";
import { emailSchema } from "../value-objects.js";
import { User } from "../entities/user.js";
import { UsersRepository } from "../repositories/users-repository.js";
import { Clock } from "../services/clock.js";
import { PasswordHasher } from "../services/password-hasher.js";
import { UserAlreadyExistsError } from "../errors/user-already-exists-error.js";

export const registerUserSchema = z.object({
  username: z
    .string()
    .min(3, "Username must have at least 3 characters")
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: emailSchema,
  password: z
    .string()
    .min(6, "Password must have at least 6 characters")
    // O bcrypt ignora tudo depois do 72º byte, sem avisar.
    .refine((password) => Buffer.byteLength(password) <= 72, "Password is too long"),
  avatarUrl: z.string().url("Invalid URL format").nullable().optional(),
});

type RegisterUserRequest = z.infer<typeof registerUserSchema>;

interface RegisterUserResponse {
  user: User;
}

export class RegisterUserUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private passwordHasher: PasswordHasher,
    private clock: Clock
  ) {}

  async execute(request: RegisterUserRequest): Promise<RegisterUserResponse> {
    const data = registerUserSchema.parse(request);

    const userByEmail = await this.usersRepository.findByEmail(data.email);
    if (userByEmail) {
      throw new UserAlreadyExistsError(data.email);
    }

    const userByUsername = await this.usersRepository.findByUsername(data.username);
    if (userByUsername) {
      throw new UserAlreadyExistsError(data.username);
    }

    const passwordHash = await this.passwordHasher.hash(data.password);

    const user = new User({
      username: data.username,
      email: data.email,
      passwordHash,
      avatarUrl: data.avatarUrl,
      createdAt: this.clock(),
    });

    await this.usersRepository.create(user);

    return { user };
  }
}
