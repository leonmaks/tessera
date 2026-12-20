@rts216-identity-restoration
Feature: Personal table filters start only after workspace initialization
 Scenario: RTS216-ID Retain the complete predicate after delayed identity initialization and reload
  Given RTS216: graph content arrives before its identity response
  When RTS216: initialization finishes and a numeric filter is applied and the page reloads
  Then RTS216: no unscoped editor was exposed and the predicate controls and filtered rows are restored without graph writes

 Scenario: RTS216-LEGACY Keep filtering usable when the host does not support workspace identity
  Given RTS216: the host explicitly reports unsupported workspace identity
  When RTS216: initialization finishes and a filter is applied and cleared
  Then RTS216: session-only controls remain usable and canonical graph content is unchanged
