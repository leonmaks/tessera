import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { Before, Given, When, Then } from '@cucumber/cucumber';
interface Contract { checks: { file: string; title: string }[]; steps: string[][] }
interface FoldingWorld { foldingContract?: Contract; foldingRuns?: { status: number; output: string }[] }
const contracts: Record<string, Contract> = {
  "Untouched confirmation reveals a newer canonical document": {
    steps: [
      ["GIVEN", "a folded multi-line block opened for editing without local content changes"],
      ["WHEN", "a newer foreign canonical document reaches that renderer and Ctrl+Enter ends the pass"],
      ["THEN", "the newer canonical document SHALL remain unchanged"],
      ["AND", "the folded preview SHALL show the newer first row with the stored preference retained"],
      ["AND", "the editor DOM and caret SHALL remain unchanged until the pass ends"],
    ],
    checks: [{ file: "tests/e2e/block-content-folding.spec.ts", title: "untouched folded confirmation reveals the delivered foreign document without replacing the open editor" }],
  },
  "Folding a parent leaves descendants visible": {
    "steps": [
      [
        "GIVEN",
        "a multi-line parent with a visible expanded child, a folded child and a visible grandchild"
      ],
      [
        "WHEN",
        "the parent's individual content control is activated"
      ],
      [
        "THEN",
        "only the parent's own surface SHALL become a one-row preview"
      ],
      [
        "AND",
        "every previously visible descendant SHALL remain visible with its previous content view preference"
      ],
      [
        "AND",
        "parentage, order and UUIDs SHALL remain unchanged"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "folded parent pass ends into a child without hiding descendants or overlapping their rows"
      }
    ]
  },
  "Revealing a tree retains individual content preferences": {
    "steps": [
      [
        "GIVEN",
        "the existing tree control hides descendants with different individual content preferences"
      ],
      [
        "WHEN",
        "that existing tree control reveals the descendants again"
      ],
      [
        "THEN",
        "those preferences SHALL still apply"
      ],
      [
        "AND",
        "no individual content preference SHALL have changed merely because of tree visibility"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "parent own folding retains visible children and their state; existing tree control stays independent"
      }
    ]
  },
  "Short leaf has only one presentation": {
    "steps": [
      [
        "GIVEN",
        "a short single-row leaf that fits its available width"
      ],
      [
        "WHEN",
        "the block is viewed"
      ],
      [
        "THEN",
        "its whole content SHALL be shown without an individual folding control"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "short, long and multiline own content use distinct indicators without graph writes"
      }
    ]
  },
  "Short parent still has no content folding control": {
    "steps": [
      [
        "GIVEN",
        "a short parent row that fits its width and has children"
      ],
      [
        "WHEN",
        "the parent is viewed"
      ],
      [
        "THEN",
        "no individual content folding control SHALL appear"
      ],
      [
        "AND",
        "the existing left tree control SHALL remain available independently"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "parent own folding retains visible children and their state; existing tree control stays independent"
      }
    ]
  },
  "Long single row is foldable": {
    "steps": [
      [
        "GIVEN",
        "one paragraph without an explicit break whose text exceeds the available width"
      ],
      [
        "WHEN",
        "the block is viewed in its folded preference"
      ],
      [
        "THEN",
        "one visual row SHALL be shown with a right-edge `arrow-right` control"
      ],
      [
        "AND",
        "activating that control SHALL show all text with wrapping in the available width"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "short, long and multiline own content use distinct indicators without graph writes"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "spaces and tabs retain actual first-row width and compact whitespace"
      }
    ]
  },
  "Multi-row content takes priority over horizontal overflow": {
    "steps": [
      [
        "GIVEN",
        "a block with multiple paragraphs or a hard break and a first row that also exceeds the width"
      ],
      [
        "WHEN",
        "the block is viewed folded"
      ],
      [
        "THEN",
        "its right-edge control SHALL use `chevron-down`"
      ],
      [
        "AND",
        "no second horizontal expansion control SHALL appear"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "short, long and multiline own content use distinct indicators without graph writes"
      }
    ]
  },
  "Internal rich containers are content rather than graph children": {
    "steps": [
      [
        "GIVEN",
        "a block with an internal list, quote, code block, table, columns, details, image or attachment"
      ],
      [
        "WHEN",
        "its content is classified for individual folding"
      ],
      [
        "THEN",
        "that content SHALL be foldable without requiring any graph child block"
      ],
      [
        "AND",
        "no structural block SHALL be created by folding"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "marked first row, empty first row, literal markup and internal containers use safe previews"
      }
    ]
  },
  "Marked first row remains marked": {
    "steps": [
      [
        "GIVEN",
        "a multi-line document beginning with supported bold, italic, highlight and styled text runs"
      ],
      [
        "WHEN",
        "it is folded"
      ],
      [
        "THEN",
        "those first-row runs SHALL retain their supported formatting"
      ],
      [
        "AND",
        "expanding SHALL restore the full original content and formatting"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "marked first row, empty first row, literal markup and internal containers use safe previews"
      }
    ]
  },
  "Opaque and nontext content remain identifiable": {
    "steps": [
      [
        "GIVEN",
        "a block starting with an unknown rich node, image or attachment"
      ],
      [
        "WHEN",
        "it is folded"
      ],
      [
        "THEN",
        "a readable first-row projection or an accessible node label SHALL identify its content"
      ],
      [
        "AND",
        "expanding and saving SHALL preserve the original node"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "empty opaque content stays identifiable and folding preserves opaque payloads byte for byte"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "multiline inline attachment and opaque labels fold to one logical row without changing payloads"
      }
    ]
  },
  "Initial empty row is not silently removed": {
    "steps": [
      [
        "GIVEN",
        "a document with an empty first paragraph followed by non-empty content"
      ],
      [
        "WHEN",
        "it is folded"
      ],
      [
        "THEN",
        "its preview SHALL retain the empty first row and a visible expansion control"
      ],
      [
        "AND",
        "expanding SHALL show the original empty row and following content"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "marked first row, empty first row, literal markup and internal containers use safe previews"
      }
    ]
  },
  "Markup stays inert in the compact surface": {
    "steps": [
      [
        "GIVEN",
        "content containing script-tag text"
      ],
      [
        "WHEN",
        "its compact preview is rendered"
      ],
      [
        "THEN",
        "that text SHALL remain inert and SHALL NOT create script or markup elements"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "marked first row, empty first row, literal markup and internal containers use safe previews"
      }
    ]
  },
  "Pointer expansion does not open the editor": {
    "steps": [
      [
        "GIVEN",
        "a folded block outside editing"
      ],
      [
        "WHEN",
        "its right-edge button is clicked"
      ],
      [
        "THEN",
        "the full content SHALL appear with `chevron-up` and current expanded accessibility state"
      ],
      [
        "AND",
        "no editing pass, caret activation or content save SHALL be initiated"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "short, long and multiline own content use distinct indicators without graph writes"
      }
    ]
  },
  "Keyboard activation targets the same button": {
    "steps": [
      [
        "GIVEN",
        "keyboard focus on the individual folding button"
      ],
      [
        "WHEN",
        "Enter or Space is pressed"
      ],
      [
        "THEN",
        "only that block's own content preference SHALL toggle"
      ],
      [
        "AND",
        "keyboard focus SHALL remain on its control"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "focused own button takes shortcut priority and retains focus through Enter and Space"
      }
    ]
  },
  "Editing without the menu has no folding button": {
    "steps": [
      [
        "GIVEN",
        "a folded read-only block with a right-edge content button"
      ],
      [
        "WHEN",
        "its text is activated for editing"
      ],
      [
        "THEN",
        "its entire content SHALL become editable and the content folding button SHALL be absent"
      ],
      [
        "AND",
        "the editor menu SHALL initially be hidden"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "edit override and editor menu preserve full text, caret and DOM identity"
      }
    ]
  },
  "Opening the menu preserves the full editing surface": {
    "steps": [
      [
        "GIVEN",
        "an editing pass over a block with a folded viewing preference"
      ],
      [
        "WHEN",
        "Ctrl+Shift+P opens the editor menu"
      ],
      [
        "THEN",
        "the menu SHALL occupy the existing full-width top row inside the block and retain its sticky behavior"
      ],
      [
        "AND",
        "editable text SHALL be laid out below the menu with its caret reachable"
      ],
      [
        "AND",
        "the content folding button SHALL remain absent"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "edit override and editor menu preserve full text, caret and DOM identity"
      }
    ]
  },
  "Closing the menu does not end the expansion override": {
    "steps": [
      [
        "GIVEN",
        "an active pass with the editor menu open"
      ],
      [
        "WHEN",
        "Ctrl+Shift+P closes the menu"
      ],
      [
        "THEN",
        "the entire content SHALL remain expanded and editable with its caret and DOM identity preserved"
      ],
      [
        "AND",
        "no content folding button SHALL appear until the pass ends"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "edit override and editor menu preserve full text, caret and DOM identity"
      }
    ]
  },
  "Leaving editing closes the menu and restores the content control": {
    "steps": [
      [
        "GIVEN",
        "a folded viewing preference and an editing pass with its menu open"
      ],
      [
        "WHEN",
        "the pass ends by commit or an outside click"
      ],
      [
        "THEN",
        "the menu SHALL disappear and the own-content preview SHALL return with its right-edge control"
      ],
      [
        "AND",
        "visible children SHALL retain their independent states and stay below the preview"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "folded parent pass ends into a child without hiding descendants or overlapping their rows"
      }
    ]
  },
  "One selected parent toggles only its own content": {
    "steps": [
      [
        "GIVEN",
        "one selected multi-line parent outside editing"
      ],
      [
        "WHEN",
        "Ctrl+Shift+Space is pressed"
      ],
      [
        "THEN",
        "its own content preference SHALL toggle"
      ],
      [
        "AND",
        "visible children SHALL retain their view preferences"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "view shortcut targets one selected block and ignores ambiguous selection and editing"
      }
    ]
  },
  "Editing and ambiguous selection do not receive the view shortcut": {
    "steps": [
      [
        "GIVEN",
        "editable text owns focus, or several blocks are selected, or the sole target is not foldable"
      ],
      [
        "WHEN",
        "Ctrl+Shift+Space is pressed"
      ],
      [
        "THEN",
        "no content or tree view preference SHALL be changed"
      ],
      [
        "AND",
        "the folding command SHALL NOT cancel the keyboard event"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "invalid view shortcut targets leave the keyboard event uncancelled and all preferences unchanged"
      }
    ]
  },
  "A folded block opens fully for editing and folds back afterwards": {
    "steps": [
      [
        "GIVEN",
        "a folded multi-line block"
      ],
      [
        "WHEN",
        "its text surface is activated, edited and the pass is ended"
      ],
      [
        "THEN",
        "editing SHALL show the entire content and preserve logical caret addressing"
      ],
      [
        "AND",
        "the resulting read-only surface SHALL return to its folded preference"
      ],
      [
        "AND",
        "any visible children SHALL remain in their own previous states"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "folded parent pass ends into a child without hiding descendants or overlapping their rows"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "a rejected pass-end save previews the retained draft and recovery persists it"
      }
    ]
  },
  "Autosave does not refold the editor": {
    "steps": [
      [
        "GIVEN",
        "an active editing pass over a block whose viewing preference is folded"
      ],
      [
        "WHEN",
        "automatic persistence succeeds while the pass remains open"
      ],
      [
        "THEN",
        "the whole editing surface SHALL remain open with its caret preserved"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "autosave and a rejected save retain the full recoverable editing draft"
      }
    ]
  },
  "A rejected save retains the recoverable draft": {
    "steps": [
      [
        "GIVEN",
        "a folded preference and an editing draft rejected by the worker"
      ],
      [
        "WHEN",
        "that editing pass ends"
      ],
      [
        "THEN",
        "the failure and recovery path SHALL remain visible through the existing save-status channel"
      ],
      [
        "AND",
        "any read-only preview SHALL use the retained draft without claiming it was saved"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "a rejected pass-end save previews the retained draft and recovery persists it"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "a delayed rejected ending cannot overwrite a newer draft in the same block"
      }
    ]
  },
  "Toggling never writes the graph": {
    "steps": [
      [
        "GIVEN",
        "a saved block and a captured graph revision, content and structure"
      ],
      [
        "WHEN",
        "its own-content view is toggled twice"
      ],
      [
        "THEN",
        "those graph values SHALL remain identical"
      ],
      [
        "AND",
        "zero graph commands or graph undo operations SHALL be emitted"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "short, long and multiline own content use distinct indicators without graph writes"
      }
    ]
  },
  "Old sessions and newly created blocks open fully": {
    "steps": [
      [
        "GIVEN",
        "a session without individual folding preferences or a newly created block"
      ],
      [
        "WHEN",
        "the page is opened"
      ],
      [
        "THEN",
        "those blocks SHALL default to full-content view"
      ],
      [
        "AND",
        "existing tree-collapse preferences SHALL retain their meaning"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "session restores own preferences and fullscreen override; old and invalid sessions degrade safely"
      }
    ]
  },
  "Reload restores live preferences independently": {
    "steps": [
      [
        "GIVEN",
        "folded and expanded content preferences, a separate collapsed tree and a fullscreen preference"
      ],
      [
        "WHEN",
        "the session is restored after navigation or reload"
      ],
      [
        "THEN",
        "live blocks SHALL recover those independent preferences"
      ],
      [
        "AND",
        "a restored editing pass SHALL still reveal its complete content"
      ],
      [
        "AND",
        "deleted block identities SHALL NOT prevent opening the page"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "restored draft opens fully and filters deleted own preferences independently of tree state"
      }
    ]
  },
  "Fullscreen temporarily reveals all own content": {
    "steps": [
      [
        "GIVEN",
        "a folded individual preference"
      ],
      [
        "WHEN",
        "the existing fullscreen control is opened and then closed"
      ],
      [
        "THEN",
        "fullscreen SHALL show the whole content with its existing scrolling behavior"
      ],
      [
        "AND",
        "closing SHALL restore the previous individual preference without changing tree state"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "session restores own preferences and fullscreen override; old and invalid sessions degrade safely"
      }
    ]
  },
  "Unavailable local storage does not block use": {
    "steps": [
      [
        "GIVEN",
        "local preference storage rejects a write"
      ],
      [
        "WHEN",
        "a block's individual content view is toggled"
      ],
      [
        "THEN",
        "the in-memory preference SHALL still apply and editing SHALL remain available"
      ],
      [
        "AND",
        "no graph write SHALL be used to persist that preference"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "remote content refreshes preview and unavailable local storage does not block toggling"
      }
    ]
  },
  "Invalid restored preferences fall back safely": {
    "steps": [
      [
        "GIVEN",
        "a stored session with malformed individual preference data"
      ],
      [
        "WHEN",
        "restoration validates it"
      ],
      [
        "THEN",
        "the editor SHALL open with safe default view state"
      ],
      [
        "AND",
        "stored graph content SHALL NOT be changed or removed"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "session restores own preferences and fullscreen override; old and invalid sessions degrade safely"
      }
    ]
  },
  "A short row becomes long after a resize": {
    "steps": [
      [
        "GIVEN",
        "a folded preference for one logical row that currently fits"
      ],
      [
        "WHEN",
        "the available width shrinks until the text no longer fits"
      ],
      [
        "THEN",
        "its `arrow-right` control SHALL appear and the folded preference SHALL apply"
      ],
      [
        "AND",
        "widening until it fits SHALL show the whole row without a control"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "width, font, zoom and indentation remeasure own overflow and wrap unbroken text"
      }
    ]
  },
  "Zoom and indentation remeasure rather than truncate by character count": {
    "steps": [
      [
        "GIVEN",
        "rich first-row runs with different widths and font sizes"
      ],
      [
        "WHEN",
        "UI zoom, nesting depth or sidebar width changes"
      ],
      [
        "THEN",
        "control availability SHALL follow the actual resulting content width"
      ],
      [
        "AND",
        "a fully fitting row SHALL NOT become foldable solely because a button occupied space"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "font width changes remeasure the same row and preserve preference without a button feedback loop"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "width, font, zoom and indentation remeasure own overflow and wrap unbroken text"
      }
    ]
  },
  "A remote edit refreshes the existing preview": {
    "steps": [
      [
        "GIVEN",
        "a folded block receiving a newer authoritative content snapshot"
      ],
      [
        "WHEN",
        "the renderer applies that snapshot through its existing revision-aware path"
      ],
      [
        "THEN",
        "the preview and classification SHALL reflect the new content without changing its preference"
      ],
      [
        "AND",
        "any stale children resource SHALL follow authoritative reload before displaying a new order"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "remote content refreshes preview and unavailable local storage does not block toggling"
      }
    ]
  },
  "Long unbroken text stays reachable": {
    "steps": [
      [
        "GIVEN",
        "one long URL or unbroken token wider than the page"
      ],
      [
        "WHEN",
        "its own content is expanded"
      ],
      [
        "THEN",
        "the complete text SHALL wrap and remain readable"
      ],
      [
        "AND",
        "the document pane SHALL NOT acquire a horizontal scrollbar"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "width, font, zoom and indentation remeasure own overflow and wrap unbroken text"
      }
    ]
  },
  "Bold survives leaving the block": {
    "steps": [
      [
        "GIVEN",
        "the block's individual content preference is full view"
      ],
      [
        "WHEN",
        "bold formatting is applied to a selection and the editing pass ends"
      ],
      [
        "THEN",
        "the read-only surface renders that run with computed font-weight of at least 600"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "supported marked text and hard breaks survive edit exit, compact viewing and full recovery"
      }
    ]
  },
  "Line breaks survive leaving the block": {
    "steps": [
      [
        "GIVEN",
        "the block's individual content preference is full view"
      ],
      [
        "WHEN",
        "a multi-line block leaves the editing pass"
      ],
      [
        "THEN",
        "the read-only surface renders the same number of visible lines with a hard break"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "supported marked text and hard breaks survive edit exit, compact viewing and full recovery"
      }
    ]
  },
  "Markup typed into a block stays literal text": {
    "steps": [
      [
        "GIVEN",
        "a block in either individual content view"
      ],
      [
        "WHEN",
        "a block's content contains script-tag markup"
      ],
      [
        "THEN",
        "the read-only surface presents it as inert text without creating elements from it"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "supported marked text and hard breaks survive edit exit, compact viewing and full recovery"
      }
    ]
  },
  "Compact viewing never changes the rich document": {
    "steps": [
      [
        "GIVEN",
        "a multi-line rich block in full view"
      ],
      [
        "WHEN",
        "it is folded, expanded and re-activated without an edit"
      ],
      [
        "THEN",
        "the persisted document SHALL remain byte-for-byte unchanged"
      ],
      [
        "AND",
        "full view SHALL recover every line and supported mark"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "empty opaque content stays identifiable and folding preserves opaque payloads byte for byte"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "supported marked text and hard breaks survive edit exit, compact viewing and full recovery"
      },
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "pass mutation capture preserves native input, clipboard, history, list keymaps and toolbar changes"
      }
    ]
  },
  "Entering a child from a parent pass with the shown menu keeps the parent's height": {
    "steps": [
      [
        "GIVEN",
        "an editing pass over a multi-line parent block with children and the editor menu shown, and the parent's individual content preference is full view"
      ],
      [
        "WHEN",
        "the primary button clicks one of its child blocks below"
      ],
      [
        "THEN",
        "the parent renders read-only at the full height of all its lines — its read surface is not clipped to one line height"
      ],
      [
        "AND",
        "every child row sits entirely below the parent's painted content, covering nothing"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/editor-menu.spec.ts",
        "title": "editor menu: entering a child from a parent pass with the shown menu keeps the parent full height"
      }
    ]
  },
  "The outside-click exit with the shown menu keeps the same geometry": {
    "steps": [
      [
        "GIVEN",
        "an editing pass over a multi-line block with the editor menu shown and its individual content preference is full view"
      ],
      [
        "WHEN",
        "the primary pointer button is pressed on empty page space outside the block's wrap"
      ],
      [
        "THEN",
        "the read-only block keeps the full height of all its lines after the pass ends"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/editor-menu.spec.ts",
        "title": "editor menu: the outside-click exit with the shown menu keeps the same geometry"
      }
    ]
  },
  "No clipped read surface remains anywhere on the page after a pass switch": {
    "steps": [
      [
        "GIVEN",
        "nested blocks several levels deep where an ancestor holds the editor menu shown and every block's individual content preference is full view"
      ],
      [
        "WHEN",
        "the primary button clicks a block in another branch of the tree"
      ],
      [
        "THEN",
        "every row on the page satisfies its own content height — no read surface reports content taller than its visible box, and no two rows overlap vertically"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/editor-menu.spec.ts",
        "title": "editor menu: no clipped or overlapping row remains anywhere after a cross-branch switch"
      }
    ]
  },
  "Toggling the menu inside a pass keeps the editing surface": {
    "steps": [
      [
        "GIVEN",
        "an editing pass over a block with the caret placed in typed text"
      ],
      [
        "WHEN",
        "Ctrl+Shift+P shows the menu and then hides it again"
      ],
      [
        "THEN",
        "the editing surface keeps the same DOM element and the caret stays where it was"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "edit override and editor menu preserve full text, caret and DOM identity"
      }
    ]
  },
  "Returning to a folded preference keeps children below the preview": {
    "steps": [
      [
        "GIVEN",
        "a multi-line parent with a folded viewing preference and visible children"
      ],
      [
        "WHEN",
        "its editing pass ends by activating one of those children"
      ],
      [
        "THEN",
        "the parent's own read surface SHALL occupy one preview row"
      ],
      [
        "AND",
        "every visible child SHALL start below that row with no overlap"
      ],
      [
        "AND",
        "expanding the parent SHALL restore full height without clipping or covering children"
      ]
    ],
    "checks": [
      {
        "file": "tests/e2e/block-content-folding.spec.ts",
        "title": "folded parent pass ends into a child without hiding descendants or overlapping their rows"
      }
    ]
  }
};
const runs = new Map<string, { status: number; output: string }>();
Before({ tags: '@block-content-folding' }, function (this: FoldingWorld, { pickle }) {
  const contract = contracts[pickle.name];
  assert.ok(contract, `Missing normative scenario mapping: ${pickle.name}`);
  this.foldingContract = contract;
});
Given(/^individual content setup: (.*)$/, function (this: FoldingWorld, text: string) {
  assert.ok(this.foldingContract!.steps.some(step => step[1] === text));
});
When(/^individual content action: (.*)$/, { timeout: 120000 }, function (this: FoldingWorld, text: string) {
  const contract = this.foldingContract!;
  assert.ok(contract.steps.some(step => step[1] === text));
  this.foldingRuns = [];
  for (const check of contract.checks) {
  const key = `${check.file}:${check.title}`;
  let result = runs.get(key);
  if (!result) {
    const pattern = check.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
    const run = spawnSync(process.execPath, [cli, 'test', '--config', 'playwright.config.ts', check.file, '--grep', pattern, '--retries=0'], { windowsHide: true, encoding: 'utf8', timeout: 110000 });
    const output = `${run.stdout}\n${run.stderr}`;
    assert.match(output, /Running 1 test/, `Mapped shipped check did not execute: ${key}\n${output}`);
    result = { status: run.status ?? -1, output }; runs.set(key, result);
  }
  this.foldingRuns.push(result);
  }
});
Then(/^individual content outcome: (.*)$/, function (this: FoldingWorld, text: string) {
  assert.ok(this.foldingContract!.steps.some(step => step[1] === text));
  assert.ok(this.foldingRuns?.length);
  for (const result of this.foldingRuns) { assert.equal(result.status, 0, result.output); assert.match(result.output, /1 passed/); }
});
