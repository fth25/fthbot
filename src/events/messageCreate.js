const { Events, PermissionFlagsBits } = require('discord.js');
const db = require('../database');
const config = require('../config');
const settings = require('../utils/settings');
const { levelFromXp } = require('../utils/xp');
const { checkMessage } = require('../utils/filter');

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (!message.guild || message.author.bot) return;

    const day = new Date().toISOString().slice(0, 10);
    db.prepare(`
      INSERT INTO activity (guild_id, user_id, day, message_count)
      VALUES (?, ?, ?, 1)
      ON CONFLICT(guild_id, user_id, day) DO UPDATE SET
        message_count = message_count + 1
    `).run(message.guild.id, message.author.id, day);

    const afk = db.prepare(
      'SELECT * FROM afk WHERE guild_id = ? AND user_id = ?'
    ).get(message.guild.id, message.author.id);
    if (afk) {
      db.prepare('DELETE FROM afk WHERE guild_id = ? AND user_id = ?')
        .run(message.guild.id, message.author.id);
      const notice = await message.channel.send({
        content: `👋 <@${message.author.id}> AFK durumundan çıkıldı.`,
        allowedMentions: { users: [message.author.id] },
      }).catch(() => null);
      if (notice) setTimeout(() => notice.delete().catch(() => {}), 5000);
    }

    if (message.mentions.users.size) {
      for (const mentioned of message.mentions.users.values()) {
        const mentionedAfk = db.prepare(
          'SELECT * FROM afk WHERE guild_id = ? AND user_id = ?'
        ).get(message.guild.id, mentioned.id);
        if (mentionedAfk) {
          await message.reply({
            content: `💤 <@${mentioned.id}> AFK: **${mentionedAfk.message || 'Şu anda müsait değil'}** • <t:${Math.floor(mentionedAfk.since_at / 1000)}:R>`,
            allowedMentions: { repliedUser: false, users: [] },
          }).catch(() => {});
        }
      }
    }

    // --- FİLTRE ---
    const violation = checkMessage(message);
    if (violation && message.member && !message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      await message.delete().catch(() => {});
      const warn = await message.channel.send(`⚠️ ${message.author}, ${violation} nedeniyle mesajın silindi.`);
      setTimeout(() => warn.delete().catch(() => {}), 5000);

      if (message.member.moderatable) {
        await message.member.timeout(config.filter.timeoutMinutes * 60 * 1000, violation).catch(() => {});
      }
      return;
    }

    // --- XP ---
    const now = Date.now();
    const row = db.prepare('SELECT * FROM levels WHERE guild_id = ? AND user_id = ?')
      .get(message.guild.id, message.author.id);

    if (!row || now - row.last_xp_at >= config.xp.cooldownMs) {
      const gain = Math.floor(
        Math.random() * (config.xp.maxPerMessage - config.xp.minPerMessage + 1)
      ) + config.xp.minPerMessage;

      const oldTotal = row?.xp || 0;
      const newTotal = oldTotal + gain;
      const oldLevel = levelFromXp(oldTotal).level;
      const newLevel = levelFromXp(newTotal).level;

      db.prepare(`
        INSERT INTO levels (guild_id, user_id, xp, level, last_xp_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(guild_id, user_id) DO UPDATE SET
          xp = excluded.xp,
          level = excluded.level,
          last_xp_at = excluded.last_xp_at
      `).run(message.guild.id, message.author.id, newTotal, newLevel, now);

      if (newLevel > oldLevel) {
        const lvId = settings.get(message.guild.id, 'levelup_channel');
        const ch = lvId ? message.guild.channels.cache.get(lvId) : message.channel;
        if (ch) {
          ch.send(`🎉 Tebrikler ${message.author}! **${newLevel}** seviyeye ulaştın.`).catch(() => {});
        }

        // Seviye rol ödülleri
        const rewards = db.prepare('SELECT * FROM level_rewards WHERE guild_id = ? AND level <= ?')
          .all(message.guild.id, newLevel);
        for (const r of rewards) {
          if (!message.member.roles.cache.has(r.role_id)) {
            message.member.roles.add(r.role_id).catch(() => {});
          }
        }
      }
    }
  },
};