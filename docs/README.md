# Lumi app documents

## Screens and features

| Document | What it covers |
|---|---|
| [COMMANDS.md](COMMANDS.md) | The Commands screen |
| [DRIVE.md](DRIVE.md) | Cameras and driving |
| [MAP.md](MAP.md) | The Map screen: maps, markers, routes |
| [TALK.md](TALK.md) | Talking to Lumi |
| [LUMI_MODES.md](LUMI_MODES.md) | Lumi's four modes |
| [SORTING.md](SORTING.md) | Colour sorting |
| [KIOSK.md](KIOSK.md) | The shop kiosk: ordering, what the customer sees, STOP |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the code is laid out: which folder holds which feature |

## Setup

| Document | What it covers |
|---|---|
| [ROBOT_WEB_PAGES.md](ROBOT_WEB_PAGES.md) | Opening the arm (Coboπ) and base web pages on the Mac, in the office and from home |

## Where each kind of file lives

| Kind | Where | What goes in it |
|---|---|---|
| Rules for AI agents | [`AGENTS.md`](../AGENTS.md) (repo root) | Commands, where code lives, what must pass before a task is done |
| Feature and setup docs | `docs/*.md` (this folder) | What a feature does and how to use it |
| Pictures and videos for the docs | `docs/media/` | Screenshots, demo video |
| Plan and progress | `docs/private/PLAN.md` | Phases, what is done, what is next. Not in git |
| Claude memory | `~/.claude/projects/<this project>/memory/` (outside the repo) | Decisions and preferences kept between sessions |
| Claude agents | `~/.claude/agents/*.md` (outside the repo) | Reviewer, debugger, planner and other helpers, shared by all projects |
| Robot code and its docs | `~/Dev/lumi-wave` on the Thor | API, skills, RL; its own `docs/` |
