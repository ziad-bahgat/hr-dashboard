export function getAvatarUrl(name = 'User', profileUrl = null) {
  if (profileUrl && typeof profileUrl === 'string' && !profileUrl.includes('via.placeholder.com') && !profileUrl.includes('ui-avatars.com')) {
    return profileUrl;
  }
  const initials = (name || 'User')
    .trim()
    .split(/\s+/)
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'U';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#0D8ABC"/><text x="50" y="54" font-family="system-ui, -apple-system, sans-serif" font-size="42" font-weight="700" fill="#FFFFFF" text-anchor="middle" dominant-baseline="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
