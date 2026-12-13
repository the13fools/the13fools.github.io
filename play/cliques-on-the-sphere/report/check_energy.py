"""Check the mean-energy and dispersion formulas on small ordinary plantings."""
from itertools import combinations
import numpy as np

def check(X, k, isotropic=False, optimal=False):
    n, d = X.shape
    pairs = list(combinations(range(n), 2))
    triples = list(combinations(range(n), 3))
    free = [p for p in pairs if p[1] >= k]
    graph = np.ones((2**len(free), len(pairs)), dtype=int)
    for bit, p in enumerate(free):
        graph[:, pairs.index(p)] = (np.arange(len(graph)) >> bit) & 1
    indices = [[pairs.index(p) for p in combinations(t, 2)] for t in triples]
    edge_counts = graph[:, indices].sum(axis=2)
    a, b, c = X[np.array(triples)].transpose(1, 0, 2)
    u, v = b - a, c - a
    area2 = ((u*u).sum(1)*(v*v).sum(1) - (u*v).sum(1)**2)/4
    U = np.bincount((np.array(triples) < k).sum(1), weights=area2, minlength=4)
    for pos, neg in [(20,40), (7,10), (1,8)]:
        mean = (((edge_counts==3)*pos - (edge_counts==0)*neg) @ area2).mean()/n
        formula = ((pos-neg)*U.sum() + (pos+neg)*U[2] + (7*pos+neg)*U[3])/(8*n)
        lower = -(neg-pos)*n*n*(1-1/d)/64
        np.testing.assert_allclose(mean, formula, atol=1e-10)
        assert mean >= lower-1e-10
        if optimal:
            np.testing.assert_allclose(mean, lower, atol=1e-10)
        if isotropic and neg == 2*pos:
            dist2 = np.array([np.sum((X[i]-X[j])**2) for i,j in combinations(range(k),2)])
            gap = 3*pos/32 * (dist2*(1-1/d+1-dist2/4)).sum()
            np.testing.assert_allclose(mean-lower, gap, atol=1e-10)
    print(f"n={n}, d={d}, k={k}, {len(graph)} graphs, three weight pairs passed")

def circle(angles):
    return np.stack([np.cos(angles), np.sin(angles)], axis=1)

triangle = 2*np.pi*np.arange(3)/3
for angle in [0, 0.31, np.pi/3]:
    X = circle(np.r_[triangle, triangle+angle])
    check(X, 2, isotropic=True)
    check(X[[0,3,1,2,4,5]], 2, isotropic=True, optimal=angle==0)
check(circle(np.array([0,0.1,0.6,2,2.9,4.2])), 3)
check(np.array([[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]])/np.sqrt(3), 3, isotropic=True)
