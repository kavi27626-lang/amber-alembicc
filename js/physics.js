export const OPPOSITE_DIR = [2, 3, 0, 1];

export const DIR_OFFSET = [
  { dc: 0, dr: -1 }, // 0: North
  { dc: 1, dr: 0 },  // 1: East
  { dc: 0, dr: 1 },  // 2: South
  { dc: -1, dr: 0 }, // 3: West
];

/**
 * Returns the [N, E, S, W] open ports for a grid cell after rotation & state checks.
 * @param {object} cell
 * @returns {[boolean, boolean, boolean, boolean]}
 */
export function getEffectivePorts(cell) {
  if (!cell || cell.type === 'empty' || cell.type === 'wall') {
    return [false, false, false, false];
  }
  if (cell.resinHardened) {
    return [false, false, false, false];
  }
  if (cell.type === 'gate' && !cell.isOpen) {
    return [false, false, false, false];
  }

  const base = cell.ports || [false, false, false, false];
  const rot = ((cell.rotation || 0) % 4 + 4) % 4;
  const out = [false, false, false, false];
  for (let i = 0; i < 4; i++) {
    out[(i + rot) % 4] = Boolean(base[i]);
  }
  return out;
}

/**
 * Returns true if the cell can be interacted with by the player.
 * @param {object} cell
 */
export function isInteractiveCell(cell) {
  if (!cell) return false;
  if (cell.type === 'rotator') return !cell.locked && !cell.resinHardened;
  if (cell.type === 'valve') return !cell.resinHardened;
  if (cell.type === 'cooler' || cell.type === 'regulator' || cell.type === 'purger' || cell.type === 'core') {
    return !cell.resinHardened;
  }
  return false;
}

/**
 * Activates a mechanism cell. Returns an action result descriptor.
 * @param {object} cell
 * @param {object[][]} grid
 * @returns {{ changed: boolean, kind: string, message?: string }}
 */
export function activateMechanism(cell, grid) {
  if (!cell || !isInteractiveCell(cell)) {
    return { changed: false, kind: 'none' };
  }

  switch (cell.type) {
    case 'rotator': {
      cell.rotation = ((cell.rotation || 0) + 1) % 4;
      return { changed: true, kind: 'rotate', message: 'Conduit rotated 90°' };
    }
    case 'valve': {
      const dirs = cell.valveDirs && cell.valveDirs.length ? cell.valveDirs : [1, 2];
      cell.valveIndex = ((cell.valveIndex || 0) + 1) % dirs.length;
      return { changed: true, kind: 'valve', message: 'Directional valve switched' };
    }
    case 'cooler': {
      cell.active = !cell.active;
      return {
        changed: true,
        kind: 'cooler',
        message: cell.active ? 'Cooling vent opened' : 'Cooling vent closed',
      };
    }
    case 'regulator': {
      cell.active = !cell.active;
      return {
        changed: true,
        kind: 'regulator',
        message: cell.active ? 'Flow regulator engaged (low heat)' : 'Flow regulator bypassed (full flow)',
      };
    }
    case 'purger': {
      cell.active = true;
      let cleared = 0;
      const rows = grid.length;
      const cols = grid[0]?.length || 0;
      for (const offset of DIR_OFFSET) {
        const nr = cell.row + offset.dr;
        const nc = cell.col + offset.dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc].resinHardened) {
          grid[nr][nc].resinHardened = false;
          cleared++;
        }
      }
      for (const target of cell.targetCells || []) {
        const tc = grid[target.row]?.[target.col];
        if (tc && tc.resinHardened) {
          tc.resinHardened = false;
          cleared++;
        }
      }
      return {
        changed: true,
        kind: 'purger',
        message: cleared > 0 ? `Solvent purged ${cleared} resin clog(s)` : 'Solvent pulse discharged',
      };
    }
    case 'core': {
      return { changed: true, kind: 'core', message: 'Eternal Alembic Core pulsed' };
    }
    default:
      return { changed: false, kind: 'none' };
  }
}

/**
 * Draws pipes, valves, condensers, flasks, gates, switches, heaters, coolers, and the Eternal Core.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} cell
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 * @param {number} elapsed
 */
