const { Events, EmbedBuilder } = require('discord.js');
const settings = require('../utils/settings');

module.exports = {
  name: Events.MessageUpdate,
  async execute(oldMsg, newMsg) {
    if (!newMsg.guild || newMsg.author?.bot) return;
    if (oldMsg.content === newMsg.content) return;
    const logId = settings.get(newMsg.guild.id, 'log_channel');
    if (!logId) return;
    const log = newMsg.guild.channels.cache.get(logId);
    if (!log) return;
    log.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0xfee75c)
          .setTitle('✏️ Mesaj düzenlendi')
          .addFields(
            { name: 'Kanal', value: `${newMsg.channel}`, inline: true },
            { name: 'Yazar', value: `${newMsg.author}`, inline: true },
            { name: 'Eski', value: oldMsg.content?.slice(0, 1000) || '*boş*' },
            { name: 'Yeni', value: newMsg.content?.slice(0, 1000) || '*boş*' }
          )
          .setTimestamp(),
      ],
    }).catch(() => {});
  },
};