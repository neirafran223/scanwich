import { z } from "zod";

export const pedidoSchema = z.object({
  slug: z.string().min(1).max(80),
  token: z.string().min(10).max(64),
  nota: z.string().trim().max(300, "El comentario es muy largo.").optional(),
  items: z
    .array(
      z.object({
        platoId: z.string().uuid(),
        cantidad: z.number().int().min(1).max(20),
        nota: z
          .string()
          .trim()
          .max(120, "Una de las notas es muy larga.")
          .optional(),
      }),
    )
    .min(1, "Tu pedido está vacío.")
    .max(40, "El pedido tiene demasiados platos."),
});
