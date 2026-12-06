const { Events, EmbedBuilder } = require('discord.js');
const settings = require('../utils/settings');

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    if (!message.guild || message.author?.bot) return;

    const logId = settings.get(message.guild.id, 'log_channel');
    if (!logId) return;
    const log = message.guild.channels.cache.get(logId);
    if (!log) return;

    // Ghost ping kontrolü
    const isGhostPing =
      message.mentions &&
      (message.mentions.users.size > 0 || message.mentions.roles.size > 0);

    if (isGhostPing) {
      const mentions = [
        ...message.mentions.users.map((u) => `<@${u.id}>`),
        ...message.mentions.roles.map((r) => `<@&${r.id}>`),
      ].join(' ');
      log.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xeb459e)
            .setTitle('👻 Ghost Ping!')
            .setDescription(`**${message.author.tag}** mention içeren mesajını sildi.`)
            .addFields(
              { name: 'Kanal', value: `${message.channel}`, inline: true },
              { name: 'Yazar', value: `${message.author}`, inline: true },
              { name: 'Etiketlenen', value: mentions || '-', inline: false },
              { name: 'İçerik', value: message.content?.slice(0, 500) || '*boş*' }
            )
            .setTimestamp(),
        ],
      }).catch(() => {});
      return;
    }

    // Normal silme logu
    log.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0xed4245)
          .setTitle('🗑️ Mesaj silindi')
          .addFields(
            { name: 'Kanal', value: `${message.channel}`, inline: true },
            { name: 'Yazar', value: `${message.author}`, inline: true },
            { name: 'İçerik', value: message.content?.slice(0, 1000) || '*boş*' }
          )
          .setTimestamp(),
      ],
    }).catch(() => {});
  },
};