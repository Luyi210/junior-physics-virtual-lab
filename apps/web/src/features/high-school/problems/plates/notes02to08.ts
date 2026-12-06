// Keep the imported solution available verbatim. These replace conflicting lines
// in the teaching board, using the same precision and assumptions as the question.
export const notes02to08: Record<string, string> = {
  "3/3/0": "由前一问可得，细条进入磁区的峰值电压 U = BLRω/3。",
  "4/0/2": "取 B 的入射方向为正，第一次碰撞后 B 的速度 v₂ = (M−m)v₀/(M+m)。若 M<m，v₂ 为负，表示 B 反向。",
  "5/2/2": "乙方案每条径向边的电流为 I′/(2n)。由给定的线圈绕向与供电方式，两侧安培力相加：F乙 = (I′/2)(B′+B)(r₂−r₁)。",
  "5/2/3": "令 F乙 = F甲，得 I′ = 2nI(B′−B)/(B′+B)。因 B≪B′，I′ ≈ 2nI = 60I。",
  "5/2/5": "乙方案的热功率 P乙 = 2n[I′/(2n)]²(R₀/4) = I′²R₀/(8n)。取 I′ ≈ 2nI，得 P乙 ≈ nI²R₀/2。",
  "5/2/7": "因此 P甲/P乙 = 2[(B′+B)/(B′−B)]² ≈ 2.01，按题目近似约为 2。",
  "8/2/2": "碰 M 后从静止释放，电场力大小为 qkU/d。要使绳保持正张力，须有 (qkU/d)sinθ < mg cosθ。",
  "8/2/3": "由 θ = 30° 和 qU/d = mg/√3 得 0 < k < 3。题源答案采用全程正张力。若允许碰板释放的一瞬张力为零，k = 3 仍可沿圆弧运动，是临界情形。",
  "8/2/4": "k = 1 时，到达 N 前，重力与电场力的合力沿半径向外，与两绳的合张力反向，切向分力为零。1 < k < 3 时，在到达 N 前，合力始终有沿运动方向的切向分量。",
  "8/2/8": "0 < k < 1 时，重力与电场力在切线方向的合力先顺着运动、再反向，弧内存在动能最大点。k = 1 时，这一点恰在 N 端。"
};
