-- Migration 6: Add 'developer' value to public.user_role enum.
-- Must run in its own migration transaction before referencing the new enum value.

alter type public.user_role add value if not exists 'developer';
