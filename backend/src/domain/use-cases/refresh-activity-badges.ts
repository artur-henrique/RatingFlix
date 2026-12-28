import { UserBadgesRepository } from "../repositories/user-badges-repository.js";
import { ACTIVITY_BADGES, RecalculateUserGamificationUseCase } from "./recalculate-user-gamification.js";

// Retira badges de quem parou de publicar. O recálculo normal só acontece
// quando alguém publica ou vota, e portanto nunca alcançaria um usuário inativo.
export class RefreshActivityBadgesUseCase {
  constructor(
    private userBadgesRepository: UserBadgesRepository,
    private recalculateUserGamificationUseCase: RecalculateUserGamificationUseCase
  ) {}

  async execute(): Promise<void> {
    const userIds = await this.userBadgesRepository.findUserIdsByBadgeNames(ACTIVITY_BADGES);

    for (const userId of userIds) {
      await this.recalculateUserGamificationUseCase.refresh(userId);
    }
  }
}
