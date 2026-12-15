export const DEFAULT_DOCK_LINKS = [
  { id: 'instagram', title: 'Instagram', href: 'https://instagram.com/', iconUrl: '' },
  { id: 'chatgpt', title: 'ChatGPT', href: 'https://chat.openai.com/', iconUrl: '' },
  { id: 'perplexity', title: 'Perplexity', href: 'https://www.perplexity.ai/', iconUrl: '' },
  { id: 'claude', title: 'Claude', href: 'https://claude.ai/', iconUrl: '' },
  { id: 'gemini', title: 'Gemini', href: 'https://gemini.google.com/', iconUrl: '' },
  { id: 'linkedin', title: 'LinkedIn', href: 'https://www.linkedin.com/', iconUrl: '' },
  { id: 'github', title: 'GitHub', href: 'https://github.com/', iconUrl: '' },
  { id: 'youtube', title: 'YouTube', href: 'https://www.youtube.com/', iconUrl: '' },
];

const BRAND_SLUGS = {
  'instagram.com': 'instagram',
  'openai.com': 'openai',
  'chat.openai.com': 'openai',
  'chatgpt.com': 'openai',
  'perplexity.ai': 'perplexity',
  'claude.ai': 'anthropic',
  'anthropic.com': 'anthropic',
  'gemini.google.com': 'googlegemini',
  'github.com': 'github',
  'youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'x.com': 'x',
  'twitter.com': 'x',
  'reddit.com': 'reddit',
  'notion.so': 'notion',
  'notion.site': 'notion',
  'figma.com': 'figma',
  'spotify.com': 'spotify',
  'open.spotify.com': 'spotify',
  'discord.com': 'discord',
  'twitch.tv': 'twitch',
  'netflix.com': 'netflix',
  'mail.google.com': 'gmail',
  'drive.google.com': 'googledrive',
  'calendar.google.com': 'googlecalendar',
  'docs.google.com': 'googledocs',
  'sheets.google.com': 'googlesheets',
  'vercel.com': 'vercel',
  'linear.app': 'linear',
  'slack.com': 'slack',
  'stackoverflow.com': 'stackoverflow',
  'medium.com': 'medium',
  'gitlab.com': 'gitlab',
  'dribbble.com': 'dribbble',
  'behance.net': 'behance',
  'pinterest.com': 'pinterest',
  'whatsapp.com': 'whatsapp',
  'web.whatsapp.com': 'whatsapp',
  'telegram.org': 'telegram',
  'web.telegram.org': 'telegram',
  'wikipedia.org': 'wikipedia',
  'amazon.com': 'amazon',
  'apple.com': 'apple',
};

export function normalizeDockUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

export function normalizeIconInput(rawIcon) {
  const trimmed = (rawIcon || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('si:')) {
    const slug = trimmed.slice(3).trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    return slug ? `si:${slug}` : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

export function getHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

export function suggestTitleFromUrl(url) {
  const host = getHostname(url);
  if (!host) return '';
  const parts = host.split('.');
  const core = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
  return core.charAt(0).toUpperCase() + core.slice(1);
}

export function matchBrandSlug(hostname) {
  if (!hostname) return null;
  if (BRAND_SLUGS[hostname]) return BRAND_SLUGS[hostname];
  for (const [domain, slug] of Object.entries(BRAND_SLUGS)) {
    if (hostname === domain || hostname.endsWith(`.${domain}`)) {
      return slug;
    }
  }
  return null;
}

export function isLinkedInHost(hostname) {
  return hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com');
}

export function getLogoCandidates({ href, iconUrl }) {
  const candidates = [];
  const custom = normalizeIconInput(iconUrl);
  if (custom) {
    if (custom.startsWith('si:')) {
      const slug = custom.slice(3);
      candidates.push({
        kind: 'brand',
        src: `https://cdn.simpleicons.org/${encodeURIComponent(slug)}/ffffff`,
      });
    } else {
      candidates.push({ kind: 'custom', src: custom });
    }
  }

  const host = getHostname(href);
  if (host) {
    const slug = matchBrandSlug(host);
    if (slug) {
      candidates.push({
        kind: 'brand',
        src: `https://cdn.simpleicons.org/${encodeURIComponent(slug)}/ffffff`,
      });
    }
    candidates.push({
      kind: 'favicon',
      src: `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`,
    });
    candidates.push({
      kind: 'favicon',
      src: `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`,
    });
  }

  return candidates;
}

export function getMonogram(title, href) {
  const label = (title || getHostname(href) || '?').trim();
  const words = label.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return label.slice(0, 2).toUpperCase();
}
