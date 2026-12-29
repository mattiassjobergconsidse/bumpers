# Scripts

Repo checks (purity, boundaries, forbidden files) and table tools. Plain Node, cross-platform.

`pnpm balance [table] [games]` lets a computer player aim at lit shots at three skill levels, and shows scores, game length and how often each thing happens. It is weaker than a person, so compare its results before and after a change rather than reading them as real scores.

`pnpm human [table] [games] [beginner|average|good] [--all]` plays like a person: it aims at lit lamps, is a few hundredths of a second early or late, catches some balls and misses others. It shows how long a ball lasts, where balls are lost, how many fall straight down the middle and from what, which switches are rarely hit, and how sure an aimed shot is. Good values for an average player: a median ball of 22 s or more, few balls under 15 s, big shots at 25–60 %, and no feed that often goes straight down the middle.
