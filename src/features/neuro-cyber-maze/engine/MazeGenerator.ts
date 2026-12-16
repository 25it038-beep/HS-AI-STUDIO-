import {
  CELL_SIZE,
  CollectibleItem,
  DroneSpawn,
  EnergyStation,
  GridCoord,
  HiddenPassage,
  LaserTrap,
  LevelConfig,
  MazeData,
  MazeDoor,
  SecurityCheckpoint,
} from "../utils/gameConfig";

const DIRS: GridCoord[] = [
  { x: 0, z: -1 },
  { x: 1, z: 0 },
  { x: 0, z: 1 },
  { x: -1, z: 0 },
];

function coordKey(x: number, z: number): string {
  return `${x},${z}`;
}

export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return {
    x: gx * CELL_SIZE,
    z: gz * CELL_SIZE,
  };
}

export function worldToGrid(wx: number, wz: number): GridCoord {
  return {
    x: Math.round(wx / CELL_SIZE),
    z: Math.round(wz / CELL_SIZE),
  };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function bfsDistances(
  grid: number[][],
  start: GridCoord,
  blockedTypes: Set<number>
): Map<string, number> {
  const h = grid.length;
  const w = grid[0].length;
  const dist = new Map<string, number>();
  const queue: GridCoord[] = [start];
  dist.set(coordKey(start.x, start.z), 0);

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const curDist = dist.get(coordKey(cur.x, cur.z)) ?? 0;

    for (const d of DIRS) {
      const nx = cur.x + d.x;
      const nz = cur.z + d.z;
      if (nx < 0 || nx >= w || nz < 0 || nz >= h) continue;
      if (blockedTypes.has(grid[nz][nx])) continue;
      const k = coordKey(nx, nz);
      if (!dist.has(k)) {
        dist.set(k, curDist + 1);
        queue.push({ x: nx, z: nz });
      }
    }
  }
  return dist;
}

function bfsPath(
  grid: number[][],
  start: GridCoord,
  goal: GridCoord,
  blockedTypes: Set<number>
): GridCoord[] | null {
  const h = grid.length;
  const w = grid[0].length;
  const parent = new Map<string, GridCoord | null>();
  const queue: GridCoord[] = [start];
  parent.set(coordKey(start.x, start.z), null);

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.x === goal.x && cur.z === goal.z) {
      const path: GridCoord[] = [];
      let trace: GridCoord | null = cur;
      while (trace) {
        path.push(trace);
        trace = parent.get(coordKey(trace.x, trace.z)) ?? null;
      }
      return path.reverse();
    }

    for (const d of DIRS) {
      const nx = cur.x + d.x;
      const nz = cur.z + d.z;
      if (nx < 0 || nx >= w || nz < 0 || nz >= h) continue;
      if (blockedTypes.has(grid[nz][nx])) continue;
      const k = coordKey(nx, nz);
      if (!parent.has(k)) {
        parent.set(k, cur);
        queue.push({ x: nx, z: nz });
      }
    }
  }
  return null;
}

export class MazeGenerator {
  public static generate(config: LevelConfig): MazeData {
    // Retry loop to guarantee 100% BFS-validated solvable maze
    for (let attempt = 0; attempt < 15; attempt++) {
      const result = this.tryBuildMaze(config);
      if (result) return result;
    }
    // Deterministic fallback if needed
    return this.tryBuildMaze({ ...config, doorCount: 1, keyCount: 1 })!;
  }

  private static tryBuildMaze(config: LevelConfig): MazeData | null {
    const size = config.gridSize % 2 === 0 ? config.gridSize + 1 : config.gridSize;
    const grid: number[][] = Array.from({ length: size }, () =>
      Array<number>(size).fill(1)
    );

    const spawn: GridCoord = { x: 1, z: 1 };
    grid[spawn.z][spawn.x] = 0;

    // 1. Recursive backtracker carving
    const stack: GridCoord[] = [spawn];
    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const neighbors: { next: GridCoord; wall: GridCoord }[] = [];

      for (const d of shuffle(DIRS)) {
        const nx = current.x + d.x * 2;
        const nz = current.z + d.z * 2;
        if (nx > 0 && nx < size - 1 && nz > 0 && nz < size - 1 && grid[nz][nx] === 1) {
          neighbors.push({
            next: { x: nx, z: nz },
            wall: { x: current.x + d.x, z: current.z + d.z },
          });
        }
      }

      if (neighbors.length > 0) {
        const chosen = neighbors[0];
        grid[chosen.wall.z][chosen.wall.x] = 0;
        grid[chosen.next.z][chosen.next.x] = 0;
        stack.push(chosen.next);
      } else {
        stack.pop();
      }
    }

