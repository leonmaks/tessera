# Review of saved and consecutive undo

The R2 reviewer found two distinct integration defects. New BDD fixtures reproduced both. The saved block-menu operation restored the worker document but left the same keyed editor showing the obsolete section. Two local Undo gestures removed both sections in the live editor, but explicit save still replayed an obsolete section as a history checkpoint. The observed revision was seven, where only one earlier typing write should advance it to five.

The repair stays in the original renderer scope. For the saved block action, compare the worker's prior and restored block content and only end the still-current original pass if the content changed and no later draft is pending. For local undo, prune staged content when the current canonical draft equals an acknowledged document or a queued predecessor. Revalidate queue/head identity after any awaited checkpoint write.

The replay test delays only the idle timer and explicitly commits after the two local undo gestures. A subsequent ordinary graph Undo must revert the typing and cannot reintroduce either section. Both the named and Ctrl+Z routes are covered.
