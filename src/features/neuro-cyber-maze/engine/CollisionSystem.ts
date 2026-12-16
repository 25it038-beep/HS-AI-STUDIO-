import {
  CELL_SIZE,
  HiddenPassage,
  MazeData,
  MazeDoor,
  PLAYER_RADIUS,
} from "../utils/gameConfig";

export class CollisionSystem {
  private maze: MazeData;

  constructor(maze: MazeData) {
    this.maze = maze;
  }

  public isCellBlocked(
    gx: number,
    gz: number,
    doors: MazeDoor[],
    hiddenPassages: HiddenPassage[]
  ): boolean {
    if (
      gx < 0 ||
      gz < 0 ||
      gx >= this.maze.width ||
      gz >= this.maze.height
    ) {
      return true;
    }

    const cell = this.maze.grid[gz][gx];
    if (cell === 1) return true;

    if (cell === 2) {
      const door = doors.find((d) => d.gx === gx && d.gz === gz);
      if (!door || (!door.unlocked && door.openProgress < 0.75)) {
        return true;
      }
    }

    if (cell === 3) {
      const passage = hiddenPassages.find((h) => h.gx === gx && h.gz === gz);
      if (!passage || (!passage.discovered && passage.openProgress < 0.75)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Resolves horizontal circle-vs-AABB grid collision with smooth wall sliding.
   */
  public resolveHorizontalMovement(
    currentX: number,
    currentZ: number,
    targetX: number,
    targetZ: number,
    radius: number = PLAYER_RADIUS,
    doors: MazeDoor[] = this.maze.doors,
    hiddenPassages: HiddenPassage[] = this.maze.hiddenPassages
  ): { x: number; z: number } {
    let x = targetX;
    let z = targetZ;

    // Test X axis first, then Z axis (or iterative push-out across nearby 3x3 cells)
    for (let iter = 0; iter < 2; iter++) {
      const gxCenter = Math.round(x / CELL_SIZE);
      const gzCenter = Math.round(z / CELL_SIZE);

      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const gx = gxCenter + dx;
          const gz = gzCenter + dz;
          if (!this.isCellBlocked(gx, gz, doors, hiddenPassages)) continue;

          const minX = gx * CELL_SIZE - CELL_SIZE * 0.5;
          const maxX = gx * CELL_SIZE + CELL_SIZE * 0.5;
          const minZ = gz * CELL_SIZE - CELL_SIZE * 0.5;
          const maxZ = gz * CELL_SIZE + CELL_SIZE * 0.5;

          const closestX = Math.max(minX, Math.min(x, maxX));
          const closestZ = Math.max(minZ, Math.min(z, maxZ));

          const distX = x - closestX;
          const distZ = z - closestZ;
          const distSq = distX * distX + distZ * distZ;

          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const overlap = radius - dist;
              x += (distX / dist) * overlap;
              z += (distZ / dist) * overlap;
            } else {
              // Deep overlap fallback: revert to previous safe axis
              const dxBack = currentX - gx * CELL_SIZE;
              const dzBack = currentZ - gz * CELL_SIZE;
              if (Math.abs(dxBack) > Math.abs(dzBack)) {
                x = currentX;
              } else {
                z = currentZ;
              }
            }
          }
        }
      }
    }

    return { x, z };
  }

  /**
   * Grid-level line-of-sight check between two world coordinates (used by drones).
   */
  public hasLineOfSight(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    doors: MazeDoor[],
    hiddenPassages: HiddenPassage[]
  ): boolean {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const distance = Math.hypot(dx, dz);
    const steps = Math.ceil(distance / (CELL_SIZE * 0.2));
    if (steps <= 1) return true;

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + dx * t;
      const sz = z1 + dz * t;
      const gx = Math.round(sx / CELL_SIZE);
      const gz = Math.round(sz / CELL_SIZE);
      if (this.isCellBlocked(gx, gz, doors, hiddenPassages)) {
        return false;
      }
    }
    return true;
  }
}
