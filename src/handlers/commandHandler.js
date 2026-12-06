const fs = require('fs');
const path = require('path');

function loadCommands(client) {
  const baseDir = path.join(__dirname, '..', 'commands');
  const entries = fs.readdirSync(baseDir);

  for (const entry of entries) {
    const fullPath = path.join(baseDir, entry);
    const stat = fs.statSync(fullPath);

    if (stat.isFile() && entry.endsWith('.js')) {
      const mod = require(fullPath);
      const list = Array.isArray(mod) ? mod : [mod];
      for (const cmd of list) {
        if (!cmd?.data?.name) continue;
        client.commands.set(cmd.data.name, cmd);
        console.log(`[Komut] ${entry} → ${cmd.data.name}`);
      }
    } else if (stat.isDirectory()) {
      const files = fs.readdirSync(fullPath).filter((f) => f.endsWith('.js'));
      for (const file of files) {
        const cmd = require(path.join(fullPath, file));
        if (!cmd?.data?.name) continue;
        client.commands.set(cmd.data.name, cmd);
        console.log(`[Komut] ${entry}/${file}`);
      }
    }
  }
}

module.exports = { loadCommands };