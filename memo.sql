-- 1. Create the inventory table
-- This table will store the pantry items for each user.
CREATE TABLE public.inventory (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    name text NOT NULL,
    added_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT inventory_pkey PRIMARY KEY (id),
    CONSTRAINT inventory_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- 2. Enable Row Level Security (RLS) on the inventory table
-- This is a crucial security step to ensure users can only access their own data.
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS policies for the inventory table
-- These policies define the rules for who can access or modify data.

-- Policy for SELECT: Users can only see their own inventory items.
CREATE POLICY "Allow individual read access"
ON public.inventory
FOR SELECT
USING (auth.uid() = user_id);

-- Policy for INSERT: Users can only add items to their own inventory.
CREATE POLICY "Allow individual insert access"
ON public.inventory
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy for UPDATE: Users can only update their own inventory items.
CREATE POLICY "Allow individual update access"
ON public.inventory
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy for DELETE: Users can only delete items from their own inventory.
CREATE POLICY "Allow individual delete access"
ON public.inventory
FOR DELETE
USING (auth.uid() = user_id);

