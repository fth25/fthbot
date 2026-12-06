const { Events, EmbedBuilder } = require('discord.js');
const settings = require('../utils/settings');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    const gid = member.guild.id;

    if (!member.user.bot) {
      const autoRoleId = settings.get(gid, 'auto_role');
      if (autoRoleId) {
        await member.roles.add(autoRoleId, 'Otomatik rol').catch(() => {});
      }
    }

    const welcomeId = settings.get(gid, 'welcome_channel');
    if (welcomeId) {
      const channel = member.guild.channels.cache.get(welcomeId);
      if (channel) {
        channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setAuthor({
                name: member.user.tag,
                iconURL: member.user.displayAvatarURL({ size: 256 }),
              })
              .setTitle('🎉 Yeni Üyemiz Aramıza Katıldı!')
              .setDescription(
                `${member} **${member.guild.name}** topluluğuna hoş geldin!\n\n` +
                `👤 **Ad:** ${member.user.tag}\n` +
                `🆔 **Üye No:** ${member.guild.memberCount}`
              )
              .setThumbnail(member.user.displayAvatarURL({ size: 512 }))
              .setImage(member.user.bannerURL({ size: 512, extension: 'png' }) || member.user.displayAvatarURL({ size: 512 }))
              .setFooter({ text: 'Hoş geldin!', iconURL: member.guild.iconURL({ size: 128 }) })
              .setTimestamp(),
          ],
        }).catch(() => {});
      }
    }

    const logId = settings.get(gid, 'log_channel');
    if (logId) {
      const log = member.guild.channels.cache.get(logId);
      if (log) {
        log.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle('📥 Üye katıldı')
              .setDescription(`${member.user.tag} (${member.id})`)
              .setTimestamp(),
          ],
        }).catch(() => {});
      }
    }
  },
};