# New test assertion classified session state as durable state

The additional actual OPFS worker timestamp check inserts/edits a block, replays the same operation, closes the worker-owned runtime and reopens the same graph. Durable pages/blocks/revision, UUIDs and both timestamp values matched exactly. The final whole-editor-snapshot equality failed solely because canUndo became false after reopen; observed canUndo was true. Outliner history is explicitly session-local and this is intended existing behavior.

Repair the new assertion to compare every durable field exactly and explicitly assert the intended session-history reset. Retain complete snapshot equality for idempotent replay/read in the same session. No production changes, fixture data, tolerances, timeouts, seeds or database baselines are required. Preserve the original failure log and trace; independent POST reviewer assesses this classification before the test-only repair.
