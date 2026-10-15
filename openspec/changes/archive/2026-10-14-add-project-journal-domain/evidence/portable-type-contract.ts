import type { ProjectJournalPlan } from '../../../../packages/domain/src/index.js';
import type { OutlinerCompositionInput } from '../../../../packages/outliner/src/index.js';
export function adapt(plan: ProjectJournalPlan): OutlinerCompositionInput { const { baseRevision, ...input } = plan; return input; }
