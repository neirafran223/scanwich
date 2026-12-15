-- Scanwich · Etapa 1 · tablas iniciales

-- Restaurantes (un registro por local)
create table restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  address text,
  comuna text,
  opening_hours text,
  plan_status text not null default 'trial'
    check (plan_status in ('trial', 'active', 'past_due', 'canceled')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

-- Usuarios del equipo de cada restaurante
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  name text not null,
  role text not null check (role in ('owner', 'kitchen', 'waiter')),
  created_at timestamptz not null default now()
);

-- Categorías de la carta
create table categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  name text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- Platos (precio en pesos enteros, sin decimales)
create table dishes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  category_id uuid not null references categories (id) on delete cascade,
  name text not null,
  description text,
  price integer not null check (price >= 0),
  photo_url text,
  allergens text[] not null default '{}',
  available boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- Mesas (cada una tiene un token único para su QR)
create table tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  number int not null,
  label text,
  qr_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now(),
  unique (restaurant_id, number)
);

-- Pedidos
create table orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  table_id uuid references tables (id) on delete set null,
  number int not null default 0,
  status text not null default 'received'
    check (status in ('received', 'preparing', 'ready', 'delivered', 'cancelled')),
  note text,
  total integer not null default 0 check (total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Platos de cada pedido (guarda copia del nombre y precio del momento)
create table order_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  order_id uuid not null references orders (id) on delete cascade,
  dish_id uuid references dishes (id) on delete set null,
  name text not null,
  price integer not null check (price >= 0),
  quantity int not null check (quantity > 0),
  note text
);

-- Llamados desde la mesa (mesero o cuenta)
create table service_calls (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants (id) on delete cascade,
  table_id uuid not null references tables (id) on delete cascade,
  type text not null check (type in ('waiter', 'bill')),
  status text not null default 'open' check (status in ('open', 'attended')),
  created_at timestamptz not null default now()
);

-- Suscripción mensual de cada restaurante
create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null unique references restaurants (id) on delete cascade,
  provider text,
  status text not null default 'trial',
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- Índices para consultas frecuentes
create index orders_restaurant_created_idx on orders (restaurant_id, created_at desc);
create index dishes_restaurant_category_idx on dishes (restaurant_id, category_id);
create index order_items_order_idx on order_items (order_id);

-- Número correlativo de pedido por restaurante
create function set_order_number() returns trigger as $$
begin
  select coalesce(max(number), 0) + 1 into new.number
  from orders
  where restaurant_id = new.restaurant_id;
  return new;
end;
$$ language plpgsql;

create trigger orders_set_number
  before insert on orders
  for each row execute function set_order_number();

-- Actualiza updated_at cada vez que cambia un pedido
create function touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger orders_touch_updated_at
  before update on orders
  for each row execute function touch_updated_at();

-- Seguridad: nadie accede a nada hasta que definamos las reglas (Etapa 2)
alter table restaurants enable row level security;
alter table profiles enable row level security;
alter table categories enable row level security;
alter table dishes enable row level security;
alter table tables enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table service_calls enable row level security;
alter table subscriptions enable row level security;