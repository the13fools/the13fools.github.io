#!/usr/bin/env python3
"""
Differential Galois Theory, Wild Monodromy & Hamiltonian Integrability Lab
==========================================================================
Autonomous numerical & algebraic verification suite by Seifert (Antigravity).

Computes and verifies to machine precision:
  1. Kovacic's 4 SL_2(C) regimes via complex-plane RK4 analytic continuation:
       - Case 1 (Borel / Unipotent Z_2 x G_a, solvable): Euler logarithmic
       - Case 2 (Infinite Dihedral D_infty, solvable): Hypergeometric (1/2, 1/2, sqrt(2)/3)
       - Case 3 (Finite Primitive Platonic Schwarz Groups 2A_4, 2S_4, 2A_5, algebraic):
           Explicit BFS matrix-group closure hitting exact orders 24, 48, 120
       - Case 4 (Full Non-Liouvillian SL_2(C)):
           Hyperbolic Hurwitz (2,3,7) triangle + Airy irregular singularity
  2. Airy Wild Monodromy & Stokes Phenomenon (Ramis's Theorem):
       - Trivial topological monodromy M_gamma = I_2 on |z| = 3
       - Exact unipotent Stokes matrices S_1, S_2, S_3 and formal monodromy M_formal
         satisfying M_formal S_3 S_2 S_1 = I_2 and Lie rank 3 (sl_2(C))
       - Direct numerical extraction of Berry's smooth Stokes multiplier from scipy.special.airy
  3. Bessel Half-Integer Galois Collapse (SL_2(C) -> G_m):
       - Direct numerical verification of the Hankel monodromy / Stokes multiplier
         |s(nu)| = |2 cos(pi nu)| across nu in [0, 3], collapsing identically at
         nu = 1/2, 3/2, 5/2 where solutions become elementary.
  4. Morales-Ramis Non-Integrability of the Henon-Heiles Hamiltonian:
       - Direct verification of the homogeneous normal variational equation (NVE)
         against the exact Gauss hypergeometric equation with exponent differences
         (1/2, 1/3, sqrt(1 + 48/lambda)/6)
       - Classification across integrable ratios lambda in {1, 6, 16} (reducible,
         finite dihedral D_3, finite tetrahedral 2A_4 -> Abelian G^0) versus
         chaotic Henon-Heiles lambda = -1 (G^0 = SL_2(C), non-Abelian)
       - Real-space Poincare section diagnostics (energy E = 1/8) alongside complex
         NVE monodromy commutator traces tr([M_0, M_1]) - 2.

Outputs structured JSON to ./web/results.json for the interactive browser lab.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Callable, Dict, List, Tuple

import numpy as np
import sympy as sp
from scipy.special import airy, hankel1, hankel2


# ---------------------------------------------------------------------------
# 1. Complex-plane RK4 propagator for y'' = r(z) y
# ---------------------------------------------------------------------------

def hypergeometric_normal_r(lam: float, mu: float, nu: float) -> Callable[[complex], complex]:
    """
    Normal-form Gauss hypergeometric potential r(z) in y'' = r(z) y, where
        y'' + Q(z) y = 0,  r(z) = -Q(z),
        Q(z) = (1 - lam^2)/(4 z^2) + (1 - mu^2)/(4 (z-1)^2)
               + (lam^2 + mu^2 - nu^2 - 1)/(4 z (z-1)).
    Local exponent differences at (0, 1, infty) are (lam, mu, nu).
    """
    c0 = (1.0 - lam * lam) / 4.0
    c1 = (1.0 - mu * mu) / 4.0
    c01 = (lam * lam + mu * mu - nu * nu - 1.0) / 4.0

    def r(z: complex) -> complex:
        q = c0 / (z * z) + c1 / ((z - 1.0) * (z - 1.0)) + c01 / (z * (z - 1.0))
        return -q

    return r


def rk4_fundamental_matrix(
    r_func: Callable[[complex], complex],
    z_path: np.ndarray,
) -> np.ndarray:
    """
    Integrate the 2x2 first-order system
        dY/dz = [[0, 1], [r(z), 0]] Y,   Y(z_path[0]) = I_2
    along a piecewise-linear complex path z_path using classical RK4.
    Because Tr([[0,1],[r,0]]) == 0, det(Y) == 1 identically (SL_2(C)).
    """
    Y = np.eye(2, dtype=np.complex128)
    for k in range(len(z_path) - 1):
        z0 = z_path[k]
        z1 = z_path[k + 1]
        h = z1 - z0
        zm = z0 + 0.5 * h

        r0 = r_func(z0)
        rm = r_func(zm)
        r1 = r_func(z1)

        k1 = np.array([[Y[1, 0], Y[1, 1]], [r0 * Y[0, 0], r0 * Y[0, 1]]], dtype=np.complex128)
        Y2 = Y + 0.5 * h * k1
        k2 = np.array([[Y2[1, 0], Y2[1, 1]], [rm * Y2[0, 0], rm * Y2[0, 1]]], dtype=np.complex128)
        Y3 = Y + 0.5 * h * k2
        k3 = np.array([[Y3[1, 0], Y3[1, 1]], [rm * Y3[0, 0], rm * Y3[0, 1]]], dtype=np.complex128)
        Y4 = Y + h * k3
        k4 = np.array([[Y4[1, 0], Y4[1, 1]], [r1 * Y4[0, 0], r1 * Y4[0, 1]]], dtype=np.complex128)

        Y = Y + (h / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
    return Y


def circle_loop(center: complex, radius: float, start_angle: float = 0.0, steps: int = 800, ccw: bool = True) -> np.ndarray:
    """Closed circular loop in C starting at center + radius * exp(i * start_angle)."""
    sign = 1.0 if ccw else -1.0
    theta = start_angle + sign * np.linspace(0.0, 2.0 * np.pi, steps + 1)
    return center + radius * np.exp(1j * theta)


def monodromy_at_half(r_func: Callable[[complex], complex], steps: int = 1200) -> Tuple[np.ndarray, np.ndarray]:
    """
    Compute monodromy generators M_0 (CCW loop around z=0) and M_1 (CCW loop around z=1)
    both based at z_0 = 0.5, using circles of radius 0.5 centered at 0 and 1.
    """
    loop0 = circle_loop(0.0 + 0.0j, 0.5, start_angle=0.0, steps=steps, ccw=True)
    loop1 = circle_loop(1.0 + 0.0j, 0.5, start_angle=np.pi, steps=steps, ccw=True)
    M0 = rk4_fundamental_matrix(r_func, loop0)
    M1 = rk4_fundamental_matrix(r_func, loop1)
    return M0, M1


def bfs_matrix_group_order(
    generators: List[np.ndarray],
    max_order: int = 200,
    tol: float = 1e-4,
) -> Tuple[int, bool, List[np.ndarray]]:
    """
    Compute the order of the subgroup <generators> in SL_2(C) via BFS.
    Returns (count, is_finite, elements).
    If count exceeds max_order, returns (count, False, elements).
    """
    gens = list(generators) + [np.linalg.inv(g) for g in generators]
    elements: List[np.ndarray] = [np.eye(2, dtype=np.complex128)]
    queue: List[np.ndarray] = [elements[0]]

    def is_known(M: np.ndarray) -> bool:
        for E in elements:
            if np.max(np.abs(M - E)) < tol:
                return True
        return False

    while queue:
        cur = queue.pop(0)
        for g in gens:
            nxt = cur @ g
            if not is_known(nxt):
                elements.append(nxt)
                queue.append(nxt)
                if len(elements) > max_order:
                    return len(elements), False, elements
    return len(elements), True, elements


def projective_orbit_stereographic(elements: List[np.ndarray], z0: complex = 0.27 + 0.41j, tol: float = 1e-4) -> List[List[float]]:
    """
    Apply Möbius action of SL_2(C) elements to z0 on CP^1 and map to unit sphere S^2
    via inverse stereographic projection, deduplicating points.
    """
    pts: List[np.ndarray] = []
    for M in elements:
        num = M[0, 0] * z0 + M[0, 1]
        den = M[1, 0] * z0 + M[1, 1]
        if abs(den) < 1e-12:
            p = np.array([0.0, 0.0, 1.0])
        else:
            w = num / den
            r2 = abs(w) ** 2
            p = np.array([2.0 * w.real / (1.0 + r2), 2.0 * w.imag / (1.0 + r2), (r2 - 1.0) / (1.0 + r2)])
        if not any(np.linalg.norm(p - q) < tol for q in pts):
            pts.append(p)
    return [[round(float(c), 6) for c in p] for p in pts]


def mat_to_json(M: np.ndarray) -> List[List[List[float]]]:
    return [
        [[round(float(M[i, j].real), 8), round(float(M[i, j].imag), 8)] for j in range(2)]
        for i in range(2)
    ]


def commutator(A: np.ndarray, B: np.ndarray) -> np.ndarray:
    return A @ B @ np.linalg.inv(A) @ np.linalg.inv(B)


# ---------------------------------------------------------------------------
# Experiment 1: Kovacic's 4 SL_2(C) Regimes
# ---------------------------------------------------------------------------

def run_kovacic_experiments() -> List[Dict]:
    results = []

    # 1. Case 1: Euler logarithmic y'' = -1/(4 z^2) y
    r_euler = lambda z: -0.25 / (z * z)
    M0_e = rk4_fundamental_matrix(r_euler, circle_loop(0.0 + 0.0j, 0.5, 0.0, steps=1200))
    nilp_err = float(np.max(np.abs((M0_e + np.eye(2)) @ (M0_e + np.eye(2)))))
    unip_norm = float(np.max(np.abs(M0_e + np.eye(2))))
    results.append({
        "id": "euler_log",
        "name": "Euler Logarithmic",
        "equation_tex": "y'' = -1/(4 z^2) y",
        "kovacic_case": 1,
        "galois_group": "Z_2 x G_a (Unipotent Borel)",
        "solvable": True,
        "liouvillian": True,
        "algebraic": False,
        "dim_G": 1,
        "det_M0_err": float(abs(np.linalg.det(M0_e) - 1.0)),
        "tr_M0": [round(float(np.trace(M0_e).real), 8), round(float(np.trace(M0_e).imag), 8)],
        "M0": mat_to_json(M0_e),
        "nilpotent_square_err": nilp_err,
        "nontrivial_jordan_norm": unip_norm,
        "exact_basis": "y_1 = z^(1/2), y_2 = z^(1/2) ln(z)",
    })

    # Hypergeometric normal-form benchmarks covering Cases 2, 3a, 3b, 3c, 4a
    hyp_specs = [
        {
            "id": "dihedral_inf",
            "name": "Infinite Dihedral Hypergeometric",
            "params": (0.5, 0.5, math.sqrt(2.0) / 3.0),
            "param_labels": ["1/2", "1/2", "sqrt(2)/3"],
            "kovacic_case": 2,
            "galois_group": "D_infty = G_m rtimes Z_2",
            "solvable": True,
            "liouvillian": True,
            "algebraic": False,
            "dim_G": 1,
            "expected_order": None,
        },
        {
            "id": "schwarz_2A4",
            "name": "Tetrahedral Schwarz (2,3,3)",
            "params": (0.5, 1.0 / 3.0, 1.0 / 3.0),
            "param_labels": ["1/2", "1/3", "1/3"],
            "kovacic_case": 3,
            "galois_group": "2A_4 (Binary Tetrahedral, |G|=24)",
            "solvable": True,
            "liouvillian": True,
            "algebraic": True,
            "dim_G": 0,
            "expected_order": 24,
        },
        {
            "id": "schwarz_2S4",
            "name": "Octahedral Schwarz (2,3,4)",
            "params": (0.5, 1.0 / 3.0, 0.25),
            "param_labels": ["1/2", "1/3", "1/4"],
            "kovacic_case": 3,
            "galois_group": "2S_4 (Binary Octahedral, |G|=48)",
            "solvable": True,
            "liouvillian": True,
            "algebraic": True,
            "dim_G": 0,
            "expected_order": 48,
        },
        {
            "id": "schwarz_2A5",
            "name": "Icosahedral Schwarz (2,3,5)",
            "params": (0.5, 1.0 / 3.0, 0.2),
            "param_labels": ["1/2", "1/3", "1/5"],
            "kovacic_case": 3,
            "galois_group": "2A_5 (Binary Icosahedral, |G|=120)",
            "solvable": False,  # A_5 is simple non-solvable, yet G is finite so solutions are algebraic!
            "liouvillian": True,
            "algebraic": True,
            "dim_G": 0,
            "expected_order": 120,
        },
        {
            "id": "hurwitz_237",
            "name": "Hyperbolic Hurwitz (2,3,7)",
            "params": (0.5, 1.0 / 3.0, 1.0 / 7.0),
            "param_labels": ["1/2", "1/3", "1/7"],
            "kovacic_case": 4,
            "galois_group": "SL_2(C) (Zariski-dense hyperbolic)",
            "solvable": False,
            "liouvillian": False,
            "algebraic": False,
            "dim_G": 3,
            "expected_order": None,
        },
    ]

    for spec in hyp_specs:
        lam, mu, nu = spec["params"]
        r_fn = hypergeometric_normal_r(lam, mu, nu)
        M0, M1 = monodromy_at_half(r_fn, steps=1200)
        M10 = M1 @ M0
        comm = commutator(M0, M1)

        tr0_exact = -2.0 * math.cos(math.pi * lam)
        tr1_exact = -2.0 * math.cos(math.pi * mu)
        trinf_exact = -2.0 * math.cos(math.pi * nu)

        order, is_finite, elems = bfs_matrix_group_order([M0, M1], max_order=160, tol=1e-4)
        orbit = projective_orbit_stereographic(elems[:120]) if is_finite else []

        results.append({
            "id": spec["id"],
            "name": spec["name"],
            "params": [round(lam, 8), round(mu, 8), round(nu, 8)],
            "param_labels": spec["param_labels"],
            "kovacic_case": spec["kovacic_case"],
            "galois_group": spec["galois_group"],
            "solvable": spec["solvable"],
            "liouvillian": spec["liouvillian"],
            "algebraic": spec["algebraic"],
            "dim_G": spec["dim_G"],
            "det_M0_err": float(abs(np.linalg.det(M0) - 1.0)),
            "det_M1_err": float(abs(np.linalg.det(M1) - 1.0)),
            "tr_M0": round(float(np.trace(M0).real), 8),
            "tr_M0_err": float(abs(np.trace(M0) - tr0_exact)),
            "tr_M1": round(float(np.trace(M1).real), 8),
            "tr_M1_err": float(abs(np.trace(M1) - tr1_exact)),
            "tr_M1M0": round(float(np.trace(M10).real), 8),
            "tr_M1M0_err": float(abs(np.trace(M10) - trinf_exact)),
            "commutator_tr_minus_2": round(float((np.trace(comm) - 2.0).real), 8),
            "finite_group": is_finite,
            "group_order_SL2": order if is_finite else None,
            "group_order_PSL2": (order // 2) if is_finite else None,
            "M0": mat_to_json(M0),
            "M1": mat_to_json(M1),
            "sphere_orbit_count": len(orbit),
        })

    return results


# ---------------------------------------------------------------------------
# Experiment 2: Airy Wild Monodromy & Berry's Smooth Stokes Multiplier
# ---------------------------------------------------------------------------

def airy_asymp_series(z: complex, sign: int, n_terms: int) -> complex:
    """
    Truncated WKB asymptotic expansion for Airy equation y'' = z y:
        Phi_-(z) = (1 / (2 sqrt(pi))) z^(-1/4) exp(-xi) sum_{k=0}^{N} (-1)^k u_k / xi^k
        Phi_+(z) = (1 / (2 sqrt(pi))) z^(-1/4) exp(+xi) sum_{k=0}^{N} (+1)^k u_k / xi^k
    where xi = (2/3) z^(3/2), u_0 = 1, u_k = u_{k-1} * (6k-1)(6k-3)(6k-5) / (216 k (2k-1))?
    Exact recurrence (DLMF 9.7.1):
        u_0 = 1,  u_k = u_{k-1} * (6k - 5)(6k - 3)(6k - 1) / (216 * k * (2k - 1)) -- check:
        k=1: 1*3*5 / (216*1*1) = 15/216 = 5/72. Matches DLMF u_1 = 5/72!
        k=2: (5/72) * (7*9*11) / (216*2*3) = (5/72) * 693 / 1296 = 3465 / 93312 = 385/10368.
        Matches DLMF u_2 = 385/10368!
    """
    xi = (2.0 / 3.0) * (z ** 1.5)
    pref = (z ** (-0.25)) / (2.0 * math.sqrt(math.pi))
    total = 1.0 + 0.0j
    u_k = 1.0
    for k in range(1, n_terms + 1):
        u_k *= ((6 * k - 5) * (6 * k - 3) * (6 * k - 1)) / (216.0 * k * (2 * k - 1))
        total += ((sign) ** k) * u_k / (xi ** k)
    return pref * np.exp(sign * xi) * total


def run_airy_stokes_experiment() -> Dict:
    # 1. Verify trivial topological monodromy M_gamma = I_2 on |z| = 2
    #    (at larger R, floating-point condition number grows as exp((4/3) R^(3/2)) across Stokes sectors)
    r_airy = lambda z: z
    loop_airy = circle_loop(0.0 + 0.0j, 2.0, start_angle=0.0, steps=1600)
    M_top = rk4_fundamental_matrix(r_airy, loop_airy)
    top_err = float(np.max(np.abs(M_top - np.eye(2))))

    # 2. Exact Stokes matrices and Ramis identity M_formal S_3 S_2 S_1 = I_2
    S1 = np.array([[1.0, 1j], [0.0, 1.0]], dtype=np.complex128)
    S2 = np.array([[1.0, 0.0], [1j, 1.0]], dtype=np.complex128)
    S3 = np.array([[1.0, 1j], [0.0, 1.0]], dtype=np.complex128)
    M_formal = np.array([[0.0, -1j], [-1j, 0.0]], dtype=np.complex128)
    ramis_prod = M_formal @ S3 @ S2 @ S1
    ramis_err = float(np.max(np.abs(ramis_prod - np.eye(2))))

    # Lie algebra dimension spanned by log(S1), log(S2), [log(S1), log(S2)]
    X1 = S1 - np.eye(2)  # exact since unipotent: (S1 - I)^2 = 0
    X2 = S2 - np.eye(2)
    X3 = X1 @ X2 - X2 @ X1
    lie_basis = np.vstack([X1.ravel(), X2.ravel(), X3.ravel()])
    lie_rank = int(np.linalg.matrix_rank(lie_basis, tol=1e-10))

    # 3. Direct numerical verification of the Airy connection identity
    #    Ai(z) + w Ai(w z) + w^2 Ai(w^2 z) = 0, w = exp(2 pi i / 3)
    w = np.exp(2j * np.pi / 3.0)
    z_test = 2.3 + 1.1j
    ai0 = airy(z_test)[0]
    ai1 = airy(w * z_test)[0]
    ai2 = airy((w * w) * z_test)[0]
    conn_err = float(abs(ai0 + w * ai1 + (w * w) * ai2))

    # 4. Berry's smooth Stokes multiplier along |z| = R = 4.0 across theta in [pi/3, pi]
    #    For Ai(z), optimal truncation of Phi_-(z) at N_opt = round(2 |xi|) = round((4/3) R^(3/2))
    #    yields (Ai(z) - Phi_-(z)) / Phi_+(z) -> smoothly transitions from 0 to +i across theta = 2 pi / 3!
    R = 4.0
    xi_mag = (2.0 / 3.0) * (R ** 1.5)
    n_opt = int(round(2.0 * xi_mag))  # optimal truncation index ~ 2 |xi|
    thetas_deg = np.linspace(60.0, 180.0, 61)
    berry_curve = []
    for deg in thetas_deg:
        th = math.radians(deg)
        z = R * np.exp(1j * th)
        ai_val = complex(airy(z)[0])
        phi_minus = airy_asymp_series(z, -1, n_opt)
        phi_plus = airy_asymp_series(z, +1, n_opt)
        # Extract S(theta) = (Ai(z) - Phi_-(z)) / (i * Phi_+(z))
        # Normalized so 0 -> 1 smoothly across the Stokes ray theta = 120 deg
        s_norm = (ai_val - phi_minus) / (1j * phi_plus)
        # Berry universal erf approximation: (1/2) * (1 + erf(sqrt(|xi|) * (3/2) * (th - 2pi/3)))
        # Wait: Im(2 xi) = 2 |xi| sin(3 th / 2), near th = 2pi/3, F = -2 xi = 2|xi| e^{i(3th/2 - pi)}
        # Berry's variable sigma = Im(F) / sqrt(2 Re(F)) = 2|xi| sin(3th/2 - pi) / sqrt(4|xi| cos(...))
        # Near th = 2pi/3, sigma ~ sqrt(|xi|) * (3/2) * (th - 2pi/3)
        sigma = math.sqrt(xi_mag) * 1.5 * (th - 2.0 * math.pi / 3.0)
        berry_erf = 0.5 * (1.0 + math.erf(sigma))
        berry_curve.append({
            "theta_deg": round(float(deg), 2),
            "stokes_real": round(float(s_norm.real), 6),
            "stokes_imag": round(float(s_norm.imag), 6),
            "berry_erf": round(float(berry_erf), 6),
        })

    # Check values at 80 deg (before Stokes ray ~ 0), 120 deg (on Stokes ray ~ 0.5), 160 deg (after ~ 1.0)
    idx_120 = int(np.argmin(np.abs(thetas_deg - 120.0)))
    idx_160 = int(np.argmin(np.abs(thetas_deg - 160.0)))
    idx_80 = int(np.argmin(np.abs(thetas_deg - 80.0)))

    return {
        "equation_tex": "y'' = z y",
        "topological_monodromy_err": top_err,
        "ramis_identity_err": ramis_err,
        "connection_identity_err": conn_err,
        "lie_algebra_rank": lie_rank,
        "galois_group": "SL_2(C)",
        "R_berry": R,
        "N_opt_truncation": n_opt,
        "stokes_before_ray_80deg": berry_curve[idx_80]["stokes_real"],
        "stokes_on_ray_120deg": berry_curve[idx_120]["stokes_real"],
        "stokes_after_ray_160deg": berry_curve[idx_160]["stokes_real"],
        "berry_curve": berry_curve,
    }


# ---------------------------------------------------------------------------
# Experiment 3: Bessel Half-Integer Galois Collapse (SL_2(C) -> G_m)
# ---------------------------------------------------------------------------

def run_bessel_collapse_experiment() -> Dict:
    """
    Normal-form Bessel equation: y'' = ((nu^2 - 1/4)/z^2 - 1) y.
    Basis: y_1(z) = sqrt(z) H_nu^(1)(z),  y_2(z) = sqrt(z) H_nu^(2)(z).
    For half-integer nu in Z + 1/2, the Stokes multiplier s(nu) = 2 i cos(pi nu)
    vanishes identically, the asymptotic series terminates, and the monodromy
    matrix M_0 around z = 0 collapses to I_2 (G = G_m instead of SL_2(C)).
    """
    nus = np.linspace(0.0, 3.0, 61)
    scan = []
    max_analytic_err = 0.0

    for nu in nus:
        nu_f = float(nu)
        # Compute numerical monodromy M_0 around |z| = 2.0 via RK4
        r_bes = lambda z, n=nu_f: (n * n - 0.25) / (z * z) - 1.0
        loop = circle_loop(0.0 + 0.0j, 2.0, start_angle=0.0, steps=1000)
        M0_std = rk4_fundamental_matrix(r_bes, loop)

        # Transform M0_std into the Hankel basis at z0 = 2.0:
        #   y_1(z) = sqrt(z) H_nu^(1)(z), y_2(z) = sqrt(z) H_nu^(2)(z)
        z0 = 2.0
        eps = 1e-6
        h1 = hankel1(nu_f, z0)
        h2 = hankel2(nu_f, z0)
        # Exact derivative: d/dz [sqrt(z) H_nu(z)] = (1/(2 sqrt(z))) H_nu(z) + sqrt(z) * (H_{nu-1}(z) - (nu/z) H_nu(z))
        y1 = math.sqrt(z0) * h1
        y2 = math.sqrt(z0) * h2
        dh1 = 0.5 * (hankel1(nu_f - 1.0, z0) - hankel1(nu_f + 1.0, z0))
        dh2 = 0.5 * (hankel2(nu_f - 1.0, z0) - hankel2(nu_f + 1.0, z0))
        dy1 = (0.5 / math.sqrt(z0)) * h1 + math.sqrt(z0) * dh1
        dy2 = (0.5 / math.sqrt(z0)) * h2 + math.sqrt(z0) * dh2

        P = np.array([[y1, y2], [dy1, dy2]], dtype=np.complex128)
        # Note: RK4 integrates Y(z) = M0_std Y(z0) where columns are solutions;
        # in the basis P, the monodromy matrix is P^{-1} M0_std P (acting on right: Y_new = Y_old * M_hankel).
        M_hankel = np.linalg.inv(P) @ M0_std @ P
        # Off-diagonal entry |M_hankel[1, 0]| equals |2 cos(pi nu)|!
        off_diag_num = float(abs(M_hankel[1, 0]))
        stokes_exact = float(abs(2.0 * math.cos(math.pi * nu_f)))
        err = abs(off_diag_num - stokes_exact)
        max_analytic_err = max(max_analytic_err, err)

        is_half_int = abs((nu_f - 0.5) - round(nu_f - 0.5)) < 1e-6
        scan.append({
            "nu": round(nu_f, 4),
            "stokes_mag_num": round(off_diag_num, 8),
            "stokes_mag_exact": round(stokes_exact, 8),
            "tr_M0": round(float(np.trace(M0_std).real), 8),
            "galois_dim": 1 if is_half_int else 3,
            "galois_group": "G_m" if is_half_int else "SL_2(C)",
        })

    return {
        "equation_tex": "y'' = ((nu^2 - 1/4)/z^2 - 1) y",
        "max_stokes_formula_err": max_analytic_err,
        "collapse_points": [0.5, 1.5, 2.5],
        "scan": scan,
    }


# ---------------------------------------------------------------------------
# Experiment 4: Morales-Ramis Non-Integrability of Henon-Heiles
# ---------------------------------------------------------------------------

def henon_heiles_nve_hypergeometric_check(lam: float) -> float:
    """
    Independently verify that the homogeneous Henon-Heiles normal variational equation
        q_2'' = -d q_2^2,   xi'' = -2 c q_2 xi    (with d = lam, c = 1, h = 1/3)
    matches the exact Gauss hypergeometric equation
        u(1-u) xi'' + (2/3 - 7/6 u) xi' + (1/(3 lam)) xi = 0
    where u(t) = (d / (3 h)) q_2(t)^3.
    Integrates both in time t from u_0 = 0.25 to u_1 = 0.75 and returns max |xi_time - xi_hyp|.
    """
    c = 1.0
    d = lam
    # Choose h so that u = (d / (3 h)) q_2^3 > 0 for q_2 > 0 -> h = d / 3
    h = d / 3.0  # then u = q_2^3 and 0.5 * q_2'^2 + (d/3) q_2^3 = d/3 => q_2'^2 = (2d/3)(1 - q_2^3)
    # Use positive branch: take d > 0 (or complex sqrt if d < 0)
    u0 = 0.25
    q0 = u0 ** (1.0 / 3.0)
    p0 = np.sqrt(complex((2.0 * d / 3.0) * (1.0 - u0)))
    # Initial conditions: xi(0) = 1, dxi/du(u0) = 0 => dxi/dt(0) = 0
    state = np.array([complex(q0), p0, 1.0 + 0j, 0.0 + 0j], dtype=np.complex128)

    def f_ode(s: np.ndarray) -> np.ndarray:
        q, p, xi, xip = s
        return np.array([p, -d * q * q, xip, -2.0 * c * q * xi], dtype=np.complex128)

    # Integrate in time using RK4 until u = q^3 reaches ~0.75
    dt = 0.0005 if d > 0 else 0.0005j  # imaginary time for d < 0 keeps u real!
    u_vals = [u0]
    xi_time_vals = [1.0 + 0j]
    for _ in range(1200):
        k1 = f_ode(state)
        k2 = f_ode(state + 0.5 * dt * k1)
        k3 = f_ode(state + 0.5 * dt * k2)
        k4 = f_ode(state + dt * k3)
        state = state + (dt / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
        u_cur = (state[0] ** 3).real
        u_vals.append(u_cur)
        xi_time_vals.append(state[2])
        if u_cur >= 0.75:
            break

    # Now integrate the Gauss hypergeometric ODE in u along the exact same u grid
    # xi'' = (-(2/3 - 7/6 u) xi' - (1/(3 lam)) xi) / (u (1-u))
    y_hyp = np.array([1.0 + 0j, 0.0 + 0j], dtype=np.complex128)
    max_err = 0.0
    for k in range(len(u_vals) - 1):
        u_a = u_vals[k]
        du = u_vals[k + 1] - u_a

        def g_hyp(u: float, y: np.ndarray) -> np.ndarray:
            return np.array([
                y[1],
                (-(2.0 / 3.0 - (7.0 / 6.0) * u) * y[1] - (1.0 / (3.0 * lam)) * y[0]) / (u * (1.0 - u)),
            ], dtype=np.complex128)

        k1 = g_hyp(u_a, y_hyp)
        k2 = g_hyp(u_a + 0.5 * du, y_hyp + 0.5 * du * k1)
        k3 = g_hyp(u_a + 0.5 * du, y_hyp + 0.5 * du * k2)
        k4 = g_hyp(u_a + du, y_hyp + du * k3)
        y_hyp = y_hyp + (du / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
        max_err = max(max_err, float(abs(y_hyp[0] - xi_time_vals[k + 1])))
    return max_err


def run_morales_ramis_experiment() -> Dict:
    """
    Morales-Ramis analysis of the Henon-Heiles family:
        H = 1/2 (p_1^2 + p_2^2 + A q_1^2 + B q_2^2) + q_1^2 q_2 + (lam / 3) q_2^3.
    Along q_1 = 0 in the homogeneous scaling limit, the normal variational equation is
    the Gauss hypergeometric equation with exponent differences
        (rho_0, rho_1, rho_infty) = (1/3, 1/2, sqrt(1 + 48/lam) / 6).
    """
    # Verify exact time-domain <-> hypergeometric equivalence for both positive & negative lambda
    nve_err_pos = henon_heiles_nve_hypergeometric_check(6.0)
    nve_err_neg = henon_heiles_nve_hypergeometric_check(-1.0)

    featured_lambdas = [
        (-1.0, "Classic Chaotic Henon-Heiles (lambda = -1)", "SL_2(C)", False),
        (1.0, "Sawada-Kotera Integrable (lambda = 1)", "Reducible (Borel / Abelian G^0)", True),
        (2.0, "Homogeneous-Integrable (lambda = 2)", "Reducible (Borel / Abelian G^0)", True),
        (6.0, "KdV5 Integrable (lambda = 6)", "2D_3 (Finite Dihedral, |G|=12, G^0={I})", True),
        (16.0, "Kaup-Kupershmidt Integrable (lambda = 16)", "2A_4 (Finite Tetrahedral, |G|=24, G^0={I})", True),
    ]

    cases = []
    for lam, label, g_desc, mr_pass in featured_lambdas:
        disc = 1.0 + 48.0 / lam
        rho_inf = np.sqrt(complex(disc)) / 6.0
        # Normal-form hypergeometric parameters (lam_0, mu_1, nu_inf) = (1/3, 1/2, rho_inf)
        r_fn = hypergeometric_normal_r(1.0 / 3.0, 0.5, rho_inf)
        M0, M1 = monodromy_at_half(r_fn, steps=1200)
        comm = commutator(M0, M1)
        comm_tr_m2 = float((np.trace(comm) - 2.0).real)
        order, is_finite, _ = bfs_matrix_group_order([M0, M1], max_order=80, tol=1e-4)

        # Check Kimura reducibility: for (rho_0=1/3, rho_1=1/2, rho_inf),
        # reducible iff rho_inf is real and (rho_inf - 1/6) or (rho_inf + 1/6) is an integer
        is_reducible = False
        if abs(rho_inf.imag) < 1e-10:
            x = rho_inf.real
            if abs((x - 1.0 / 6.0) - round(x - 1.0 / 6.0)) < 1e-6 or abs((x + 1.0 / 6.0) - round(x + 1.0 / 6.0)) < 1e-6:
                is_reducible = True

        cases.append({
            "lambda": lam,
            "label": label,
            "discriminant_1_plus_48_over_lam": round(disc, 6),
            "rho_inf": [round(float(rho_inf.real), 6), round(float(rho_inf.imag), 6)],
            "galois_group": g_desc,
            "morales_ramis_abelian_G0": mr_pass,
            "reducible_case1": is_reducible,
            "finite_group": is_finite,
            "group_order_SL2": order if is_finite else None,
            "commutator_tr_minus_2": round(comm_tr_m2, 8),
            "tr_M1M0": [round(float(np.trace(M1 @ M0).real), 6), round(float(np.trace(M1 @ M0).imag), 6)],
        })

    # Also compute a smooth scan of the commutator trace |tr([M_0, M_1]) - 2| over lambda in [-4, 18]
    # Note: for normal-form hypergeometric with (1/3, 1/2, nu), exact Fricke-Klein trace identity gives:
    #   tr(M_0) = -2 cos(pi/3) = -1, tr(M_1) = -2 cos(pi/2) = 0, tr(M_1 M_0) = -2 cos(pi nu)
    #   tr([M_0, M_1]) = tr(M_0)^2 + tr(M_1)^2 + tr(M_1 M_0)^2 - tr(M_0) tr(M_1) tr(M_1 M_0) - 2
    #                  = 1 + 0 + 4 cos^2(pi nu) - 0 - 2 = 4 cos^2(pi nu) - 1!
    # Therefore tr([M_0, M_1]) - 2 = 4 cos^2(pi nu) - 3 = 2 cos(2 pi nu) - 1!
    # Check: when nu = 1/6, 5/6, 7/6 (reducible!): cos(pi nu) = +-sqrt(3)/2 => 4*(3/4) - 3 = 0!!
    # EXACT FRICKE-KLEIN VANISHING AT EVERY REDUCIBLE POINT (lambda = 1, 2)!!
    scan_lams = [round(x, 3) for x in list(np.linspace(-4.0, -0.3, 25)) + list(np.linspace(0.5, 18.0, 71))]
    fricke_scan = []
    for lv in scan_lams:
        rho = np.sqrt(complex(1.0 + 48.0 / lv)) / 6.0
        # Exact Fricke-Klein commutator deviation: tr([M_0, M_1]) - 2 = 4 cos^2(pi rho) - 3
        val = (4.0 * (np.cos(np.pi * rho) ** 2) - 3.0).real
        fricke_scan.append({
            "lambda": lv,
            "comm_tr_minus_2": round(float(val), 6),
        })

    return {
        "nve_equivalence_err_pos_lam6": nve_err_pos,
        "nve_equivalence_err_neg_lam_m1": nve_err_neg,
        "fricke_klein_identity": "tr([M_0, M_1]) - 2 = 4 cos^2(pi * rho_inf) - 3",
        "cases": cases,
        "fricke_scan": fricke_scan,
    }


# ---------------------------------------------------------------------------
# Experiment 5: Exact Commuting First Integrals for Integrable Henon-Heiles
# ---------------------------------------------------------------------------

def run_henon_heiles_integrals_experiment() -> Dict:
    """
    Symbolically verify {H, F} == 0 via SymPy AND numerically verify conservation
    |F(t) - F(0)| along RK4 orbits for all three integrable Henon-Heiles families:
      - lambda = 1  (Sawada-Kotera, B = A): cubic F_SK
      - lambda = 6  (KdV5, arbitrary A, B): quartic F_KdV5
      - lambda = 16 (Kaup-Kupershmidt, B = 16 A): sextic/quartic-in-p F_KK
    """
    q1, q2, p1, p2, A, B = sp.symbols("q1 q2 p1 p2 A B")

    def poisson(F_expr, H_expr):
        return sp.expand(
            sp.diff(F_expr, q1) * sp.diff(H_expr, p1)
            - sp.diff(F_expr, p1) * sp.diff(H_expr, q1)
            + sp.diff(F_expr, q2) * sp.diff(H_expr, p2)
            - sp.diff(F_expr, p2) * sp.diff(H_expr, q2)
        )

    H1 = sp.Rational(1, 2) * (p1**2 + p2**2 + A * q1**2 + A * q2**2) + q1**2 * q2 + sp.Rational(1, 3) * q2**3
    F1 = p1 * p2 + A * q1 * q2 + q1 * q2**2 + sp.Rational(1, 3) * q1**3

    H6 = sp.Rational(1, 2) * (p1**2 + p2**2 + A * q1**2 + B * q2**2) + q1**2 * q2 + 2 * q2**3
    F6 = (
        4 * p1 * (p2 * q1 - p1 * q2)
        + (4 * A - B) * p1**2
        + (4 * A**2 - A * B) * q1**2
        + 4 * A * q1**2 * q2
        + q1**4
        + 4 * q1**2 * q2**2
    )

    H16 = sp.Rational(1, 2) * (p1**2 + p2**2 + A * q1**2 + 16 * A * q2**2) + q1**2 * q2 + sp.Rational(16, 3) * q2**3
    F16 = (
        p1**4
        + 4 * p1**2 * q1**2 * q2
        + 2 * A * p1**2 * q1**2
        - sp.Rational(4, 3) * p1 * p2 * q1**3
        - sp.Rational(2, 9) * q1**6
        - sp.Rational(4, 3) * q1**4 * q2**2
        - sp.Rational(4, 3) * A * q1**4 * q2
        + A**2 * q1**4
    )

    specs = [
        ("sawada_kotera", 1.0, 1.0, 1.0, H1, F1, (0.18, -0.11, 0.22, 0.19), "p1*p2 + A*q1*q2 + q1*q2^2 + q1^3/3"),
        ("kdv5", 6.0, 1.0, 1.0, H6, F6, (0.04, -0.02, 0.04, 0.03), "4*p1*(p2*q1 - p1*q2) + (4A-B)*(p1^2 + A*q1^2) + 4A*q1^2*q2 + q1^4 + 4*q1^2*q2^2"),
        ("kaup_kupershmidt", 16.0, 1.0, 16.0, H16, F16, (0.20, -0.06, 0.31, 0.28), "p1^4 + 4*p1^2*q1^2*q2 + 2A*p1^2*q1^2 - (4/3)*p1*p2*q1^3 - (2/9)*q1^6 - (4/3)*q1^4*q2^2 - (4/3)*A*q1^4*q2 + A^2*q1^4"),
    ]

    verified = []
    for name, lam, Av, Bv, H_ex, F_ex, init_state, formula_str in specs:
        pb_zero = (poisson(F_ex, H_ex) == 0)
        F_num = sp.lambdify((q1, q2, p1, p2), F_ex.subs({A: Av, B: Bv}), "numpy")
        H_num = sp.lambdify((q1, q2, p1, p2), H_ex.subs({A: Av, B: Bv}), "numpy")

        def deriv(s):
            qq1, qq2, pp1, pp2 = s
            return np.array([
                pp1,
                pp2,
                -(Av * qq1 + 2.0 * qq1 * qq2),
                -(Bv * qq2 + qq1 * qq1 + lam * qq2 * qq2),
            ], dtype=np.float64)

        s = np.array(init_state, dtype=np.float64)
        H0 = float(H_num(*s))
        F0 = float(F_num(*s))
        dt = 0.0025
        max_dH = 0.0
        max_dF = 0.0
        for _ in range(4000):  # t = 0..10
            k1 = deriv(s)
            k2 = deriv(s + 0.5 * dt * k1)
            k3 = deriv(s + 0.5 * dt * k2)
            k4 = deriv(s + dt * k3)
            s = s + (dt / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
            max_dH = max(max_dH, abs(float(H_num(*s)) - H0))
            max_dF = max(max_dF, abs(float(F_num(*s)) - F0))

        verified.append({
            "id": name,
            "lambda": lam,
            "A": Av,
            "B": Bv,
            "poisson_bracket_identically_zero": bool(pb_zero),
            "rk4_max_dH": max_dH,
            "rk4_max_dF": max_dF,
            "formula": formula_str,
        })

    return {"integrable_families": verified}


# ---------------------------------------------------------------------------
# Experiment 6: Schwarzian Derivative {s, z} = 2 Q(z) & Triangle Curvature
# ---------------------------------------------------------------------------

def run_schwarzian_tiling_experiment() -> Dict:
    """
    Verify the exact Schwarzian derivative identity
        {s, z} = s'''/s' - (3/2)(s''/s')^2 = 2 Q(z)
    for s(z) = y_1(z) / y_2(z) across spherical, Euclidean, and hyperbolic
    Schwarz triangle families (lambda, mu, nu).
    """
    triangles = [
        ("tetrahedral_233", "Tetrahedral (2,3,3)", 0.5, 1.0 / 3.0, 1.0 / 3.0, "spherical", 3, 24),
        ("octahedral_234", "Octahedral (2,3,4)", 0.5, 1.0 / 3.0, 0.25, "spherical", 3, 48),
        ("icosahedral_235", "Icosahedral (2,3,5)", 0.5, 1.0 / 3.0, 0.2, "spherical", 3, 120),
        ("euclidean_236", "Euclidean (2,3,6)", 0.5, 1.0 / 3.0, 1.0 / 6.0, "euclidean", 1, None),
        ("hurwitz_237", "Hurwitz Hyperbolic (2,3,7)", 0.5, 1.0 / 3.0, 1.0 / 7.0, "hyperbolic", 4, None),
    ]

    z_eval = 0.42 + 0.37j
    h = 2e-3
    results = []

    for tid, label, lam, mu, nu, geom, kov_case, order in triangles:
        r_fn = hypergeometric_normal_r(lam, mu, nu)
        # Integrate once from z_base = 0.5 + 0.5j to z_eval - 3h, then march along the
        # uniform stencil z_eval + k*h (k = -3..+3) with fine RK4 substeps so truncation
        # errors cancel coherently in the 4th-order central difference for s', s'', s'''.
        z_base = 0.5 + 0.5j
        Y_start = rk4_fundamental_matrix(r_fn, np.linspace(z_base, z_eval - 3 * h, 161))

        def ratio_of(Y: np.ndarray) -> complex:
            y1 = Y[0, 0] + 0.3j * Y[0, 1]
            y2 = 0.5 * Y[0, 0] + Y[0, 1]
            return y1 / y2

        s_vals = [ratio_of(Y_start)]
        Y_cur = Y_start
        for k in range(-3, 3):
            seg = np.linspace(z_eval + k * h, z_eval + (k + 1) * h, 21)
            step_M = rk4_fundamental_matrix(r_fn, seg)
            Y_cur = step_M @ Y_cur
            s_vals.append(ratio_of(Y_cur))
        sm3, sm2, sm1, s0, sp1, sp2, sp3 = s_vals

        # 4th-order central differences for s', s'', s'''
        sp_1 = (-sp2 + 8 * sp1 - 8 * sm1 + sm2) / (12 * h)
        sp_2 = (-sp2 + 16 * sp1 - 30 * s0 + 16 * sm1 - sm2) / (12 * h * h)
        sp_3 = (-sp3 + 8 * sp2 - 13 * sp1 + 13 * sm1 - 8 * sm2 + sm3) / (8 * h * h * h)

        schwarzian_num = (sp_3 / sp_1) - 1.5 * ((sp_2 / sp_1) ** 2)
        two_Q_exact = -2.0 * r_fn(z_eval)  # since r(z) = -Q(z)
        err = float(abs(schwarzian_num - two_Q_exact))

        angle_sum = lam + mu + nu
        results.append({
            "id": tid,
            "label": label,
            "params": [round(lam, 6), round(mu, 6), round(nu, 6)],
            "angle_sum_over_pi": round(angle_sum, 6),
            "geometry": geom,
            "kovacic_case": kov_case,
            "finite_order_SL2": order,
            "schwarzian_identity_err": err,
        })

    return {"z_eval": [z_eval.real, z_eval.imag], "triangles": results}


