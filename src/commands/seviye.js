const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../database');
const { levelFromXp } = require('../utils/xp');
const config = require('../config');

module.exports = [
  // --- /rank ---
  {
    data: new SlashCommandBuilder().setName('rank').setDescription('Seviyeni gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye')),
    async execute(i) {
      const u = i.options.getUser('uye') || i.user;
      const r = db.prepare('SELECT * FROM levels WHERE guild_id = ? AND user_id = ?').get(i.guild.id, u.id);
      if (!r) return i.reply(`${u.tag} henüz XP kazanmadı.`);
      const { level, currentXp, neededXp } = levelFromXp(r.xp);
      const filled = Math.round((currentXp / neededXp) * 10);
      const bar = '▰'.repeat(filled) + '▱'.repeat(10 - filled);
      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`📊 ${u.tag}`)
            .setThumbnail(u.displayAvatarURL())
            .addFields(
              { name: 'Seviye', value: `${level}`, inline: true },
              { name: 'XP', value: `${currentXp} / ${neededXp}`, inline: true },
              { name: 'Toplam XP', value: `${r.xp}`, inline: true },
              { name: 'İlerleme', value: bar }
            ),
        ],
      });
    },
  },

  // --- /leaderboard ---
  {
    data: new SlashCommandBuilder().setName('leaderboard').setDescription('Seviye sıralaması.'),
    async execute(i) {
      const rows = db.prepare('SELECT * FROM levels WHERE guild_id = ? ORDER BY xp DESC LIMIT 10').all(i.guild.id);
      if (!rows.length) return i.reply('Henüz veri yok.');
      const medals = ['🥇', '🥈', '🥉'];
      const list = await Promise.all(rows.map(async (r, x) => {
        const m = await i.guild.members.fetch(r.user_id).catch(() => null);
        const name = m ? m.user.tag : r.user_id;
        return `${medals[x] || `**${x + 1}.**`} ${name} — Seviye ${r.level} (${r.xp} XP)`;
      }));
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle('🏆 Seviye Sıralaması').setDescription(list.join('\n'))] });
    },
  },
];