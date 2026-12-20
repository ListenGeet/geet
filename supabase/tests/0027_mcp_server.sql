begin;

select t.assert(to_regclass('public.mcp_clients') is not null, 'mcp clients table exists');
select t.assert(to_regclass('public.mcp_auth_requests') is not null, 'mcp auth requests table exists');
select t.assert(to_regclass('public.mcp_grants') is not null, 'mcp grants table exists');
select t.assert(to_regclass('public.mcp_tokens') is not null, 'mcp tokens table exists');
select t.assert(to_regclass('public.mcp_audit_log') is not null, 'mcp audit log table exists');
select t.assert(
  has_table_privilege('authenticated', 'public.mcp_grants', 'select')
    and has_table_privilege('authenticated', 'public.mcp_tokens', 'select'),
  'signed-in users have select grants for own grants and tokens'
);
select t.assert(
  to_regprocedure('public.cleanup_mcp_expired()') is not null,
  'mcp expiry cleanup function exists'
);

rollback;
