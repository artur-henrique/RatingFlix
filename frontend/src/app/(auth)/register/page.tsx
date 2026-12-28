"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useAuth } from "@/features/auth/auth-context";
import { getErrorMessage } from "@/lib/error-messages";
import { FormError } from "@/components/shared/form-error";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

// Espelha as regras de registerUserSchema no backend
// (backend/src/domain/use-cases/register-user.ts).
const registerSchema = z.object({
  username: z
    .string()
    .min(3, "Use pelo menos 3 caracteres.")
    .max(50, "Use no máximo 50 caracteres.")
    .regex(/^[a-zA-Z0-9_]+$/, "Use apenas letras, números e underscore."),
  email: z.string().email("Informe um e-mail válido."),
  password: z
    .string()
    .min(6, "Use pelo menos 6 caracteres.")
    .refine((password) => new TextEncoder().encode(password).length <= 72, "Use uma senha mais curta."),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerAccount } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);
    try {
      await registerAccount(values);
      router.push("/dashboard");
    } catch (err) {
      setFormError(getErrorMessage(err, "Não foi possível criar sua conta. Tente novamente."));
    }
  }

  return (
    <>
      <h1 className="sr-only">Criar conta</h1>
      <Card>
        <CardHeader>
          <CardTitle>Criar conta</CardTitle>
          <CardDescription>Comece a avaliar filmes e séries no RatingFlix.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <FormField id="username" label="Usuário" error={errors.username?.message} {...register("username")} />
            <FormField id="email" label="E-mail" type="email" error={errors.email?.message} {...register("email")} />
            <FormField id="password" label="Senha" type="password" error={errors.password?.message} {...register("password")} />
            <FormError message={formError} />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Criando..." : "Criar conta"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Já tem conta?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Entrar
            </Link>
          </p>
        </CardContent>
      </Card>
    </>
  );
}
