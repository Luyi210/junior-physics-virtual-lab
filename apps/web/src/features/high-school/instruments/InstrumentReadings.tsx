import { referenceConditions, type Comparison } from "./comparison";
import { readouts, type Lab } from "./guide";

// Keep the numeric strip outside the camera. Occlusion, zoom and changing
// views never conceal a measurement or reset the student's pinned conditions.
export function InstrumentReadings({ lab, reference }: { lab: Lab; reference: Comparison | null }) {
  const comparison = reference?.id === lab.experimentId ? referenceConditions(reference, lab) : null;
  return (
    <>
      <dl className="ib-data" aria-label="装置实时读数">
        {readouts(lab).map((r, i) => {
          const old = comparison && reference?.readings[i];
          return (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd>
                <span>{r.value}</span>
                {r.unit && <small>{r.unit}</small>}
              </dd>
              {old && (
                <dd className="ib-before">
                  原值 {old.value}
                  {old.unit && <small>{old.unit}</small>}
                </dd>
              )}
            </div>
          );
        })}
      </dl>
      {comparison && (
        <details className="ib-reference">
          <summary>对照条件 · {comparison.brief}</summary>
          <p>{comparison.full}</p>
          <p>对照仅在本次实验页保留。需要保存时，请使用“记入数据表”。</p>
        </details>
      )}
    </>
  );
}
