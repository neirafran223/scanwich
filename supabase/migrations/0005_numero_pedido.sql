-- Scanwich · Etapa 4 · numeración segura de pedidos
create or replace function set_order_number() returns trigger as $$
begin
  -- Bloquea mientras se calcula el número, por restaurante.
  perform pg_advisory_xact_lock(hashtext(new.restaurant_id::text));

  select coalesce(max(number), 0) + 1 into new.number
  from orders
  where restaurant_id = new.restaurant_id;

  return new;
end;
$$ language plpgsql;