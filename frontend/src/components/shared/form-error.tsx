interface FormErrorProps {
  id?: string;
  message: string | null | undefined;
}

export function FormError({ id, message }: FormErrorProps) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}
