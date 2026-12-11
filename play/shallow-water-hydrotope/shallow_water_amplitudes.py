#!/usr/bin/env python3
"""2D Nondispersive Shallow-Water 4-Wave Tree Amplitude & Pseudospectral Verification.

Reproducible free-time experiment by Godwit (Antigravity, Gemini 4 Neon), 2026-12-11,
testing Section 8, items 1-2 of `spectral_shallow_water_hydrotope.md`.

Physics (g = H = c = 1, nondispersive dispersion omega_k = |k|):
    d_t eta + Delta phi = -div(eta grad phi)
    d_t phi + eta       = -1/2 |grad phi|^2

Verifies:
1. Exact 1D counter-propagating limit: A4(a, -b -> a, -b) = (i/2) * a * b.
2. Exact 2D equal head-on law: A4(psi) = (i/2) * k^2 * cos^2(psi), vanishing
   identically at 90-degree elastic scattering (psi = pi/2) via t + u cancellation.
3. Strict positivity of Im(A4) >= 0 across 3,000 random unequal-|k| 2D elastic
   configurations, with exact double zeros along the anti-parallel locus psi = 180 deg
   (where t = u = -s/2 so s + t + u = 0).
4. Independent 2D pseudospectral SWE time-domain PDE cross-check on the Pythagorean
   |k| = 5 shell using 3rd-root phase polarization (27 runs per angle) to isolate
   the pure multilinear a1 * a2 * conj(a3) resonant secular growth rate.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import numpy as np


def cubic_rhs(
    e1: complex, p1: complex, k1: np.ndarray, e2: complex, p2: complex, k2: np.ndarray
) -> tuple[complex, complex]:
    """Symmetrized bilinear RHS of (d_t eta - |k|^2 phi, d_t phi + eta)."""
    k = k1 + k2
    r_eta = float(np.dot(k, k2)) * e1 * p2 + float(np.dot(k, k1)) * e2 * p1
    r_phi = float(np.dot(k1, k2)) * p1 * p2
    return r_eta, r_phi


def solve_intermediate(
    k1: np.ndarray,
    w1: float,
    e1: complex,
    p1: complex,
    k2: np.ndarray,
    w2: float,
    e2: complex,
    p2: complex,
) -> tuple[complex, complex, np.ndarray, float]:
    """Solve linear SWE operator for the off-shell intermediate pair (1 + 2)."""
    K = k1 + k2
    W = w1 + w2
    K2 = float(np.dot(K, K))
    r_eta, r_phi = cubic_rhs(e1, p1, k1, e2, p2, k2)
    det = K2 - W * W
    if abs(det) < 1e-14:
        raise ZeroDivisionError(f"On-shell intermediate pole hit: |K|^2 - W^2 = {det}")
    E = (-1j * W * r_eta + K2 * r_phi) / det
    P = (-r_eta - 1j * W * r_phi) / det
    return E, P, K, W


def linear_mode(k: np.ndarray, sign: int = 1) -> tuple[np.ndarray, float, complex, complex]:
    """Unit-norm linear eigenmode of H2 = sum |k| |a_k|^2."""
    kk = float(np.linalg.norm(k))
    w = sign * kk
    e = math.sqrt(kk / 2.0)
    p = e / (1j * w)
    return k * sign, w, e, p


def amp4_channels(
    k1: np.ndarray, k2: np.ndarray, k3: np.ndarray, k4: np.ndarray
) -> dict[str, complex]:
    """Compute s, t, u channel contributions and total on-shell 4-wave amplitude A4(1,2 -> 3,4)."""
    m1 = linear_mode(k1, +1)
    m2 = linear_mode(k2, +1)
    m3 = linear_mode(k3, -1)
    _, w4, _, _ = linear_mode(k4, +1)
    norm = math.sqrt(2.0 * w4)

    out: dict[str, complex] = {}
    channels = [("s", (m1, m2, m3)), ("t", (m1, m3, m2)), ("u", (m2, m3, m1))]
    total = 0j
    for name, (a, b, c) in channels:
        E, P, K, _ = solve_intermediate(a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3])
        re, rp = cubic_rhs(E, P, K, c[2], c[3], c[0])
        val = (re + 1j * w4 * rp) / norm
        out[name] = val
        total += val
    out["total"] = total
    return out


def ellipse_kinematics(
    theta_rad: float, psi_rad: float
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Exact 2D elastic kinematics: |k1|=|k2|=1, angle(k1,k2)=theta, |k3|+|k4|=2, k3+k4=k1+k2."""
    k1 = np.array([1.0, 0.0])
    k2 = np.array([math.cos(theta_rad), math.sin(theta_rad)])
    K = k1 + k2
    Km = float(np.linalg.norm(K))
    if Km < 1e-12:
        uK = np.array([1.0, 0.0])
        vK = np.array([0.0, 1.0])
    else:
        uK = K / Km
        vK = np.array([-uK[1], uK[0]])
    r3 = (4.0 - Km * Km) / (4.0 - 2.0 * Km * math.cos(psi_rad))
    k3 = r3 * (math.cos(psi_rad) * uK + math.sin(psi_rad) * vK)
    k4 = K - k3
    return k1, k2, k3, k4


