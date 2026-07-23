/**
 * Pure vote-progress helpers — no Supabase/React imports so they stay unit
 * testable in Jest without native modules.
 */

export interface VoteRef {
  user_id: string;
  option_id: string;
}

/** Members who have a vote on every option are "done voting". */
export function countMembersDoneVoting(votes: VoteRef[], optionIds: string[]): number {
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
