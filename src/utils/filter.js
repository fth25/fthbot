const config = require('../config');

const recent = new Map();

function extractLinks(text) {
  const regex = /(https?:\/\/[^\s]+)/gi;
  return text.match(regex) || [];
}

function isAllowed(url, allowed) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
    return allowed.some((d) => host === d || host.endsWith('.' + d));
  } catch {
    return false;
  }
}

function checkMessage(message) {
  const f = config.filter;
  if (!f.enabled) return null;

  const content = message.content || '';
  const lower = content.toLowerCase();
  const userId = message.author.id;
  const now = Date.now();

  // 1) Yasaklı kelime
  for (const w of f.bannedWords) {
    if (w && lower.includes(w.toLowerCase())) return `Yasaklı kelime: ${w}`;
  }

  // 2) Mention spam
  if (message.mentions.users.size > f.maxMentions) {
    return `Çok fazla mention (${message.mentions.users.size})`;
  }

  // 3) Caps lock
  const letters = content.replace(/[^a-zA-ZğüşıöçĞÜŞİÖÇ]/g, '');
  if (letters.length >= 8) {
    const caps = letters.replace(/[^A-ZĞÜŞİÖÇ]/g, '').length;
    if (caps / letters.length >= f.maxCapsRatio) return 'Aşırı büyük harf';
  }

  // 4) Link filtresi
  if (f.blockLinks) {
    const links = extractLinks(content);
    if (links.some((u) => !isAllowed(u, f.allowedDomains))) {
      return 'İzinsiz link';
    }
  }

  // 5) Rate limit (anti-spam)
  const rec = recent.get(userId) || { times: [], last: '', dupCount: 0 };
  rec.times = rec.times.filter((t) => now - t < 5000);
  rec.times.push(now);
  if (rec.times.length >= (f.rateLimit || 5)) {
    recent.delete(userId);
    return `Spam (5sn'de ${rec.times.length} mesaj)`;
  }

  // 6) Aynı mesaj tekrarı
  if (rec.last === lower) {
    rec.dupCount++;
    if (rec.dupCount >= f.maxDuplicates) {
      recent.delete(userId);
      return 'Aynı mesaj tekrarı';
    }
  } else {
    rec.last = lower;
    rec.dupCount = 1;
  }

  recent.set(userId, rec);
  setTimeout(() => recent.delete(userId), 10_000);

  return null;
}

module.exports = { checkMessage };