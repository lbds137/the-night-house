---
id: TASK-13
title: Periodic server snapshots with DiscordChatExporter (bot token)
status: To Do
assignee: []
created_date: '2026-12-17T23:40:00Z'
labels: []
dependencies: []
priority: medium
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Server-content snapshot/backup pipeline (Lila's idea, filed via Chats 12-17; NOT to be worked on any near-term schedule — filed for the record).

- A dedicated bot application in the server with Read Messages + Read Message History and the Message Content intent.
- Run DiscordChatExporter with the bot's token, never a user account (avoids self-bot flags). UNVERIFIED: that DCE supports bot tokens — probe its docs first.
- Download attachments as part of the export: CDN links expire.
- Periodic schedule. To decide: snapshot location and retention.
- Optional later: a Leket reader for DCE JSON output.
- Open check (Lila's call): what happens to a server if its owner account is actioned; whether a co-owner or ownership backup is worth having.
<!-- SECTION:DESCRIPTION:END -->
