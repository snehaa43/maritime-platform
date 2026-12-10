import { isIpInAllowList, normalizeIp } from './request-context';

describe('request-context IP allow-list', () => {
  it('normalizes IPv4-mapped IPv6 addresses', () => {
    expect(normalizeIp('::ffff:127.0.0.1')).toBe('127.0.0.1');
  });

  it('allows all IPs when allow-list is empty', () => {
    expect(isIpInAllowList('203.0.113.10', '')).toBe(true);
    expect(isIpInAllowList('203.0.113.10', undefined)).toBe(true);
  });

  it('matches exact IP and CIDR ranges', () => {
    const allowList = '127.0.0.1, 10.20.0.0/16';
    expect(isIpInAllowList('::ffff:127.0.0.1', allowList)).toBe(true);
    expect(isIpInAllowList('10.20.5.42', allowList)).toBe(true);
    expect(isIpInAllowList('192.168.1.10', allowList)).toBe(false);
  });
});
