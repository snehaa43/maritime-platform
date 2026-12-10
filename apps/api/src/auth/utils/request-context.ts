import { type Request } from 'express';
import ipaddr from 'ipaddr.js';
import { DEVICE_COOKIE_NAME } from '../tokens/token.service';

export function normalizeIp(rawIp: string | undefined): string {
  if (!rawIp) return 'unknown';
  const trimmed = rawIp.trim();
  try {
    const parsed = ipaddr.parse(trimmed);
    if (parsed.kind() === 'ipv6' && (parsed as ipaddr.IPv6).isIPv4MappedAddress()) {
      return (parsed as ipaddr.IPv6).toIPv4Address().toString();
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

export function extractClientIp(req: Request): string {
  return normalizeIp(req.ip || req.socket.remoteAddress);
}

export function extractDeviceId(req: Request): string {
  const headerVal = req.header('x-device-id')?.trim();
  if (headerVal && headerVal.length >= 6 && headerVal.length <= 128) {
    return headerVal;
  }
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  const cookieVal = cookies?.[DEVICE_COOKIE_NAME]?.trim();
  if (cookieVal && cookieVal.length >= 6 && cookieVal.length <= 128) {
    return cookieVal;
  }
  return 'no-device-id';
}

export function isIpInAllowList(clientIp: string, allowListCsv: string | undefined): boolean {
  if (!allowListCsv || allowListCsv.trim().length === 0) {
    return true;
  }

  let parsedClient: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    const parsed = ipaddr.parse(normalizeIp(clientIp));
    parsedClient =
      parsed.kind() === 'ipv6' && (parsed as ipaddr.IPv6).isIPv4MappedAddress()
        ? (parsed as ipaddr.IPv6).toIPv4Address()
        : parsed;
  } catch {
    return false;
  }

  const entries = allowListCsv
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  for (const entry of entries) {
    try {
      if (entry.includes('/')) {
        const cidr = ipaddr.parseCIDR(entry);
        if (parsedClient.kind() === cidr[0].kind() && parsedClient.match(cidr)) {
          return true;
        }
      } else {
        const parsedAllowed = ipaddr.parse(normalizeIp(entry));
        if (
          parsedAllowed.kind() === parsedClient.kind() &&
          parsedAllowed.toNormalizedString() === parsedClient.toNormalizedString()
        ) {
          return true;
        }
      }
    } catch {
      continue;
    }
  }

  return false;
}
