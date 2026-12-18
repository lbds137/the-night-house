---
id: TASK-13
title: Periodic server snapshots with DiscordChatExporter (bot token)
status: Deferred
assignee: []
created_date: '2026-12-17T23:40:00Z'
updated_date: '2026-12-18T12:10:00Z'
labels:
  - deferred
dependencies: []
priority: medium
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Server-content snapshot/backup pipeline (Lila's idea, filed via Chats 12-17; NOT to be worked on any near-term schedule — filed for the record).

- A dedicated bot application in the server with Read Messages + Read Message History and the Message Content intent.
- Run DiscordChatExporter with the bot's token, never a user account (avoids self-bot flags). VERIFIED 2026-12-18 (DCE README, quoted): "Authentication via either a user or a bot token", and the project recommends the bot route — "If possible, use a bot to export chat logs from accessible channels."
- Download attachments as part of the export: CDN links expire.
- Periodic schedule. To decide: snapshot location and retention.
- Optional later: a Leket reader for DCE JSON output.
- Open check (Lila's call): what happens to a server if its owner account is actioned; whether a co-owner or ownership backup is worth having.

Deferred 2026-12-18 (Lila's 0-active ruling via Deck): the approach is verified, but every remaining step needs the owner. Trigger: `owner:"Lila provides the three TASK-13 inputs below"` — then implement.
1. Create the dedicated bot app (Read Messages + Read Message History + Message Content intent) and install the token into the Deck keychain — never pasted in chat.
2. Decide the snapshot storage location and retention.
3. Decide the periodic schedule (and the open co-owner/backup question above).
<!-- SECTION:DESCRIPTION:END -->
