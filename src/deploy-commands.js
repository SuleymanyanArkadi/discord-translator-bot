import { REST, Routes } from 'discord.js';
import { commandsJSON } from './commands/index.js';
import { config } from './config.js';
import { log } from './logger.js';

if (!config.token || !config.clientId) {
  log.error('DISCORD_TOKEN and CLIENT_ID must be set in .env');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(config.token);

try {
  if (config.guildId) {
    await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body: commandsJSON });
    log.info(`Registered ${commandsJSON.length} commands on server ${config.guildId} (available immediately)`);
  } else {
    await rest.put(Routes.applicationCommands(config.clientId), { body: commandsJSON });
    log.info(`Registered ${commandsJSON.length} global commands (may take up to an hour to appear)`);
  }
} catch (err) {
  log.error('Failed to register commands:', err?.message ?? err);
  process.exit(1);
}
