import { useMemo, useState } from 'react';
import { evaluateBuild } from '../utils/compatibility';

const BUILD_SLOTS = [
  { key: 'CPU', label: 'Processor (CPU)', hint: 'Determines socket & platform generation' },
  { key: 'Motherboard', label: 'Motherboard', hint: 'Must match CPU socket & RAM type' },
  { key: 'RAM', label: 'Memory (RAM)', hint: 'DDR4 or DDR5 dual-channel kit' },
  { key: 'GPU', label: 'Graphics Card (GPU)', hint: 'Primary 3D & compute accelerator' },
  { key: 'Storage', label: 'NVMe Storage', hint: 'PCIe Gen4 M.2 high-speed drive' },
  { key: 'PSU', label: 'Power Supply (PSU)', hint: 'Sized with 25% transient headroom' },
  { key: 'Case', label: 'PC Chassis (Case)', hint: 'Must support motherboard form factor' }
];

export default function PCBuilderModal({ allProducts, onClose, onAddBuildToCart }) {
  const [build, setBuild] = useState({
    CPU: null,
    Motherboard: null,
    RAM: null,
    GPU: null,
    Storage: null,
    PSU: null,
    Case: null
  });
  const [pickingSlot, setPickingSlot] = useState(null);
  const [compatibleOnly, setCompatibleOnly] = useState(true);

  const report = useMemo(() => evaluateBuild(build), [build]);
  const selectedParts = Object.values(build).filter(Boolean);

  const slotCandidates = useMemo(() => {
    if (!pickingSlot) return [];
    let list = allProducts.filter((p) => p.category === pickingSlot && p.stock > 0);

    if (compatibleOnly) {
      list = list.filter((candidate) => {
        const testBuild = { ...build, [pickingSlot]: candidate };
        return evaluateBuild(testBuild).compatible;
      });
    }
    return list;
  }, [allProducts, pickingSlot, compatibleOnly, build]);

  const handleSelectPart = (slotKey, product) => {
    setBuild((prev) => ({ ...prev, [slotKey]: product }));
    setPickingSlot(null);
  };

  const handleClearSlot = (slotKey) => {
    setBuild((prev) => ({ ...prev, [slotKey]: null }));
  };

  const handleResetBuild = () => {
    setBuild({
      CPU: null,
      Motherboard: null,
      RAM: null,
      GPU: null,
      Storage: null,
      PSU: null,
      Case: null
    });
    setPickingSlot(null);
  };

  const psuWattage = Number(build.PSU?.specs?.wattage) || 0;
  const loadPercent =
    psuWattage > 0
      ? Math.min(100, Math.round((report.estimatedWattage / psuWattage) * 100))
      : report.estimatedWattage > 0
      ? 65
      : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel modal-wide builder-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="builder-top-bar">
          <div>
            <span className="eyebrow">REAL-TIME HARDWARE VALIDATION ENGINE</span>
            <h2>Custom PC System Configurator</h2>
          </div>
          <div className="builder-top-actions">
            {selectedParts.length > 0 && (
              <button type="button" className="btn-ghost" onClick={handleResetBuild}>
                Clear Build
              </button>
            )}
            <button
              type="button"
              className="modal-close static"
              onClick={onClose}
              aria-label="Close configurator"
            >
              ×
            </button>
          </div>
        </div>

        {/* Live Telemetry & Compatibility Status Strip */}
        <div className="telemetry-grid">
          <div className={`telemetry-card ${report.compatible ? 'status-ok' : 'status-err'}`}>
            <span className="telemetry-label">COMPATIBILITY STATUS</span>
            <strong className="telemetry-value">
              {report.compatible ? '✓ All Parts Verified Compatible' : '✕ Hardware Conflict Detected'}
            </strong>
            <span className="muted small">
              {report.issues.length === 0
                ? 'Socket, memory, clearance & power checks passed'
                : `${report.issues.length} diagnostic alert(s) require review`}
            </span>
          </div>

          <div className="telemetry-card">
            <span className="telemetry-label">ESTIMATED SYSTEM DRAW</span>
            <strong className="telemetry-value">
              {report.estimatedWattage}W{' '}
              <span className="muted small">
                (Rec. PSU: {report.recommendedPsuWatts > 0 ? `${report.recommendedPsuWatts}W+` : '—'})
              </span>
            </strong>
            <div className="watt-track">
              <div
                className={`watt-fill ${loadPercent > 90 ? 'danger' : ''}`}
                style={{ width: `${loadPercent}%` }}
              />
            </div>
          </div>

          <div className="telemetry-card">
            <span className="telemetry-label">CONFIGURED RIG TOTAL</span>
            <strong className="telemetry-value">${report.totalPrice.toFixed(2)}</strong>
            <span className="muted small">
              {selectedParts.length} of {BUILD_SLOTS.length} core slots populated
            </span>
          </div>
        </div>

        {/* Diagnostic Issues & Warnings */}
        {report.issues.length > 0 && (
          <div className="issues-stack">
            {report.issues.map((issue, idx) => (
              <div key={idx} className={`issue-banner ${issue.severity}`}>
                <strong>
                  {issue.severity === 'error' ? 'CRITICAL CONFLICT:' : 'ENGINEERING ADVISORY:'}{' '}
                  {issue.title}
                </strong>
                <p>{issue.detail}</p>
              </div>
            ))}
          </div>
        )}

        {/* Part Picker Sub-Drawer OR Slot Table */}
        {pickingSlot ? (
          <div className="picker-panel">
            <div className="picker-header">
              <div>
                <h3>Select {pickingSlot}</h3>
                <p className="muted small">
                  Showing in-stock {pickingSlot} inventory from catalog
                </p>
              </div>
              <div className="picker-controls">
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={compatibleOnly}
                    onChange={(e) => setCompatibleOnly(e.target.checked)}
                  />
                  <span>Compatible parts only</span>
                </label>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setPickingSlot(null)}
                >
                  ← Back to Build
                </button>
              </div>
            </div>

            {slotCandidates.length === 0 ? (
              <div className="state-card">
                <h4>No matching {pickingSlot} found</h4>
                <p className="muted small">
                  Try unchecking “Compatible parts only” or add new {pickingSlot} stock in
                  the Admin Command Center.
                </p>
              </div>
            ) : (
              <div className="picker-list">
                {slotCandidates.map((item) => (
                  <div key={item.id} className="picker-row">
                    <img src={item.image} alt={item.name} className="picker-thumb" />
                    <div className="picker-info">
                      <span className="hw-brand-label">{item.brand}</span>
                      <h4>{item.name}</h4>
                      <div className="spec-chip-row">
                        {Object.entries(item.specs || {})
                          .filter(([k]) => k !== 'supportedBoards' && k !== 'tier')
                          .slice(0, 4)
                          .map(([k, v]) => (
                            <span key={k} className="spec-chip">
                              {k === 'tdp' ? `${v}W TDP` : k === 'wattage' ? `${v}W` : String(v)}
                            </span>
                          ))}
                      </div>
                    </div>
                    <div className="picker-action">
                      <strong className="price-now">${Number(item.price).toFixed(2)}</strong>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => handleSelectPart(pickingSlot, item)}
                      >
                        Select
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="builder-slots">
              {BUILD_SLOTS.map((slot) => {
                const chosen = build[slot.key];
                return (
                  <div key={slot.key} className="builder-slot-row">
                    <div className="slot-label-col">
                      <strong>{slot.label}</strong>
                      <span className="muted small">{slot.hint}</span>
                    </div>

                    <div className="slot-part-col">
                      {chosen ? (
                        <div className="chosen-part-chip">
                          <img src={chosen.image} alt={chosen.name} />
                          <div>
                            <span className="hw-brand-label">{chosen.brand}</span>
                            <div className="chosen-part-name">{chosen.name}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="muted small">No component selected</span>
                      )}
                    </div>

                    <div className="slot-price-col">
                      {chosen ? (
                        <strong>${Number(chosen.price).toFixed(2)}</strong>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </div>

                    <div className="slot-btn-col">
                      <button
                        type="button"
                        className={chosen ? 'btn-secondary' : 'btn-primary'}
                        onClick={() => setPickingSlot(slot.key)}
                      >
                        {chosen ? 'Change' : `+ Choose ${slot.key}`}
                      </button>
                      {chosen && (
                        <button
                          type="button"
                          className="remove-link"
                          onClick={() => handleClearSlot(slot.key)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="builder-footer">
              <div className="muted small">
                {selectedParts.length === 0
                  ? 'Select components above to validate compatibility and power draw.'
                  : !report.compatible
                  ? 'Resolve red compatibility conflicts before ordering full rig.'
                  : 'All selected components pass electrical and mechanical checks.'}
              </div>
              <button
                type="button"
                className="btn-primary"
                disabled={selectedParts.length === 0 || !report.compatible}
                onClick={() => onAddBuildToCart(selectedParts)}
              >
                Add Full Rig to Cart (${report.totalPrice.toFixed(2)})
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}