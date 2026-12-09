# Opening first-player roll limit
When Double Dice is enabled, the starting player rolls once on their initial turn. All subsequent turns, including the other player's initial turn, allow two rolls. Single-roll mode remains unchanged. The same local client function controls manual, CPU, and watch rolls and the online host/guest perspective.

Run: `node tests/cpu-tactics-balance.cjs 12 20261215 mirror opening`. Same 168 mirrored CPU matches as the prior tactical test, with the opening rule enabled. First 77/168 (45.8%), second 91/168 (54.2%), no draws. Prior same-seed tactical baseline: first 102/168 (60.7%), second 63/168 (37.5%), 3 draws. The observed seat gap decreased; sample-based CPU results are not a guarantee for human players.
