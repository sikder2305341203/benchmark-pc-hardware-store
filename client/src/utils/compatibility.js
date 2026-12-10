/**
 * Enterprise Hardware Compatibility, Wattage & Bottleneck Engine
 * Validates socket, memory generation, chassis clearance, thermal power draw, and tier balance.
 */

export function evaluateBuild(build) {
  const { CPU, Motherboard, RAM, GPU, Storage, PSU, Case } = build;
  const issues = []; // { severity: 'error' | 'warning', title: string, detail: string }

  // 1. CPU <-> Motherboard Socket Check
  if (CPU && Motherboard) {
    const cpuSocket = CPU.specs?.socket;
    const mbSocket = Motherboard.specs?.socket;
    if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
      issues.push({
        severity: 'error',
        title: 'CPU & Motherboard Socket Mismatch',
        detail: `${CPU.name} requires socket ${cpuSocket}, whereas ${Motherboard.name} uses ${mbSocket}.`
      });
    }
  }

  // 2. Motherboard <-> RAM Generation Check (DDR4 vs DDR5)
  if (Motherboard && RAM) {
    const mbMem = Motherboard.specs?.memoryType;
    const ramMem = RAM.specs?.memoryType;
    if (mbMem && ramMem && mbMem !== ramMem) {
      issues.push({
        severity: 'error',
        title: 'Incompatible Memory Generation',
        detail: `${Motherboard.name} only accepts ${mbMem} DIMMs; ${RAM.name} is ${ramMem}.`
      });
    }
  }

  // 3. CPU <-> RAM Memory Standard Advisory
  if (CPU && RAM && !Motherboard) {
    const cpuMem = CPU.specs?.memoryType;
    const ramMem = RAM.specs?.memoryType;
    if (cpuMem && ramMem && cpuMem !== ramMem) {
      issues.push({
        severity: 'warning',
        title: 'Memory Platform Notice',
        detail: `${CPU.name} targets ${cpuMem} platforms; ensure your motherboard supports ${ramMem}.`
      });
    }
  }

  // 4. Motherboard <-> Chassis Physical Form Factor Check
  if (Motherboard && Case) {
    const mbForm = Motherboard.specs?.formFactor;
    const supported =
      Case.specs?.supportedBoards ||
      (Case.specs?.formFactor === 'ATX' ? ['ATX', 'mATX', 'Mini-ITX'] : ['mATX', 'Mini-ITX']);
    if (mbForm && !supported.includes(mbForm)) {
      issues.push({
        severity: 'error',
        title: 'Chassis Form Factor Conflict',
        detail: `${Motherboard.name} (${mbForm}) will not fit inside ${Case.name} (supports ${supported.join(', ')}).`
      });
    }
  }

  // 5. Total System Wattage & PSU Headroom Calculation (50W Base + Component TDP + 25% Transient Margin)
  const activeParts = [CPU, Motherboard, RAM, GPU, Storage].filter(Boolean);
  const componentWatts = activeParts.reduce((sum, item) => sum + (Number(item.specs?.tdp) || 0), 0);
  const estimatedWattage = activeParts.length > 0 ? componentWatts + 50 : 0;
  const recommendedPsuWatts =
    estimatedWattage > 0 ? Math.ceil((estimatedWattage * 1.25) / 50) * 50 : 0;

  if (PSU && estimatedWattage > 0) {
    const psuCapacity = Number(PSU.specs?.wattage) || 0;
    if (psuCapacity < estimatedWattage) {
      issues.push({
        severity: 'error',
        title: 'Insufficient Power Supply Wattage',
        detail: `Estimated peak system draw (${estimatedWattage}W) exceeds ${PSU.name} (${psuCapacity}W) capacity.`
      });
    } else if (psuCapacity < recommendedPsuWatts) {
      issues.push({
        severity: 'warning',
        title: 'Low PSU Transient Headroom',
        detail: `${psuCapacity}W covers baseline draw (${estimatedWattage}W), but ${recommendedPsuWatts}W+ is advised for GPU load spikes.`
      });
    }
  }

  // 6. CPU-GPU Performance Tier Balance (Bottleneck Check)
  if (CPU && GPU) {
    const cpuTier = Number(CPU.specs?.tier) || 5;
    const gpuTier = Number(GPU.specs?.tier) || 5;
    if (gpuTier - cpuTier >= 3) {
      issues.push({
        severity: 'warning',
        title: 'Potential CPU Bottleneck at 1080p',
        detail: `${GPU.name} (Tier ${gpuTier}) significantly outpaces ${CPU.name} (Tier ${cpuTier}) in CPU-intensive titles.`
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  const totalPrice = [CPU, Motherboard, RAM, GPU, Storage, PSU, Case]
    .filter(Boolean)
    .reduce((sum, item) => sum + Number(item.price), 0);

  return {
    compatible: !hasErrors,
    issues,
    estimatedWattage,
    recommendedPsuWatts,
    totalPrice: Math.round(totalPrice * 100) / 100
  };
}