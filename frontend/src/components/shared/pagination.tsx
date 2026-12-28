import Link from "next/link";
import { Button } from "@/components/ui/button";

// Links quando a página vive na URL (Server Components); botões quando vive
// no estado do componente.
type PaginationProps = { page: number; totalPages: number } & (
  | { getHref: (page: number) => string; onPageChange?: never }
  | { onPageChange: (page: number) => void; getHref?: never }
);

export function Pagination({ page, totalPages, getHref, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  function renderControl(label: string, target: number) {
    if (target < 1 || target > totalPages) {
      return (
        <Button variant="outline" size="sm" disabled>
          {label}
        </Button>
      );
    }

    if (getHref) {
      return (
        <Button
          variant="outline"
          size="sm"
          render={<Link href={getHref(target)}>{label}</Link>}
          nativeButton={false}
        />
      );
    }

    return (
      <Button variant="outline" size="sm" onClick={() => onPageChange(target)}>
        {label}
      </Button>
    );
  }

  return (
    <nav aria-label="Paginação" className="flex items-center justify-center gap-4">
      {renderControl("Anterior", page - 1)}
      <span className="text-sm text-muted-foreground">
        Página {page} de {totalPages}
      </span>
      {renderControl("Próxima", page + 1)}
    </nav>
  );
}