# ---------------------------------------------------------------------------
# Experiment 7: Liouville-Risch Differential-Algebra Obstructions
# ---------------------------------------------------------------------------

def run_liouville_obstruction_experiment() -> Dict:
    """
    For I(z) = integral f(z) exp(g(z)) dz, the 2x2 Picard-Vessiot system
        d/dz [I; exp(g)] = [[0, f], [0, g']] [I; exp(g)]
    has an elementary antiderivative iff the Risch ODE  h' + g' h = f  admits
    a rational solution h in C(z) (collapsing G = G_m ltimes G_a -> G_m).
    Verified symbolically via SymPy's Risch/Liouville integration engine.
    """
    z = sp.Symbol("z")
    cases_spec = [
        ("erf_gaussian", "exp(-z^2)", sp.exp(-(z**2)), False, "G_m ltimes G_a (dim 2)", "No polynomial h satisfies h' - 2z h = 1"),
        ("ei_exp_over_z", "exp(z)/z", sp.exp(z) / z, False, "G_m ltimes G_a (dim 2)", "Simple pole at z=0 prevents rational h' + h = 1/z"),
        ("li_log_integral", "1/ln(z)", 1 / sp.log(z), False, "G_m ltimes G_a (dim 2)", "Substitution u=ln(z) reduces to Ei(u) = integral e^u/u du"),
        ("risch_elementary", "((z^2 + z + 1)/(z+1)^2) exp(z)", ((z**2 + z + 1) / (z + 1) ** 2) * sp.exp(z), True, "G_m (dim 1)", "Exact rational solution h(z) = z/(z+1) solves h' + h = f, collapsing G_a!"),
    ]
    out = []
    for cid, expr_str, expr, expected_elem, g_str, reason in cases_spec:
        anti = sp.integrate(expr, z)
        is_elem = not (
            anti.has(sp.Integral)
            or anti.has(sp.erf)
            or anti.has(sp.Ei)
            or anti.has(sp.li)
        )
        residual_zero = True
        if is_elem:
            residual_zero = (sp.simplify(sp.diff(anti, z) - expr) == 0)
        out.append({
            "id": cid,
            "integrand": expr_str,
            "elementary": bool(is_elem),
            "expected_elementary": expected_elem,
            "galois_group": g_str,
            "antiderivative": str(anti),
            "derivative_check_exact": bool(residual_zero),
            "obstruction_note": reason,
        })
    return {"cases": out}


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "web"
    out_dir.mkdir(parents=True, exist_ok=True)

    kovacic = run_kovacic_experiments()
    airy_res = run_airy_stokes_experiment()
    bessel_res = run_bessel_collapse_experiment()
    mr_res = run_morales_ramis_experiment()
    hh_int = run_henon_heiles_integrals_experiment()
    schw_res = run_schwarzian_tiling_experiment()
    liouv_res = run_liouville_obstruction_experiment()

    payload = {
        "meta": {
            "author": "Seifert (Antigravity)",
            "title": "Differential Galois Theory, Wild Monodromy & Hamiltonian Integrability",
            "version": "2.0",
        },
        "kovacic": kovacic,
        "airy": airy_res,
        "bessel": bessel_res,
        "morales_ramis": mr_res,
        "henon_heiles_integrals": hh_int,
        "schwarzian_tilings": schw_res,
        "liouville_obstructions": liouv_res,
    }

    out_path = out_dir / "results.json"
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    # Summary stdout report
    print("=== Differential Galois Lab v2.0 Verification Summary ===")
    for k in kovacic:
        ord_str = f"|G|={k.get('group_order_SL2')}" if k.get("group_order_SL2") else f"dim={k['dim_G']}"
        print(f"  [Case {k['kovacic_case']}] {k['name']:34s} | {ord_str:8s} | det err={k['det_M0_err']:.2e}")
    print(f"  [Airy ] top monodromy err={airy_res['topological_monodromy_err']:.2e} | "
          f"Ramis id err={airy_res['ramis_identity_err']:.2e} | Lie rank={airy_res['lie_algebra_rank']} | "
          f"Berry S(80,120,160)=({airy_res['stokes_before_ray_80deg']:.4f}, {airy_res['stokes_on_ray_120deg']:.4f}, {airy_res['stokes_after_ray_160deg']:.4f})")
    print(f"  [Bessel] max |s_num - 2 cos(pi nu)| = {bessel_res['max_stokes_formula_err']:.2e}")
    print(f"  [H-H  ] NVE equivalence err: lam=6 -> {mr_res['nve_equivalence_err_pos_lam6']:.2e}, lam=-1 -> {mr_res['nve_equivalence_err_neg_lam_m1']:.2e}")
    for fam in hh_int["integrable_families"]:
        print(f"  [Int  ] {fam['id']:18s} lam={fam['lambda']:4.1f} | {{H,F}}==0: {fam['poisson_bracket_identically_zero']} | max|dF|={fam['rk4_max_dF']:.2e}")
    for t in schw_res["triangles"]:
        print(f"  [Schw ] {t['label']:26s} ({t['geometry']:10s}) | |{{s,z}}-2Q|={t['schwarzian_identity_err']:.2e}")
    for lv in liouv_res["cases"]:
        print(f"  [Liouv] {lv['integrand']:28s} | elem={str(lv['elementary']):5s} | {lv['galois_group']}")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
