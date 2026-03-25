-- Enable pgvector extension
create extension if not exists vector;

-- Creators table
create table public.creators (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  display_name text not null,
  slug text unique not null,
  avatar_url text,
  bio text,
  personality_prompt text,
  interview_answers jsonb default '{}'::jsonb,
  youtube_channel_url text,
  tiktok_username text,
  price_cents integer not null default 799,
  stripe_connect_id text,
  stripe_product_id text,
  stripe_price_id text,
  ingestion_status text not null default 'pending' check (ingestion_status in ('pending', 'processing', 'ready', 'failed')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Fans table
create table public.fans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  unique(user_id)
);

-- Subscriptions table
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  fan_id uuid references public.fans(id) on delete cascade not null,
  creator_id uuid references public.creators(id) on delete cascade not null,
  stripe_subscription_id text not null,
  status text not null default 'active' check (status in ('active', 'canceled', 'past_due')),
  current_period_end timestamptz not null,
  created_at timestamptz not null default now()
);

-- Conversations table (one per fan-creator pair)
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  fan_id uuid references public.fans(id) on delete cascade not null,
  creator_id uuid references public.creators(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(fan_id, creator_id)
);

-- Messages table
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  role text not null check (role in ('fan', 'creator_ai')),
  content text not null,
  source_citations jsonb default '[]'::jsonb,
  tokens_used integer default 0,
  created_at timestamptz not null default now()
);

-- Creator content chunks (RAG)
create table public.creator_content_chunks (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.creators(id) on delete cascade not null,
  source_type text not null check (source_type in ('youtube', 'tiktok')),
  source_url text not null,
  source_title text,
  chunk_text text not null,
  embedding vector(1536),
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index idx_creators_slug on public.creators(slug);
create index idx_creators_user_id on public.creators(user_id);
create index idx_fans_user_id on public.fans(user_id);
create index idx_subscriptions_fan_id on public.subscriptions(fan_id);
create index idx_subscriptions_creator_id on public.subscriptions(creator_id);
create index idx_conversations_fan_creator on public.conversations(fan_id, creator_id);
create index idx_messages_conversation_id on public.messages(conversation_id);
create index idx_chunks_creator_id on public.creator_content_chunks(creator_id);

-- Vector similarity search index (HNSW works on empty tables, unlike IVFFlat)
create index idx_chunks_embedding on public.creator_content_chunks
  using hnsw (embedding vector_cosine_ops);

-- Row Level Security
alter table public.creators enable row level security;
alter table public.fans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.creator_content_chunks enable row level security;

-- RLS Policies: Creators
create policy "Creators are viewable by everyone (if published)"
  on public.creators for select using (is_published = true);

create policy "Creators can view their own profile"
  on public.creators for select using (auth.uid() = user_id);

create policy "Creators can update their own profile"
  on public.creators for update using (auth.uid() = user_id);

create policy "Authenticated users can create a creator profile"
  on public.creators for insert with check (auth.uid() = user_id);

-- RLS Policies: Fans
create policy "Fans can view their own profile"
  on public.fans for select using (auth.uid() = user_id);

create policy "Fans can create their own profile"
  on public.fans for insert with check (auth.uid() = user_id);

create policy "Fans can update their own profile"
  on public.fans for update using (auth.uid() = user_id);

-- RLS Policies: Subscriptions
create policy "Fans can view their own subscriptions"
  on public.subscriptions for select using (
    fan_id in (select id from public.fans where user_id = auth.uid())
  );

create policy "Creators can view subscriptions to them"
  on public.subscriptions for select using (
    creator_id in (select id from public.creators where user_id = auth.uid())
  );

-- RLS Policies: Conversations
create policy "Fans can view their own conversations"
  on public.conversations for select using (
    fan_id in (select id from public.fans where user_id = auth.uid())
  );

create policy "Fans can create conversations"
  on public.conversations for insert with check (
    fan_id in (select id from public.fans where user_id = auth.uid())
  );

-- RLS Policies: Messages
create policy "Users can view messages in their conversations"
  on public.messages for select using (
    conversation_id in (
      select id from public.conversations where
        fan_id in (select id from public.fans where user_id = auth.uid())
        or creator_id in (select id from public.creators where user_id = auth.uid())
    )
  );

-- RLS Policies: Content chunks (public read for published creators)
create policy "Content chunks are viewable for published creators"
  on public.creator_content_chunks for select using (
    creator_id in (select id from public.creators where is_published = true)
  );

-- Updated_at trigger function
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger creators_updated_at before update on public.creators
  for each row execute function update_updated_at();

create trigger conversations_updated_at before update on public.conversations
  for each row execute function update_updated_at();

-- Vector similarity search function
create or replace function match_creator_chunks(
  query_embedding vector(1536),
  match_creator_id uuid,
  match_count int default 5
)
returns table (
  id uuid,
  chunk_text text,
  source_url text,
  source_title text,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    c.id,
    c.chunk_text,
    c.source_url,
    c.source_title,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.creator_content_chunks c
  where c.creator_id = match_creator_id
    and c.embedding is not null
  order by c.embedding <=> query_embedding
  limit match_count;
end;
$$;
