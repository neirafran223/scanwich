import { z } from "zod";

export const registroSchema = z.object({
  restaurante: z
    .string()
    .trim()
    .min(2, "Escribe el nombre del restaurante.")
    .max(80, "El nombre del restaurante es muy largo."),
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre.")
    .max(80, "Tu nombre es muy largo."),
  email: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres."),
  comuna: z.string().trim().max(60).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  password: z.string().min(1, "Escribe tu contraseña."),
});
