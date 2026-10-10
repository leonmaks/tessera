## ADDED Requirements

### Requirement: Portable desktop deployment keeps its own state

A desktop launch started through a portable launcher SHALL keep both the application profile and the graph inside
the deployment folder, in a location outside the runtime installation directory, instead of the operating-system
default profile location. The launcher SHALL NOT overwrite a graph or profile location the caller already selected.
When the selected location cannot be created or opened for writing, the application SHALL report the failure with
the path it tried to use and SHALL NOT silently fall back to the default profile location.

#### Scenario: Portable first launch on Linux

- **GIVEN** an unpacked Linux x86_64 desktop distribution placed in a directory the ordinary user may write to,
  with no `$HOME/.config/Tessera` profile present
- **WHEN** the user starts the application through the portable launcher
- **THEN** the graph and the application profile SHALL be created inside that deployment folder
- **AND** the data-location action SHALL report the graph path inside that folder

#### Scenario: Replacing the runtime preserves portable state

- **GIVEN** a portable deployment whose graph contains saved pages and blocks
- **WHEN** the runtime installation directory is replaced by another build and the application is started again
  through the portable launcher
- **THEN** the same graph UUIDs, content, hierarchy and committed revision SHALL be available
- **AND** no graph file SHALL have been copied, migrated or deleted by the replacement

#### Scenario: Unwritable data location is refused, not bypassed

- **GIVEN** a portable deployment whose graph directory cannot be created, because the path it must live under is not
  a writable directory
- **WHEN** the application starts through the portable launcher
- **THEN** the failure SHALL be reported with a message naming the path it tried to use
- **AND** no graph SHALL be open, in particular none under the operating-system default profile location

### Requirement: Desktop client does not trade process isolation for a launch

On a host where the operating system provides no usable sandbox mechanism for the packaged client, the shipped
launcher SHALL NOT disable process isolation in order to start anyway. The user SHALL receive an explanation naming
the missing operating-system capability rather than a silently unprotected session.

#### Scenario: Hardened host without a usable sandbox

- **GIVEN** a host where neither a setuid sandbox helper nor unprivileged user namespaces are available to this user
- **WHEN** the user starts the packaged client through the shipped launcher
- **THEN** the client SHALL NOT run with process isolation disabled
- **AND** the failure SHALL name the missing capability so the user can report or obtain it

#### Scenario: Shipped launcher carries no isolation-disabling option

- **GIVEN** a portable launcher intended for distribution
- **WHEN** its contents are inspected
- **THEN** it SHALL contain no option that turns off the operating-system level sandbox for the application

### Requirement: Per-target packages carry identical renderer resources

Packaging SHALL accept a target platform and architecture and SHALL derive every target-specific part of its output —
the Electron runtime it embeds, the cache entry it verifies against the pinned checksums and the release path it
writes — from that target, keeping the current Windows x64 behaviour as the default. Every produced package SHALL
embed the renderer resources of the build that is currently in the desktop output directory, and packaging one target
SHALL NOT require rebuilding them.

#### Scenario: Two targets built from one renderer bundle

- **GIVEN** one freshly built desktop resource tree containing the current renderer
- **WHEN** packages are produced for Windows x64 and Linux x86_64 without rebuilding in between
- **THEN** the renderer resources embedded in both packages SHALL match byte for byte
- **AND** a per-file `path` to SHA-256 manifest walked over the desktop build output SHALL be equal to the manifest
  walked over the renderer resources embedded in each of the two packages

## MODIFIED Requirements

### Requirement: Desktop editor launches independently

The desktop distribution qualified for a target platform SHALL launch the Tessera editor without a development
server, network connection or separately installed Node.js. Windows x64 is qualified today; this change makes another
target reachable but qualifies nothing by itself. It SHALL provide the existing page, block, search, history and
Markdown export interactions through semantic graph commands. Collapse SHALL retain the accepted local-interface
behavior `TESSERA-LOCAL-COLLAPSE`. A target becomes qualified only by executed evidence on that platform; the
presence of a package for a target SHALL NOT by itself qualify it, and no document SHALL describe an unexecuted
target as qualified.

#### Scenario: Offline first launch

- **GIVEN** an unpacked Windows desktop distribution and a writable user profile
- **WHEN** the user launches Tessera without Vite or internet access
- **THEN** an editable window SHALL open and allow creation of a page and block

#### Scenario: Offline first launch on a Linux target

- **GIVEN** an unpacked Linux x86_64 desktop distribution run by a user without elevated rights
- **WHEN** the user launches Tessera without Vite or internet access
- **THEN** an editable window SHALL open and allow creation of a page and block
- **AND** that launch SHALL be recorded as executed evidence before any document calls the target qualified

#### Scenario: Existing editor behavior

- **GIVEN** a desktop page with nested blocks
- **WHEN** the user edits, splits, indents, moves or undoes blocks
- **THEN** the stored text and tree SHALL follow the same semantic commands as the web editor
- **AND** collapse SHALL NOT create a graph transaction
