-- Our Little Universe: safely refresh shared post-edit permissions.
-- This is idempotent: it replaces only the two OLU policy names below.
-- It does not delete posts, members, photos, or accounts.

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "olu_members_can_update_any_post" ON public.posts;
CREATE POLICY "olu_members_can_update_any_post"
ON public.posts
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.members AS m
    WHERE m.id = (SELECT auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.members AS m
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
    SELECT 1
    FROM public.members AS m
    WHERE m.id = (SELECT auth.uid())
  )
);

-- Verify the two policies were created.
SELECT policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'posts'
  AND policyname IN (
    'olu_members_can_update_any_post',
    'olu_members_can_delete_any_post'
  )
ORDER BY policyname;
