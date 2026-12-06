require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID || !process.env.GUILD_ID) {
  console.error('❌ DISCORD_TOKEN, CLIENT_ID ve GUILD_ID değişkenleri .env dosyasında tanımlı olmalı.');
  process.exit(1);
}

const commands = [];
const baseDir = path.join(__dirname, 'commands');

for (const entry of fs.readdirSync(baseDir)) {
  const fullPath = path.join(baseDir, entry);
  const stat = fs.statSync(fullPath);

  if (stat.isFile() && entry.endsWith('.js')) {
    const mod = require(fullPath);
    const list = Array.isArray(mod) ? mod : [mod];
    for (const cmd of list) if (cmd?.data) commands.push(cmd.data.toJSON());
  } else if (stat.isDirectory()) {
    for (const file of fs.readdirSync(fullPath).filter((f) => f.endsWith('.js'))) {
      const cmd = require(path.join(fullPath, file));
      if (cmd?.data) commands.push(cmd.data.toJSON());
    }
  }
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    const deployCommands = commands.slice(0, 100);
    console.log(`${deployCommands.length} komut yükleniyor...`);
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: deployCommands }
    );
    console.log('✅ Slash komutlar kaydedildi.');
  } catch (err) {
    console.error(err);
  }
})();