# Tactical CPU update
Normal AI now prioritizes guaranteed core wins, intercepting invaders, holding a core entrance, and removing blockers; defensive deployment and crest selection use the same threat analysis. Hard AI anticipates a wider threat range; easy behavior retained. No changes to dice odds, crest costs, HP, turn order or attack limits.

Final run: `node tests/cpu-tactics-balance.cjs 12 20261215`, 168 games per condition (all seven same-deck pairings, 12 paired seeds, both starters, normal difficulty). Previous CPU is read from the preceding published commit. Independent random streams per seat.

| Condition | First wins | Second wins | Draw | Mean rounds |
|---|---:|---:|---:|---:|
| Previous vs previous | 112 | 56 | 0 | 9.95 |
| Current vs current | 102 | 63 | 3 | 17.87 |
| Current vs previous | 102 | 66 | 0 | 12.99 |

Current AI beat old AI 96–72 (57.1%), winning 57/84 when going first and 39/84 when going second. Dies and rules unchanged. First-seat win rate in mirror matches fell from 66.7% to 60.7% (of all games; draws 1.8%). Combat and defense increased mean match length, with 3 games reaching the 100-round draw cap. Prior smaller test using the same final range: 45–39 vs legacy, and 44 first wins, 39 second wins, 1 draw in mirror matches. These are CPU simulations, not a claim of balanced human matches.
