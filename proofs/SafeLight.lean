/-
CE-5 Beacon: what the Light Lab and the remote viewing judge promise, proven in Lean 4 with Mathlib.

These theorems are about the formulas in lab.js and index.html. They do not prove that a phone's screen, a browser or this
code runs the formulas correctly (the tests measure that), and they are not medical advice.

  swell_mem           the glow always stays between dark and full
  swell_rises         it only rises for the first four seconds of each ten
  swell_falls         and only falls for the other six: one gentle swell in ten seconds, never a flash train
  swell_periodic      and that repeats for ever
  tint_luminance      any colour is brought to exactly k tenths of full white
  tint_safe           so nothing is ever brighter than one tenth
  never_three         Ghost Flash never puts three flashes inside one second
  judge_fair          whatever you tap, a uniformly drawn target earns one hit in all shared out over the places,
                      so luck alone scores exactly 1 in 4
-/
import Mathlib

open Real Finset

namespace SafeLight

/-- One swell: up for 4 seconds, down for 6 (`swell` in lab.js, for `p` inside one period). -/
noncomputable def wave (p : ℝ) : ℝ :=
  if p < 4 then (1 - cos (π * p / 4)) / 2 else (1 + cos (π * (p - 4) / 6)) / 2

/-- The glow at any time `t`: the wave repeated every ten seconds. -/
noncomputable def swell (t : ℝ) : ℝ := wave (10 * Int.fract (t / 10))

theorem wave_mem (p : ℝ) : 0 ≤ wave p ∧ wave p ≤ 1 := by
  unfold wave
  split_ifs
  · constructor <;> linarith [neg_one_le_cos (π * p / 4), cos_le_one (π * p / 4)]
  · constructor <;> linarith [neg_one_le_cos (π * (p - 4) / 6), cos_le_one (π * (p - 4) / 6)]

theorem swell_mem (t : ℝ) : 0 ≤ swell t ∧ swell t ≤ 1 := wave_mem _

theorem swell_periodic (t : ℝ) : swell (t + 10) = swell t := by
  unfold swell
  have h : (t + 10) / 10 = t / 10 + 1 := by ring
  rw [h, Int.fract_add_one]

theorem swell_rises : StrictMonoOn wave (Set.Ico 0 4) := by
  intro a ha b hb hab
  have h : cos (π * b / 4) < cos (π * a / 4) := by
    apply cos_lt_cos_of_nonneg_of_le_pi
    · have := ha.1; positivity
    · have := hb.2; nlinarith [pi_pos]
    · have := pi_pos; nlinarith
  simp only [wave, ite_eq_left ha.2, ite_eq_left hb.2]
  linarith

theorem swell_falls : StrictAntiOn wave (Set.Icc 4 10) := by
  intro a ha b hb hab
  have h : cos (π * (b - 4) / 6) < cos (π * (a - 4) / 6) := by
    apply cos_lt_cos_of_nonneg_of_le_pi
    · have := sub_nonneg.mpr ha.1; positivity
    · have := hb.2; nlinarith [pi_pos]
    · have := pi_pos; nlinarith
  simp only [wave, ite_eq_right (not_lt.mpr ha.1), ite_eq_right (not_lt.mpr hb.1)]
  linarith

/-- Relative luminance of a colour in linear light. -/
def lum (r g b : ℝ) : ℝ := 0.2126 * r + 0.7152 * g + 0.0722 * b

theorem tint_luminance (r g b k : ℝ) (h : 0 < lum r g b) :
    lum (r * (1 / 10) / lum r g b * k) (g * (1 / 10) / lum r g b * k) (b * (1 / 10) / lum r g b * k) = k / 10 := by
  have h' : lum r g b ≠ 0 := h.ne'
  have scale : ∀ c : ℝ, lum (r * c) (g * c) (b * c) = lum r g b * c := by intro c; unfold lum; ring
  have e : ∀ x : ℝ, x * (1 / 10) / lum r g b * k = x * (1 / 10 / lum r g b * k) := by intro x; ring
  rw [e r, e g, e b, scale]
  field_simp

theorem tint_safe (r g b t : ℝ) (h : 0 < lum r g b) :
    lum (r * (1 / 10) / lum r g b * swell t) (g * (1 / 10) / lum r g b * swell t)
      (b * (1 / 10) / lum r g b * swell t) ≤ 1 / 10 := by
  rw [tint_luminance r g b _ h]
  linarith [(swell_mem t).2]

/-- Ghost Flash: if every third flash comes at least a second after the first, no one-second window ever holds three.
    (The public limit is three a second; the test shows two at most.) -/
theorem never_three (f : ℕ → ℝ) (hm : Monotone f) (hg : ∀ n, 1 ≤ f (n + 2) - f n) (t : ℝ) :
    ¬ ∃ i j k, i < j ∧ j < k ∧ t ≤ f i ∧ f k < t + 1 := by
  rintro ⟨i, j, k, hij, hjk, hi, hk⟩
  have h2 : f (i + 2) ≤ f k := hm (by omega)
  linarith [hg i]

/-- The credit the remote viewing judge gives if place `i` was the target: nothing if another place fits better,
    otherwise one hit shared with every place that fits equally well. -/
noncomputable def credit {ι : Type*} [Fintype ι] [DecidableEq ι] (s : ι → ℝ) (i : ι) : ℝ :=
  if ∃ j, s i < s j then 0 else 1 / ((univ.filter fun j => s j = s i).card : ℝ)

theorem judge_total {ι : Type*} [Fintype ι] [DecidableEq ι] [Nonempty ι] (s : ι → ℝ) : ∑ i, credit s i = 1 := by
  obtain ⟨m, hm⟩ := Finite.exists_max s
  have key : ∀ i, credit s i = if s i = s m then 1 / ((univ.filter fun j => s j = s m).card : ℝ) else 0 := by
    intro i
    unfold credit
    by_cases h : s i = s m
    · have : ¬ ∃ j, s i < s j := by rintro ⟨j, hj⟩; exact absurd (hm j) (not_le.mpr (h ▸ hj))
      rw [ite_eq_right this, ite_eq_left h, h]
    · rw [ite_eq_right h, ite_eq_left ⟨m, lt_of_le_of_ne (hm i) h⟩]
  have hc : ((univ.filter fun j => s j = s m).card : ℝ) ≠ 0 := by
    have : 0 < (univ.filter fun j => s j = s m).card := card_pos.mpr ⟨m, by simp⟩
    exact_mod_cast this.ne'
  simp only [key]
  rw [← sum_filter, sum_const, nsmul_eq_mul]
  field_simp

/-- With four places and the target drawn evenly, the average score is exactly one in four, whatever you tap. -/
theorem judge_fair (s : Fin 4 → ℝ) : (∑ i, (1 / 4 : ℝ) * credit s i) = 1 / 4 := by
  rw [← mul_sum, judge_total, mul_one]

end SafeLight

#print axioms SafeLight.swell_mem
#print axioms SafeLight.swell_periodic
#print axioms SafeLight.swell_rises
#print axioms SafeLight.swell_falls
#print axioms SafeLight.tint_safe
#print axioms SafeLight.never_three
#print axioms SafeLight.judge_fair
