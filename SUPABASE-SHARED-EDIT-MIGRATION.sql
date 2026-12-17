-- Our Little Universe: multiple photos per moment + shared editing
-- Run this once in Supabase Dashboard > SQL Editor > New query.

-- Keep the existing photo_path column for backward compatibility.
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS photo_paths jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Copy each existing single photo into the new array, without overwriting data.
UPDATE public.posts
SET photo_paths = jsonb_build_array(photo_path)
WHERE photo_path IS NOT NULL
  AND (photo_paths IS NULL OR photo_paths = '[]'::jsonb);

-- Both approved members (Pumpkin and Princess) can edit/delete posts from either account.
-- The membership check means an unrelated signed-in account is not granted access.
DROP POLICY IF EXISTS "olu_members_can_update_any_post" ON public.posts;
CREATE POLICY "olu_members_can_update_any_post"
ON public.posts
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.members AS m
    WHERE m.id = (SELECT auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.members AS m
    WHERE m.id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "olu_members_can_delete_any_post" ON public.posts;
CREATE POLICY "olu_members_can_delete_any_post"
ON public.posts
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.members AS m
    WHERE m.id = (SELECT auth.uid())
  )
);
