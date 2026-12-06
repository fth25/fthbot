require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Partials, REST, Routes } = require('discord.js');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');

if (!process.env.DISCORD_TOKEN) {
  console.error('❌ DISCORD_TOKEN .env dosyasında tanımlı değil.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.GuildMember],
});

client.commands = new Collection();
loadCommands(client);
loadEvents(client);

// ============ OTOMATİK KOMUT YÜKLEME ============
const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

async function deployToGuild(guildId) {
  try {
    const commands = [...client.commands.values()].map((c) => c.data.toJSON()).slice(0, 100);
    await rest.put(
      Routes.applicationGuildCommands(client.user.id, guildId),
      { body: commands }
    );
    console.log(`✅ [${guildId}] ${commands.length} komut yüklendi.`);
  } catch (err) {
    console.error(`❌ [${guildId}] komut yükleme hatası:`, err.message);
  }
}

// Yeni sunucuya eklendiğinde otomatik yükle
client.on('guildCreate', async (guild) => {
  console.log(`📥 Yeni sunucu: ${guild.name} (${guild.id})`);
  await deployToGuild(guild.id);
});

client.deployToGuild = deployToGuild;

process.on('unhandledRejection', (e) => console.error('Unhandled:', e));
process.on('uncaughtException', (e) => console.error('Uncaught:', e));

client.login(process.env.DISCORD_TOKEN);