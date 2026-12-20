# Diagnostic review V1: DENY before execution

Fresh read-only reviewer `/root/sort_profile_v1_review`,2026-11-14. Identity self-attested: Codex/GPT-6-based agent, exact serving build unknown (requested interface gpt-6-astra). No files, tests, probes, browsers or gates changed/executed. Not PRE/POST.

Blocker: run-profile-v1.ps1 writes STOPPED receipts but never explicitly exits nonzero; a failed benchmark followed by a successful observation check may therefore return success to the shell. Sampler WaitForExit(false) is ignored and completeness is checked before the sample stream is finalized. Require explicit failure exit, confirmed sampler shutdown (or recorded incomplete cleanup), and checking finalized data.

The suffix-anchored selector, original120 operations/20 warmups/300ms maximum/600000ms timeout and zero retries remain intact. Instrumentation is diagnostic only. Re-review after repair can conditionally permit one invocation subject to no-browser probe/native preflight. V1 was not executed.

SHA-256 under this evidence directory:

- observe-sort-v1.cjs:03E86F8F323A4195C035E66BD823085E87CE818EF556A661895D94FD0FBC1CF7
- probe-sort-v1.cjs:81C9944D42F1E8DCFD34AC89E789E02EC01D090561492307F37857C4BD4B8BFC
- check-profile-v1.cjs:471DCC8C7489E3D5101A177819DDE1F0117DF15836A2065BF8191F91675EFB98
- run-profile-v1.ps1:114CA3FC5D6AEA5EF200A0845536418A486AC914A944C05B19C7C3129A765BA1
- sample-commit-v1.ps1:E607F814E4FB5533EDDC0CA70B4967B504912AF9AE6D39F0ECBC6FDA21FECD79
- commit-native-v4.cs:F215A51EBDDE72F5D754FCEC9530844D4E27516ECF29AB01B44CA04E1021E093
