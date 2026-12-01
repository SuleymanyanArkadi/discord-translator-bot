import { Events } from 'discord.js';
import { log } from '../logger.js';

export default {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    log.info(`Bot started as ${client.user.tag}, servers: ${client.guilds.cache.size}`);
  },
};
