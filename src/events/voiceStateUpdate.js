const { Events, EmbedBuilder } = require('discord.js');
const settings = require('../utils/settings');

module.exports = {
  name: Events.VoiceStateUpdate,
  async execute(oldS, newS) {
    const logId = settings.get(newS.guild.id, 'log_channel');
    if (!logId) return;
    const log = newS.guild.channels.cache.get(logId);
    if (!log) return;
    const member = newS.member;
    if (!member || member.user.bot) return;

    if (!oldS.channel && newS.channel) {
      log.send({ embeds: [new EmbedBuilder().setColor(0x57f287).setDescription(`🔊 ${member} → **${newS.channel.name}** katıldı`)] }).catch(() => {});
    } else if (oldS.channel && !newS.channel) {
      log.send({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription(`🔇 ${member} → **${oldS.channel.name}** ayrıldı`)] }).catch(() => {});
    } else if (oldS.channel && newS.channel && oldS.channel.id !== newS.channel.id) {
      log.send({ embeds: [new EmbedBuilder().setColor(0xfee75c).setDescription(`🔁 ${member} → **${oldS.channel.name}** → **${newS.channel.name}**`)] }).catch(() => {});
    }
  },
};