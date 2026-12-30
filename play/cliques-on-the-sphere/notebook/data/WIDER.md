# Wider edge search

30 December 2026 · Local forecast after inspecting the four held-out misses

The four misses from validation.csv all had at least one planted edge among the first 1,024. All four were recovered on extending the same search to 4,096. This was an adaptive check and is excluded from the original success counts.

Run the size-free, repaired decoder on fresh seeds 24000–24031 at k = 22 and 25000–25031 at k = 18. Use n = 1,024 in both groups, both laws paired. Cap the search at 4,096 edges, compare exponential with signed two-step ordering, and score at both 1,024 and 4,096 edges. Return the first verified answer after maximal extension and local repair. Predict at least 31 exact answers in 32 per planting law at k = 22 with the larger budget. At k = 18 predict lower success in each law than at k = 22. No forecast of a winner between rankings. Use no labels in either search.
