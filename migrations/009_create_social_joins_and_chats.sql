-- Migration: Create social_joins and social_chats tables
-- Created: 2026-04-09

-- Join requests with approval flow
CREATE TABLE IF NOT EXISTS social_joins (
  id SERIAL PRIMARY KEY,
  social_id INTEGER NOT NULL REFERENCES socials(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (social_id, user_id)
);

CREATE INDEX idx_social_joins_social_id ON social_joins(social_id);
CREATE INDEX idx_social_joins_user_id ON social_joins(user_id);
CREATE INDEX idx_social_joins_status ON social_joins(status);

CREATE OR REPLACE FUNCTION update_social_joins_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_social_joins_updated_at
  BEFORE UPDATE ON social_joins
  FOR EACH ROW
  EXECUTE FUNCTION update_social_joins_updated_at();

-- Chat messages (only approved members can post)
CREATE TABLE IF NOT EXISTS social_chats (
  id SERIAL PRIMARY KEY,
  social_id INTEGER NOT NULL REFERENCES socials(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_social_chats_social_id ON social_chats(social_id);
CREATE INDEX idx_social_chats_created_at ON social_chats(created_at);

COMMENT ON TABLE social_joins IS 'Join requests for social meets, with host approval flow';
COMMENT ON TABLE social_chats IS 'Chat messages for social meets, restricted to approved joiners and host';
