// Starts the music bot: npm start
import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEFAULTS, log } from './src/config.js';
import { MUSIC_COMMANDS, MUSIC_NAMES, MusicHub } from './src/music.js';
import { YtDlp } from './src/ytdlp.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

function loadConfig() {
  const file = here('./config.json');
  if (!existsSync(file)) {
    console.log('Lipsește config.json. Rulează întâi:  npm run setup');
    process.exit(1);
  }
  let config;
  try {
    config = { ...DEFAULTS, ...JSON.parse(readFileSync(file, 'utf8')) };
  } catch (err) {
    console.log('config.json nu e scris corect:', err.message, '\nRulează din nou:  npm run setup');
    process.exit(1);
  }
  config.token = (process.env.DISCORD_TOKEN || config.token || '').trim();
  if (!config.token) {
    console.log('Lipsește tokenul botului. Rulează:  npm run setup');
    process.exit(1);
  }
  return config;
}

function isThisBot(pid) {
  try {
    // After a phone restart the old number can belong to another program: it must really be this bot.
    return readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('index.js');
  } catch {
    return !existsSync('/proc/self/cmdline'); // no /proc (Windows, macOS): trust the pid
  }
}

/** Only one copy may run, or every song would play twice. Exit code 3 = already running. */
function lockOrExit() {
  const file = here('./data/bot.pid');
  if (existsSync(file)) {
    const pid = Number(readFileSync(file, 'utf8'));
    let alive = false;
    try {
      alive = pid > 0 && pid !== process.pid && process.kill(pid, 0) && isThisBot(pid);
    } catch {
      alive = false;
    }
    if (alive) {
      console.log(`Botul rulează deja (proces ${pid}). Nu pornesc a doua copie.`);
      process.exit(3);
    }
  }
  writeFileSync(file, String(process.pid));
  process.on('exit', () => {
    try {
      if (readFileSync(file, 'utf8') === String(process.pid)) rmSync(file);
    } catch {}
  });
}

const config = loadConfig();
mkdirSync(here('./data'), { recursive: true });
lockOrExit();
// Music needs no privileged intents: no switch to turn on in the Developer Portal.
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });
const ytdlp = new YtDlp(here('./data/yt-dlp'), { python: config.python, ffmpeg: config.ffmpeg });
const music = new MusicHub(client, config, ytdlp, { log, cleanupFile: here('./data/cleanup.json') });
// Works on every server it is on (or only on guildId, if set); each server has its own queue and volume.
const allowed = (id) => !config.guildId || id === config.guildId;

async function setUp(g) {
  if (!allowed(g.id)) return;
  log(`Server: ${g.name}`);
  await g.commands.set(MUSIC_COMMANDS.map((c) => c.toJSON())).catch((err) => log(`Nu pot pune comenzile pe ${g.name}:`, err.message));
}

client.once(Events.ClientReady, async () => {
  log(`Conectat ca ${client.user.tag}.`);
  music.cleanLeftovers();
  if (!client.guilds.cache.size) log('Botul nu e pe niciun server încă. Invită-l cu linkul din  npm run invite');
  for (const g of client.guilds.cache.values()) await setUp(g);
});
client.on(Events.GuildCreate, (g) => client.isReady() && setUp(g));
client.on(Events.GuildDelete, (g) => {
  if (!g.available) return;
  log(`Botul a fost scos de pe serverul ${g.name ?? g.id}.`);
  music.leave(g.id);
});
client.on(Events.InteractionCreate, async (i) => {
  if (!i.guildId || !allowed(i.guildId)) return;
  try {
    if (i.isChatInputCommand() && MUSIC_NAMES.has(i.commandName)) await music.forGuild(i.guildId).command(i);
    else if (i.isButton() && i.customId.startsWith('mu:')) await music.forGuild(i.guildId).button(i);
  } catch (err) {
    log('Eroare la răspuns:', err.message);
    const reply = { content: 'Something went wrong, please try again.', flags: MessageFlags.Ephemeral };
    await (i.replied || i.deferred ? i.followUp(reply) : i.reply(reply)).catch(() => {});
  }
});
client.on(Events.Error, (err) => log('Eroare Discord:', err.message));
music.start().catch((err) => log('Muzica nu a pornit:', err?.message ?? err));

process.on('unhandledRejection', (err) => log('Eroare neprinsă:', err?.message ?? err));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    log('Opresc botul...');
    music.stop();
    await client.destroy();
    process.exit(0);
  });
}

client.login(config.token).catch((err) => {
  const msg = String(err?.message ?? err);
  if (/invalid token|TokenInvalid/i.test(msg) || err?.code === 'TokenInvalid') log('Tokenul nu e bun. Fă unul nou în Developer Portal → Bot → Reset Token și rulează  npm run setup');
  else log('Nu mă pot conecta la Discord:', msg);
  process.exit(1);
});
