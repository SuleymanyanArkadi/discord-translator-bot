import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { setUserLang } from '../db.js';
import { describeLanguage, resolveLanguage } from '../languages.js';
import { languageAutocomplete } from './autocomplete.js';

export default {
  data: new SlashCommandBuilder()
    .setName('setlang')
    .setDescription('Set your default language (used by the 🌐 reaction and /translate)')
    .addStringOption((o) =>
      o.setName('language').setDescription('Language, for example "Deutsch (de)"').setRequired(true).setAutocomplete(true),
    ),

  autocomplete: languageAutocomplete,

  async execute(interaction) {
    const input = interaction.options.getString('language', true);
    const lang = resolveLanguage(input);
    if (!lang) {
      await interaction.reply({
        content: `Unknown language "${input}". Pick one of the suggestions.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    setUserLang(interaction.user.id, lang.code);
    await interaction.reply({
      content: `Done! Your language: ${describeLanguage(lang.code)} (\`${lang.code}\`). Now react with 🌐 to messages.`,
      flags: MessageFlags.Ephemeral,
    });
  },
};
