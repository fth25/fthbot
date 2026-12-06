const { Events, EmbedBuilder } = require('discord.js');
const settings = require('../utils/settings');

module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(oldM, newM) {
    const logId = settings.get(newM.guild.id, 'log_channel');
    if (!logId) return;
    const log = newM.guild.channels.cache.get(logId);
    if (!log) return;

    const added = newM.roles.cache.filter((r) => !oldM.roles.cache.has(r.id));
    const removed = oldM.roles.cache.filter((r) => !newM.roles.cache.has(r.id));

    if (added.size) {
      log.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setDescription(`➕ ${newM} roller aldı: ${added.map((r) => r).join(', ')}`),
        ],
      }).catch(() => {});
    }
    if (removed.size) {
      log.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setDescription(`➖ ${newM} roller kaybetti: ${removed.map((r) => r).join(', ')}`),
        ],
      }).catch(() => {});
    }
  },
};