import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { defaultHighSchoolParameters, simulateHighSchoolExperiment } from '@physics-lab/physics';
import { Arrow3D } from '../expanded/ApparatusPrimitives3D';
import { RefractionDiagram } from './RefractionDiagram';
import { RefractionApparatus3D } from './RefractionApparatus3D';

function walk(node: ReactNode): ReactElement<Record<string, unknown>>[] {
  return Array.isArray(node) ? node.flatMap(walk) : isValidElement<Record<string, unknown>>(node) ? [node, ...walk(node.props.children as ReactNode)] : [];
}
function props(incidentIndex: number, transmittedIndex: number, incidentAngleDegrees: number) {
  const parameters = { ...defaultHighSchoolParameters('refractive-index'), incidentIndex, transmittedIndex, incidentAngleDegrees };
  return { experimentId: 'refractive-index' as const, parameters, simulation: simulateHighSchoolExperiment('refractive-index', parameters) };
}
function reflectedArrowCount(input: ReturnType<typeof props>) {
  // A reflected ray leaves the interface on the incident side. Check its
  // geometry, which also distinguishes it from the incoming ray at 0°.
  const arrows = walk(RefractionApparatus3D(input)).filter(node => node.type === Arrow3D);
  const emitted = arrows.filter(node => (node.props.start as number[])[2] === 0);
  const reflected = emitted.filter(node => (node.props.end as number[])[2] < 0);
  expect(arrows.length - emitted.length).toBe(1);
  expect(emitted.length - reflected.length).toBe(input.simulation.state.transmissionValid);
  const [x, y, z] = arrows.find(node => (node.props.start as number[])[2] < 0)!.props.start as number[];
  for (const ray of reflected) {
    const end = ray.props.end as number[];
    expect(end[0]).toBeCloseTo(-x, 10);
    expect(end[1]).toBeCloseTo(y, 10);
    expect(end[2]).toBeCloseTo(z, 10);
    expect(ray.props.color).not.toBe(arrows[0].props.color);
  }
  return reflected.length;
}

describe('refraction apparatus at an index-matched interface', () => {
  it('shows only straight transmission when both ordinary dielectric indices are equal', () => {
    for (const angle of [0, 40, 85]) {
      const input = props(1.5, 1.5, angle);
      expect(input.simulation.state.refractedAngleDegrees).toBeCloseTo(angle, 10);
      const html = renderToStaticMarkup(<RefractionDiagram {...input} />);
      expect(html).not.toContain('stroke="#8b9b69"');
      expect(html).toContain('同折射率：无反射光');
      expect(html).toContain('data-transmitted-ray="true"');
      expect(reflectedArrowCount(input)).toBe(0);
    }
  });

  it('retains reflection for unequal media, including normal incidence and total internal reflection', () => {
    for (const input of [props(1, 1.5, 0), props(1, 1.5, 40), props(1.5, 1, 60)]) {
      const html = renderToStaticMarkup(<RefractionDiagram {...input} />);
      expect(html).toContain('stroke="#8b9b69"');
      expect(reflectedArrowCount(input)).toBe(1);
      expect(html.includes('data-transmitted-ray="true"')).toBe(Boolean(input.simulation.state.transmissionValid));
    }
  });
});
