-- Scanwich · Etapa 1 · permisos de acceso a las tablas

-- El servidor (llave secreta) necesita acceso completo.
grant select, insert, update, delete on
  public.restaurants,
  public.profiles,
  public.categories,
  public.dishes,
  public.tables,
  public.orders,
  public.order_items,
  public.service_calls,
  public.subscriptions
to service_role;

-- Los usuarios con sesión iniciada (dueño, cocina, mesero) podrán operar,
-- pero solo lo que permitan las reglas de seguridad (RLS) de la Etapa 2.
grant select, insert, update, delete on
  public.restaurants,
  public.profiles,
  public.categories,
  public.dishes,
  public.tables,
  public.orders,
  public.order_items,
  public.service_calls,
  public.subscriptions
to authenticated;

-- Visitantes sin sesión (anon): ningún permiso por ahora.
-- Los clientes pedirán a través de rutas del servidor (Etapa 4).