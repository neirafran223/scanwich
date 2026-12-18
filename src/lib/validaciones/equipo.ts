import { z } from "zod";

export const mesasSchema = z.object({
  cantidad: z.coerce
    .number()
    .int("La cantidad debe ser un número entero.")
    .min(1, "Crea al menos 1 mesa.")
    .max(30, "Puedes crear hasta 30 mesas a la vez."),
});

export const etiquetaSchema = z
  .string()
  .trim()
  .max(40, "El nombre de la mesa es muy largo (máximo 40 caracteres).");

export const usuarioSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe el nombre de la persona.")
    .max(80, "El nombre es muy largo."),
  email: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(72, "La contraseña es muy larga."),
  rol: z.enum(["kitchen", "waiter"], {
    message: "Elige un rol: cocina o mesero.",
  }),
});

export const rolSchema = z.enum(["kitchen", "waiter"]);

export const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(72, "La contraseña es muy larga.");
