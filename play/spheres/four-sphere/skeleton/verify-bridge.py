"""Verify bridge-data.json with the Python standard library, from any directory."""
from collections import Counter
from pathlib import Path
import json
import sys


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def product(g, h):
    m, p, q = g
    n, r, s = h
    return m*n, p+m*r, q+m*s


def faces(word):
    yield word[1:]
    for j in range(len(word)-1):
        yield word[:j] + (product(word[j], word[j+1]),) + word[j+2:]
    yield word[:-1]


def boundary(chain):
    counts = Counter()
    for sign, word in chain:
        for i, face in enumerate(faces(word)):
            counts[face] += (-1)**i * sign
    return {x: n for x, n in counts.items() if n}


def parse(term, length):
    k, *word = term
    require(type(k) is int and abs(k) == 1 and len(word) == length, 'bad dimension or sign')
    for g in word:
        require(len(g) == 3 and all(type(x) is int for x in g) and g[0] > 0, 'bad affine label')
    return k, tuple(map(tuple, word))


def a(j):
    return (1, j, 0)


def b(j):
    return (1, 0, j)


def filling(n):
    # Propositions 4.1, 5.3 and Lemma 5.2. Repetitions encode coefficients.
    d = (n, 0, 0)
    for sign, x, y in [(1, a, b), (-1, b, a)]:
        yield -sign, (d, x(1), y(1))
        yield sign, (x(n), d, y(1))
        yield -sign, (x(n), y(n), d)
    for j in range(1, n):
        for k, x, y, z in [(1, a(1), a(j), b(n)), (-n, b(1), b(j), a(1))]:
            s = 1 if k > 0 else -1
            for _ in range(abs(k)):
                yield s, (x, y, z)
                yield -s, (x, z, y)
                yield s, (z, x, y)


def combination(i, j):
    return Counter((s if k > 0 else -s, w)
                   for n, k in [(3, i), (2, j)]
                   for s, w in filling(n) for _ in range(abs(k)))


def verify(path):
    data = json.loads(path.read_text())
    start, end = ([parse(t, 3) for t in data[key]] for key in ('start', 'end'))
    require(Counter(start) == combination(2, -5), 'wrong C')
    require(Counter(end) == combination(-1, 3), 'wrong C prime')
    sigma = {(a(1), b(1)): 1, (b(1), a(1)): -1}
    require(boundary(start) == sigma, 'initial boundary')
    live = dict(enumerate(start, 1))
    seen = set(live)
    types = Counter()
    W = []
    for step, move in enumerate(data['moves'], 1):
        s, word = parse(move['term'], 4)
        W.append((s, word))
        remove, ids = move['remove'], move['faces']
        require(len(set(ids)) == len(ids) == 5 and all(type(x) is int and x > 0 for x in ids), 'ids')
        require(len(set(remove)) == len(remove) and 0 < len(remove) < 5
                and all(type(x) is int and 0 <= x <= 4 for x in remove), 'move type')
        types[len(remove)] += 1
        for i, (face, num) in enumerate(zip(faces(word), ids)):
            coeff = (-1)**i * s
            if i in remove:
                require(live.pop(num, None) == (coeff, face), f'bad cancellation at {step}:{i}')
            else:
                require(num not in seen, 'reused id')
                live[num] = (-coeff, face)
                seen.add(num)
        require(boundary(live.values()) == sigma, f'changed boundary at {step}')
    require(Counter(live.values()) == Counter(end), 'final terms')
    diff = Counter()
    for k, terms in [(1, start), (-1, end)]:
        for s, w in terms:
            diff[w] += k*s
    require(boundary(W) == {x: n for x, n in diff.items() if n}, 'wrong signed boundary')
    print(f'Checked {len(W)} oriented 4-simplices, {5*len(W)} facets and {len(W)+1} states.')
    print('Move counts:', {f'{i} to {5-i}': types[i] for i in range(1, 5)})
    print(f'{len(start)} -> {len(live)} tetrahedra. Boundary of W equals C minus C prime.')


if __name__ == '__main__':
    verify(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name('bridge-data.json'))