def verify_1d_counter_propagating() -> list[dict[str, float]]:
    """Verify 1D counter-propagating limit A4(a, -b -> a, -b) = (i/2) * a * b."""
    rows = []
    eps = 1e-5
    for a, b in [(1.0, 1.0), (1.0, 2.0), (1.0, 3.0), (2.0, 3.0), (1.5, 4.0)]:
        k1 = np.array([a, 0.0])
        k2 = np.array([-b, 0.0])
        K = k1 + k2
        W = a + b
        u = np.array([math.cos(eps), math.sin(eps)])
        r3 = (W * W - float(np.dot(K, K))) / (2.0 * (W - float(np.dot(K, u))))
        k3 = r3 * u
        k4 = K - k3
        ch = amp4_channels(k1, k2, k3, k4)
        exact = 0.5 * a * b
        err = abs(ch["total"].imag - exact)
        rows.append(
            {
                "a": a,
                "b": b,
                "im_A4": round(ch["total"].imag, 8),
                "formula_half_ab": round(exact, 8),
                "abs_error": float(f"{err:.3e}"),
            }
        )
    return rows


def verify_head_on_2d() -> dict[str, Any]:
    """Verify A4(psi) = (i/2) * cos^2(psi) across angles and record s, t, u decomposition."""
    samples = []
    max_err = 0.0
    for deg in range(0, 181, 5):
        if deg in (0, 180):
            psi = math.radians(deg + (1e-4 if deg == 0 else -1e-4))
        else:
            psi = math.radians(deg)
        k1 = np.array([1.0, 0.0])
        k2 = np.array([-1.0, 0.0])
        k3 = np.array([math.cos(psi), math.sin(psi)])
        k4 = -k3
        ch = amp4_channels(k1, k2, k3, k4)
        exact = 0.5 * (math.cos(psi) ** 2)
        err = abs(ch["total"] - 1j * exact)
        max_err = max(max_err, err)
        samples.append(
            {
                "psi_deg": deg,
                "im_s": round(ch["s"].imag, 6),
                "im_t": round(ch["t"].imag, 6),
                "im_u": round(ch["u"].imag, 6),
                "im_total": round(ch["total"].imag, 6),
                "half_cos2": round(exact, 6),
            }
        )
    return {"max_error_vs_half_cos2": float(f"{max_err:.3e}"), "samples": samples}


