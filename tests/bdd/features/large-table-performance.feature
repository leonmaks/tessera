@large-table-performance
Feature: Large table editing keeps its original fixed budgets
 Scenario: CEM05 Large table opens types and pastes within unchanged budgets
  Given LTP: the original fixed 100 by 20 mixed table fixture
  When LTP: mount native typing and the original paste are measured
  Then LTP: the original assertions pass without retries or relaxed thresholds

 Scenario: CEM08 Native mount retains all table semantics with shared default attrs
  Given LTA: immutable native table input with defaults widths spans headers lists and opaque nodes
  When LTA: the editor constructs the native document
  Then LTA: native and canonical content match and the input remains unchanged

 Scenario: CEM09 Native empty section rows preserve canonical text and settlement
  Given LTA: nonempty and empty-only native sections contain new empty paragraphs
  When LTA: canonical publication materializes the existing schema defaults
  Then LTA: exact content and text distinguish nonempty saves from empty-leaf settlement
