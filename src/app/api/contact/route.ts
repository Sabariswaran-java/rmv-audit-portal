export const dynamic = "force-dynamic";

const DEFAULT_SOCIAL_URLS = {
  twitter: "https://x.com/",
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  whatsapp: "https://www.whatsapp.com/"
};

function configuredValue(name: string, fallback = "") {
  return process.env[name]?.trim() || fallback;
}

function configuredEmail() {
  const email = configuredValue("RMV_CONTACT_EMAIL");
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

function configuredMapUrl() {
  const value = configuredValue("RMV_CONTACT_MAP_URL");
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function configuredSocialUrl(name: string, allowedHosts: readonly string[], fallback: string) {
  const value = configuredValue(name);
  if (!value) return fallback;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && allowedHosts.includes(url.hostname.toLowerCase())
      ? url.toString()
      : fallback;
  } catch {
    return fallback;
  }
}

export async function GET() {
  return Response.json({
    officeName: configuredValue("RMV_CONTACT_OFFICE_NAME", "RMV Audits"),
    officeAddress: configuredValue("RMV_CONTACT_OFFICE_ADDRESS", "Office location details are available on request."),
    officeCityRegion: configuredValue("RMV_CONTACT_OFFICE_CITY_REGION"),
    email: configuredEmail(),
    phone: configuredValue("RMV_CONTACT_PHONE"),
    advisoryHours: configuredValue(
      "RMV_CONTACT_ADVISORY_HOURS",
      "By appointment; submit an inquiry to confirm availability."
    ),
    timeZone: configuredValue("RMV_CONTACT_TIME_ZONE"),
    mapUrl: configuredMapUrl(),
    socials: {
      twitter: configuredSocialUrl("RMV_CONTACT_TWITTER_URL", ["twitter.com", "www.twitter.com", "x.com", "www.x.com"], DEFAULT_SOCIAL_URLS.twitter),
      facebook: configuredSocialUrl("RMV_CONTACT_FACEBOOK_URL", ["facebook.com", "www.facebook.com", "m.facebook.com"], DEFAULT_SOCIAL_URLS.facebook),
      instagram: configuredSocialUrl("RMV_CONTACT_INSTAGRAM_URL", ["instagram.com", "www.instagram.com"], DEFAULT_SOCIAL_URLS.instagram),
      whatsapp: configuredSocialUrl("RMV_CONTACT_WHATSAPP_URL", ["wa.me", "api.whatsapp.com", "www.whatsapp.com"], DEFAULT_SOCIAL_URLS.whatsapp)
    }
  }, {
    headers: { "Cache-Control": "no-store" }
  });
}
