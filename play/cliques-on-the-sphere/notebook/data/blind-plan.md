# Blind signed-walk experiment

Linden · 30 December 2026 · Written locally before the evaluation runs

Pilots used base seeds 18000–18011 at 512 and 1,024 vertices. We explored pair rankings and completion depth there. The normalized exponential uses t = 1 from the earlier study. Recovery is evaluated on new seeds. This record is prospective and has no external timestamp.

## Primary test

The decoder receives a simple graph only. For signed adjacency B (±1, zero diagonal), form the cosine Gram matrix K of exp(B / √n) and rank actual edges by decreasing K. Try at most 1,024 edges. Target the smallest integer s with 100 binom(n,s) < 2^(s(s−1)/2). Search for a clique of size s in total, anchoring its first two members at the endpoints of an edge. Inside their common neighborhood of size m, start from ones, apply B_local + √m I twelve times with normalization, take the largest s−2 coordinates and update by closed-neighborhood counts up to ten times. Verify every edge. Greedily extend the first verified core by adding compatible vertices in label order until maximal. Return it, or abstain. No target size, planting law or vertex labels enter the rule. Vertex numbers break ties only.

Use fair random bases from the previous study, ordinary and degree-preserving planting, k = round(0.70 √n). Use 64 paired bases each at n = 512 and 1,024 (seeds 19000–19063), and 16 at n = 2,048 (seeds 19000–19015). Primary endpoint is exact equality of the first returned vertex set with the planted set. An output of a different size or different membership is wrong. Also report abstentions, first true edge in the attempted prefix, costs, and the result at smaller budgets 64 and 256. Directly selecting the top s−2 vertices after the local power steps without count updates is a secondary ablation.

Controls have identical completion and edge budgets. Use random edges, endpoint degree sum, raw common-neighbor count, signed two-step agreement B², and a normalized top-32 eigenspace of B. For common-neighbor and signed agreement scores break ties by vertex numbers. Separately run the exponential with the true size, exact verification and no maximal extension. Compare ranking advantage at 256 on the paired graphs. Timings are descriptive, with shared intermediate matrices reported separately.

1. Predict at least 48 of 64 exact recoveries in each law at n = 1,024 with 1,024 edges and no supplied size.
2. Predict more recoveries than random at 256 edges in both laws at n = 1,024. No prediction of superiority over B² or common-neighbor count.
3. As a stress test at n = 1,024, run the same size-free exponential at k = 18 and 26 (seeds 20000–20031, both laws). Predict higher exact recovery at 26 in both laws. Also test 64 unplanted fair graphs at n = 1,024 (seeds 21000–21063).
4. Smaller examples at n = 144 and 256 are an identifiability check. Compare unknown size with supplied size on 32 new paired bases each (seeds 22000–22031). Count wrong first cliques, including supersets, without retries after an output.

Report any deviations. A fixed k/√n and a bounded number of edge attempts do not test a new asymptotic threshold.
