import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { describeLanguage } from './languages.js';
import { NO_PING, truncate } from './utils.js';

export const BUTTON_PREFIX = 'tr:';
export const SETLANG_HINT = '💡 No language set for 🌐, so English was used. Choose yours with `/setlang`.';

/** "<@user>, your translation is ready 🇷🇺" with a button, without pinging. */
export function buildReadyMessage(userId, flag, pendingId) {
  const button = new ButtonBuilder()
    .setCustomId(BUTTON_PREFIX + pendingId)
    .setLabel('Show translation')
    .setStyle(ButtonStyle.Primary);
  return {
    content: `<@${userId}>, your translation is ready ${flag}`,
    components: [new ActionRowBuilder().addComponents(button)],
    allowedMentions: NO_PING,
  };
}

/** Joins translated parts (message text and embeds) into one text. */
export function composeParts(parts) {
  const blocks = [];
  let current = null;
  for (const part of parts) {
    if (part.kind === 'content') {
      blocks.push(part.text);
      current = null;
    } else {
      // An embed's title and description form one block.
      if (!current || current.embedIndex !== part.embedIndex) {
        current = { embedIndex: part.embedIndex, lines: [] };
        blocks.push(current);
      }
      current.lines.push(part.kind === 'embedTitle' ? `**${part.text}**` : part.text);
    }
  }
  return blocks.map((b) => (typeof b === 'string' ? b : b.lines.join('\n'))).join('\n\n');
}

/** Collects everything translatable: message text and embed titles/descriptions. */
export function extractParts(message) {
  const parts = [];
  if (message.content?.trim()) parts.push({ kind: 'content', text: message.content });
  (message.embeds ?? []).forEach((embed, embedIndex) => {
    if (embed.title?.trim()) parts.push({ kind: 'embedTitle', embedIndex, text: embed.title });
    if (embed.description?.trim()) parts.push({ kind: 'embedDescription', embedIndex, text: embed.description });
  });
  return parts;
}

/**
 * Embed with the translation.
 * @param {object} p
 * @param {string} p.text translated text
 * @param {string|null} p.sourceLang
 * @param {string} p.targetLang
 * @param {string|null} p.provider
 * @param {boolean} p.sameLanguage
 * @param {string} [p.url] link to the original
 * @param {string} [p.authorName]
 */
export function buildTranslationEmbed({ text, sourceLang, targetLang, provider, sameLanguage, url, authorName }) {
  const target = describeLanguage(targetLang);
  const source = sourceLang ? describeLanguage(sourceLang) : 'Auto';
  const body = sameLanguage ? `ℹ️ The message is already in **${target}**.\n\n${text}` : text;

  const embed = new EmbedBuilder()
    .setColor(sameLanguage ? 0x99aab5 : 0x5865f2)
    .setTitle(`${source} → ${target}`)
    .setDescription(truncate(body) || '—');

  if (authorName) embed.setAuthor({ name: truncate(authorName, 256, '…') });
  if (url) embed.addFields({ name: 'Original', value: `[Jump to message](${url})` });
  if (provider) embed.setFooter({ text: `Translated by ${provider}` });
  return embed;
}
