export interface PasswordHasher {
  hash(password: string): Promise<string>;
  // Aceita null para o login gastar o mesmo tempo quando a conta não existe:
  // sem isso, o tempo de resposta revelaria quais e-mails estão cadastrados.
  compare(password: string, hash: string | null): Promise<boolean>;
  // true quando o hash guardado é mais fraco que o usado hoje.
  needsRehash(hash: string): boolean;
}
