-- Create scans table
CREATE TABLE IF NOT EXISTS scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_agent TEXT,
  ip_address VARCHAR(45),
  referrer TEXT,
  geo_country VARCHAR(2),
  geo_city VARCHAR(100)
);

-- Create indexes for optimized queries
CREATE INDEX IF NOT EXISTS idx_scans_location_id ON scans(location_id);
CREATE INDEX IF NOT EXISTS idx_scans_scanned_at ON scans(scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_location_time ON scans(location_id, scanned_at DESC);

-- Add comment to table
COMMENT ON TABLE scans IS 'Stores individual QR code scan events with metadata';
