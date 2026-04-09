-- Migration: Create socials table
-- Description: Store social meet events hosted by registered users
-- Created: 2026-04-09

CREATE TABLE IF NOT EXISTS socials (
  id SERIAL PRIMARY KEY,
  venue VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  event_date DATE NOT NULL,
  event_time TIME NOT NULL,
  total_spots INTEGER NOT NULL CHECK (total_spots > 0),
  price INTEGER NOT NULL CHECK (price >= 0),
  description TEXT,
  booking_proof_url TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for query performance
CREATE INDEX idx_socials_event_date ON socials(event_date);
CREATE INDEX idx_socials_created_by ON socials(created_by);
CREATE INDEX idx_socials_created_at ON socials(created_at);

-- updated_at trigger
CREATE OR REPLACE FUNCTION update_socials_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_socials_updated_at
  BEFORE UPDATE ON socials
  FOR EACH ROW
  EXECUTE FUNCTION update_socials_updated_at();

COMMENT ON TABLE socials IS 'Social meet events hosted by registered users';
COMMENT ON COLUMN socials.booking_proof_url IS 'Cloudinary URL of the table reservation proof photo';
COMMENT ON COLUMN socials.created_by IS 'User who created/hosts this social meet';
