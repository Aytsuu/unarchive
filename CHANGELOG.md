# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.2] - 2026-12-01

### Fixed

- Install the full workspace, including root and build dependencies, when deploying the web and moderator apps to Vercel, and run that same install command in CI before building both apps ([#10](https://github.com/Aytsuu/unarchive/pull/10)).

## [0.1.1] - 2026-12-01

### Fixed

- Declare Next.js in both deployable workspace manifests so Vercel release builds can resolve its version ([#9](https://github.com/Aytsuu/unarchive/pull/9)).
- Build and deploy on Vercel so production environment values are available during the build, and add release documentation plus regression checks for the workspace manifests and deployment mode ([#9](https://github.com/Aytsuu/unarchive/pull/9)).

## [0.1.0] - 2026-12-01

First release of the Unarchive web and moderation applications ([#8](https://github.com/Aytsuu/unarchive/pull/8)).

### Added

- Authentication with Better Auth, including login, signup, email verification, sessions, and account settings.
- Home and profile pages, with project publishing and public discovery.
- Project citations, version history, owner editing, saved project lists, and archived snapshot views of earlier versions.
- Advanced project listing filters, including year and institution.
- Proposal submission and an inbox for received proposals.
- Terms, Privacy, and content-reporting pages, plus admin tools for managing content reports.
- A dedicated moderator app: new projects stay off the public home list until a moderator approves a snapshot or requests a revision with a written reason ([#1](https://github.com/Aytsuu/unarchive/pull/1)).
- In-app notifications for project references, stars, publication approval, and revision requests, including an Action Required view and email notification preferences ([#2](https://github.com/Aytsuu/unarchive/pull/2)).
- An owner-only submission and resubmission workflow, with transactional moderation events and durable moderation email delivery ([#2](https://github.com/Aytsuu/unarchive/pull/2)).
- Optional, browser-only PDF manuscript parsing with ranked metadata suggestions, source highlights, editable review, and institution and completion-date matching ([#3](https://github.com/Aytsuu/unarchive/pull/3)).
- A development-only moderation MCP so a local review bot can list, look up, approve, and request revisions, with webhook delivery and retries when submissions are saved ([#5](https://github.com/Aytsuu/unarchive/pull/5)).
- Moderator-managed API keys and authenticated development-only MCP tools for publication review, with authorization, rate limits, and webhook behavior ([#6](https://github.com/Aytsuu/unarchive/pull/6)).
- CI and release workflows, deployment configuration, production database initialization, analytics, and release documentation ([#6](https://github.com/Aytsuu/unarchive/pull/6), [#8](https://github.com/Aytsuu/unarchive/pull/8)).
- Local development tooling, including Make shortcuts for the worktree Docker stack.

### Changed

- Polished the publish, home, moderation, and settings interfaces, including a tighter publish form, consistent header icons, and settings focused on notification preferences ([#4](https://github.com/Aytsuu/unarchive/pull/4)).
- Polished the landing experience with responsive feature demos, a particle-style background, and a full-viewport hero, and updated publish and revision forms, institution and campus selection, project cards, citations, account navigation, notifications, and moderation layouts ([#6](https://github.com/Aytsuu/unarchive/pull/6)).

### Fixed

- Align authentication integration tests with client-rendered session checks and current page markup ([#7](https://github.com/Aytsuu/unarchive/pull/7)).

[Unreleased]: https://github.com/Aytsuu/unarchive/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/Aytsuu/unarchive/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/Aytsuu/unarchive/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Aytsuu/unarchive/releases/tag/v0.1.0