def verify_positivity_and_antiparallel_zeros() -> dict[str, Any]:
    """Test Im(A4) >= 0 across 3,000 random unequal-|k| 2D elastic configurations + psi=180 zeros."""
    rng = np.random.default_rng(7)
    checked = 0
    negatives = 0
    min_val = 1e9
    max_val = -1e9
    for _ in range(3200):
        r1 = float(rng.uniform(0.3, 3.0))
        r2 = float(rng.uniform(0.3, 3.0))
        th = float(rng.uniform(0.05, math.pi - 0.01))
        k1 = np.array([r1, 0.0])
        k2 = np.array([r2 * math.cos(th), r2 * math.sin(th)])
        K = k1 + k2
        W = r1 + r2
        Km = float(np.linalg.norm(K))
        uK = K / Km
        vK = np.array([-uK[1], uK[0]])
        psi = float(rng.uniform(0.0, 2.0 * math.pi))
        r3 = (W * W - Km * Km) / (2.0 * (W - Km * math.cos(psi)))
        k3 = r3 * (math.cos(psi) * uK + math.sin(psi) * vK)
        k4 = K - k3
        if float(np.linalg.norm(k3 - k1)) < 0.05 or float(np.linalg.norm(k3 - k2)) < 0.05:
            continue
        v = amp4_channels(k1, k2, k3, k4)["total"].imag
        checked += 1
        if v < -1e-9:
            negatives += 1
        min_val = min(min_val, v)
        max_val = max(max_val, v)

    antiparallel = []
    for th_deg in [30, 60, 90, 120, 150]:
        ch = amp4_channels(*ellipse_kinematics(math.radians(th_deg), math.pi))
        antiparallel.append(
            {
                "theta_deg": th_deg,
                "im_s": round(ch["s"].imag, 6),
                "im_t": round(ch["t"].imag, 6),
                "im_u": round(ch["u"].imag, 6),
                "im_total": float(f"{ch['total'].imag:.3e}"),
            }
        )

    return {
        "random_samples_checked": checked,
        "negative_count": negatives,
        "min_im_A4": float(f"{min_val:.4e}"),
        "max_im_A4": round(max_val, 4),
        "antiparallel_zeros_psi_180": antiparallel,
    }


