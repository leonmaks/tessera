# Spec Delta

## Purpose

Define pure typed command planning for shared project and event data before authoritative runtime and renderer integration.

## ADDED Requirements

### Requirement: Project plans validate hierarchy and schema
Project planning SHALL preserve UUIDs/content, enforce one-parent acyclic hierarchy, collision-safe schema and page names, and produce no graph mutation while planning.

#### Scenario: PD01 Rejected cyclic reparent
- **WHEN** a plan reparents a project beneath its descendant
- **THEN** it SHALL reject without changing facts or unrelated relationships

### Requirement: Shared event plans preserve canonical ownership
Event planning SHALL validate kind/title/real date/local time, unique many-to-many typed project references, canonical field roots and existing task facets. Membership changes SHALL NOT copy content or change its structural ownership.

#### Scenario: PD02 Several project links share one event
- **WHEN** one event is associated with two valid projects
- **THEN** its plan SHALL address one event UUID and unique typed links without duplicating any content blocks

### Requirement: Explicit bootstrap and promotion are atomic plans
First mutation SHALL include compatible schema definitions and user effects in one plan. Conflicts SHALL reject the entire plan. Supported note promotion SHALL preserve existing content identities.

#### Scenario: PD03 Incompatible reserved definition
- **WHEN** a first mutation encounters an incompatible reserved schema identity
- **THEN** no partial schema or user entity SHALL be planned for commit


### Requirement: Project identities names and positions are explicit
Planning SHALL reject ordinary page-title collisions, preserve existing project content and UUIDs when renaming or reparenting, validate the requested sibling position, and support initiative-to-project promotion without new content ownership.

#### Scenario: PD04 Project names and promotion preserve identity
- **GIVEN** an initiative and another live ordinary page with a colliding title
- **WHEN** rename, reparent or promotion is planned
- **THEN** collision or invalid placement SHALL reject without effects, while supported promotion SHALL change only the direct subtype and preserve its UUID and content

### Requirement: Membership changes have exact set semantics
Project memberships SHALL be unique typed references to live project or initiative nodes. Replacement SHALL retract removed values, preserve unchanged values and all content, and produce no relationship effects for identical sets.

#### Scenario: PD05 Removing one membership preserves other links and content
- **GIVEN** an event linked to A and B
- **WHEN** its desired membership is B, or empty
- **THEN** the plan SHALL remove only the absent references without structural steps, and a repeated identical request SHALL have no reversible effects

### Requirement: Calendar values are semantic and local
Every event SHALL have a real canonical calendar recording date. Optional local time SHALL be a literal HH:mm value, with explicit clearing allowed. Planning SHALL NOT reinterpret values through a host timezone or alter content identities.

#### Scenario: PD06 Impossible date rejects and local time remains literal
- **WHEN** creation or correction includes an impossible date, or valid date 2031-03-19 and time10:30
- **THEN** invalid input SHALL reject, and valid values SHALL remain exactly2031-03-19 and10:30 without content moves

### Requirement: Event templates have one canonical owner
Event creation SHALL allocate explicit unoccupied non-reserved UUID seeds for its page and field roots/bodies. The displayed title MAY repeat; the stored page title SHALL choose the first free readable suffix in the ordinary-page namespace. Meeting notes and minutes SHALL have distinct labelled roots. Task creation SHALL initialize existing task status semantics.

#### Scenario: PD07 Duplicate displayed titles create distinct planned identities
- **GIVEN** a live event with displayed title Planning
- **WHEN** another meeting is planned with the same displayed title
- **THEN** its explicit UUID and owned fields SHALL be independent, its stored title SHALL be the first free readable variant, and its displayTitle SHALL remain Planning

### Requirement: Participants are typed unique ordinary-page references
Only meetings SHALL accept participant values. Participants SHALL be deduplicated UUID references to live ordinary pages, with journal-day pages and missing entities rejected. Labels SHALL NOT be stored as participant string copies.

#### Scenario: PD08 Repeated participant yields one reference
- **GIVEN** a live participant page U
- **WHEN** meeting participants are set to U twice
- **THEN** the plan SHALL contain one typed reference to U and no copied label, while invalid targets SHALL reject the whole plan

### Requirement: Kind promotion retains notes
Only note-to-meeting or note-to-task conversion SHALL be supported. Conversion SHALL preserve the existing page, notes roots, bodies and text; a meeting adds minutes fields and a task adds task status. Other conversions SHALL reject without output effects.

#### Scenario: PD09 Promote note without recreating notes
- **GIVEN** a note with canonical owned notes
- **WHEN** meeting or task promotion is planned
- **THEN** existing notes SHALL retain their identities, only new required fields/facets SHALL be added, and unsupported conversions SHALL reject

### Requirement: Legacy promotion plans a semantic move
Promoting a live legacy block subtree SHALL create one new note owner and notes root then move the original subtree semantically. Planning SHALL NOT copy text, documents, descendant UUIDs or manufacture structural order tokens.

#### Scenario: PD10 Original subtree is addressed by one move
- **GIVEN** a live legacy root B with descendants
- **WHEN** a note promotion is planned
- **THEN** the plan SHALL move B under its new canonical notes root without creating replacement B or descendant blocks

### Requirement: Task event rules reuse task bindings
Task event planning SHALL use existing task bindings, configured cycles with at least two unique statuses, unknown-current-status rejection, and daily repeat Todo/next-date semantics. Optional facet null clearing, real-calendar validation and non-repeating completion Done SHALL be additive event rules; legacy commands SHALL remain unchanged. Recording date SHALL never be altered by completion.

#### Scenario: PD11 Completion and configured cycle preserve event identity
- **GIVEN** a daily task scheduled on2032-02-28 and recorded on another date
- **WHEN** completion is planned
- **THEN** the same UUID SHALL receive Todo and schedule2032-02-29 together, with recording date and content unchanged
- **AND** a cycle with duplicate, fewer-than-two or unknown-current statuses SHALL reject

### Requirement: Planning stays pure and supports atomic inline topics
A plan SHALL be immutable semantic data based on one immutable worker snapshot revision; it SHALL NOT commit, store graph authority or import platform dependencies. Inline topic creation plus association SHALL be one plan, whose errors produce no partially applied data. Runtime SHALL remain responsible for revision recheck, receipt, transaction and publication.

#### Scenario: PD12 Inline topic and link are one immutable plan
- **GIVEN** a saved event and no project named New Topic
- **WHEN** an initiative and its event association are planned
- **THEN** one plan SHALL contain the initiative and typed link, leaving the input graph untouched and exposing no mutation port
