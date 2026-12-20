begin;
select plan(8);

select has_table('public', 'mcp_clients', 'mcp clients table exists');
select has_table('public', 'mcp_auth_requests', 'mcp auth requests table exists');
select has_table('public', 'mcp_grants', 'mcp grants table exists');
select has_table('public', 'mcp_tokens', 'mcp tokens table exists');
select has_table('public', 'mcp_audit_log', 'mcp audit log table exists');
select has_table_privilege('authenticated', 'public.mcp_grants', 'select', 'signed-in users can read their grants');
select has_table_privilege('authenticated', 'public.mcp_tokens', 'select', 'signed-in users can read their tokens');
select has_function('public', 'cleanup_mcp_expired', 'mcp expiry cleanup function exists');

rollback;