export function drawMechanismCell(ctx, cell, cx, cy, size, elapsed) {
  const midX = cx + size / 2;
  const midY = cy + size / 2;

  // Base tile
  ctx.fillStyle = cell.type === 'wall' ? '#2c1d15' : '#211712';
  ctx.fillRect(cx + 1, cy + 1, size - 2, size - 2);
  ctx.strokeStyle = 'rgba(233, 162, 59, 0.1)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx + 0.5, cy + 0.5, size - 1, size - 1);

  if (cell.type === 'wall') {
    ctx.fillStyle = '#3b261b';
    ctx.fillRect(cx + 4, cy + 4, size - 8, size - 8);
    ctx.strokeStyle = 'rgba(255, 216, 138, 0.16)';
    ctx.strokeRect(cx + 4, cy + 4, size - 8, size - 8);
    // Subtle amber crystal vein
    ctx.fillStyle = 'rgba(233, 162, 59, 0.22)';
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.28, cy + size * 0.76);
    ctx.lineTo(cx + size * 0.48, cy + size * 0.24);
    ctx.lineTo(cx + size * 0.68, cy + size * 0.72);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (cell.type === 'switch') {
    ctx.fillStyle = cell.pressed ? 'rgba(183, 245, 199, 0.25)' : 'rgba(233, 162, 59, 0.14)';
    ctx.fillRect(cx + 6, cy + 6, size - 12, size - 12);
    ctx.strokeStyle = cell.pressed ? '#B7F5C7' : '#E9A23B';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 8, cy + 8, size - 16, size - 16);
    ctx.fillStyle = cell.pressed ? '#B7F5C7' : '#FFD88A';
    ctx.font = `bold ${Math.max(9, Math.floor(size * 0.2))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SW:${cell.channelId || 'A'}`, midX, midY);
    return;
  }

  // Draw pipe arms if cell has ports
  const ports = getEffectivePorts(cell);
  const hasAnyPort = ports.some(Boolean);
  if (hasAnyPort || cell.type === 'gate') {
    const pipeWidth = Math.max(8, size * 0.24);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = pipeWidth;

    const pipeColor =
      cell.type === 'thermal_pipe'
        ? '#FF7846'
        : cell.type === 'rotator'
        ? '#c9882f'
        : '#7b5538';

    // Outer glass/bronze casing
    ctx.strokeStyle = pipeColor;
    drawPortLines(ctx, ports, midX, midY, size / 2);

    // Inner vapor channel
    ctx.lineWidth = Math.max(4, pipeWidth * 0.48);
    ctx.strokeStyle = cell.receivingFlow
      ? cell.flowFraction === 'cyan'
        ? '#8CE7E8'
        : cell.flowFraction === 'pure'
        ? '#B7F5C7'
        : '#FFD88A'
      : '#16100d';
    drawPortLines(ctx, ports, midX, midY, size / 2);
    ctx.restore();
  }

  // Type-specific overlays
  switch (cell.type) {
    case 'boiler': {
      const pulse = 0.75 + 0.25 * Math.sin(elapsed * 4);
      ctx.fillStyle = `rgba(255, 120, 70, ${0.32 * pulse})`;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E9A23B';
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#17120F';
      ctx.font = `bold ${Math.max(9, Math.floor(size * 0.22))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SRC', midX, midY);
      break;
    }
    case 'rotator': {
      ctx.fillStyle = '#39251B';
      ctx.strokeStyle = '#FFD88A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'valve': {
      const dirs = cell.valveDirs && cell.valveDirs.length ? cell.valveDirs : [1, 2];
      const activeDir = dirs[(cell.valveIndex || 0) % dirs.length];
      ctx.fillStyle = '#2d1e16';
      ctx.strokeStyle = '#8CE7E8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const off = DIR_OFFSET[activeDir];
      ctx.strokeStyle = '#FFD88A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(midX, midY);
      ctx.lineTo(midX + off.dc * size * 0.2, midY + off.dr * size * 0.2);
      ctx.stroke();
      break;
    }
    case 'condenser': {
      const shimmer = 0.7 + 0.3 * Math.sin(elapsed * 3.5);
      ctx.fillStyle = cell.receivingFlow
        ? `rgba(140, 231, 232, ${0.32 * shimmer})`
        : 'rgba(140, 231, 232, 0.16)';
      ctx.strokeStyle = '#8CE7E8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx + size * 0.16, cy + size * 0.16, size * 0.68, size * 0.68, 9);
      ctx.fill();
      ctx.stroke();

      // Condensation droplets inside chamber
      if (cell.receivingFlow) {
        ctx.fillStyle = '#B7F5C7';
        const dy = ((elapsed * 18) % (size * 0.3)) - size * 0.15;
        ctx.beginPath();
        ctx.arc(midX - size * 0.14, midY + dy, 2.2, 0, Math.PI * 2);
        ctx.arc(midX + size * 0.14, midY - dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#8CE7E8';
      ctx.font = `bold ${Math.max(10, Math.floor(size * 0.25))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('C', midX, midY);
      break;
    }
    case 'flask': {
      const fillRatio = Math.min(1, Math.max(0, (cell.fill || 0) / 100));
      const bulbR = size * 0.3;
      const fillColor =
        cell.targetFraction === 'cyan'
          ? '#8CE7E8'
          : cell.targetFraction === 'pure'
          ? '#B7F5C7'
          : '#E9A23B';

      ctx.save();
      ctx.beginPath();
      ctx.arc(midX, midY + size * 0.04, bulbR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(23, 18, 15, 0.92)';
      ctx.fill();
      ctx.clip();

      const levelY = midY + size * 0.04 + bulbR - fillRatio * (bulbR * 2);
      ctx.fillStyle = fillColor;
      ctx.fillRect(cx, levelY, size, size);

      // Animated flask bubbles when receiving flow
      if (cell.receivingFlow || fillRatio > 0.05) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (let b = 0; b < 3; b++) {
          const bx = midX + Math.sin(elapsed * 3 + b * 2.1) * bulbR * 0.45;
          const by = midY + size * 0.25 - ((elapsed * 22 + b * 11) % (bulbR * 1.4));
          ctx.beginPath();
          ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      const tempColor = cell.temperature >= 95 ? '#FF7846' : cell.temperature >= 70 ? '#FFD88A' : '#B7F5C7';
      ctx.strokeStyle = tempColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(midX, midY + size * 0.04, bulbR, 0, Math.PI * 2);
      ctx.stroke();

      // Target fraction badge above bulb
      ctx.fillStyle = fillColor;
      ctx.font = `bold ${Math.max(7, Math.floor(size * 0.14))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = cell.targetFraction === 'cyan' ? 'CYAN' : cell.targetFraction === 'amber' ? 'AMBR' : 'PURE';
      ctx.fillText(label, midX, cy + size * 0.14);

      ctx.fillStyle = '#FFF1D6';
      ctx.font = `bold ${Math.max(9, Math.floor(size * 0.18))}px monospace`;
      ctx.fillText(`${Math.round(cell.fill || 0)}%`, midX, midY + size * 0.06);
      break;
    }
    case 'cooler': {
      ctx.fillStyle = cell.active ? 'rgba(140, 231, 232, 0.3)' : 'rgba(57, 37, 27, 0.7)';
      ctx.strokeStyle = cell.active ? '#8CE7E8' : '#7b5538';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8CE7E8';
      ctx.font = `bold ${Math.max(10, Math.floor(size * 0.22))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('❄', midX, midY);
      break;
    }
    case 'regulator': {
      ctx.fillStyle = cell.active ? 'rgba(183, 245, 199, 0.24)' : 'rgba(233, 162, 59, 0.15)';
      ctx.strokeStyle = cell.active ? '#B7F5C7' : '#FFD88A';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx + size * 0.26, cy + size * 0.26, size * 0.48, size * 0.48);
      ctx.fillStyle = cell.active ? '#B7F5C7' : '#FFD88A';
      ctx.font = `bold ${Math.max(9, Math.floor(size * 0.19))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cell.active ? 'REG' : 'MAX', midX, midY);
      break;
    }
    case 'purger': {
      ctx.fillStyle = 'rgba(255, 216, 138, 0.2)';
      ctx.strokeStyle = '#FFD88A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFD88A';
      ctx.font = `bold ${Math.max(9, Math.floor(size * 0.19))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CLR', midX, midY);
      break;
    }
    case 'gate': {
      ctx.strokeStyle = cell.isOpen ? '#B7F5C7' : '#FF7846';
      ctx.lineWidth = 3;
      ctx.strokeRect(cx + 8, cy + 8, size - 16, size - 16);
      if (!cell.isOpen) {
        ctx.fillStyle = 'rgba(255, 120, 70, 0.35)';
        ctx.fillRect(cx + 10, cy + 10, size - 20, size - 20);
      }
      ctx.fillStyle = '#FFF1D6';
      ctx.font = `bold ${Math.max(8, Math.floor(size * 0.18))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`G:${cell.channelId || 'A'}`, midX, midY);
      break;
    }
    case 'heater': {
      ctx.fillStyle = 'rgba(255, 120, 70, 0.32)';
      ctx.strokeStyle = '#FF7846';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF7846';
      ctx.font = `bold ${Math.max(10, Math.floor(size * 0.24))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔥', midX, midY);
      break;
    }
    case 'core': {
      const pulse = 0.7 + 0.3 * Math.sin(elapsed * 5);
      ctx.fillStyle = cell.coreActivated
        ? `rgba(183, 245, 199, ${0.45 * pulse})`
        : `rgba(255, 216, 138, ${0.28 * pulse})`;
      ctx.strokeStyle = cell.coreActivated ? '#B7F5C7' : '#FFD88A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(midX, midY, size * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF1D6';
      ctx.font = `bold ${Math.max(9, Math.floor(size * 0.19))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CORE', midX, midY);
      break;
    }
    default:
      break;
  }

  // Hardened Resin overlay
  if (cell.resinHardened) {
    ctx.fillStyle = 'rgba(155, 87, 15, 0.78)';
    ctx.beginPath();
    ctx.roundRect(cx + 6, cy + 6, size - 12, size - 12, 8);
    ctx.fill();
    ctx.strokeStyle = '#E9A23B';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFD88A';
    ctx.font = `bold ${Math.max(8, Math.floor(size * 0.17))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RESIN', midX, midY);
  }
}

function drawPortLines(ctx, ports, midX, midY, half) {
  ctx.beginPath();
  for (let d = 0; d < 4; d++) {
    if (!ports[d]) continue;
    const off = DIR_OFFSET[d];
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX + off.dc * half, midY + off.dr * half);
  }
  ctx.stroke();
}
