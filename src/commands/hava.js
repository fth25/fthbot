const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const config = require('../config');

const weatherDescriptions = {
  0: 'Açık', 1: 'Çoğunlukla açık', 2: 'Parçalı bulutlu', 3: 'Bulutlu',
  45: 'Sisli', 48: 'Kırağılı sis', 51: 'Hafif çiseleyen', 53: 'Çiseleyen',
  55: 'Yoğun çiseleyen', 56: 'Hafif donmuş çiseleme', 57: 'Donmuş çiseleme',
  61: 'Hafif yağmur', 63: 'Yağmur', 65: 'Yoğun yağmur',
  66: 'Hafif donmuş yağmur', 67: 'Donmuş yağmur', 71: 'Hafif kar',
  73: 'Kar', 75: 'Yoğun kar', 77: 'Kar taneleri',
  80: 'Hafif sağanak', 81: 'Sağanak', 82: 'Yoğun sağanak',
  85: 'Hafif kar sağanağı', 86: 'Kar sağanağı', 95: 'Gök gürültülü',
  96: 'Gök gürültülü, hafif dolu', 99: 'Gök gürültülü, dolu',
};

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Hava servisi hatası (${response.status})`);
  return response.json();
}

function normalizePlaceName(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function findCityFeature(features, query) {
  const searchName = normalizePlaceName(query.split(',')[0]);
  const supportedTypes = new Set(['city', 'district', 'locality', 'village', 'state']);

  return features
    .filter((feature) => {
      const properties = feature.properties || {};
      if (!supportedTypes.has(properties.type)) return false;

      return [
        properties.name,
        properties.city,
        properties.district,
        properties.locality,
        properties.state,
      ].some((name) => name && normalizePlaceName(name) === searchName);
    })
    .sort((a, b) => {
      const priority = { city: 0, district: 1, locality: 2, village: 3, state: 4 };
      return priority[a.properties.type] - priority[b.properties.type] ||
        Number(b.properties.countrycode === 'TR') - Number(a.properties.countrycode === 'TR');
    })[0];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('hava')
    .setDescription('Belirtilen şehrin güncel hava durumunu gösterir.')
    .addStringOption((option) =>
      option
        .setName('sehir')
        .setDescription('Şehir veya ilçe adı')
        .setRequired(true)
    ),

  async execute(interaction) {
    const city = interaction.options.getString('sehir');
    await interaction.deferReply();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);

    try {
      const searchUrl = new URL('https://photon.komoot.io/api/');
      searchUrl.searchParams.set('q', city);
      searchUrl.searchParams.set('limit', '20');
      searchUrl.searchParams.set('lat', '39');
      searchUrl.searchParams.set('lon', '35');

      const search = await fetchJson(searchUrl, controller.signal);
      const feature = findCityFeature(search.features || [], city);
      if (!feature) {
        await interaction.editReply(`❌ **${city}** için uygun bir şehir veya ilçe bulunamadı.`);
        return;
      }

      const properties = feature.properties || {};
      const [longitude, latitude] = feature.geometry.coordinates;
      const placeName = properties.name || city;
      const placeParts = [
        properties.district,
        properties.city,
        properties.state,
        properties.country,
      ].filter(Boolean);
      const uniqueParts = [...new Set(placeParts.filter((part) => part !== placeName))];

      const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast');
      weatherUrl.searchParams.set('latitude', String(latitude));
      weatherUrl.searchParams.set('longitude', String(longitude));
      weatherUrl.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m'
      );
      weatherUrl.searchParams.set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'
      );
      weatherUrl.searchParams.set('timezone', 'auto');
      weatherUrl.searchParams.set('forecast_days', '7');
      weatherUrl.searchParams.set('wind_speed_unit', 'kmh');

      const weather = await fetchJson(weatherUrl, controller.signal);
      const current = weather.current;
      const daily = weather.daily;
      if (!current || !daily) throw new Error('Hava verisi eksik geldi');

      const code = current.weather_code;
      const description = weatherDescriptions[code] || 'Belirsiz';
      const todayMax = daily.temperature_2m_max?.[0];
      const todayMin = daily.temperature_2m_min?.[0];
      const rainChance = daily.precipitation_probability_max?.[0];

      const embed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle(`🌤️ ${placeName} Hava Durumu`)
        .setDescription(uniqueParts.length ? uniqueParts.slice(0, 3).join(', ') : placeName)
        .addFields(
          { name: 'Sıcaklık', value: `${current.temperature_2m.toFixed(1)} °C`, inline: true },
          { name: 'Hissedilen', value: `${current.apparent_temperature.toFixed(1)} °C`, inline: true },
          { name: 'Durum', value: description, inline: true },
          { name: 'Nem', value: `%${current.relative_humidity_2m}`, inline: true },
          { name: 'Rüzgar', value: `${current.wind_speed_10m.toFixed(1)} km/h`, inline: true },
          { name: 'Yağış ihtimali', value: rainChance != null ? `%${rainChance}` : '-', inline: true },
          {
            name: 'Bugünün Sıcaklığı',
            value: todayMin != null && todayMax != null
              ? `Düşük ${todayMin.toFixed(1)} °C · Yüksek ${todayMax.toFixed(1)} °C`
              : '-',
            inline: false,
          }
        )
        .setFooter({ text: 'Veri: Open-Meteo · fthsky' })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      if (error.name === 'AbortError') {
        await interaction.editReply('❌ Hava durumu servisine ulaşılamadı (zaman aşımı).');
      } else {
        console.error('[hava]', error);
        await interaction.editReply(`❌ Hava durumu alınamadı: ${error.message}`);
      }
    } finally {
      clearTimeout(timeout);
    }
  },
};
