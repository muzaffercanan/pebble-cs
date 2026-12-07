import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface DnsLookupInput {
  domain: string;
  tld: string;
  resolvedIp: string;
  cacheHit: boolean;
  rttMs: {
    clientToResolver: number;
    root: number;
    tld: number;
    auth: number;
  };
}

export interface DnsLookupOutput {
  ip: string;
  totalMs: number;
  hops: number;
}

export const dnsRecursiveLookup: ProblemDefinition<DnsLookupInput, DnsLookupOutput> = {
  slug: 'dns-recursive-lookup',
  title: 'DNS Recursive Resolution',
  hook: 'Trace how a recursive resolver walks Root, TLD, and Authoritative servers when its cache is cold.',
  course: 'networks',
  difficulty: 'medium',
  stageKind: 'lane',
  intuition:
    'Your browser only asks one server — the local recursive resolver — and waits for a final IP address. If the resolver already cached the answer, it replies immediately; otherwise it climbs down the DNS hierarchy one referral at a time, asking Root for the TLD, the TLD for the authoritative nameserver, and finally that nameserver for the A record.',
  timeComplexity: 'O(h) hierarchy levels',
  spaceComplexity: 'O(1) per lookup',
  pseudocode: [
    'client sends recursive query(domain) to resolver',
    'if resolver.cache has domain:',
    '  return cached IP to client',
    'tldNS = query(ROOT, domain)      // referral',
    'authNS = query(tldNS, domain)    // referral',
    'ip = query(authNS, domain)       // A record',
    'resolver.cache[domain] = ip; return ip',
  ],
  presets: [
    {
      id: 'cold-cache',
      label: 'Cold Cache (api.example.com)',
      input: {
        domain: 'api.example.com',
        tld: '.com',
        resolvedIp: '93.184.216.34',
        cacheHit: false,
        rttMs: { clientToResolver: 8, root: 18, tld: 24, auth: 28 },
      },
    },
    {
      id: 'warm-cache',
      label: 'Warm Cache Hit (cdn.example.org)',
      input: {
        domain: 'cdn.example.org',
        tld: '.org',
        resolvedIp: '198.51.100.42',
        cacheHit: true,
        rttMs: { clientToResolver: 6, root: 18, tld: 22, auth: 26 },
      },
    },
    {
      id: 'slow-auth',
      label: 'Slow Auth NS (shop.co.uk)',
      input: {
        domain: 'shop.co.uk',
        tld: '.uk',
        resolvedIp: '203.0.113.19',
        cacheHit: false,
        rttMs: { clientToResolver: 10, root: 16, tld: 22, auth: 54 },
      },
    },
  ],
  generate(input) {
    const { domain, tld, resolvedIp, cacheHit, rttMs } = input;
    const halfClient = Math.max(2, Math.round(rttMs.clientToResolver / 2));
    const cacheCheckMs = 4;
    const totalMs = cacheHit
      ? halfClient + cacheCheckMs + halfClient
      : halfClient + cacheCheckMs + rttMs.root + rttMs.tld + rttMs.auth + halfClient;
    const maxTime = totalMs + 6;
    const steps: AnimationStep[] = [];

    const addStep = (
      blocks: LaneBlock[],
      stateById: Record<string, LaneBlock['state']>,
      cursorTime: number,
      title: string,
      caption: string,
      codeLine: number,
      aux: AuxItem[],
    ) => {
      steps.push({
        title,
        caption,
        codeLine,
        scene: {
          kind: 'lane',
          minTime: 0,
          maxTime,
          unitLabel: 'ms',
          cursorTime,
          cursorLabel: `${cursorTime}ms`,
          blocks: blocks.map((b) => ({ ...b, state: stateById[b.id] ?? 'queued' })),
          aux,
        },
      });
    };

    if (cacheHit) {
      const t1 = halfClient;
      const t2 = t1 + cacheCheckMs;
      const t3 = t2 + halfClient;
      const blocks: LaneBlock[] = [
        { id: 'req', label: `Client: ${domain}?`, start: 0, end: t1, row: 0, state: 'idle' },
        { id: 'hit', label: 'Resolver: Cache HIT', start: t1, end: t2, row: 1, state: 'idle' },
        { id: 'res', label: `Reply: ${resolvedIp}`, start: t2, end: t3, row: 0, state: 'idle' },
      ];

      addStep(
        blocks, { req: 'active' }, t1,
        `Client queries resolver for ${domain}`,
        `The stub resolver sends a recursive DNS request for ${domain} to the local resolver (${halfClient} ms one-way).`,
        1, [{ label: 'Query', value: domain, tone: 'highlight' }, { label: 'Cache', value: 'Checking...' }],
      );
      addStep(
        blocks, { req: 'picked', hit: 'active' }, t2,
        'Resolver hits fresh local cache entry',
        `The recursive resolver already holds ${domain} -> ${resolvedIp} within its TTL, skipping Root, TLD, and Authoritative hops.`,
        2, [{ label: 'Cache', value: 'HIT', tone: 'good' }, { label: 'External Hops', value: '0' }],
      );
      addStep(
        blocks, { req: 'picked', hit: 'picked', res: 'picked' }, t3,
        `Return cached IP ${resolvedIp} in ${t3} ms`,
        `The resolver sends ${resolvedIp} straight back to the client. Total resolution took only ${t3} ms.`,
        3, [{ label: 'Resolved IP', value: resolvedIp, tone: 'good' }, { label: 'Total Time', value: `${t3} ms`, tone: 'good' }],
      );

      return { steps, output: { ip: resolvedIp, totalMs: t3, hops: 1 } };
    }

    const t1 = halfClient;
    const t2 = t1 + cacheCheckMs;
    const t3 = t2 + rttMs.root;
    const t4 = t3 + rttMs.tld;
    const t5 = t4 + rttMs.auth;
    const t6 = t5 + halfClient;

    const blocks: LaneBlock[] = [
      { id: 'req', label: `Client: ${domain}?`, start: 0, end: t1, row: 0, state: 'idle' },
      { id: 'miss', label: 'Resolver: Cache MISS', start: t1, end: t2, row: 1, state: 'idle' },
      { id: 'root', label: `Root (.): NS for ${tld}`, start: t2, end: t3, row: 2, state: 'idle' },
      { id: 'tld', label: `TLD (${tld}): Auth NS`, start: t3, end: t4, row: 3, state: 'idle' },
      { id: 'auth', label: `Auth NS: ${resolvedIp}`, start: t4, end: t5, row: 4, state: 'idle' },
      { id: 'res', label: `Reply + Cache: ${resolvedIp}`, start: t5, end: t6, row: 0, state: 'idle' },
    ];

    addStep(
      blocks, { req: 'active' }, t1,
      `Client sends query for ${domain}`,
      `Your stub resolver forwards a recursive lookup for ${domain} to the local recursive resolver.`,
      1, [{ label: 'Domain', value: domain, tone: 'highlight' }, { label: 'Elapsed', value: `${t1} ms` }],
    );
    addStep(
      blocks, { req: 'picked', miss: 'conflict' }, t2,
      'Local cache miss on recursive resolver',
      `No unexpired record exists for ${domain}, so the resolver must iteratively walk the DNS hierarchy starting at Root.`,
      2, [{ label: 'Cache', value: 'MISS', tone: 'highlight' }, { label: 'Next Hop', value: 'Root (.)' }],
    );
    addStep(
      blocks, { req: 'picked', miss: 'picked', root: 'active' }, t3,
      `Root server refers resolver to ${tld} TLD`,
      `Root does not know ${domain}'s IP, but replies in ${rttMs.root} ms with the nameserver address for the ${tld} top-level domain.`,
      4, [{ label: 'Referral', value: `${tld} TLD NS`, tone: 'highlight' }, { label: 'Elapsed', value: `${t3} ms` }],
    );
    addStep(
      blocks, { req: 'picked', miss: 'picked', root: 'picked', tld: 'active' }, t4,
      `${tld} TLD refers resolver to authoritative NS`,
      `The ${tld} TLD server answers in ${rttMs.tld} ms with the authoritative nameserver responsible for ${domain}'s zone.`,
      5, [{ label: 'Referral', value: 'Authoritative NS', tone: 'highlight' }, { label: 'Elapsed', value: `${t4} ms` }],
    );
    addStep(
      blocks, { req: 'picked', miss: 'picked', root: 'picked', tld: 'picked', auth: 'active' }, t5,
      `Authoritative NS returns A record ${resolvedIp}`,
      `The authoritative nameserver holds the zone file and returns ${domain} -> ${resolvedIp} in ${rttMs.auth} ms.`,
      6, [{ label: 'A Record', value: resolvedIp, tone: 'good' }, { label: 'Elapsed', value: `${t5} ms` }],
    );
    addStep(
      blocks, { req: 'picked', miss: 'picked', root: 'picked', tld: 'picked', auth: 'picked', res: 'picked' }, t6,
      `Cache record and reply to client (${t6} ms)`,
      `The resolver caches ${domain} -> ${resolvedIp} for future lookups and delivers the final IP to the client in ${t6} ms across 4 hops.`,
      7, [
        { label: 'Resolved IP', value: resolvedIp, tone: 'good' },
        { label: 'Total Time', value: `${t6} ms`, tone: 'good' },
        { label: 'Hops', value: '4' },
      ],
    );

    return { steps, output: { ip: resolvedIp, totalMs: t6, hops: 4 } };
  },
};
