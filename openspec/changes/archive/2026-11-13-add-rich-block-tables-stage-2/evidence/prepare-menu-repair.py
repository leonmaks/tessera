from pathlib import Path
import json,hashlib,shutil
b=Path('openspec/changes/add-rich-block-tables-stage-2/evidence');base=b.parent
def read(p):return Path(p).read_bytes().decode()
def write(p,s):Path(p).write_bytes(s.encode())
main=read('apps/web/src/main.tsx');old='menu: <>{tableViews.panels}{editorMenu}</>, host: mutationHost';new='menu: tableViews.hasTables ? <>{tableViews.panels}{editorMenu}</> : editorMenu, host: mutationHost';assert main.count(old)==1
write(b/'proposed-menu-repair-main.tsx.txt',main.replace(old,new))
tests=read('tests/e2e/rich-block-table-views.spec.ts')+'''
test('RTS229 non-table journal menu closes its frame surface on Escape without replacing the editor',async({page})=>{
 const d=new ProjectJournalDriver(page);await d.go('/');const root=(await d.legacy({kind:'journal.open',date:'2042-06-10'})).focus!,parent=(await d.legacy({kind:'block.insert',parent:root,content:'Menu parent'})).focus!,id=(await d.legacy({kind:'block.insert',parent,content:'Plain child'})).focus!;await d.go('/journal/2042-06-10');const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly').click();const editor=host.locator('.rich-block[contenteditable=true]');await expect(editor).toBeFocused();const before=await d.snapshot();await editor.evaluate(el=>Reflect.set(window,'__stage2PlainMenuEditor',el));
 await expect(host.locator('.rich-block-wrap--menu')).toHaveCount(0);await editor.press('Control+Shift+p');await expect(host.getByRole('toolbar')).toBeVisible();await expect(host.locator('.rich-block-wrap--menu')).toHaveCount(1);await editor.press('Escape');await expect(host.getByRole('toolbar')).toHaveCount(0);await expect(host.locator('.rich-block-wrap--menu')).toHaveCount(0);await expect(editor).toBeFocused();expect(await editor.evaluate(el=>Reflect.get(window,'__stage2PlainMenuEditor')===el)).toBe(true);expect(await d.snapshot()).toEqual(before);
});
'''
write(b/'proposed-menu-repair-e2e.ts.txt',tests)
write(b/'menu-frame-RCA.md','''# Required retained editor-menu failure and narrow repair

final-6 passed all three fixed budgets, six desktop cases, stage2 BDD33/135, stage1 BDD43/175 and both table functional suites54+88. The retained suite failed1/108: editor-menu.spec.ts nested journal Escape closes toolbar and preserves focus, but leaves rich-block-wrap--menu. This failure remains a failure; no later parity/verify commands ran.

Root cause is the stage2 BasicBlockView editing.menu integration in main.tsx: wrapping tableViews.panels and nullable editorMenu in an unconditional React fragment makes the menu prop truthy even when both contain no elements. BasicBlockView derives its frame class from that prop's truthiness. The non-basic branch derives it directly from menuOpen, explaining the journal-only failure. The previous-phase BasicBlockView and existing failing retained regression stay read-only and unchanged.

Exact repair changes one main.tsx expression: provide the fragment only when tableViews.hasTables; otherwise pass editorMenu directly, preserving null for a closed non-table menu. No table validation, proof, sorting, native input, saved-history, storage or worker behavior changes. Add an owned RTS229 nested non-table journal regression that asserts initial closed appearance, open/close class, toolbar, stable editor identity/focus and unchanged graph. Strengthen existing RTS229 BDD with the same observable contract. Fresh PRE and actual machine PRE precede production. Scope remains30files, one approved inherited promotion and11451 unchanged dependencies. Complete acceptance must rerun on a new freeze, including unchanged budgets. Preserve all final-6 reports and the trace.
''')
control=read('docs/phase-control/CURRENT_PHASE.md').replace('PHASE_STATUS: IMPLEMENTATION','PHASE_STATUS: PLANNING',1);write(b/'proposed-menu-repair-control.md',control)
collector=read(b/'collect-acceptance.py').replace('complete-ui-inventory-r9.json','complete-ui-inventory-r10.json');write(b/'proposed-menu-repair-collector.py',collector)
for file in [base/'bdd/rich-block-tables-stage-2.feature',base/'specs/editor-ui/spec.md',Path('tests/bdd/features/rich-block-tables-stage-2.feature')]:
 s=read(file)
 # The added observable assertion belongs to RTS229, not a new scenario or binding.
 lines=s.splitlines(keepends=True);start=next(i for i,line in enumerate(lines) if 'Scenario: RTS229' in line);end=next((i for i in range(start+1,len(lines)) if 'Scenario:' in lines[i]),len(lines));insert=end
 while insert>start+1 and not lines[insert-1].strip():insert-=1
 eol='\r\n' if '\r\n' in s else '\n';indent='    ' if 'tests/bdd/' in str(file).replace('\\','/') or '/bdd/' in str(file).replace('\\','/') else ''
 assertion=indent+'And RTS: non-table journal menu closure SHALL restore the existing frame appearance and preserve editor focus and identity'+eol
 # Main spec Gherkin steps use - **THEN** rather than executable RTS syntax.
 if '/specs/' in str(file).replace('\\','/'):assertion='- **AND** non-table journal menu closure SHALL restore the existing frame appearance and preserve editor focus and identity'+eol
 lines.insert(insert,assertion);write(file,''.join(lines))
write('tests/e2e/rich-block-table-views.spec.ts',tests)
write(base/'design.md',read(base/'design.md')+'\nRetained-menu repair: a BasicBlockView editing.menu prop must remain null when a non-table editor menu is closed. Avoid unconditional empty React fragments; table panels remain present only for actual tables. The existing nested journal surface contract and a new owned RTS229 regression both remain mandatory. Scope/validation rules unchanged; fresh PRE and actual machine PRE precede the exact one-expression production repair.\n')
print('Prepared exact one-expression source proposal and installed owned regression before production; no production written.')
