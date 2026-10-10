## ADDED Requirements

### Requirement: Desktop shell serves the editor document for first-party routes only
The desktop shell SHALL resolve a requested path either to a packaged asset or to the single
editor document, and SHALL do so only for addresses the application itself can route. A first-party
route address SHALL receive the same editor document and the same restrictive response headers as
the base address, so that deep links and reloads work without a development server. Every other
address SHALL be rejected: path traversal outside the packaged asset directory, addresses carrying
a query, unknown path shapes, malformed dates or identifiers, and any foreign scheme, host, port or
credential. Renderer trust used for the close handshake and for export authorization SHALL extend
to exactly those same first-party route addresses and to nothing else.

#### Scenario: Route address receives the editor document
- **GIVEN** a packaged desktop application
- **WHEN** the window is opened directly at a journal day route address
- **THEN** the editor document SHALL be served together with its assets
- **AND** no development server or network access SHALL be required

#### Scenario: Asset serving keeps its rules
- **GIVEN** a packaged desktop application
- **WHEN** a packaged asset path is requested
- **THEN** that asset SHALL be served from beneath the packaged asset directory as before

#### Scenario: Traversal and unknown paths are refused
- **WHEN** a request path escapes the packaged asset directory or matches no known route shape
- **THEN** the shell SHALL refuse to serve it
- **AND** the editor document SHALL NOT be returned as a catch-all fallback

#### Scenario: Query-carrying address is refused
- **WHEN** a request targets an otherwise valid route address that also carries a query string
- **THEN** the shell SHALL refuse to serve it

#### Scenario: Malformed route is refused
- **WHEN** a request path looks like a route but carries a non-canonical date or a malformed identifier
- **THEN** the shell SHALL refuse to serve it

#### Scenario: Renderer trust follows the same closed set
- **GIVEN** the renderer is running at a first-party route address
- **WHEN** it answers the close handshake or requests a Markdown export destination
- **THEN** its message SHALL be accepted
- **AND** an equivalent message from a foreign scheme, host or unroutable path SHALL still be rejected
