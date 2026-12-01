import { formatChoice, searchLanguages } from '../languages.js';

/** Shared autocomplete for language options: "Deutsch (de)" -> 'de'. */
export async function languageAutocomplete(interaction) {
  const focused = interaction.options.getFocused();
  const choices = searchLanguages(focused, 25).map((l) => ({ name: formatChoice(l), value: l.code }));
  await interaction.respond(choices);
}
