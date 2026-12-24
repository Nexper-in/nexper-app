export const rupee = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

// Marks text for translation (see lib/i18n.js); the caller translates it.
const T = (text) => text;

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return T("Good morning");
  if (h < 17) return T("Good afternoon");
  return T("Good evening");
}

// user.user_metadata.full_name, falling back to the email's local part,
// then to the shop's own name (a phone sign-in collects neither a name
// nor an email) — pass the active shop's name as shopName.
export function displayName(user, shopName) {
  if (!user) return "";
  const fullName = user.user_metadata?.full_name;
  if (fullName) return fullName.split(" ")[0];
  const emailName = user.email?.split("@")[0];
  if (emailName) return emailName;
  return shopName || "";
}

// Up to 2 letters for an avatar badge — first + last name initials, the
// first two letters of a single name, the email's first letter, or (with
// neither — a phone sign-in) the shop's own initials, the same way.
export function initials(user, shopName) {
  if (!user) return "";
  const fullName = user.user_metadata?.full_name?.trim();
  if (fullName) return initialsFromWords(fullName);
  if (user.email) return user.email[0].toUpperCase();
  if (shopName?.trim()) return initialsFromWords(shopName);
  return "";
}

function initialsFromWords(text) {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}
