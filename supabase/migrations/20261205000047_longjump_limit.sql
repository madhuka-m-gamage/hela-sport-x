-- Update 65 (5 December 2026): long jump online limit 9.30 m -> 9.50 m.
-- The game can give up to about 9.36 m (full speed, perfect angle, +3.5 m/s
-- tailwind on Level 3), so the very best jumps were refused as "impossible".
-- Only this rule function is replaced. No table, row or ranking is changed.
-- Safe to run more than once.

create or replace function public.arena_game_rule(p_game text)
returns table (lower_better boolean, min_score numeric, max_score numeric)
language sql
immutable
set search_path = ''
as $$
  select r.lower_better, r.min_score, r.max_score
  from (values
    ('longjump',     false, 0.01::numeric, 9.50::numeric),
    ('agility',      false, 1,    5000),
    ('basketball',   false, 1,    150),
    ('rugby',        false, 1,    45),
    ('darts301',     true,  6,    99),
    ('dartsclock',   true,  20,   99),
    ('reaction',     true,  100,  2000),
    ('memory-pairs', true,  6,    300),
    ('memory-seq',   false, 1,    100),
    ('memory-field', false, 1,    50),
    ('sprint',       true,  8.0,  40),
    ('hurdles',      true,  10.5, 60),
    ('pitch',        false, 20,   200),
    ('cricket',      false, 1,    200),
    ('football',     false, 1,    5)
  ) as r(game, lower_better, min_score, max_score)
  where r.game = p_game;
$$;

revoke all on function public.arena_game_rule(text) from public;
grant execute on function public.arena_game_rule(text) to anon, authenticated;
