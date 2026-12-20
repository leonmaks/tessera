# Inherited long-path accounting
Fresh independent review repeated enumeration with core.longpaths=true and found23 historical stage2 archive artifacts omitted by the initial Windows Git enumeration. The original14194-entry baseline and historical integrity report are unchanged.

Every extra current path maps deterministically from the stage2 relocation record's newRoot to oldRoot, and its bytes match immutableFiles. The relocation record SHA256 is90b1483b3223f4736719cfa89bf43ded7cf1b9bfaa37547154cf6b4c2403219c, exactly the value frozen at this task's start. inherited-longpaths.json records that proof chain and grants no edit authority. CURRENT_PHASE adds only the23 exact accounting entries; production/test scope and BASE_COMMIT do not change.

The complete integrity audit uses explicit long-path enumeration and a32MiB output buffer, checks the original baseline plus this proven supplement and writes integrity-complete.json. Historical outside:[] did not describe complete long-path enumeration; it must not be used alone as the final scope proof. No archived artifact is repaired or modified by this accounting correction.