    // 2. Carve extra tactical loops (approx 10% of interior walls) so player can evade drones
    const candidateLoopWalls: GridCoord[] = [];
    for (let z = 2; z < size - 2; z++) {
      for (let x = 2; x < size - 2; x++) {
        if (grid[z][x] !== 1) continue;
        const horizPassage =
          grid[z][x - 1] === 0 && grid[z][x + 1] === 0 && grid[z - 1][x] === 1 && grid[z + 1][x] === 1;
        const vertPassage =
          grid[z - 1][x] === 0 && grid[z + 1][x] === 0 && grid[z][x - 1] === 1 && grid[z][x + 1] === 1;
        if (horizPassage || vertPassage) {
          candidateLoopWalls.push({ x, z });
        }
      }
    }

    const shuffledLoops = shuffle(candidateLoopWalls);
    const loopCount = Math.min(Math.floor(size * 0.8), Math.floor(shuffledLoops.length * 0.28));
    for (let i = 0; i < loopCount; i++) {
      const cell = shuffledLoops[i];
      grid[cell.z][cell.x] = 0;
    }

    // 3. Find farthest reachable cell for Exit Portal
    const distFromSpawn = bfsDistances(grid, spawn, new Set([1, 2, 3]));
    let exit: GridCoord = { x: size - 2, z: size - 2 };
    let maxDist = -1;
    for (const [k, d] of distFromSpawn.entries()) {
      const [sx, sz] = k.split(",").map(Number);
      if (d > maxDist) {
        maxDist = d;
        exit = { x: sx, z: sz };
      }
    }

    const criticalPath = bfsPath(grid, spawn, exit, new Set([1, 2, 3]));
    if (!criticalPath || criticalPath.length < 8) return null;

    const reserved = new Set<string>([
      coordKey(spawn.x, spawn.z),
      coordKey(exit.x, exit.z),
    ]);

    // 4. Place Secured Doors (type 2) on clean 1-cell chokepoints along the latter portion of the critical path
    const doors: MazeDoor[] = [];
    const doorCandidates: { cell: GridCoord; orientation: "x" | "z" }[] = [];

    for (let i = Math.floor(criticalPath.length * 0.35); i < criticalPath.length - 2; i++) {
      const c = criticalPath[i];
      if (reserved.has(coordKey(c.x, c.z))) continue;
      const isHorizCorridor =
        grid[c.z][c.x - 1] === 0 &&
        grid[c.z][c.x + 1] === 0 &&
        grid[c.z - 1][c.x] === 1 &&
        grid[c.z + 1][c.x] === 1;
      const isVertCorridor =
        grid[c.z - 1][c.x] === 0 &&
        grid[c.z + 1][c.x] === 0 &&
        grid[c.z][c.x - 1] === 1 &&
        grid[c.z][c.x + 1] === 1;
      if (isHorizCorridor) {
        doorCandidates.push({ cell: c, orientation: "z" });
      } else if (isVertCorridor) {
        doorCandidates.push({ cell: c, orientation: "x" });
      }
    }

    // Space doors apart along the path
    const desiredDoors = Math.min(config.doorCount, config.keyCount);
    for (const cand of doorCandidates) {
      if (doors.length >= desiredDoors) break;
      const tooClose = doors.some(
        (d) => Math.abs(d.gx - cand.cell.x) + Math.abs(d.gz - cand.cell.z) < 4
      );
      if (tooClose) continue;
      grid[cand.cell.z][cand.cell.x] = 2;
      reserved.add(coordKey(cand.cell.x, cand.cell.z));
      doors.push({
        id: `door-${doors.length + 1}`,
        gx: cand.cell.x,
        gz: cand.cell.z,
        orientation: cand.orientation,
        unlocked: false,
        openProgress: 0,
      });
    }

