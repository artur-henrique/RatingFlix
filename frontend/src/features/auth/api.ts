import { apiFetch } from "@/lib/api-client";
import type { LoginPayload, LoginResponse, RegisterPayload, RegisterResponse } from "./types";

export function registerUser(payload: RegisterPayload) {
  return apiFetch<RegisterResponse>("/users", {
    method: "POST",
    body: payload,
  });
}

export function login(payload: LoginPayload) {
  return apiFetch<LoginResponse>("/sessions", {
    method: "POST",
    body: payload,
  });
}

export function logout() {
  return apiFetch<void>("/sessions", { method: "DELETE" });
}
