# Pre-move checker correction

Before any archive move or checker execution, static review found the checker must strip the blank separator after the delta header, matching the already verified sync algorithm. V2 changes only that body extraction. The original unexecuted checker and first draft manifest are preserved. Regenerate the final relocation manifest including both checker versions and the draft. This is archive verification tooling only; production, tests, thresholds and all acceptance evidence remain unchanged.
