const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config');

module.exports = [
  {
    data: new SlashCommandBuilder().setName('ticketpanel').setDescription('Ticket paneli gönderir.')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const categories = ['Destek', 'Şikayet', 'Satın Alma'];
      const row = new ActionRowBuilder();
      for (const c of categories) {
        row.addComponents(new ButtonBuilder().setCustomId(`ticket_open_${c}`).setLabel(c).setStyle(ButtonStyle.Primary));
      }
      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle('🎫 Destek Sistemi')
            .setDescription('Butonlardan birine basarak ticket açabilirsin.'),
        ],
        components: [row],
      });
    },
  },
];