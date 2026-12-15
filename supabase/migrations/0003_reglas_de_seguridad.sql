-- Scanwich · Etapa 2 · reglas de seguridad (RLS)

-- Funciones auxiliares: dicen a qué restaurante y con qué rol está el usuario.
-- Son "security definer" para poder leer profiles sin que la regla se llame a sí misma.
create function public.current_restaurant_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select restaurant_id from public.profiles where id = auth.uid() $$;

create function public.current_role_name() returns text
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

grant execute on function public.current_restaurant_id() to authenticated;
grant execute on function public.current_role_name() to authenticated;

-- Restaurantes: cada usuario ve el suyo; solo el dueño lo modifica.
create policy "ver mi restaurante" on public.restaurants
  for select to authenticated
  using (id = public.current_restaurant_id());

create policy "dueño edita su restaurante" on public.restaurants
  for update to authenticated
  using (id = public.current_restaurant_id() and public.current_role_name() = 'owner')
  with check (id = public.current_restaurant_id() and public.current_role_name() = 'owner');

-- Perfiles: se ve al equipo del propio restaurante.
create policy "ver equipo" on public.profiles
  for select to authenticated
  using (restaurant_id = public.current_restaurant_id());

-- Carta y mesas: todos las ven; solo el dueño las gestiona.
create policy "ver categorías" on public.categories
  for select to authenticated using (restaurant_id = public.current_restaurant_id());
create policy "gestionar categorías" on public.categories
  for all to authenticated
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner')
  with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner');

create policy "ver platos" on public.dishes
  for select to authenticated using (restaurant_id = public.current_restaurant_id());
create policy "gestionar platos" on public.dishes
  for all to authenticated
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner')
  with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner');

create policy "ver mesas" on public.tables
  for select to authenticated using (restaurant_id = public.current_restaurant_id());
create policy "gestionar mesas" on public.tables
  for all to authenticated
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner')
  with check (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner');

-- Pedidos: el equipo los ve y cambia su estado. Los clientes los crean por el servidor.
create policy "ver pedidos" on public.orders
  for select to authenticated using (restaurant_id = public.current_restaurant_id());
create policy "actualizar pedidos" on public.orders
  for update to authenticated
  using (restaurant_id = public.current_restaurant_id())
  with check (restaurant_id = public.current_restaurant_id());

create policy "ver platos del pedido" on public.order_items
  for select to authenticated using (restaurant_id = public.current_restaurant_id());

-- Llamados desde la mesa.
create policy "ver llamados" on public.service_calls
  for select to authenticated using (restaurant_id = public.current_restaurant_id());
create policy "atender llamados" on public.service_calls
  for update to authenticated
  using (restaurant_id = public.current_restaurant_id())
  with check (restaurant_id = public.current_restaurant_id());

-- Suscripción: solo la ve el dueño.
create policy "dueño ve suscripción" on public.subscriptions
  for select to authenticated
  using (restaurant_id = public.current_restaurant_id() and public.current_role_name() = 'owner');