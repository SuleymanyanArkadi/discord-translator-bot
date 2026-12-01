import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { config } from '../config.js';
import { getUserLang } from '../db.js';
import { resolveLanguage } from '../languages.js';
import { log } from '../logger.js';
import { rateLimiter } from '../ratelimit.js';
import { TranslationError, translateParts } from '../translate/index.js';
import { SETLANG_HINT, buildTranslationEmbed, composeParts } from '../ui.js';
import { languageAutocomplete } from './autocomplete.js';

export default {
  data: new SlashCommandBuilder()
    .setName('translate')
    .setDescription('Translate text')
    .addStringOption((o) =>
      o.setName('text').setDescription('Text to translate').setRequired(true).setMaxLength(4000),
    )
    .addStringOption((o) =>
      o.setName('to').setDescription('Target language (default: yours from /setlang)').setAutocomplete(true),
    ),

  autocomplete: languageAutocomplete,

  async execute(interaction) {
    const text = interaction.options.getString('text', true);
    const toInput = interaction.options.getString('to');
    const ephemeral = { flags: MessageFlags.Ephemeral };

    let targetLang;
    let hint = false;
    if (toInput) {
      const lang = resolveLanguage(toInput);
      if (!lang) {
        await interaction.reply({ content: `Unknown language "${toInput}". Pick one of the suggestions.`, ...ephemeral });
        return;
      }
      targetLang = lang.code;
    } else {
      const saved = getUserLang(interaction.user.id);
      targetLang = saved ?? config.defaultLang;
      hint = !saved;
    }

    if (!rateLimiter.hit(interaction.user.id)) {
      log.info(`Rate limit: ${interaction.user.tag} exceeded the limit in /translate`);
      await interaction.reply({
        content: `Too many translations: at most ${config.rateLimit.limit} per minute. Please wait a little.`,
        ...ephemeral,
      });
      return;
    }

    await interaction.deferReply(ephemeral);
    try {
      const result = await translateParts([{ kind: 'content', text }], targetLang);
      const embed = buildTranslationEmbed({
        text: composeParts(result.parts),
        sourceLang: result.sourceLang,
        targetLang,
        provider: result.provider,
        sameLanguage: result.sameLanguage,
      });
      await interaction.editReply({ content: hint ? SETLANG_HINT : undefined, embeds: [embed] });
    } catch (err) {
      if (!(err instanceof TranslationError)) log.error('/translate failed:', err);
      await interaction.editReply({
        content: err instanceof TranslationError ? err.message : 'Could not translate the text.',
      });
    }
  },
};