    // Verify all keys can be placed in cells reachable from spawn WITHOUT crossing any locked door
    const preDoorDist = bfsDistances(grid, spawn, new Set([1, 2, 3]));
    const preDoorFloorCells: GridCoord[] = [];
    for (const [k, d] of preDoorDist.entries()) {
      if (d < 3) continue;
      const [x, z] = k.split(",").map(Number);
      if (!reserved.has(k) && grid[z][x] === 0) {
        preDoorFloorCells.push({ x, z });
      }
    }

    if (preDoorFloorCells.length < doors.length + 2) {
      // If a door cut off too much of the map, remove the earliest door and recompute
      while (doors.length > 0) {
        const removed = doors.shift()!;
        grid[removed.gz][removed.gx] = 0;
        reserved.delete(coordKey(removed.gx, removed.gz));
        const dCheck = bfsDistances(grid, spawn, new Set([1, 2, 3]));
        const floors: GridCoord[] = [];
        for (const [k, distVal] of dCheck.entries()) {
          if (distVal >= 3 && !reserved.has(k)) {
            const [x, z] = k.split(",").map(Number);
            if (grid[z][x] === 0) floors.push({ x, z });
          }
        }
        if (floors.length >= config.keyCount + 2) {
          preDoorFloorCells.length = 0;
          preDoorFloorCells.push(...floors);
          break;
        }
      }
    }

    // 5. Place Hidden Passages (type 3) in remaining wall separators between open corridors
    const hiddenPassages: HiddenPassage[] = [];
    const hiddenCandidates = shuffle(
      candidateLoopWalls.filter(
        (c) => grid[c.z][c.x] === 1 && !reserved.has(coordKey(c.x, c.z))
      )
    );
    for (const hc of hiddenCandidates) {
      if (hiddenPassages.length >= config.hiddenPassageCount) break;
      // Ensure adjacent cells are reachable from spawn so hidden passages don't create trivial key bypasses around doors
      const n1 = preDoorDist.has(coordKey(hc.x - 1, hc.z)) && preDoorDist.has(coordKey(hc.x + 1, hc.z));
      const n2 = preDoorDist.has(coordKey(hc.x, hc.z - 1)) && preDoorDist.has(coordKey(hc.x, hc.z + 1));
      if (!n1 && !n2) continue;
      grid[hc.z][hc.x] = 3;
      reserved.add(coordKey(hc.x, hc.z));
      hiddenPassages.push({
        id: `hidden-${hiddenPassages.length + 1}`,
        gx: hc.x,
        gz: hc.z,
        discovered: false,
        openProgress: 0,
      });
    }

    // 6. Place Access Keys in pre-door reachable cells (spread across the maze)
    const collectibles: CollectibleItem[] = [];
    const shuffledPreDoor = shuffle(preDoorFloorCells);
    const neededKeys = Math.max(doors.length, config.keyCount);

    for (const cell of shuffledPreDoor) {
      if (collectibles.filter((c) => c.type === "key").length >= neededKeys) break;
      const k = coordKey(cell.x, cell.z);
      if (reserved.has(k)) continue;
      const tooClose = collectibles.some(
        (c) => Math.abs(c.gx - cell.x) + Math.abs(c.gz - cell.z) < 3
      );
      if (tooClose) continue;
      reserved.add(k);
      collectibles.push({
        id: `key-${collectibles.length + 1}`,
        type: "key",
        gx: cell.x,
        gz: cell.z,
        collected: false,
      });
    }

    if (collectibles.filter((c) => c.type === "key").length < doors.length) {
      return null;
    }

    // Collect all open floor cells reachable when doors are unlocked
    const fullDist = bfsDistances(grid, spawn, new Set([1, 3]));
    if (!fullDist.has(coordKey(exit.x, exit.z))) {
      return null;
    }

    const allFloorCells: GridCoord[] = [];
    for (const [k, d] of fullDist.entries()) {
      if (d < 2) continue;
      const [x, z] = k.split(",").map(Number);
      if (grid[z][x] === 0 && !reserved.has(k)) {
        allFloorCells.push({ x, z });
      }
    }
    const shuffledFloors = shuffle(allFloorCells);

    // 7. Place Energy Cores
    let coreIdx = 0;
    for (const cell of shuffledFloors) {
      if (coreIdx >= config.coreCount) break;
      const k = coordKey(cell.x, cell.z);
      if (reserved.has(k)) continue;
      reserved.add(k);
      coreIdx++;
      collectibles.push({
        id: `core-${coreIdx}`,
        type: "core",
        gx: cell.x,
        gz: cell.z,
        collected: false,
      });
    }

