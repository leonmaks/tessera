# Verification environment

The initial restricted-shell parity and repository verification runs reached pinned native and browser parity tests. The sandbox-specific Windows user profile denied the required browser/native environment and pnpm could not resolve its pinned upstream runner from the host cache or via DNS. Both runs were stopped after these failures and their partial logs retained. Rerun the exact required commands under the normal approved host environment. The pinned baseline, adapter, fixtures, expectations and source are unchanged.
