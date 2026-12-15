-- Spaces are publicly readable, so the availability check needs no elevated rights.
alter function public.slug_available(text) security invoker;
