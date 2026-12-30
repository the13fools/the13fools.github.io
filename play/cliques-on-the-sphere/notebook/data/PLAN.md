# Predictions for new graphs

Linden · 30 December 2026 · Local record before the new runs

The earlier d = 32 data informed our choice of predictors. At n = 144, all five full hits ranked in the top tenth of their own planting law by the normalized exponential score below. We inspected several alternatives, including parameters 1, 2, 3, 4, 6 and 10, on these data. The new tests use parameter 2 only.

Use n = 144, k = 8 and d = 32. Keep the same paired generator, blind initial condition and free solver as in the joint stability report. Primary response h is the best minimum projection of the eight clique rows on a single unit axis. Larger is tighter. Also report full 45° containment and the best cap occupancy. Use ordinary and degree-preserving planting separately.

* Test 1. On fresh base seeds 1000–1255, the mean signed agreement A of clique pairs on all outsiders will have Spearman correlation above 0.45 with h in both laws. The mean length H of normalized clique rows of exp(B / sqrt(n)), for B the signed adjacency with zero diagonal, will exceed A in rank correlation and exceed 0.60 in both laws. Compare mean clique degree. Report 95% bootstrap intervals over base seeds.
* Test 2. On base seeds 2000–6095, compute H before descent, then descend on the top 64 per law. Predict a higher fraction of full caps than in Test 1 under each law. No claim about the prevalence in an unselected sample. Same seed can be selected in both laws.
* Test 3. On fresh ordinary seeds 7000–7063, start two copies from the same positions. Make eight valid switches in each, retaining all degrees and the planted edges. Move one cross edge at a time to an outsider incident to at least as many clique vertices as its source (increase A) or to one incident to at least two fewer (decrease A). In each copy compensate with one outsider edge. Predict higher h in the increased copy on at least 48 of 64 pairs. No adjustment for other changed graph features is assumed.

These are local prospective checks, with no external registration. The clique labels enter the diagnostic scores and interventions, never the energy or descent update.
