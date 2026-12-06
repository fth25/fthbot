const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} = require('discord.js');
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  StreamType,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
} = require('@discordjs/voice');
const play = require('play-dl');
const { Ytdl, Quality } = require('@distube/ytdl-core');
const ytdl = new Ytdl();
const ffmpegPath = require('ffmpeg-static');
const config = require('../config');

process.env.FFMPEG_PATH = ffmpegPath;

const queues = new Map();

function getQueue(guildId) {
  if (!queues.has(guildId)) {
    queues.set(guildId, { voice: null, player: null, queue: [], current: null });
  }
  return queues.get(guildId);
}

function ephem(content) {
  return { content, flags: MessageFlags.Ephemeral };
}

async function getTrack(query) {
  let url = query;

  if (!/^https?:\/\//i.test(query)) {
    const results = await play.search(query, { limit: 1, source: { youtube: 'video' } });
    if (!results.length) throw new Error('YouTube üzerinde sonuç bulunamadı.');
    url = results[0].url;
  }

  const info = await play.video_info(url);
  const video = info.video_details;
  return {
    title: video.title || 'Bilinmeyen şarkı',
    url: video.url,
    duration: video.durationInSec ? formatDuration(video.durationInSec) : 'Bilinmiyor',
    info,
  };
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

async function playNext(interaction, queue) {
  if (!queue.queue.length) {
    queue.current = null;
    return;
  }

  const track = queue.queue.shift();
  queue.current = track;

  try {
    const stream = ytdl.download(track.url, {
      filter: { hasAudio: true, hasVideo: false },
      quality: Quality.HighestAudio,
      highWaterMark: 1 << 25,
    });
    const resource = createAudioResource(stream, {
      inputType: StreamType.Arbitrary,
    });
    queue.player.play(resource);

    await interaction.followUp({
      embeds: [
        new EmbedBuilder()
          .setColor(config.embedColor)
          .setTitle('▶️ Şimdi çalıyor')
          .setDescription(`[${track.title}](${track.url})`)
          .addFields({ name: 'Süre', value: track.duration, inline: true }),
      ],
    }).catch(() => {});
  } catch (error) {
    console.error('[muzik] Şarkı çalınamadı:', error);
    queue.current = null;
    await interaction.followUp({
      content: `❌ **${track.title}** çalınamadı. Sıradaki parçaya geçiliyor.`,
      flags: MessageFlags.Ephemeral,
    }).catch(() => {});
    playNext(interaction, queue);
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('muzik')
    .setDescription('YouTube müzik oynatıcı.')
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub
        .setName('oynat')
        .setDescription('Bir YouTube şarkısını veya arama ifadesini çalar.')
        .addStringOption((option) =>
          option
            .setName('parca')
            .setDescription('YouTube URL veya şarkı adı')
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub.setName('duraklat').setDescription('Müziği duraklatır.')
    )
    .addSubcommand((sub) =>
      sub.setName('devam').setDescription('Duraklatılmış müziği devam ettirir.')
    )
    .addSubcommand((sub) =>
      sub.setName('gec').setDescription('Sıradaki parçaya geçer.')
    )
    .addSubcommand((sub) =>
      sub.setName('dur').setDescription('Müziği durdurur ve kuyrukta kalanları siler.')
    )
    .addSubcommand((sub) =>
      sub.setName('kuyruk').setDescription('Çalma kuyruğunu gösterir.')
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    if (subcommand === 'kuyruk') {
      const queue = queues.get(guildId);
      if (!queue?.current && !queue?.queue.length) {
        return interaction.reply(ephem('Çalma kuyruğu boş.'));
      }

      const lines = [];
      if (queue.current) lines.push(`▶️ **Şimdi:** [${queue.current.title}](${queue.current.url})`);
      queue.queue.slice(0, 10).forEach((track, index) => {
        lines.push(`**${index + 1}.** [${track.title}](${track.url})`);
      });
      if (queue.queue.length > 10) lines.push(`… ve ${queue.queue.length - 10} parça daha`);

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle('🎵 Çalma Kuyruğu')
            .setDescription(lines.join('\n')),
        ],
      });
    }

    const queue = getQueue(guildId);

    if (subcommand === 'oynat') {
      const memberChannel = interaction.member.voice.channel;
      if (!memberChannel) {
        return interaction.reply(ephem('Önce bir sesli kanala katılmalısın.'));
      }

      await interaction.deferReply();

      try {
        const query = interaction.options.getString('parca');
        const track = await getTrack(query);
        queue.queue.push(track);

        if (!queue.voice || queue.voice.state.status === VoiceConnectionStatus.Destroyed) {
          const connection = joinVoiceChannel({
            channelId: memberChannel.id,
            guildId: guildId,
            adapterCreator: interaction.guild.voiceAdapterCreator,
          });

          const player = createAudioPlayer();
          connection.subscribe(player);
          queue.voice = connection;
          queue.player = player;

          player.on(AudioPlayerStatus.Idle, () => {
            playNext(interaction, queue);
          });

          connection.on(VoiceConnectionStatus.Disconnected, async () => {
            try {
              await Promise.race([
                entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
                entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
              ]);
            } catch {
              connection.destroy();
              queue.voice = null;
              queue.player = null;
              queue.queue = [];
              queue.current = null;
            }
          });
        }

        if (!queue.current && queue.player.state.status !== AudioPlayerStatus.Playing) {
          await playNext(interaction, queue);
        } else {
          await interaction.followUp({
            embeds: [
              new EmbedBuilder()
                .setColor(config.embedColor)
                .setTitle('➕ Kuyruğa eklendi')
                .setDescription(`[${track.title}](${track.url})`)
                .addFields(
                  { name: 'Sıra', value: `${queue.queue.length}`, inline: true },
                  { name: 'Süre', value: track.duration, inline: true }
                ),
            ],
          });
        }

        await interaction.editReply({
          content: `✅ **${track.title}** işlendi.`,
        });
      } catch (error) {
        console.error('[muzik]', error);
        await interaction.editReply({
          content: `❌ Müzik oynatılamadı: ${error.message}`,
        });
      }
      return;
    }

    if (!queue.player) {
      return interaction.reply(ephem('Şu anda çalan bir müzik yok.'));
    }

    if (subcommand === 'duraklat') {
      queue.player.pause();
      return interaction.reply('⏸️ Müzik duraklatıldı.');
    }

    if (subcommand === 'devam') {
      queue.player.unpause();
      return interaction.reply('▶️ Müzik devam ediyor.');
    }

    if (subcommand === 'gec') {
      if (!queue.queue.length) {
        queue.player.stop();
        queue.current = null;
        return interaction.reply('⏭️ Kuyrukta başka parça yok.');
      }
      queue.player.stop();
      return interaction.reply('⏭️ Sıradaki parçaya geçiliyor.');
    }

    if (subcommand === 'dur') {
      queue.queue = [];
      queue.current = null;
      queue.player.stop();
      queue.voice?.destroy();
      queue.voice = null;
      queue.player = null;
      return interaction.reply('⏹️ Müzik durduruldu ve ses kanalından ayrıldım.');
    }
  },
};
