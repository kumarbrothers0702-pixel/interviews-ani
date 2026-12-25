import {
  HEX_CENTER,
  HEX_TRIANGLES,
  HEX_VERTICES,
  HexagonStep,
  PresenterPose,
  TrigVertexId,
  getNodePos,
} from '../superHexagonData';

interface SuperHexagonCanvasProps {
  step: HexagonStep;
  selectedVertex: TrigVertexId | '1' | null;
  onSelectVertex: (id: TrigVertexId | '1') => void;
  reducedMotion?: boolean;
}

const PERIMETER_POINTS = HEX_VERTICES.map((v) => `${v.x},${v.y}`).join(' ');

function buildTrianglePolygon(vertices: [TrigVertexId | '1', TrigVertexId | '1', TrigVertexId | '1']): string {
  return vertices
    .map((id) => {
      const p = getNodePos(id);
      return `${p.x},${p.y}`;
    })
    .join(' ');
}

function buildArrowPolyline(ids: (TrigVertexId | '1')[]): string {
  return ids
    .map((id) => {
      const p = getNodePos(id);
      return `${p.x},${p.y}`;
    })
    .join(' ');
}

function PresenterFigure({ pose }: { pose: PresenterPose }) {
  // Minimal white silhouette figure standing on the dashed baseline matching the reference animation.
  const leftArm =
    pose === 'cheer'
      ? 'M 244 438 L 221 404'
      : pose === 'wave'
        ? 'M 244 438 L 228 456'
        : pose === 'point'
          ? 'M 244 438 L 228 456'
          : 'M 244 438 L 231 459';

  const rightArm =
    pose === 'cheer'
      ? 'M 276 438 L 299 404'
      : pose === 'wave'
        ? 'M 276 438 L 298 411'
        : pose === 'point'
          ? 'M 276 438 L 297 408'
          : 'M 276 438 L 289 459';

  return (
    <g aria-hidden="true">
      {/* Subtle dashed stage floor line */}
      <line
        x1="96"
        y1="478"
        x2="424"
        y2="478"
        stroke="rgba(244, 114, 182, 0.28)"
        strokeWidth="1.25"
        strokeDasharray="4 6"
      />
      {/* Head */}
      <circle cx="260" cy="413" r="10.5" fill="#F8FAFC" />
      {/* Torso silhouette */}
      <path
        d="M 245 430 Q 260 424 275 430 L 281 478 L 239 478 Z"
        fill="#F8FAFC"
      />
      {/* Arms */}
      <path
        d={leftArm}
        stroke="#F8FAFC"
        strokeWidth="7.5"
        strokeLinecap="round"
        style={{ transition: 'd 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      />
      <path
        d={rightArm}
        stroke="#F8FAFC"
        strokeWidth="7.5"
        strokeLinecap="round"
        style={{ transition: 'd 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      />
    </g>
  );
}

function FourPointStar({ x, y, size, opacity }: { x: number; y: number; size: number; opacity: number }) {
  const s = size;
  const i = size * 0.22;
  const d = `M ${x} ${y - s} Q ${x + i} ${y - i} ${x + s} ${y} Q ${x + i} ${y + i} ${x} ${y + s} Q ${x - i} ${y + i} ${x - s} ${y} Q ${x - i} ${y - i} ${x} ${y - s} Z`;
  return <path d={d} fill="#EC4899" opacity={opacity} />;
}

export function SuperHexagonCanvas({
  step,
  selectedVertex,
  onSelectVertex,
  reducedMotion = false,
}: SuperHexagonCanvasProps) {
  const progressRatio = Math.min(1, Math.max(0, step.countedTotal / 27));
  const ringR = 23;
  const ringC = 2 * Math.PI * ringR;
  const ringDashOffset = ringC * (1 - progressRatio);

  const highlightSet = new Set<TrigVertexId | '1'>(step.highlightVertices);
  const arrowPoints = step.arrowPath && step.arrowPath.length >= 2 ? step.arrowPath : null;
  const isQuotient = step.group === 'quotient-cw' || step.group === 'quotient-ccw';
  const isProduct = step.group === 'product';
  const isReciprocal = step.group === 'reciprocal' || step.group === 'bonus-opposite';
  const isCofunction = step.group === 'bonus-cofunction';

  const activeColor = isReciprocal
    ? '#C084FC'
    : isProduct
      ? '#F472B6'
      : isCofunction
        ? '#38BDF8'
        : '#EC4899';

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0A0710] px-4 py-3 select-none">
      {/* Soft ambient radial center halo (pure CSS, zero blur filters) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(168, 85, 247, 0.16) 0%, rgba(236, 72, 153, 0.06) 28%, rgba(10, 7, 16, 0) 64%)',
        }}
      />

      <svg
        viewBox="0 0 520 500"
        className="relative z-10 h-full w-full max-h-[640px] max-w-[660px]"
        role="img"
        aria-label={`Trigonometry super hexagon illustrating ${step.caption}`}
      >
        <defs>
          <radialGradient id="hexInnerGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#EC4899" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </radialGradient>
          <marker
            id="hexArrowHead"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1 L 9 5 L 1 9 z" fill="#F9A8D4" />
          </marker>
          <marker
            id="hexArrowHeadSky"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1 L 9 5 L 1 9 z" fill="#7DD3FC" />
          </marker>
          <linearGradient id="hexEdgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <style>{`
            @keyframes hexDashFlow {
              to { stroke-dashoffset: -28; }
            }
            @keyframes hexNodePulse {
              0%, 100% { opacity: 0.35; }
              50% { opacity: 0.78; }
            }
          `}</style>
        </defs>

        {/* Quiet ambient corner sparkles matching the reference short */}
        <FourPointStar x={74} y={144} size={9} opacity={0.28} />
        <FourPointStar x={436} y={336} size={11} opacity={0.24} />
        <FourPointStar x={96} y={388} size={6} opacity={0.22} />

        {/* Subtle circular identity counter (18 / 27) at top-right */}
        <g transform="translate(448, 86)">
          <circle
            r={ringR}
            fill="rgba(22, 13, 30, 0.9)"
            stroke="rgba(168, 85, 247, 0.25)"
            strokeWidth="3.5"
          />
          <circle
            r={ringR}
            fill="none"
            stroke="#EC4899"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={ringC}
            strokeDashoffset={ringDashOffset}
            transform="rotate(-90)"
            style={{
              transition: reducedMotion ? 'none' : 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
          <text
            y="-1"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F8FAFC"
            fontSize="13"
            fontWeight="700"
            className="tabular-nums"
          >
            {step.countedTotal}
          </text>
          <text
            y="12"
            textAnchor="middle"
            dominantBaseline="central"
            fill="rgba(244, 114, 182, 0.8)"
            fontSize="8.5"
            fontWeight="600"
            className="tabular-nums"
          >
            /27
          </text>
        </g>

        {/* Header title directly inside stage matching the reference short layout */}
        <text
          x={HEX_CENTER.x}
          y="30"
          textAnchor="middle"
          fill="rgba(244, 114, 182, 0.88)"
          fontSize="11.5"
          fontWeight="600"
          letterSpacing="1.6"
        >
          {step.kicker.toUpperCase()}
        </text>
        <text
          x={HEX_CENTER.x}
          y="58"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="22"
          fontWeight="700"
        >
          {step.headline}
        </text>

        {/* Soft interior glow behind hexagon */}
        <circle cx={HEX_CENTER.x} cy={HEX_CENTER.y} r="138" fill="url(#hexInnerGlow)" />

        {/* Shaded Pythagorean triangles inside the hexagon */}
        {(step.showAllTriangles || step.activeTriangle !== undefined) &&
          HEX_TRIANGLES.map((tri, idx) => {
            const isActive = step.activeTriangle === idx;
            const fillOpacity = isActive ? 0.34 : step.showAllTriangles ? 0.13 : 0;
            const strokeOpacity = isActive ? 0.95 : 0.25;
            return (
              <polygon
                key={tri.id}
                points={buildTrianglePolygon(tri.vertices)}
                fill={isActive ? '#EC4899' : '#A855F7'}
                fillOpacity={fillOpacity}
                stroke={isActive ? '#F9A8D4' : '#C084FC'}
                strokeOpacity={strokeOpacity}
                strokeWidth={isActive ? 2.5 : 1}
                style={{
                  transition: reducedMotion ? 'none' : 'fill-opacity 240ms ease, stroke-opacity 240ms ease',
                }}
              />
            );
          })}

        {/* Hexagon outer perimeter */}
        {step.showPerimeter !== false && (
          <polygon
            points={PERIMETER_POINTS}
            fill="none"
            stroke="url(#hexEdgeGrad)"
            strokeWidth="3"
            strokeLinejoin="round"
            opacity={arrowPoints ? 0.55 : 0.92}
          />
        )}

        {/* Six radial spokes joining every corner to 1 */}
        {step.showSpokes &&
          HEX_VERTICES.map((v) => (
            <line
              key={`spoke-${v.id}`}
              x1={v.x}
              y1={v.y}
              x2={HEX_CENTER.x}
              y2={HEX_CENTER.y}
              stroke="#C084FC"
              strokeWidth="1.5"
              opacity={arrowPoints && (isReciprocal || step.activeTriangle !== undefined) ? 0.28 : 0.55}
            />
          ))}

        {/* Active highlighted rule path & animated arrows */}
        {arrowPoints && (
          <g>
            {/* Outer soft glow stroke */}
            <polyline
              points={buildArrowPolyline(arrowPoints)}
              fill="none"
              stroke={activeColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.26"
            />

            {/* Primary crisp rule path */}
            {isProduct && arrowPoints.length === 3 ? (
              <>
                <line
                  x1={getNodePos(arrowPoints[0]).x}
                  y1={getNodePos(arrowPoints[0]).y}
                  x2={getNodePos(arrowPoints[1]).x}
                  y2={getNodePos(arrowPoints[1]).y}
                  stroke="#F472B6"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  markerEnd="url(#hexArrowHead)"
                />
                <line
                  x1={getNodePos(arrowPoints[2]).x}
                  y1={getNodePos(arrowPoints[2]).y}
                  x2={getNodePos(arrowPoints[1]).x}
                  y2={getNodePos(arrowPoints[1]).y}
                  stroke="#F472B6"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  markerEnd="url(#hexArrowHead)"
                />
              </>
            ) : (
              <polyline
                points={buildArrowPolyline(arrowPoints)}
                fill="none"
                stroke={isCofunction ? '#7DD3FC' : '#F9A8D4'}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={reducedMotion ? undefined : '9 5'}
                markerEnd={isCofunction ? 'url(#hexArrowHeadSky)' : 'url(#hexArrowHead)'}
                markerStart={isReciprocal || isCofunction ? (isCofunction ? 'url(#hexArrowHeadSky)' : 'url(#hexArrowHead)') : undefined}
                style={
                  reducedMotion
                    ? undefined
                    : { animation: 'hexDashFlow 1.2s linear infinite' }
                }
              />
            )}

            {/* Small floating operator glyphs on the path edges */}
            {isQuotient && arrowPoints.length === 3 && (
              <g>
                <text
                  x={(getNodePos(arrowPoints[0]).x + getNodePos(arrowPoints[1]).x) / 2}
                  y={(getNodePos(arrowPoints[0]).y + getNodePos(arrowPoints[1]).y) / 2 - 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FDE047"
                  fontSize="16"
                  fontWeight="800"
                >
                  =
                </text>
                <text
                  x={(getNodePos(arrowPoints[1]).x + getNodePos(arrowPoints[2]).x) / 2}
                  y={(getNodePos(arrowPoints[1]).y + getNodePos(arrowPoints[2]).y) / 2 - 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FDE047"
                  fontSize="17"
                  fontWeight="800"
                >
                  ÷
                </text>
              </g>
            )}
            {step.activeTriangle !== undefined && arrowPoints.length === 3 && (
              <g>
                <text
                  x={(getNodePos(arrowPoints[0]).x + getNodePos(arrowPoints[1]).x) / 2}
                  y={(getNodePos(arrowPoints[0]).y + getNodePos(arrowPoints[1]).y) / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FDE047"
                  fontSize="16"
                  fontWeight="800"
                >
                  +
                </text>
                <text
                  x={(getNodePos(arrowPoints[1]).x + getNodePos(arrowPoints[2]).x) / 2}
                  y={(getNodePos(arrowPoints[1]).y + getNodePos(arrowPoints[2]).y) / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FDE047"
                  fontSize="16"
                  fontWeight="800"
                >
                  =
                </text>
              </g>
            )}
            {isProduct && arrowPoints.length === 3 && (
              <g>
                <text
                  x={getNodePos(arrowPoints[1]).x}
                  y={getNodePos(arrowPoints[1]).y - 34}
                  textAnchor="middle"
                  fill="#FDE047"
                  fontSize="13"
                  fontWeight="700"
                >
                  × → result
                </text>
              </g>
            )}
          </g>
        )}

        {/* Six outer vertex nodes */}
        {step.showVertices !== false &&
          HEX_VERTICES.map((v) => {
            const isHighlighted = highlightSet.has(v.id);
            const isSelected = selectedVertex === v.id;
            const isPrimaryResult =
              (isQuotient && step.arrowPath?.[0] === v.id) ||
              (isProduct && step.arrowPath?.[1] === v.id) ||
              (step.activeTriangle !== undefined && step.arrowPath?.[2] === v.id);

            return (
              <g
                key={v.id}
                transform={`translate(${v.x}, ${v.y})`}
                onClick={() => onSelectVertex(v.id)}
                style={{ cursor: 'pointer' }}
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${v.label} identities`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectVertex(v.id);
                  }
                }}
              >
                {(isHighlighted || isSelected) && (
                  <circle
                    r="29"
                    fill="none"
                    stroke={isPrimaryResult ? '#FDE047' : activeColor}
                    strokeWidth="2"
                    opacity="0.55"
                    style={
                      reducedMotion
                        ? undefined
                        : { animation: 'hexNodePulse 1.6s ease-in-out infinite' }
                    }
                  />
                )}
                <circle
                  r={isHighlighted || isSelected ? 23.5 : 21.5}
                  fill={isPrimaryResult ? '#3A1332' : isHighlighted ? '#281131' : '#120C19'}
                  stroke={isPrimaryResult ? '#FDE047' : isHighlighted ? '#F9A8D4' : '#EC4899'}
                  strokeWidth={isHighlighted || isSelected ? 2.6 : 1.9}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isPrimaryResult ? '#FEF08A' : '#F8FAFC'}
                  fontSize={v.id === 'cosec' ? '11.5' : '13.5'}
                  fontWeight="700"
                  letterSpacing="0.2"
                >
                  {v.label}
                  {step.activeTriangle !== undefined && isHighlighted ? '²' : ''}
                </text>
              </g>
            );
          })}

        {/* Center "1" node */}
        {step.showCenter && (
          <g
            transform={`translate(${HEX_CENTER.x}, ${HEX_CENTER.y})`}
            onClick={() => onSelectVertex('1')}
            style={{ cursor: 'pointer' }}
            role="button"
            tabIndex={0}
            aria-label="Inspect identities using 1"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectVertex('1');
              }
            }}
          >
            {highlightSet.has('1') && (
              <circle
                r="28"
                fill="none"
                stroke="#C084FC"
                strokeWidth="2"
                opacity="0.6"
              />
            )}
            <circle
              r="21"
              fill={highlightSet.has('1') ? '#2D1445' : '#1A0F28'}
              stroke={highlightSet.has('1') ? '#E9D5FF' : '#A855F7'}
              strokeWidth={highlightSet.has('1') ? 2.6 : 2}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill="#F8FAFC"
              fontSize="16.5"
              fontWeight="800"
            >
              1
            </text>
          </g>
        )}

        {/* Active formula bar directly below the hexagon */}
        <g transform="translate(260, 381)">
          <rect
            x="-168"
            y="-17"
            width="336"
            height="34"
            rx="8"
            fill="rgba(26, 15, 39, 0.92)"
            stroke="rgba(244, 114, 182, 0.4)"
            strokeWidth="1.2"
          />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#F8FAFC"
            fontSize="14"
            fontWeight="700"
            fontFamily="'IBM Plex Mono', ui-monospace, monospace"
          >
            {step.formula}
          </text>
        </g>

        {/* Minimal animated white presenter silhouette */}
        <PresenterFigure pose={step.pose} />
      </svg>

      {/* Bottom concise spoken caption matching the video style */}
      <div className="relative z-10 mt-1 text-center">
        <p className="text-sm font-semibold text-[#F9A8D4]">{step.caption}</p>
      </div>
    </div>
  );
}
