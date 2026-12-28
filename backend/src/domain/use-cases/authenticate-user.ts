import { z } from "zod";
import { emailSchema } from "../value-objects.js";
import { User } from "../entities/user.js";
import { Logger } from "../services/logger.js";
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
    private tokenService: TokenService,
    private logger: Logger
  ) {}

  async execute(request: AuthenticateUserRequest): Promise<AuthenticateUserResponse> {
    const data = authenticateUserSchema.parse(request);

    const user = await this.usersRepository.findByEmail(data.email);
    const isPasswordCorrect = await this.passwordHasher.compare(data.password, user?.passwordHash ?? null);

    if (!user || !isPasswordCorrect) {
      throw new InvalidCredentialsError();
    }

    // Só aqui temos a senha em texto, a única chance de trocar um hash antigo.
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.upgradePasswordHash(user.id, data.password);
    }

    return { user, token: this.tokenService.sign({ id: user.id, username: user.username }) };
  }

  // A troca é uma melhoria: se falhar, o login segue e ela fica para o próximo.
  private async upgradePasswordHash(userId: string, password: string): Promise<void> {
    try {
      await this.usersRepository.updatePasswordHash(userId, await this.passwordHasher.hash(password));
    } catch (error) {
      this.logger.error(`Failed to upgrade the password hash of user ${userId}.`, error);
    }
  }
}
