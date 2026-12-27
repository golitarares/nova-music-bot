// Settings in config.json and the link that adds the bot to a server.
import { PermissionFlagsBits, PermissionsBitField } from 'discord.js';

export const DEFAULTS = {
  token: '',
  guildId: '', // empty = the first server the bot is on
  ownerId: '', // who may use /repara (empty = the server owner)
  volume: 80, // music volume at start, 1-200
  python: 'python3',
  ffmpeg: 'ffmpeg',
};

export const PERMISSIONS = new PermissionsBitField([
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.Connect,
  PermissionFlagsBits.Speak,
]).bitfield;

/** The bot's id is the first part of its token (base64). */
export function appIdFromToken(token) {
  const id = Buffer.from(String(token ?? '').split('.')[0], 'base64').toString('utf8');
  return /^\d{17,20}$/.test(id) ? id : null;
}

export const inviteLink = (appId) =>
  `https://discord.com/oauth2/authorize?client_id=${appId}&scope=bot+applications.commands&permissions=${PERMISSIONS}`;

export const log = (...args) => process.env.MB_QUIET || console.log(new Date().toLocaleString('ro-RO', { timeZone: 'Europe/Bucharest' }), '|', ...args);
