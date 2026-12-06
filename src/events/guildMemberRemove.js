const { Events, EmbedBuilder } = require('discord.js');
const settings = require('../utils/settings');

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member) {
    const gid = member.guild.id;

    const goodbyeId = settings.get(gid, 'goodbye_channel');
    if (goodbyeId) {
      const ch = member.guild.channels.cache.get(goodbyeId);
      if (ch) ch.send(`👋 **${member.user.tag}** sunucudan ayrıldı.`).catch(() => {});
    }

    const logId = settings.get(gid, 'log_channel');
    if (logId) {
      const log = member.guild.channels.cache.get(logId);
      if (log) {
        log.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xed4245)
              .setTitle('📤 Üye ayrıldı')
              .setDescription(`${member.user.tag} (${member.id})`)
              .setTimestamp(),
          ],
        }).catch(() => {});
      }
    }
  },
};