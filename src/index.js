import { Client, GatewayIntentBits, Partials } from 'discord.js';
import { config } from './config.js';
import { closeDb, initDb } from './db.js';
import { events } from './events/index.js';
import { log } from './logger.js';
import { pending } from './pending.js';
import { initTranslation } from './translate/index.js';
import { safeDelete } from './utils.js';

if (!config.token) {
  log.error('DISCORD_TOKEN is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
  ],
  // Partials are required to receive reactions on old, uncached messages.
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User],
});

for (const event of events) {
  const handler = (...args) => event.execute(...args, client);
  if (event.once) client.once(event.name, handler);
  else client.on(event.name, handler);
}

client.on('error', (err) => log.error('Discord client error:', err));
client.on('warn', (msg) => log.warn('Discord:', msg));

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log.info(`Received ${signal}, shutting down…`);
  try {
    // Remove pending buttons, but wait no longer than 3 seconds.
    const leftovers = pending.drain().map((e) => safeDelete(e.message));
    await Promise.race([Promise.allSettled(leftovers), new Promise((r) => setTimeout(r, 3000))]);
    await client.destroy();
  } catch (err) {
    log.warn('Error while stopping the client:', err?.message ?? err);
  } finally {
    closeDb();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => log.error('Unhandled promise rejection:', err));

try {
  initDb();
  await initTranslation();
  await client.login(config.token);
} catch (err) {
  log.error('Failed to start the bot:', err?.message ?? err);
  closeDb();
  process.exit(1);
}
