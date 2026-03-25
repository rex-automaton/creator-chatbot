export interface Creator {
  id: string;
  user_id: string;
  display_name: string;
  slug: string;
  avatar_url: string | null;
  bio: string | null;
  personality_prompt: string | null;
  interview_answers: InterviewAnswers;
  youtube_channel_url: string | null;
  tiktok_username: string | null;
  price_cents: number;
  stripe_connect_id: string | null;
  stripe_product_id: string | null;
  stripe_price_id: string | null;
  ingestion_status: "pending" | "processing" | "ready" | "failed";
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface InterviewAnswers {
  niche?: string;
  boundaries?: string;
  tone?: "casual" | "professional" | "motivational";
  custom_instructions?: string;
}

export interface Fan {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  fan_id: string;
  creator_id: string;
  stripe_subscription_id: string;
  status: "active" | "canceled" | "past_due";
  current_period_end: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  fan_id: string;
  creator_id: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "fan" | "creator_ai";
  content: string;
  source_citations: SourceCitation[];
  tokens_used: number;
  created_at: string;
}

export interface SourceCitation {
  source_url: string;
  source_title: string;
  similarity: number;
}

export interface ContentChunk {
  id: string;
  creator_id: string;
  source_type: "youtube" | "tiktok";
  source_url: string;
  source_title: string | null;
  chunk_text: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
