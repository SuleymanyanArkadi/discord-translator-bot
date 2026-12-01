import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { config } from '../config.js';
import { getUserLang } from '../db.js';
import { describeLanguage } from '../languages.js';

export default {
  data: new SlashCommandBuilder().setName('mylang').setDescription('Show your default language'),

  async execute(interaction) {
    const lang = getUserLang(interaction.user.id);
    const content = lang
      ? `Your default language: ${describeLanguage(lang)} (\`${lang}\`). Change it with \`/setlang\`.`
      : `No language set, 🌐 uses ${describeLanguage(config.defaultLang)}. Choose yours with \`/setlang\`.`;
    await interaction.reply({ content, flags: MessageFlags.Ephemeral });
  },
};
