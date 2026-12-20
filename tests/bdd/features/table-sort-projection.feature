@table-sort-projection
Feature: Stable sorting avoids duplicate immutable table representations
 Scenario: STP01 Repeated sorting preserves all cells while reusing unchanged canonical orders
  Given STP: a mixed table with header, widths, marks and list cells
  When STP: 120 native stable sorts alternate the two row orders
  Then STP: exact canonical content remains immutable and only the two unchanged representations are retained

 Scenario: STP02 Edits and metadata remain distinct from earlier sort projections
  Given STP: a table with a retained earlier canonical order
  When STP: a cell edit and a table metadata change occur
  Then STP: neither change reuses a stale canonical representation
