# Discord Translator Bot 🌐

[![CI](https://github.com/SuleymanyanArkadi/discord-translator-bot/actions/workflows/ci.yml/badge.svg)](https://github.com/SuleymanyanArkadi/discord-translator-bot/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Let members of an international Discord server read any message in their own
language, without cluttering the channel.** A member reacts with a country flag
(🇬🇧 🇩🇪 🇪🇸 🇯🇵 🇦🇲 …) and gets a translation that only they can see.

<!-- Demo GIF: save it as docs/demo.gif, then uncomment the next line. -->
<!-- ![Demo](docs/demo.gif) -->

## What problem it solves

- Communities with several languages lose members who cannot follow the chat.
- Translation bots that post replies in public flood the channel.
- A single translation service stops working when its quota runs out.

## Features

- Translate by flag reaction; 🌐 translates into your saved language
- Private result: the reaction is removed, a "Show translation" button appears
  for a few seconds, and the translation is visible only to the requester
- Slash commands: `/translate`, `/setlang`, `/mylang`, with autocomplete
- Translates message text and embed titles and descriptions
- Fallback chain: DeepL, then Google Translate, then MyMemory
- Translation cache and a limit of 10 translations per minute per user
- Per-user language stored in SQLite

**Stack:** Node.js 20+, discord.js 14, SQLite (better-sqlite3), DeepL API,
Docker.

## Quick start

1. [Create the Discord application](#1-create-the-discord-application) and
   [invite the bot](#2-invite-the-bot).
2. Configure and run with Docker:

```bash
git clone https://github.com/SuleymanyanArkadi/discord-translator-bot.git
cd discord-translator-bot
cp .env.example .env            # set DISCORD_TOKEN and CLIENT_ID
docker compose build
docker compose run --rm bot npm run deploy   # register slash commands
docker compose up -d
docker compose logs -f
```

Or without Docker:

```bash
npm install
cp .env.example .env
npm run deploy
npm start
```

`npm run deploy` is needed only on the first run and after commands change. The
database is kept in the `bot-data` Docker volume (or `data/bot.db` locally).

On Node 20, `better-sqlite3` may be compiled during `npm install`, which needs
build tools (`python3 make g++` on Linux, Xcode Command Line Tools on macOS).
The Docker image already includes them.

## Setup

### 1. Create the Discord application

1. Open the [Developer Portal](https://discord.com/developers/applications) and
   click **New Application**.
2. On **General Information**, copy the **Application ID** (`CLIENT_ID`).
3. On **Bot**, click **Reset Token** and copy the token (`DISCORD_TOKEN`). Keep
   it secret.
4. On the same page enable **Message Content Intent** under Privileged Gateway
   Intents and save. Without it the bot receives empty messages.

### 2. Invite the bot

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot+applications.commands&permissions=93184
```

This grants View Channels, Send Messages, Manage Messages, Embed Links and Read
Message History. To use the bot in threads, add Send Messages in Threads
(`permissions=274878000128`). Without Manage Messages the bot still translates
but cannot remove the flag reaction.

### 3. DeepL key (optional)

Create a **DeepL API Free** key at [deepl.com/pro-api](https://www.deepl.com/pro-api)
(free tier keys end with `:fx`; check DeepL's site for current limits) and set
`DEEPL_API_KEY`. Without a key, and for languages DeepL does not support, the
other providers are used.

## Configuration

| Variable                 | Description                                                                  |
| ------------------------ | ---------------------------------------------------------------------------- |
| `DISCORD_TOKEN`          | Bot token                                                                    |
| `CLIENT_ID`              | Application ID                                                               |
| `GUILD_ID`               | Optional: register commands on one server only, so they appear immediately   |
| `DEEPL_API_KEY`          | Optional: DeepL API key                                                      |
| `MYMEMORY_EMAIL`         | Optional: raises MyMemory's daily limit from 5,000 to 50,000 characters      |
| `BUTTON_TIMEOUT_SECONDS` | How long the "Show translation" button stays (default 7)                     |

## Usage

React to a message with a flag. For multilingual countries the main language is
used (🇨🇭 German, 🇧🇪 Dutch, 🇨🇦 English). React with 🌐 to use your own language
(English until you set one).

| Command                               | What it does                |
| ------------------------------------- | --------------------------- |
| `/setlang language:<language>`        | Set your default language   |
| `/mylang`                             | Show your current language  |
| `/translate text:<text> [to:<lang>]`  | Translate any text          |

Behaviour worth knowing:

- Only the member who added the flag can open the translation.
- Buttons do not survive a restart; the bot asks you to add the flag again.
- Messages without text (images, stickers) are ignored.
- Long translations are cut to Discord's 4096-character limit.

## Limitations

- Google Translate is reached through unofficial, keyless access
  ([`@vitalets/google-translate-api`](https://github.com/vitalets/google-translate-api)
  and the `translate.googleapis.com` endpoint). It can be rate limited or stop
  working. For commercial use, switch to an official paid API.
- Translated message text is sent to the third-party service that handles it.
  Tell your members if that matters for your server.
- The cache, rate limit and pending buttons are held in memory, so the bot runs
  as a single instance.

## Development

```bash
npm test         # unit tests (node:test), no Discord or API keys needed
npm run check    # all modules import cleanly
```

```
src/
  index.js              entry point and graceful shutdown
  deploy-commands.js    slash command registration
  events/               Discord event handlers
  commands/             /setlang, /mylang, /translate
  translate/            providers, fallback chain, cache
  flags.js              country flag -> language code
  db.js                 SQLite user settings
test/                   unit tests
```

## License

MIT. See [LICENSE](LICENSE).
