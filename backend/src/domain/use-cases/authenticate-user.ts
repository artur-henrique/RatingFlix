import { z } from "zod";
import { emailSchema } from "../value-objects.js";
import { User } from "../entities/user.js";
import { UsersRepository } from "../repositories/users-repository.js";
import { PasswordHasher } from "../services/password-hasher.js";
import { TokenService } from "../services/token-service.js";
import { InvalidCredentialsError } from "../errors/invalid-credentials-error.js";

export const authenticateUserSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

type AuthenticateUserRequest = z.infer<typeof authenticateUserSchema>;

interface AuthenticateUserResponse {
  user: User;
  token: string;
}

export class AuthenticateUserUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private passwordHasher: PasswordHasher,
    private tokenService: TokenService
  ) {}

  async execute(request: AuthenticateUserRequest): Promise<AuthenticateUserResponse> {
    const data = authenticateUserSchema.parse(request);

    const user = await this.usersRepository.findByEmail(data.email);
    const isPasswordCorrect = await this.passwordHasher.compare(data.password, user?.passwordHash ?? null);

    if (!user || !isPasswordCorrect) {
      throw new InvalidCredentialsError();
    }

    return { user, token: this.tokenService.sign({ id: user.id, username: user.username }) };
  }
}
