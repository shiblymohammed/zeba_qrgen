-- Create locations table
CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_name VARCHAR(255) NOT NULL,
  unique_id VARCHAR(100) UNIQUE NOT NULL,
  unique_url TEXT NOT NULL,
  qr_code_path TEXT,
  scan_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by UUID REFERENCES users(id),
  last_scanned_at TIMESTAMP
);

-- Create indexes for optimized queries
CREATE INDEX IF NOT EXISTS idx_locations_unique_id ON locations(unique_id);
CREATE INDEX IF NOT EXISTS idx_locations_scan_count ON locations(scan_count DESC);
CREATE INDEX IF NOT EXISTS idx_locations_created_at ON locations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_locations_created_by ON locations(created_by);

-- Add comment to table
COMMENT ON TABLE locations IS 'Stores QR code locations and their metadata';
