const {
  SlashCommandBuilder, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const db = require('../database');
const config = require('../config');

module.exports = [
  {
    data: new SlashCommandBuilder()
      .setName('cekilis')
      .setDescription('Çekiliş komutları.')
      .addSubcommand((s) =>
        s.setName('baslat').setDescription('Yeni çekiliş başlatır.')
          .addStringOption((o) => o.setName('odul').setDescription('Ödül').setRequired(true))
          .addIntegerOption((o) => o.setName('dakika').setDescription('Kaç dakika sürsün?').setRequired(true).setMinValue(1))
          .addIntegerOption((o) => o.setName('kazanan').setDescription('Kaç kazanan?').setMinValue(1).setMaxValue(20))
      )
      .addSubcommand((s) =>
        s.setName('bitir').setDescription('Çekilişi hemen bitirir.')
          .addStringOption((o) => o.setName('id').setDescription('Çekiliş mesaj ID').setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('yeniden').setDescription('Yeni kazanan çeker.')
          .addStringOption((o) => o.setName('id').setDescription('Çekiliş mesaj ID').setRequired(true))
      ),
    // NOT: setDefaultMemberPermissions kaldırıldı — rol kontrolü interactionCreate'de
    async execute(i) {
      const sub = i.options.getSubcommand();
      const gid = i.guild.id;

      if (sub === 'baslat') {
        const prize = i.options.getString('odul');
        const minutes = i.options.getInteger('dakika');
        const winners = i.options.getInteger('kazanan') || 1;
        const endsAt = Date.now() + minutes * 60 * 1000;

        const embed = new EmbedBuilder()
          .setColor(config.embedColor)
          .setTitle(`🎉 Çekiliş: ${prize}`)
          .setDescription(
            `Katılmak için **Katıl** butonuna bas.\n\n` +
            `⏰ Bitiş: <t:${Math.floor(endsAt / 1000)}:R>\n` +
            `👑 Kazanan: **${winners}**\n` +
            `🎁 Düzenleyen: ${i.user}`
          )
          .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('gw_join').setLabel('Katıl').setStyle(ButtonStyle.Success).setEmoji('🎉'),
          new ButtonBuilder().setCustomId('gw_leave').setLabel('Ayrıl').setStyle(ButtonStyle.Danger).setEmoji('🚪'),
          new ButtonBuilder().setCustomId('gw_count').setLabel('Katılımcı').setStyle(ButtonStyle.Secondary).setEmoji('👥')
        );

        const msg = await i.channel.send({ embeds: [embed], components: [row] });

        db.prepare(`
          INSERT INTO giveaways (guild_id, channel_id, message_id, host_id, prize, winners, ends_at, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(gid, i.channel.id, msg.id, i.user.id, prize, winners, endsAt, Date.now());

        return i.reply({ content: `✅ Çekiliş başlatıldı: ${msg.url}`, flags: MessageFlags.Ephemeral });
      }

      if (sub === 'bitir') {
        const id = i.options.getString('id');
        const gw = db.prepare('SELECT * FROM giveaways WHERE message_id = ? AND guild_id = ?').get(id, gid);
        if (!gw) return i.reply({ content: 'Çekiliş bulunamadı.', flags: MessageFlags.Ephemeral });
        if (gw.ended) return i.reply({ content: 'Bu çekiliş zaten bitti.', flags: MessageFlags.Ephemeral });

        await finishGiveaway(i.client, gw);
        return i.reply({ content: '✅ Çekiliş bitirildi.', flags: MessageFlags.Ephemeral });
      }

      if (sub === 'yeniden') {
        const id = i.options.getString('id');
        const gw = db.prepare('SELECT * FROM giveaways WHERE message_id = ? AND guild_id = ?').get(id, gid);
        if (!gw) return i.reply({ content: 'Çekiliş bulunamadı.', flags: MessageFlags.Ephemeral });

        const entries = db.prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?').all(gw.id);
        if (!entries.length) return i.reply({ content: 'Katılımcı yok.', flags: MessageFlags.Ephemeral });

        const winner = entries[Math.floor(Math.random() * entries.length)];
        const ch = await i.guild.channels.fetch(gw.channel_id).catch(() => null);
        if (ch) ch.send(`🎉 Yeniden çekiliş! Kazanan: <@${winner.user_id}> — **${gw.prize}**`).catch(() => {});
        return i.reply({ content: '✅ Yeni kazanan çekildi.', flags: MessageFlags.Ephemeral });
      }
    },
  },
];

async function finishGiveaway(client, gw) {
  if (gw.ended) return;
  const claimed = db.prepare(
    'UPDATE giveaways SET ended = 1 WHERE id = ? AND ended = 0'
  ).run(gw.id);
  if (!claimed.changes) return;

  const ch = await client.channels.fetch(gw.channel_id).catch(() => null);
  if (!ch) return;

  const entries = db.prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?').all(gw.id);

  if (!entries.length) {
    if (gw.message_id) {
      const msg = await ch.messages.fetch(gw.message_id).catch(() => null);
      if (msg) {
        const newEmbed = EmbedBuilder.from(msg.embeds[0])
          .setDescription(`😢 Katılımcı olmadığı için kazanan çıkmadı.\n\n**Ödül:** ${gw.prize}`);
        await msg.edit({ embeds: [newEmbed], components: [] }).catch(() => {});
      }
    }
    ch.send(`😢 **${gw.prize}** çekilişine katılımcı olmadı.`).catch(() => {});
    return;
  }

  const pool = [...entries];
  const winners = [];
  for (let k = 0; k < gw.winners && pool.length > 0; k++) {
    const idx = Math.floor(Math.random() * pool.length);
    winners.push(pool.splice(idx, 1)[0].user_id);
  }

  const winnerMentions = winners.map((w) => `<@${w}>`).join(', ');

  if (gw.message_id) {
    const msg = await ch.messages.fetch(gw.message_id).catch(() => null);
    if (msg) {
      const newEmbed = EmbedBuilder.from(msg.embeds[0])
        .setDescription(`🎊 Çekiliş bitti!\n\n**Ödül:** ${gw.prize}\n**Kazanan(lar):** ${winnerMentions}`)
        .setColor(0x57f287);
      await msg.edit({ embeds: [newEmbed], components: [] }).catch(() => {});
    }
  }

  ch.send(`🎉 Tebrikler ${winnerMentions}! **${gw.prize}** kazandınız!`).catch(() => {});
}

module.exports.finishGiveaway = finishGiveaway;