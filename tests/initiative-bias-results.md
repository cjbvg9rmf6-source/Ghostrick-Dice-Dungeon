# Initiative bias investigation (rare cap revision)
Run `node tests/initiative-bias.cjs 10 20261214`. 7 mirror matchups, 10 paired seeds per deck, both starting seats; 140 games per condition (560 in total), normal CPU, double roll/triple crest ON. Uses the actual game rules/AI with independent RNG streams per physical seat, including preset black conversion. Counterfactuals are confined to the test, not live rules.

| Condition | First wins | Second wins |
|---|---:|---:|
| Baseline | 95 (67.9%) | 45 |
| First player's opening roll only once | 90 (64.3%) | 50 |
| First player's opening action phase skipped | 95 (67.9%) | 45 |
| Alternate starting player every round | 87 (62.1%) | 53 |

Baseline: both sides had 128 opening deployments and 153 opening movement crests across 140 games. First player summoned a monster first in 130 games, completed the connected route first in 97 and hit the enemy core first in 97. The first core hitter won 136/140 games. For 16 of the 95 first-player wins the second player would have achieved lethal on their unused turn in the same round (diagnostic continuation only). If mutual lethal were treated as a draw, the same baseline would be 79 first, 45 second, 16 draws. Seat 0 starting: 51/70 wins; seat 1 starting: 44/70 wins; both show advantage.

The evidence supports a repeated turn-order and core race advantage: immediate movement/attack after deployment and immediate victory on the third undefendable core hit. Opening resource generation is not inherently unequal in the paired baseline. Reducing the opening roll or skipping its actions alone does not remove the observed bias. Alternating order partly reduces it but creates consecutive turns and is not implemented. Results describe normal CPU matches, not human play; causal contributions overlap.

Rare black cap: max two in each 15-die deck; item preset replaced rare Succubus with black Succubus, retaining two rare dice and three dedicated item dice. Collection and drop tables unaffected; client selection, preset/custom validity, room create/join enforced.