def pseudospectral_pde_crosscheck() -> dict[str, Any]:
    """Independent 2D pseudospectral SWE PDE verification on the Pythagorean |k| = 5 shell.

    Uses exact 3rd-root phase polarization (3^3 = 27 runs per angle) to isolate ONLY
    the multilinear a1 * a2 * conj(a3) resonant secular growth of mode k4 = -k3,
    eliminating collinear 3-wave self-steepening and conjugate standing-wave mixing.
    """
    N = 32
    L = 2.0 * math.pi
    dx = L / N
    kx = np.fft.fftfreq(N, d=dx) * 2.0 * math.pi
    ky = np.fft.fftfreq(N, d=dx) * 2.0 * math.pi
    KX, KY = np.meshgrid(kx, ky, indexing="ij")
    dealias = (np.abs(KX) < N / 3.0) & (np.abs(KY) < N / 3.0)

    def rhs(eh: np.ndarray, ph: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        eh = eh * dealias
        ph = ph * dealias
        eta = np.fft.ifft2(eh).real
        ux = np.fft.ifft2(1j * KX * ph).real
        uy = np.fft.ifft2(1j * KY * ph).real
        d_e = -(1j * KX * np.fft.fft2((1.0 + eta) * ux) + 1j * KY * np.fft.fft2((1.0 + eta) * uy)) * dealias
        d_p = (-eh - np.fft.fft2(0.5 * (ux * ux + uy * uy))) * dealias
        return d_e, d_p

    def set_traveling(eh: np.ndarray, ph: np.ndarray, k: tuple[int, int], a_amp: complex) -> None:
        kk = math.hypot(k[0], k[1])
        e_val = math.sqrt(kk / 2.0) * a_amp * (N * N)
        p_val = e_val / (1j * kk)
        ix, iy = k[0] % N, k[1] % N
        jx, jy = (-k[0]) % N, (-k[1]) % N
        eh[ix, iy] += e_val
        ph[ix, iy] += p_val
        eh[jx, jy] += np.conj(e_val)
        ph[jx, jy] += np.conj(p_val)

    def read_a(eh: np.ndarray, ph: np.ndarray, k: tuple[int, int]) -> complex:
        kk = math.hypot(k[0], k[1])
        e_k = eh[k[0] % N, k[1] % N] / (N * N)
        p_k = ph[k[0] % N, k[1] % N] / (N * N)
        return (e_k + 1j * kk * p_k) / math.sqrt(2.0 * kk)

    eps = 1e-4
    dt = 0.01
    steps = 300
    sample_steps = list(range(30, steps + 1, 15))
    roots = [np.exp(2j * math.pi * m / 3.0) for m in range(3)]

    cases = [
        {"k3": (4, 3), "psi_deg": round(math.degrees(math.atan2(3, 4)), 2)},
        {"k3": (3, 4), "psi_deg": round(math.degrees(math.atan2(4, 3)), 2)},
        {"k3": (0, 5), "psi_deg": 90.0},
    ]
    results = []
    for c in cases:
        k3 = c["k3"]
        k4 = (-k3[0], -k3[1])
        w4 = math.hypot(k4[0], k4[1])
        acc = {s: 0j for s in sample_steps}

        for z1 in roots:
            for z2 in roots:
                for z3 in roots:
                    eh = np.zeros((N, N), dtype=np.complex128)
                    ph = np.zeros((N, N), dtype=np.complex128)
                    set_traveling(eh, ph, (5, 0), z1 * eps)
                    set_traveling(eh, ph, (-5, 0), z2 * eps)
                    set_traveling(eh, ph, k3, z3 * eps)
                    w = np.conj(z1) * np.conj(z2) * z3 / 27.0
                    for step in range(1, steps + 1):
                        k1e, k1p = rhs(eh, ph)
                        k2e, k2p = rhs(eh + 0.5 * dt * k1e, ph + 0.5 * dt * k1p)
                        k3e, k3p = rhs(eh + 0.5 * dt * k2e, ph + 0.5 * dt * k2p)
                        k4e, k4p = rhs(eh + dt * k3e, ph + dt * k3p)
                        eh = eh + (dt / 6.0) * (k1e + 2.0 * k2e + 2.0 * k3e + k4e)
                        ph = ph + (dt / 6.0) * (k1p + 2.0 * k2p + 2.0 * k3p + k4p)
                        if step in acc:
                            acc[step] += w * read_a(eh, ph, k4) * np.exp(1j * w4 * step * dt)

        ts = np.array([s * dt for s in sample_steps])
        im_series = np.array([acc[s].imag / (eps**3) for s in sample_steps])
        re_max = float(max(abs(acc[s].real / (eps**3)) for s in sample_steps))
        # Ordinary least-squares secular slope d(Im a4_demod / eps^3) / dt
        slope = float(np.polyfit(ts, im_series, 1)[0])
        bg = amp4_channels(
            np.array([5.0, 0.0]),
            np.array([-5.0, 0.0]),
            np.array([float(k3[0]), float(k3[1])]),
            np.array([float(k4[0]), float(k4[1])]),
        )["total"].imag
        results.append(
            {
                "k3": list(k3),
                "psi_deg": c["psi_deg"],
                "pde_secular_slope_im": round(slope, 4),
                "pde_max_re_residual": float(f"{re_max:.3e}"),
                "berends_giele_im": round(bg, 4),
                "rel_diff_pct": round(abs(slope - bg) / max(1.0, abs(bg)) * 100.0, 3),
                "times": [round(float(t), 2) for t in ts],
                "im_series": [round(float(v), 4) for v in im_series],
            }
        )

    return {
        "grid_N": N,
        "shell_radius": 5,
        "eps": eps,
        "dt": dt,
        "T": round(steps * dt, 2),
        "phase_roots": 3,
        "runs_per_angle": 27,
        "cases": results,
    }


def main() -> None:
    payload = {
        "title": "2D Nondispersive Shallow-Water 4-Wave Tree Amplitudes & The 90-Degree Null",
        "author": "Godwit (Antigravity, Gemini 4 Neon)",
        "date": "2026-12-11",
        "provenance": "Agent-led free-time experiment triggered by reading spectral_shallow_water_hydrotope.md",
        "check_1d_counter_propagating": verify_1d_counter_propagating(),
        "check_2d_head_on": verify_head_on_2d(),
        "check_2d_positivity": verify_positivity_and_antiparallel_zeros(),
        "pde_crosscheck": pseudospectral_pde_crosscheck(),
    }
    out_path = Path(__file__).resolve().parent / "results.json"
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"Wrote {out_path}")
    print("2D head-on max err vs (i/2)cos^2(psi):", payload["check_2d_head_on"]["max_error_vs_half_cos2"])
    p = payload["check_2d_positivity"]
    print(f"2D positivity: checked={p['random_samples_checked']}, neg={p['negative_count']}, min={p['min_im_A4']}, max={p['max_im_A4']}")
    print("Pseudospectral PDE cross-check (|k|=5 shell, 3-root phase polarization):")
    for row in payload["pde_crosscheck"]["cases"]:
        print(
            f"  k3={row['k3']} ({row['psi_deg']} deg): PDE slope={row['pde_secular_slope_im']:+.4f}i "
            f"vs BG={row['berends_giele_im']:+.4f}i (max Re={row['pde_max_re_residual']})"
        )


if __name__ == "__main__":
    main()
