import type { AnimationStep, AuxItem, LaneBlock, ProblemDefinition } from '../../engine/types';

export interface RaftNodeInput {
  id: string;
  initialRole: 'leader' | 'follower' | 'down';
  crashAtMs?: number;
  lastLogTerm: number;
  lastLogIndex: number;
  timeoutsMs: number[];
  delaysMs?: Record<string, number>;
}

export interface RaftElectionInput {
  initialTerm: number;
  defaultDelayMs: number;
  nodes: RaftNodeInput[];
}

export interface RaftElectionOutput {
  leader: string | null;
  term: number;
  votesReceived: number;
  splitVotes: number;
  rejectedVotes: number;
}

type Role = 'leader' | 'follower' | 'candidate' | 'down';
type EventKind = 'CRASH' | 'HEARTBEAT' | 'VOTE_REPLY' | 'REQ_VOTE' | 'TIMEOUT';

interface SimEvent {
  time: number;
  order: number;
  kind: EventKind;
  from: string;
  to: string;
  term: number;
  granted?: boolean;
  lastLogTerm?: number;
  lastLogIndex?: number;
}

interface NodeState {
  cfg: RaftNodeInput;
  row: number;
  role: Role;
  alive: boolean;
  term: number;
  votedFor: string | null;
  timeoutIdx: number;
  votes: Set<string>;
  denials: Set<string>;
  candBlockId: string | null;
}

const PRIORITY: Record<EventKind, number> = { CRASH: 0, HEARTBEAT: 1, VOTE_REPLY: 2, REQ_VOTE: 3, TIMEOUT: 4 };
const logFresh = (ct: number, ci: number, vt: number, vi: number) => ct > vt || (ct === vt && ci >= vi);

