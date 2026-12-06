const { Events, ActivityType, REST, Routes } = require('discord.js');
const db = require('../database');
const config = require('../config');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`✅ ${client.user.tag} olarak giriş yapıldı.`);
    client.user.setPresence({
      activities: [{ name: `${config.botName} | /yardim`, type: ActivityType.Playing }],
      status: 'online',
    });

    // ============ İLK AÇILIŞTA TÜM SUNUCULARA KOMUTLARI YÜKLE ============
    setTimeout(async () => {
      console.log(`🚀 ${client.guilds.cache.size} sunucuya komutlar yükleniyor...`);
      const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
      const commands = [...client.commands.values()].map((c) => c.data.toJSON()).slice(0, 100);

      for (const guild of client.guilds.cache.values()) {
        try {
          await rest.put(
            Routes.applicationGuildCommands(client.user.id, guild.id),
            { body: commands }
          );
          console.log(`✅ [${guild.id}] ${commands.length} komut yüklendi.`);
        } catch (err) {
          console.error(`❌ [${guild.id}]`, err.message);
        }
      }
    }, 2000);

    // ============ HATIRLATICILAR — her 20 sn ============
    let reminderBusy = false;
    setInterval(async () => {
      if (reminderBusy) return;
      reminderBusy = true;
      try {
      const due = db.prepare('SELECT * FROM reminders WHERE remind_at <= ?').all(Date.now());
      for (const r of due) {
        const ch = await client.channels.fetch(r.channel_id).catch(() => null);
        if (ch) ch.send(`⏰ <@${r.user_id}> hatırlatma: **${r.message}**`).catch(() => {});
        db.prepare('DELETE FROM reminders WHERE id = ?').run(r.id);
      }
      } finally {
        reminderBusy = false;
      }
    }, 20_000);

    // ============ ÇEKİLİŞ BİTİRME — her 30 sn ============
    setInterval(async () => {
      const due = db.prepare('SELECT * FROM giveaways WHERE ended = 0 AND ends_at <= ?').all(Date.now());
      if (!due.length) return;
      const { finishGiveaway } = require('../commands/cekilis');
      for (const gw of due) await finishGiveaway(client, gw).catch(() => {});
    }, 30_000);

    // ============ ZAMANLI MESAJLAR — her 60 sn ============
    setInterval(async () => {
      const all = db.prepare('SELECT * FROM scheduled_messages').all();
      const now = Date.now();
      for (const s of all) {
        if (now - s.last_sent < s.interval_minutes * 60 * 1000) continue;
        const ch = await client.channels.fetch(s.channel_id).catch(() => null);
        if (!ch) continue;
        ch.send(s.message).catch(() => {});
        db.prepare('UPDATE scheduled_messages SET last_sent = ? WHERE id = ?').run(now, s.id);
      }
    }, 60_000);

    // ============ SÜRESİ DOLAN MUTE'LARI KALDIR — her 30 sn ============
    setInterval(async () => {
      const now = Date.now();
      const due = db.prepare('SELECT * FROM mutes WHERE expires_at IS NOT NULL AND expires_at <= ?').all(now);
      for (const m of due) {
        const guild = await client.guilds.fetch(m.guild_id).catch(() => null);
        if (!guild) {
          db.prepare('DELETE FROM mutes WHERE id = ?').run(m.id);
          continue;
        }
        const member = await guild.members.fetch(m.user_id).catch(() => null);
        if (member) {
          await member.roles.remove(m.role_id, 'Mute süresi doldu').catch(() => {});
          await member.user.send({
            content: `🔊 **${guild.name}** sunucusundaki susturmanız sona erdi.`,
          }).catch(() => {});
        }
        db.prepare('DELETE FROM mutes WHERE id = ?').run(m.id);

        // Log
        const settings = require('../utils/settings');
        const logId = settings.get(m.guild_id, 'log_channel');
        if (logId) {
          const log = guild.channels.cache.get(logId);
          if (log) {
            log.send(`🔊 <@${m.user_id}> susturması otomatik kaldırıldı (süre doldu).`).catch(() => {});
          }
        }
      }
    }, 30_000);

    // ============ DOĞUM GÜNLERİ — her 60 sn =============
    const announcedBirthdays = new Set();
    setInterval(async () => {
      const now = new Date();
      const day = now.getDate();
      const month = now.getMonth() + 1;
      const dateKey = now.toISOString().slice(0, 10);

      for (const guild of client.guilds.cache.values()) {
        const channelId = require('../utils/settings').get(guild.id, 'birthday_channel');
        if (!channelId) continue;
        const channel = guild.channels.cache.get(channelId);
        if (!channel) continue;

        const rows = db.prepare(
          'SELECT * FROM birthdays WHERE guild_id = ? AND day = ? AND month = ?'
        ).all(guild.id, day, month);

        for (const row of rows) {
          const key = `${guild.id}:${row.user_id}:${dateKey}`;
          if (announcedBirthdays.has(key)) continue;
          announcedBirthdays.add(key);
          await channel.send({
            content: `🎉🎂 <@${row.user_id}> bugün doğum gününü kutluyor! İyi ki doğdun!`,
            allowedMentions: { users: [row.user_id] },
          }).catch(() => {});
        }
      }
    }, 60_000);
  },
};