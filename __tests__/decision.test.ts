import {
  decideEvent,
  membersDoneVoting,
  type DecisionOption,
  type DecisionVote,
} from '../supabase/functions/_shared/decision';

const NOW = '2026-08-01T12:00:00Z';

function option(id: string, start: string, end = start, position = 0): DecisionOption {
  return { id, start_date: start, end_date: end, position };
}

/** Every listed user votes yes on the given options, no on the rest. */
function ballots(
  users: string[],
  yesByUser: Record<string, string[]>,
  options: DecisionOption[],
): DecisionVote[] {
  const votes: DecisionVote[] = [];
  for (const user of users) {
    const yes = new Set(yesByUser[user] ?? []);
    for (const opt of options) {
      votes.push({ option_id: opt.id, user_id: user, value: yes.has(opt.id) });
    }
  }
  return votes;
}

describe('membersDoneVoting', () => {
  it('counts members who voted on every option', () => {
    const opts = [option('a', '2026-08-10'), option('b', '2026-08-11')];
    const votes = ballots(['u1', 'u2'], { u1: ['a'], u2: ['b'] }, opts);
    votes.pop(); // u2 missing one option
    expect(membersDoneVoting(votes, ['a', 'b'])).toBe(1);
  });

  it('is 0 with no options', () => {
    expect(membersDoneVoting([{ option_id: 'a', user_id: 'u', value: true }], [])).toBe(0);
  });
});

describe('decideEvent — waiting', () => {
  it('waits when not everyone voted and no deadline', () => {
    const opts = [option('a', '2026-08-10'), option('b', '2026-08-11')];
    const votes = ballots(['u1'], { u1: ['a'] }, opts);
    expect(
      decideEvent({ options: opts, votes, memberCount: 3, deadline: null, now: NOW }),
    ).toEqual({ outcome: 'wait' });
  });

  it('waits when deadline is in the future', () => {
    const opts = [option('a', '2026-08-10'), option('b', '2026-08-11')];
    const votes = ballots(['u1'], { u1: ['a'] }, opts);
    expect(
      decideEvent({
        options: opts,
        votes,
        memberCount: 3,
        deadline: '2026-09-01T00:00:00Z',
        now: NOW,
      }),
    ).toEqual({ outcome: 'wait' });
  });
});

describe('decideEvent — everyone voted', () => {
  const opts = [option('a', '2026-08-10'), option('b', '2026-08-11'), option('c', '2026-08-12')];

  it('confirms the option with most yes votes', () => {
    const votes = ballots(['u1', 'u2', 'u3'], { u1: ['a', 'b'], u2: ['b'], u3: ['b', 'c'] }, opts);
    expect(
      decideEvent({ options: opts, votes, memberCount: 3, deadline: null, now: NOW }),
    ).toEqual({ outcome: 'confirm', winningOptionId: 'b' });
  });

  it('breaks ties by earliest start date', () => {
    // a and c both get 2 yes; a starts earlier.
    const votes = ballots(['u1', 'u2'], { u1: ['a', 'c'], u2: ['a', 'c'] }, opts);
    expect(
      decideEvent({ options: opts, votes, memberCount: 2, deadline: null, now: NOW }),
    ).toEqual({ outcome: 'confirm', winningOptionId: 'a' });
  });

  it('returns undecided when no option has any yes', () => {
    const votes = ballots(['u1', 'u2'], {}, opts);
    expect(
      decideEvent({ options: opts, votes, memberCount: 2, deadline: null, now: NOW }),
    ).toEqual({ outcome: 'undecided' });
  });
});

describe('decideEvent — deadline passed', () => {
  const opts = [option('a', '2026-08-10'), option('b', '2026-08-11')];

  it('decides with the votes cast so far even if members are missing', () => {
    const votes: DecisionVote[] = [
      { option_id: 'a', user_id: 'u1', value: true },
      { option_id: 'b', user_id: 'u1', value: false },
    ];
    expect(
      decideEvent({
        options: opts,
        votes,
        memberCount: 5,
        deadline: '2026-07-30T00:00:00Z',
        now: NOW,
      }),
    ).toEqual({ outcome: 'confirm', winningOptionId: 'a' });
  });

  it('is undecided at the deadline when nobody voted yes', () => {
    expect(
      decideEvent({
        options: opts,
        votes: [],
        memberCount: 5,
        deadline: '2026-07-30T00:00:00Z',
        now: NOW,
      }),
    ).toEqual({ outcome: 'undecided' });
  });

  it('treats the exact deadline instant as passed', () => {
    const votes: DecisionVote[] = [{ option_id: 'a', user_id: 'u1', value: true }];
    expect(
      decideEvent({ options: opts, votes, memberCount: 5, deadline: NOW, now: NOW }),
    ).toEqual({ outcome: 'confirm', winningOptionId: 'a' });
  });
});

describe('decideEvent — tie-break edge cases', () => {
  it('same start date falls back to earliest end date', () => {
    const opts = [
      option('long', '2026-08-10', '2026-08-16', 0),
      option('short', '2026-08-10', '2026-08-10', 1),
    ];
    const votes = ballots(['u1'], { u1: ['long', 'short'] }, opts);
    expect(
      decideEvent({ options: opts, votes, memberCount: 1, deadline: null, now: NOW }),
    ).toEqual({ outcome: 'confirm', winningOptionId: 'short' });
  });

  it('does not decide with zero members even past a deadline (no yes possible)', () => {
    const opts = [option('a', '2026-08-10'), option('b', '2026-08-11')];
    expect(
      decideEvent({
        options: opts,
        votes: [],
        memberCount: 0,
        deadline: '2026-07-30T00:00:00Z',
        now: NOW,
      }),
    ).toEqual({ outcome: 'undecided' });
  });
});
