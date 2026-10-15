@project-journals @runtime-carrier
Feature: Authoritative shared journal runtime
  Events have one canonical owner in the graph, independent of the views that display them.
  These runtime outcomes accompany the original UI examples, which remain required at phase07.

  Scenario: PR01 Canonical capture commits once
    Given a ready graph with no project schema
    When a dated note is captured with explicit event notes and body UUIDs
    Then its page notes root and body must be visible at one new revision

  Scenario: PR02 Lost ACK restart conflict and reversed creation
    Given a committed capture whose acknowledgement was lost
    When its exact operation is replayed after worker restart
    Then the original event and body must exist once without another revision
    And a changed payload with its operation identity must reject without mutation

  Scenario: PR03 Shared projections retain one identity
    Given one meeting with saved notes linked to projects A and B
    When the general journal and both project journals are read
    Then all journals must reference the same event and canonical saved body
    And reading must leave the graph revision unchanged

  Scenario: PR04 Foreign input remains recovery-only
    Given a foreign pending capture with a latest draft matching a live UUID in this graph
    When its session is restored against this graph
    Then the complete draft must remain copyable but cannot receive focus or automatic flush

  Scenario: PR05 Initialization identity survives reopen
    Given a new graph file without runtime identity
    When runtime readiness is obtained and the file is reopened
    Then the same graph UUID and revision one must be returned without feature schema

  Scenario: PR06 Roots and global history constraints are protected
    Given project A was moved to root and a foreign operation made B its child
    When undo would place A beneath B
    Then the cyclic inverse must reject without changing facts revision or history

  Scenario: PR07 Invalid and late frames cannot replace a context
    Given a confirmed event context and a newer request for another event
    When a late old-scope reply and a foreign graph reply arrive
    Then the confirmed immutable context must remain without another graph publication

  Scenario: PR06 Event title inverse preserves a foreign ordinary page
    Given an event was renamed and a foreign page occupies its former title
    When undo would restore the occupied event title
    Then the colliding inverse must reject and retain the event title foreign page and history

  Scenario: PR08 A damaged project hierarchy cannot be returned as a valid tree
    Given stored project parent references form a cycle
    When the project tree and descendant journal are read
    Then both projections must reject without changing the accessible canonical pages

  Scenario: PR08 Date roles limits and legacy ownership are coherent
    Given a task recorded scheduled and due on the same date
    When its dated journal projection is read
    Then one event date row must carry Recorded Start and Due roles without a day write

  Scenario: PR09 Browser adoption uses the authoritative SQL core
    Given a prototype SQLite page with exact title bytes and revision seven
    When the browser adapter adopts the page and reopens its storage
    Then the original UUID title and revision eight must persist without repeated adoption

  Scenario: PR10 Topics and task completion commit as one operation
    Given a saved event without the new topic
    When a new initiative is created and linked to that event
    Then the initiative and association must appear together at one new revision

  Scenario: PR11 Failed persistence retains facts history and queue
    Given a ready owner with an injected precommit storage failure
    When capture fails and the same operation is retried after storage recovery
    Then the failed attempt must leave no partial data and the retry must commit once

  Scenario: PR12 Old ACK and storage failure retain latest text
    Given a pending capture and a newer document of its body UUID
    When the old acknowledgement arrives and session storage throws
    Then the newer document must remain once and persistence failure must retain the memory payload

  Scenario: PR13 Stale unlink preserves a newly added association
    Given removal of A became stale after C was added to an event linked to A and B
    When the same removal intent is retried against the refreshed revision
    Then only A must be removed while B C and canonical content remain
    And removing the absent valid association again must commit nothing

  Scenario: PR07 Legacy host queries retain their result shape
    Given a real editor host and a reused client with searchable content
    When both clients search through the retained request method
    Then both must receive the same canonical block without a graph commit
