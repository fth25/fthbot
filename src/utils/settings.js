const db = require('../database');
const config = require('../config');

const fallbackMap = {
  welcome_channel: 'welcomeChannelId',
  goodbye_channel: 'goodbyeChannelId',
  log_channel: 'logChannelId',
  auto_role: 'autoRoleId',
  ticket_category: 'ticketCategoryId',
  levelup_channel: 'levelUpChannelId',
};

function get(guildId, key) {
  const row = db.prepare('SELECT value FROM settings WHERE guild_id = ? AND key = ?')
    .get(guildId, key);
  if (row?.value) return row.value;
  return config[fallbackMap[key]] || null;
}

function set(guildId, key, value) {
  db.prepare(`
    INSERT INTO settings (guild_id, key, value) VALUES (?, ?, ?)
    ON CONFLICT(guild_id, key) DO UPDATE SET value = excluded.value
  `).run(guildId, key, value);
}

function del(guildId, key) {
  db.prepare('DELETE FROM settings WHERE guild_id = ? AND key = ?').run(guildId, key);
}

function getAll(guildId) {
  const rows = db.prepare('SELECT key, value FROM settings WHERE guild_id = ?').all(guildId);
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

module.exports = { get, set, del, getAll };