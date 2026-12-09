# Quick-start deck balance verification

Run: `node tests/deck-balance.cjs 12 20261211`. All 21 pairs, 12 games in each seat order; 504 matches, 144 appearances per deck. Normal AI on both sides, double roll and triple crest ON, random black conversion for preset decks; draws at 100 rounds. Same battle functions as the game, no visual animation. Exact results and face counts in deck-balance-results.json.

Final win rates: balance 47.9%, rush 54.2%, heavy combat 52.8%, defense 41.7%, magic 57.6%, trap/disruption 49.3%, item 46.5%. Spread 16.0 percentage points (rounded unrounded values). All games finished; first seat won 337/504 (66.9%), second 167/504 (33.1%). First-seat bias is separate from deck strength and was not corrected by changing core rules. This is a normal-CPU measurement, not a human-play or statistical equivalence claim.

The preset-specific black/rare dice are loans for the selected preset and are not added to the player's collection. Each preset also retains the existing random black conversion. Crest abilities are character-specific and once per turn; there is no generic crest exchange.

## White/black/rare-black stat rule revision
The previous results apply to the pre-revision stats. White and rare black receive +10 HP/ATK/DEF; normal black keeps base stats. White has no abilities; black and rare black retain abilities and rare black retains special item tiles. Recheck: `node tests/deck-balance.cjs 6 20261212`, 252 matches, 72 appearances per deck. Win rates: 54.2%, 51.4%, 51.4%, 37.5%, 59.7%, 47.2%, 48.6% in preset order; first seat 171/252. No deck changes in this revision. See dice-tier-balance-results.json.
