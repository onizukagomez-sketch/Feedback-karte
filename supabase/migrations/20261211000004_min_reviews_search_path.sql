-- Sicherheitshinweis von Supabase: fester search_path auch für min_reviews().
alter function public.min_reviews() set search_path = '';
