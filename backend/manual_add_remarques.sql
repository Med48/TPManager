-- Add remarques column to etudiants table
-- Execute this manually in your PostgreSQL database

-- Check if column already exists
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'etudiants' AND column_name = 'remarques';

-- Add the remarques column if it doesn't exist
ALTER TABLE etudiants
ADD COLUMN IF NOT EXISTS remarques TEXT;

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'etudiants' AND column_name = 'remarques';