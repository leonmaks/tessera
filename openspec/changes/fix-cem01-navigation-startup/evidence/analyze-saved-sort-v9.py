import collections
import datetime
import json
from pathlib import Path
import zipfile

root = Path('openspec/changes/fix-cem01-navigation-startup/evidence/original-v9')
case = root / 'browser-artifacts/rich-block-table-views-per-7d92f-click-to-local-paint-budget'
raw = json.loads((case / 'attachments/sort-fad0385e0544f91ffcda5471cf2bc5edc69e5cf0.json').read_text(encoding='utf-8-sig'))
with zipfile.ZipFile(case / 'trace.zip') as archive:
    events = [json.loads(line) for line in archive.read('1-trace.trace').splitlines()]
before = [event for event in events if event.get('type') == 'before']
after = {event['callId']: event for event in events if event.get('type') == 'after'}
metric = [event for event in before if 'return m.end - m.start' in event.get('params', {}).get('expression', '')]
assert len(metric) == 120
returned = [after[event['callId']]['result']['value']['n'] for event in metric]
assert returned == raw['allClickToLocalPaintMs']
context = events[0]
exceeding = []
for index, measurement in enumerate(metric):
    if index < raw['warmup'] or returned[index] <= raw['budget']:
        continue
    prior_clicks = [event for event in before if event['startTime'] < measurement['startTime'] and event.get('method') == 'click']
    click = prior_clicks[-1]
    click_end = after[click['callId']]['endTime']
    approximate_wall = context['wallTime'] + click['startTime'] - context['monotonicTime']
    exceeding.append({'index': index, 'localClickToPaintMs': returned[index], 'metricCallId': measurement['callId'], 'clickCallId': click['callId'], 'clickApiStartMs': click['startTime'], 'clickApiDurationMs': click_end - click['startTime'], 'approximateClickApiStartUtc': datetime.datetime.fromtimestamp(approximate_wall / 1000, datetime.timezone.utc).isoformat()})
result = {
    'kind': 'Read-only existing failure trace triage; no new execution or repair',
    'metricValuesExactlyMatchRawAttachment': True,
    'warmup': raw['warmup'], 'measuredSamples': raw['samples'], 'budget': raw['budget'], 'max': max(returned[raw['warmup']:]),
    'traceEventTypes': dict(collections.Counter(event.get('type') for event in events)),
    'exceeding': exceeding,
    'conclusion': 'Six in-page local-paint values independently match trace return values and the failed assertion. No evidence of sample truncation, retry, or arithmetic/reporting mismatch.',
    'limitations': [
        'Click API timing includes actionability/protocol/trace overhead and is not the in-page local-paint measurement.',
        'Wall times are an approximate mapping through Playwright context clocks, not renderer CPU timestamps.',
        'This Playwright trace provides operations, snapshots, network and screenshots, not a renderer CPU profile or contemporaneous native commit for the late benchmark.',
        'The trace alone cannot distinguish sort CPU, React/render/layout, GC, scheduling or host pressure as the cause; no code fix is established.',
        'The preceding exploratory console dump stopped on a cp1252 UnicodeEncodeError while printing an arrow; the archive was read-only and no tests were executed. This script uses ASCII-safe JSON output.'
    ]
}
with (root / 'saved-sort-trace-analysis.json').open('x', encoding='utf-8') as output:
    json.dump(result, output, ensure_ascii=True, indent=2)
    output.write('\n')
print(json.dumps({'matches': True, 'max': result['max'], 'exceeding': exceeding}, ensure_ascii=True))
