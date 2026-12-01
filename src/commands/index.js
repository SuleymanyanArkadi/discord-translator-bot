import setlang from './setlang.js';
import mylang from './mylang.js';
import translate from './translate.js';

const list = [setlang, mylang, translate];

/** Map<command name, command> */
export const commands = new Map(list.map((c) => [c.data.name, c]));

/** JSON for registration in the Discord API. */
export const commandsJSON = list.map((c) => c.data.toJSON());
