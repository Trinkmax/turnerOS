-- Let each barber's panel receive live updates for their bookings and blocks.
-- RLS still scopes what each client actually receives to their own tenant.
alter publication supabase_realtime add table public.appointments;
alter publication supabase_realtime add table public.blocked_slots;