export const raftLeaderElection: ProblemDefinition<RaftElectionInput, RaftElectionOutput> = {
  slug: 'raft-leader-election',
  title: 'Raft Leader Election Timeline',
  hook: 'Elect a single cluster leader via randomized timeouts, majority quorums, and log freshness checks.',
  course: 'networks',
  difficulty: 'hard',
  stageKind: 'lane',
  intuition:
    'When a Raft leader goes silent, followers wait out randomized election timers before becoming candidates in a higher term. Each server votes at most once per term and rejects any candidate whose log is behind its own, guaranteeing only an up-to-date node can gather a majority. If simultaneous timeouts cause a split vote, randomized backoff breaks the tie cleanly in the next term.',
  timeComplexity: 'O(N^2) messages per round',
  spaceComplexity: 'O(N)',
  pseudocode: [
    'on election timeout: term += 1; role = Candidate; vote for self',
    'broadcast RequestVote(term, lastLogTerm, lastLogIndex)',
    'on RequestVote: if term > currentTerm -> step down to Follower',
    '  grant vote iff not yet voted this term AND candidate log up-to-date',
    'on majority votes (>= N/2 + 1): become Leader; send Heartbeats',
    'if no majority before next timeout: split vote -> retry at term + 1',
  ],
  presets: [
    {
      id: 'clean-failover',
      label: 'Clean Failover (3 nodes)',
      input: {
        initialTerm: 1,
        defaultDelayMs: 10,
        nodes: [
          { id: 'S1', initialRole: 'leader', crashAtMs: 20, lastLogTerm: 1, lastLogIndex: 3, timeoutsMs: [] },
          { id: 'S2', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 3, timeoutsMs: [40] },
          { id: 'S3', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 3, timeoutsMs: [90] },
        ],
      },
    },
    {
      id: 'split-vote-retry',
      label: 'Split Vote & Backoff (5 nodes)',
      input: {
        initialTerm: 1,
        defaultDelayMs: 10,
        nodes: [
          { id: 'S1', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 2, timeoutsMs: [15, 105], delaysMs: { S3: 8, S4: 25, S2: 12 } },
          { id: 'S2', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 2, timeoutsMs: [15, 60], delaysMs: { S4: 8, S3: 25, S1: 12 } },
          { id: 'S3', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 2, timeoutsMs: [115] },
          { id: 'S4', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 2, timeoutsMs: [120] },
          { id: 'S5', initialRole: 'down', lastLogTerm: 1, lastLogIndex: 1, timeoutsMs: [] },
        ],
      },
    },
    {
      id: 'stale-log-rejection',
      label: 'Stale Log Rejected (3 nodes)',
      input: {
        initialTerm: 1,
        defaultDelayMs: 10,
        nodes: [
          { id: 'S1', initialRole: 'follower', lastLogTerm: 1, lastLogIndex: 2, timeoutsMs: [15, 110] },
          { id: 'S2', initialRole: 'follower', lastLogTerm: 2, lastLogIndex: 4, timeoutsMs: [55] },
          { id: 'S3', initialRole: 'follower', lastLogTerm: 2, lastLogIndex: 4, timeoutsMs: [95] },
        ],
      },
    },
  ],
  generate(input) {
    const majority = Math.floor(input.nodes.length / 2) + 1;
    const states = new Map<string, NodeState>();
    const blocks: LaneBlock[] = [];
    const byId = new Map<string, LaneBlock>();
    const rowEnd = new Map<number, number>();
    const queue: SimEvent[] = [];
    const candsByTerm = new Map<number, Set<string>>();
    const winners = new Map<number, string>();
    let seq = 0, leaderId: string | null = null, currentTerm = input.initialTerm;
    let votesReceived = 0, rejectedVotes = 0, leaderAtMs: number | null = null;

    const pushEv = (ev: Omit<SimEvent, 'order'>) => queue.push({ ...ev, order: seq++ });
    const delay = (a: string, b: string) => states.get(a)?.cfg.delaysMs?.[b] ?? input.defaultDelayMs;
    const addBlock = (id: string, label: string, start: number, end: number, row: number, state: LaneBlock['state']) => {
      const s = Math.max(start, rowEnd.get(row) ?? 0);
      const e = Math.max(s + 12, end);
      const blk: LaneBlock = { id, label, start: s, end: e, row, state };
      blocks.push(blk);
      byId.set(id, blk);
      rowEnd.set(row, e);
    };
    const failCand = (node: NodeState, t: number) => {
      if (!node.candBlockId) return;
      const prev = byId.get(node.candBlockId);
      if (prev) { prev.state = 'conflict'; prev.end = Math.max(prev.start + 14, t); rowEnd.set(node.row, prev.end); }
      node.candBlockId = null;
    };

    input.nodes.forEach((cfg, row) => {
      states.set(cfg.id, {
        cfg, row, role: cfg.initialRole, alive: cfg.initialRole !== 'down', term: input.initialTerm,
        votedFor: null, timeoutIdx: 0, votes: new Set(), denials: new Set(), candBlockId: null,
      });
      if (cfg.initialRole === 'leader' && cfg.crashAtMs !== undefined) {
        addBlock(`${cfg.id}-init`, `${cfg.id} Ldr T${input.initialTerm}`, 0, cfg.crashAtMs, row, 'picked');
        pushEv({ time: cfg.crashAtMs, kind: 'CRASH', from: cfg.id, to: cfg.id, term: input.initialTerm });
      } else if (cfg.initialRole === 'down') {
        addBlock(`${cfg.id}-down`, `${cfg.id} Down`, 0, 100, row, 'conflict');
      } else if (cfg.timeoutsMs.length > 0) {
        pushEv({ time: cfg.timeoutsMs[0], kind: 'TIMEOUT', from: cfg.id, to: cfg.id, term: input.initialTerm });
      }
    });

    const frames: { time: number; title: string; caption: string; codeLine: number; blocks: LaneBlock[]; aux: AuxItem[] }[] = [];
    const snap = (time: number, title: string, caption: string, codeLine: number) => {
      frames.push({
        time, title, caption, codeLine,
        blocks: blocks.map((b) => ({ ...b })),
        aux: [
          { label: 'Term', value: `T${currentTerm}`, tone: 'highlight' },
          { label: 'Quorum', value: `${majority}/${input.nodes.length}` },
          { label: 'Leader', value: leaderId ? `${leaderId} (${votesReceived}/${input.nodes.length})` : 'none', tone: leaderId ? 'good' : 'default' },
        ],
      });
    };

    snap(0, 'Cluster Starts at Term 1', `Need ${majority} of ${input.nodes.length} votes for majority. Followers wait on election timers.`, 1);

    while (queue.length > 0) {
      queue.sort((a, b) => a.time - b.time || PRIORITY[a.kind] - PRIORITY[b.kind] || a.order - b.order);
      const t = queue[0].time;
      if (leaderAtMs !== null && t > leaderAtMs + 25) break;
      const batch: SimEvent[] = [];
      while (queue.length > 0 && queue[0].time === t) batch.push(queue.shift()!);
      const notes: string[] = [];
      let title = '';
      let codeLine = 2;

      for (const ev of batch) {
        const node = states.get(ev.to)!;
        if (ev.kind === 'CRASH') {
          node.alive = false; node.role = 'down';
          addBlock(`${node.cfg.id}-crash-${t}`, `${node.cfg.id} Down`, t, t + 18, node.row, 'conflict');
          title ||= `${node.cfg.id} Crashes in Term ${ev.term}`;
          notes.push(`${node.cfg.id} crashes, halting Term ${ev.term} heartbeats`);
          codeLine = 1;
        } else if (ev.kind === 'TIMEOUT') {
          if (!node.alive || leaderId !== null || node.cfg.timeoutsMs[node.timeoutIdx] !== t) continue;
          failCand(node, t);
          node.term += 1; currentTerm = Math.max(currentTerm, node.term);
          node.role = 'candidate'; node.votedFor = node.cfg.id;
          node.votes = new Set([node.cfg.id]); node.denials = new Set(); node.timeoutIdx += 1;
          candsByTerm.set(node.term, (candsByTerm.get(node.term) ?? new Set()).add(node.cfg.id));
          node.candBlockId = `${node.cfg.id}-cand-${node.term}`;
          addBlock(node.candBlockId, `${node.cfg.id} Cand T${node.term}`, t, t + 20, node.row, 'active');
          for (const p of input.nodes) {
            if (p.id !== node.cfg.id) pushEv({ time: t + delay(node.cfg.id, p.id), kind: 'REQ_VOTE', from: node.cfg.id, to: p.id, term: node.term, lastLogTerm: node.cfg.lastLogTerm, lastLogIndex: node.cfg.lastLogIndex });
          }
          if (node.timeoutIdx < node.cfg.timeoutsMs.length) pushEv({ time: node.cfg.timeoutsMs[node.timeoutIdx], kind: 'TIMEOUT', from: node.cfg.id, to: node.cfg.id, term: node.term });
          title = (candsByTerm.get(node.term)?.size ?? 0) > 1 ? `Competing Candidates in Term ${node.term}` : `${node.cfg.id} Starts Term ${node.term} Election`;
          notes.push(`${node.cfg.id} times out -> Candidate T${node.term} (1/${input.nodes.length})`);
          codeLine = 1;
        } else if (ev.kind === 'REQ_VOTE' && node.alive) {
          if (ev.term > node.term) { failCand(node, t); node.term = ev.term; currentTerm = Math.max(currentTerm, ev.term); node.role = 'follower'; node.votedFor = null; }
          const canVote = ev.term === node.term && (node.votedFor === null || node.votedFor === ev.from);
          const fresh = logFresh(ev.lastLogTerm!, ev.lastLogIndex!, node.cfg.lastLogTerm, node.cfg.lastLogIndex);
          const grant = canVote && fresh;
          if (grant) {
            node.votedFor = ev.from;
            addBlock(`${node.cfg.id}-v-${ev.term}-${ev.from}`, `Vote→${ev.from}`, t, t + 14, node.row, 'queued');
            title ||= `Grant Votes in Term ${ev.term}`;
            notes.push(`${node.cfg.id} votes for ${ev.from}`);
          } else {
            rejectedVotes += 1;
            if (node.role === 'follower') addBlock(`${node.cfg.id}-d-${t}-${ev.from}`, `Deny ${ev.from}`, t, t + 14, node.row, 'conflict');
            title ||= !fresh ? `Reject Stale Log from ${ev.from}` : `Deny Duplicate Request in Term ${ev.term}`;
            notes.push(`${node.cfg.id} denies ${ev.from} (${!fresh ? 'stale log' : `already voted ${node.votedFor}`})`);
          }
          codeLine = 4;
          pushEv({ time: t + delay(node.cfg.id, ev.from), kind: 'VOTE_REPLY', from: node.cfg.id, to: ev.from, term: ev.term, granted: grant });
        } else if (ev.kind === 'VOTE_REPLY' && node.alive && node.role === 'candidate' && ev.term === node.term) {
          if (!ev.granted) {
            node.denials.add(ev.from);
            if (node.denials.size > input.nodes.length - majority && node.candBlockId) {
              failCand(node, t);
              title = `${node.cfg.id} Blocked in Term ${ev.term}`;
              notes.push(`${node.cfg.id} loses Term ${ev.term} after ${node.denials.size} rejections`);
              codeLine = 6;
            }
            continue;
          }
          node.votes.add(ev.from);
          if (node.votes.size >= majority && leaderId === null) {
            leaderId = node.cfg.id; leaderAtMs = t; votesReceived = node.votes.size;
            winners.set(node.term, node.cfg.id); node.role = 'leader';
            const prev = node.candBlockId ? byId.get(node.candBlockId) : undefined;
            if (prev) { prev.end = Math.max(prev.start + 12, t); rowEnd.set(node.row, prev.end); }
            addBlock(`${node.cfg.id}-ldr-${node.term}`, `${node.cfg.id} Ldr T${node.term}`, t, t + 26, node.row, 'picked');
            for (const p of input.nodes) if (p.id !== node.cfg.id) pushEv({ time: t + delay(node.cfg.id, p.id), kind: 'HEARTBEAT', from: node.cfg.id, to: p.id, term: node.term });
            title = `${node.cfg.id} Elected Leader (Term ${node.term})`;
            notes.push(`${node.cfg.id} reaches ${node.votes.size}/${input.nodes.length} quorum`);
            codeLine = 5;
          }
        } else if (ev.kind === 'HEARTBEAT' && node.alive) {
          addBlock(`${node.cfg.id}-hb-${t}`, `HB←${ev.from}`, t, t + 14, node.row, 'picked');
          title ||= `Heartbeats Hold Term ${ev.term}`;
          notes.push(`${node.cfg.id} accepts heartbeat from ${ev.from}`);
          codeLine = 5;
        }
      }

      if (notes.length > 0) {
        const splitHit = notes.some((n) => n.includes('denies')) && leaderId === null && (candsByTerm.get(currentTerm)?.size ?? 0) >= 2;
        snap(t, splitHit ? `Split Vote Contention (Term ${currentTerm})` : title, `${notes.join('; ')}.`, splitHit ? 6 : codeLine);
      }
    }

    const maxTime = Math.max(100, ...Array.from(rowEnd.values()), ...blocks.map((b) => b.end)) + 6;
    const splitVotes = Array.from(candsByTerm.entries()).filter(([term, cands]) => cands.size >= 2 && !winners.has(term)).length;
    for (const blk of blocks) {
      if (blk.label.endsWith('Down') && blk.start === 0) blk.end = maxTime - 6;
      if (blk.id === `${leaderId}-ldr-${currentTerm}`) blk.end = maxTime - 6;
    }
    for (const f of frames) for (const b of f.blocks) if (b.label.endsWith('Down') && b.start === 0) b.end = maxTime - 6;

    const steps: AnimationStep[] = frames.map((f) => ({
      title: f.title, caption: f.caption, codeLine: f.codeLine,
      scene: { kind: 'lane', minTime: 0, maxTime, unitLabel: 'ms', cursorTime: f.time, cursorLabel: `${f.time}ms`, blocks: f.blocks, aux: f.aux },
    }));

    steps.push({
      title: leaderId ? `${leaderId} Leads Cluster in Term ${currentTerm}` : 'Election Unresolved',
      caption: leaderId
        ? `${leaderId} secured ${votesReceived}/${input.nodes.length} votes in Term ${currentTerm} (${splitVotes} split vote${splitVotes === 1 ? '' : 's'}, ${rejectedVotes} denied vote${rejectedVotes === 1 ? '' : 's'}).`
        : 'No candidate reached quorum within the simulated window.',
      codeLine: 5,
      scene: {
        kind: 'lane', minTime: 0, maxTime, unitLabel: 'ms', cursorTime: maxTime - 6, cursorLabel: `${maxTime - 6}ms`,
        blocks: blocks.map((b) => ({ ...b })),
        aux: [
          { label: 'Leader', value: leaderId ?? 'none', tone: leaderId ? 'good' : 'highlight' },
          { label: 'Votes', value: `${votesReceived}/${input.nodes.length}`, tone: 'good' },
          { label: 'Split / Denied', value: `${splitVotes} / ${rejectedVotes}` },
        ],
      },
    });

    return { steps, output: { leader: leaderId, term: currentTerm, votesReceived, splitVotes, rejectedVotes } };
  },
};