    // 8. Place Energy Stations
    const stations: EnergyStation[] = [];
    for (const cell of shuffledFloors) {
      if (stations.length >= config.stationCount) break;
      const k = coordKey(cell.x, cell.z);
      if (reserved.has(k)) continue;
      reserved.add(k);
      stations.push({
        id: `station-${stations.length + 1}`,
        gx: cell.x,
        gz: cell.z,
        cooldown: 0,
      });
    }

    // 9. Place Security Checkpoints (Holographic Data Terminals)
    const checkpoints: SecurityCheckpoint[] = [];
    for (const cell of shuffledFloors) {
      if (checkpoints.length >= config.checkpointCount) break;
      const k = coordKey(cell.x, cell.z);
      if (reserved.has(k)) continue;
      reserved.add(k);
      checkpoints.push({
        id: `checkpoint-${checkpoints.length + 1}`,
        gx: cell.x,
        gz: cell.z,
        activated: false,
      });
    }

    // 10. Place Laser Traps in straight corridor segments (not at spawn or exit)
    const lasers: LaserTrap[] = [];
    for (const cell of shuffledFloors) {
      if (lasers.length >= config.laserCount) break;
      const k = coordKey(cell.x, cell.z);
      if (reserved.has(k)) continue;
      const distVal = fullDist.get(k) ?? 0;
      if (distVal < 4) continue;

      const isHoriz =
        grid[cell.z - 1][cell.x] === 1 &&
        grid[cell.z + 1][cell.x] === 1 &&
        grid[cell.z][cell.x - 1] === 0 &&
        grid[cell.z][cell.x + 1] === 0;
      const isVert =
        grid[cell.z][cell.x - 1] === 1 &&
        grid[cell.z][cell.x + 1] === 1 &&
        grid[cell.z - 1][cell.x] === 0 &&
        grid[cell.z + 1][cell.x] === 0;

      if (!isHoriz && !isVert) continue;
      reserved.add(k);
      lasers.push({
        id: `laser-${lasers.length + 1}`,
        gx: cell.x,
        gz: cell.z,
        orientation: isHoriz ? "z" : "x",
        cycleOffset: lasers.length * 0.9,
        period: Math.max(2.6, 3.8 - config.id * 0.2),
        activeRatio: 0.55,
        lowBeam: lasers.length % 2 === 1, // Alternating jumpable low beams & timed full beams
        currentlyActive: false,
      });
    }

    // 11. Place Security Drone patrol routes away from immediate spawn
    const drones: DroneSpawn[] = [];
    const droneSeeds = shuffledFloors.filter((c) => {
      const d = fullDist.get(coordKey(c.x, c.z)) ?? 0;
      return d >= 6 && !reserved.has(coordKey(c.x, c.z));
    });

    for (const seed of droneSeeds) {
      if (drones.length >= config.droneCount) break;
      const tooCloseToDrone = drones.some(
        (dr) => Math.abs(dr.waypoints[0].x - seed.x) + Math.abs(dr.waypoints[0].z - seed.z) < 4
      );
      if (tooCloseToDrone) continue;

      // Build a 3-5 waypoint patrol chain on connected floor cells
      const waypoints: GridCoord[] = [seed];
      let current = seed;
      const visitedLocal = new Set<string>([coordKey(seed.x, seed.z)]);

      for (let step = 0; step < 5; step++) {
        const nextCandidates = shuffle(DIRS)
          .map((d) => ({ x: current.x + d.x, z: current.z + d.z }))
          .filter(
            (n) =>
              n.x > 0 &&
              n.x < size - 1 &&
              n.z > 0 &&
              n.z < size - 1 &&
              grid[n.z][n.x] === 0 &&
              !visitedLocal.has(coordKey(n.x, n.z))
          );

        if (nextCandidates.length === 0) break;
        current = nextCandidates[0];
        visitedLocal.add(coordKey(current.x, current.z));
        waypoints.push(current);
      }

      if (waypoints.length >= 2) {
        drones.push({
          id: `drone-${drones.length + 1}`,
          waypoints,
        });
      }
    }

    return {
      width: size,
      height: size,
      grid,
      spawn,
      exit,
      doors,
      hiddenPassages,
      collectibles,
      stations,
      checkpoints,
      lasers,
      drones,
    };
  }
}
