module.exports = {
  botName: 'fth25',
  embedColor: 0x5865f2,

  welcomeChannelId: null,
  goodbyeChannelId: null,
  logChannelId: null,
  autoRoleId: null,
  ticketCategoryId: null,
  ticketLogChannelId: null,
  levelUpChannelId: null,

  roleMenu: {
    // 'Duyuru': '111111111111111111',
  },

  xp: {
    minPerMessage: 15,
    maxPerMessage: 25,
    cooldownMs: 60_000,
  },

  filter: {
    enabled: true,
    bannedWords: ['küfür1', 'küfür2'],
    maxMentions: 5,
    maxCapsRatio: 0.7,
    maxDuplicates: 4,
    timeoutMinutes: 10,
    // YENİ:
    rateLimit: 5,           // 5 saniyede 5+ mesaj → spam
    blockLinks: true,       // link filtresi açık
    allowedDomains: [       // izinli siteler
      'tenor.com', 'giphy.com', 'youtube.com', 'youtu.be',
      'spotify.com', 'github.com', 'discord.com', 'discord.gg',
    ],
  },
};