# Minimum movement · 移动量怎么算

Keep the lettering at its original size. A legal top-left corner lies inside the inset face after shrinking it by the copy dimensions and print travel. For each mark, exclude placements that violate all four separation inequalities. The forbidden region is an open rectangle in top-left coordinates. At the boundary the required clearance still holds.

An exact search needs only the current coordinate clamped into the face, the two face limits and the two contact coordinates for each mark on each axis. Cross these sets and reject unsafe pairs. Every feasible point satisfies one half-plane per mark. The intersection for that choice is a closed box. Projecting the original placement onto it gives a nearest point in this candidate set. Taking the best across boxes therefore gives minimum horizontal plus vertical travel. Break ties by smaller vertical travel, then smaller Y, then smaller X.

保持字号与字框尺寸。将允许的左上角范围与每个遮挡物留下的合法半平面相交。逐轴投影到这些矩形，可以精确求出横向与纵向移动量之和最小的点。找不到合法位置就修改版式，不能私自缩字。
