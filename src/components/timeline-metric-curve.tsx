import { Fragment, memo, type ReactElement } from 'react'

interface MetricCurveProps {
  width: number
  height: number
  runs: string[]
  dots: [number, number][]
}

export const MetricCurve = memo((props: MetricCurveProps): ReactElement =>
  (
    <svg className="damping-context-duration" width={props.width} height={props.height} aria-hidden="true">
      {props.runs.map((pts, i) => (
        <Fragment key={i}>
          <polyline className="damping-context-dur-halo" points={pts} />
          <polyline points={pts} />
        </Fragment>
      ))}
      {props.dots.map((p, i) => (
        <Fragment key={i}>
          <circle className="damping-context-dur-halo" cx={p[0]} cy={p[1]} r={2} />
          <circle cx={p[0]} cy={p[1]} r={1.2} />
        </Fragment>
      ))}
    </svg>
  ),
)
