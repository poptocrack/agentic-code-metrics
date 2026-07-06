# Changelog

All notable changes to `agentic-code-metrics` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-07-06

### Changed
- Attach git worktrees (and other clones) to their parent repository's project — a repository is now the unit of analysis, not the working directory path (#16)

## [0.2.0] - 2026-07-06

### Added
- Token consumption chart — total, input, output (#10)
- Notify the user when a new CLI version is available (#13)

### Changed
- Total tokens = input + output (#11)
- Normalize Friction metrics per session (#12)

### Fixed
- Sort the prompt lead time chart chronologically (#9)

## [0.1.0] - Initial release

- First npm publish of `agentic-code-metrics`: backfill, render, setup and hook-based ingestion.

[0.3.0]: https://github.com/Singebob/agentic-code-metrics/releases/tag/v0.3.0
[0.2.0]: https://github.com/Singebob/agentic-code-metrics/releases/tag/v0.2.0
[0.1.0]: https://github.com/Singebob/agentic-code-metrics/releases/tag/v0.1.0
