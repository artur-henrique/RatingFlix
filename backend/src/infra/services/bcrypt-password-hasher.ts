import bcrypt from "bcryptjs";
import { PasswordHasher } from "../../domain/services/password-hasher.js";

const DEFAULT_COST = 10;

export class BcryptPasswordHasher implements PasswordHasher {
  private decoyHash: Promise<string>;

  constructor(private cost = DEFAULT_COST) {
    this.decoyHash = bcrypt.hash("decoy-password", cost);
  }

  hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.cost);
  }

  async compare(password: string, hash: string | null): Promise<boolean> {
    const matches = await bcrypt.compare(password, hash ?? (await this.decoyHash));
    return hash !== null && matches;
  }

  needsRehash(hash: string): boolean {
    return bcrypt.getRounds(hash) < this.cost;
  }
}
