import { Prisma } from "@prisma/client";

// Duas requisições simultâneas podem passar juntas pela checagem do use case;
// quem decide é a restrição do banco, e o repositório traduz a recusa.
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export function isMissingRelation(error: unknown, constraint: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003" &&
    String(error.meta?.field_name).includes(constraint)
  );
}

export function isMissingRecord(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}
