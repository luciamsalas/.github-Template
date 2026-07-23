import { countMembersDoneVoting } from '@/features/events/vote-progress';

const options = ['a', 'b', 'c'];

describe('countMembersDoneVoting', () => {
  it('counts only members with a vote on every option', () => {
    const votes = [
      { user_id: 'u1', option_id: 'a' },
      { user_id: 'u1', option_id: 'b' },
      { user_id: 'u1', option_id: 'c' },
      { user_id: 'u2', option_id: 'a' },
    ];
    expect(countMembersDoneVoting(votes, options)).toBe(1);
  });

  it('returns 0 with no votes', () => {
    expect(countMembersDoneVoting([], options)).toBe(0);
  });

  it('ignores votes for unknown options', () => {
    const votes = [
      { user_id: 'u1', option_id: 'a' },
      { user_id: 'u1', option_id: 'b' },
      { user_id: 'u1', option_id: 'zz' },
    ];
    expect(countMembersDoneVoting(votes, options)).toBe(0);
  });

  it('counts several complete voters', () => {
    const votes = ['u1', 'u2', 'u3'].flatMap((user) =>
      options.map((option) => ({ user_id: user, option_id: option })),
    );
    expect(countMembersDoneVoting(votes, options)).toBe(3);
  });

  it('returns 0 when the event has no options', () => {
    expect(countMembersDoneVoting([{ user_id: 'u1', option_id: 'a' }], [])).toBe(0);
  });
});
