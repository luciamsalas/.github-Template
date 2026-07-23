/**
 * Pure event decision logic. Runtime-agnostic (no Deno/Node APIs) so it runs
 * identically inside the `decide-event` Edge Function and in Jest.
 *
 * Rules (Phase 1):
 *  - Decide when every member has voted on every option, OR the deadline passed.
 *  - Winner = option with the most YES votes.
 *  - Tie-break = earliest start_date (then earliest end_date, then position).
 *  - If no option has any YES vote → `undecided` (members re-propose).
 *  - Otherwise keep waiting.
 */

export interface DecisionOption {
  id: string;
  start_date: string; // 'YYYY-MM-DD'
  end_date: string; // 'YYYY-MM-DD'
  position: number;
}

export interface DecisionVote {
  option_id: string;
  user_id: string;
  value: boolean;
}

export interface DecisionInput {
  options: DecisionOption[];
  votes: DecisionVote[];
  /** Number of members in the group at decision time. */
  memberCount: number;
  /** ISO timestamp or null when the event has no deadline. */
  deadline: string | null;
  /** Current time (ISO or Date), injected for testability. */
  now: Date | string;
}

export type DecisionOutcome =
  | { outcome: 'wait' }
  | { outcome: 'confirm'; winningOptionId: string }
  | { outcome: 'undecided' };

/** How many distinct members have a vote on every option. */
export function membersDoneVoting(votes: DecisionVote[], optionIds: string[]): number {
  if (optionIds.length === 0) return 0;
  const optionSet = new Set(optionIds);
  const byUser = new Map<string, Set<string>>();
  for (const vote of votes) {
    if (!optionSet.has(vote.option_id)) continue;
    let set = byUser.get(vote.user_id);
    if (!set) {
      set = new Set();
      byUser.set(vote.user_id, set);
    }
    set.add(vote.option_id);
  }
  let done = 0;
  for (const set of byUser.values()) {
    if (set.size === optionIds.length) done += 1;
  }
  return done;
}

function deadlinePassed(deadline: string | null, now: Date | string): boolean {
  if (!deadline) return false;
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
  return new Date(deadline).getTime() <= nowMs;
}

/** Compare options for tie-breaking: earliest start, then end, then position. */
function earlier(a: DecisionOption, b: DecisionOption): number {
  if (a.start_date !== b.start_date) return a.start_date < b.start_date ? -1 : 1;
  if (a.end_date !== b.end_date) return a.end_date < b.end_date ? -1 : 1;
  return a.position - b.position;
}

export function decideEvent(input: DecisionInput): DecisionOutcome {
  const { options, votes, memberCount, deadline, now } = input;
  const optionIds = options.map((option) => option.id);

  const everyoneVoted =
    memberCount > 0 && membersDoneVoting(votes, optionIds) >= memberCount;
  const timeUp = deadlinePassed(deadline, now);

  // Not ready to decide yet.
  if (!everyoneVoted && !timeUp) return { outcome: 'wait' };

  // Tally YES votes per option.
  const yesByOption = new Map<string, number>();
  for (const option of options) yesByOption.set(option.id, 0);
  for (const vote of votes) {
    if (vote.value && yesByOption.has(vote.option_id)) {
      yesByOption.set(vote.option_id, (yesByOption.get(vote.option_id) ?? 0) + 1);
    }
  }

  const maxYes = Math.max(0, ...options.map((option) => yesByOption.get(option.id) ?? 0));

  // No option got a single yes → nobody could make any date.
  if (maxYes === 0) return { outcome: 'undecided' };

  // Winner among options tied at maxYes, broken by earliest date.
  const winner = options
    .filter((option) => (yesByOption.get(option.id) ?? 0) === maxYes)
    .sort(earlier)[0];

  return { outcome: 'confirm', winningOptionId: winner.id };
}
