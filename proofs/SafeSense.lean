/-
CE-5 Beacon, light lab (v104). Checked with Lean 4 and Mathlib. No `sorry`.
What it proves is the math in sense.js. It cannot prove anything about a phone, a screen or a brain.

1. HUM: the picture follows a voice. Whatever the sound does, the brightness at any point cannot go through
   even half of a light-dark cycle in a second, so it can never flicker.
2. NEW SENSE: each trial is a fresh fair coin. Whatever trick you use, even one that remembers every earlier answer,
   guessing gets exactly half right on average.
-/
import Mathlib

namespace CE5

/-! ### Hum
In `wave`, the "tunnel" pattern at a point is `cos (1.15 * d * l - ph + 0.8 * w * s)`, where `l` is the log of the distance from the
middle (between `log 0.06`, which is above `-2.82`, and `log √2`, which is under `0.35`) and `s = sin (3 θ)`.
`follow` lets `d` and `w` change by at most 0.4 a second, and `ph` by at most 0.6. -/

/-- The angle inside the cosine, at one point of the picture. -/
noncomputable def angle (d w ph l s : ℝ) : ℝ := 1.15 * d * l - ph + 0.8 * w * s

/-- Between any two moments `dt` seconds apart, the angle moves by at most `2.22 * dt`, for ANY voice. -/
theorem hum_slow {d₁ d₂ w₁ w₂ p₁ p₂ l s dt : ℝ}
    (hd : |d₂ - d₁| ≤ 0.4 * dt) (hw : |w₂ - w₁| ≤ 0.4 * dt) (hp : |p₂ - p₁| ≤ 0.6 * dt)
    (hl : |l| ≤ 2.82) (hs : |s| ≤ 1) (hdt : 0 ≤ dt) :
    |angle d₂ w₂ p₂ l s - angle d₁ w₁ p₁ l s| ≤ 2.22 * dt := by
  have e : angle d₂ w₂ p₂ l s - angle d₁ w₁ p₁ l s
      = 1.15 * ((d₂ - d₁) * l) + (-(p₂ - p₁)) + 0.8 * ((w₂ - w₁) * s) := by unfold angle; ring
  have h1 : |(d₂ - d₁) * l| ≤ 0.4 * dt * 2.82 := by
    rw [abs_mul]; exact mul_le_mul hd hl (abs_nonneg _) (by positivity)
  have h2 : |(w₂ - w₁) * s| ≤ 0.4 * dt * 1 := by
    rw [abs_mul]; exact mul_le_mul hw hs (abs_nonneg _) (by positivity)
  rw [e]
  rw [abs_le] at *
  constructor <;> nlinarith [h1.1, h1.2, h2.1, h2.2, hp.1, hp.2]

/-- One full flash (light, dark, light) needs the angle to move by `2 * π`. In a second it moves by less than half of `π * 2`. -/
theorem hum_never_flashes {d₁ d₂ w₁ w₂ p₁ p₂ l s dt : ℝ}
    (hd : |d₂ - d₁| ≤ 0.4 * dt) (hw : |w₂ - w₁| ≤ 0.4 * dt) (hp : |p₂ - p₁| ≤ 0.6 * dt)
    (hl : |l| ≤ 2.82) (hs : |s| ≤ 1) (hdt : 0 ≤ dt) (h1 : dt ≤ 1) :
    |angle d₂ w₂ p₂ l s - angle d₁ w₁ p₁ l s| < Real.pi := by
  have h := hum_slow hd hw hp hl hs hdt
  have := Real.pi_gt_three
  linarith

/-! ### New Sense -/

/-- A way of guessing: at trial `i` it sees everything, but its answer may depend only on the coins before `i`. -/
def Fair {n : ℕ} (g : Fin n → (Fin n → Bool) → Bool) : Prop :=
  ∀ i s t, (∀ j, j < i → s j = t j) → g i s = g i t

/-- At each trial, exactly half of all the ways the coins can fall make the guess right. -/
theorem trial_half {n : ℕ} (g : Fin n → (Fin n → Bool) → Bool) (hg : Fair g) (i : Fin n) :
    2 * (Finset.univ.filter fun s : Fin n → Bool => g i s = s i).card = 2 ^ n := by
  classical
  let flip : (Fin n → Bool) → (Fin n → Bool) := fun s => Function.update s i (!(s i))
  have keep : ∀ s, g i (flip s) = g i s := fun s =>
    hg i _ _ fun j hj => by simp [flip, Function.update_of_ne (ne_of_lt hj)]
  have turn : ∀ s, flip s i = !(s i) := fun s => by simp [flip]
  have twice : ∀ s, flip (flip s) = s := fun s => by
    funext j; by_cases h : j = i
    · subst h; simp [flip]
    · simp [flip, Function.update_of_ne h]
  have same : (Finset.univ.filter fun s : Fin n → Bool => g i s = s i).card
      = (Finset.univ.filter fun s : Fin n → Bool => ¬ g i s = s i).card := by
    refine Finset.card_bij' (fun s _ => flip s) (fun s _ => flip s) ?_ ?_ ?_ ?_
    · intro s hs; simp only [Finset.mem_filter, Finset.mem_univ, true_and] at hs ⊢
      rw [keep, turn, hs]; cases s i <;> simp
    · intro s hs; simp only [Finset.mem_filter, Finset.mem_univ, true_and] at hs ⊢
      rw [keep, turn]; revert hs; cases g i s <;> cases s i <;> simp
    · intro s _; exact twice s
    · intro s _; exact twice s
  have all := Finset.card_filter_add_card_filter_not (s := (Finset.univ : Finset (Fin n → Bool)))
    (fun s => g i s = s i)
  have total : (Finset.univ : Finset (Fin n → Bool)).card = 2 ^ n := by simp
  omega

/-- So over all `2 ^ n` ways the coins can fall, any strategy is right `n * 2 ^ n / 2` times: exactly half, on average. -/
theorem no_trick_helps {n : ℕ} (g : Fin n → (Fin n → Bool) → Bool) (hg : Fair g) :
    2 * ∑ s : Fin n → Bool, (Finset.univ.filter fun i => g i s = s i).card = n * 2 ^ n := by
  classical
  have swap : ∑ s : Fin n → Bool, (Finset.univ.filter fun i => g i s = s i).card
      = ∑ i : Fin n, (Finset.univ.filter fun s : Fin n → Bool => g i s = s i).card := by
    simp only [Finset.card_filter]; exact Finset.sum_comm
  rw [swap, Finset.mul_sum, Finset.sum_congr rfl fun i _ => trial_half g hg i]
  simp

end CE5

#print axioms CE5.hum_never_flashes
#print axioms CE5.no_trick_helps
