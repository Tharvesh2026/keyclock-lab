import { INFRA_COMPONENTS } from '../data/infraComponents';
import { InfraNodeId, SimulationState } from '../types/lab';

interface Schematic2DFallbackProps {
  sim: SimulationState;
  selectedNodeId: InfraNodeId | null;
  onSelectNode: (id: InfraNodeId) => void;
}

const NODE_LAYOUT: { id: InfraNodeId; x: number; y: number }[] = [
  { id: 'http-gateway', x: 500, y: 80 },
  { id: 'keycloak-1', x: 260, y: 215 },
  { id: 'cluster-network', x: 500, y: 215 },
  { id: 'keycloak-2', x: 500, y: 315 },
  { id: 'keycloak-3', x: 740, y: 215 },
  { id: 'jvm-memory', x: 115, y: 350 },
  { id: 'gc-engine', x: 115, y: 475 },
  { id: 'distributed-cache', x: 740, y: 365 },
  { id: 'db-pool', x: 500, y: 455 },
  { id: 'postgres-db', x: 500, y: 565 },
  { id: 'prometheus', x: 260, y: 500 },
  { id: 'grafana', x: 740, y: 515 },
];

const LINKS: [InfraNodeId, InfraNodeId, string][] = [
  ['http-gateway', 'keycloak-1', '#38BDF8'],
  ['http-gateway', 'keycloak-2', '#38BDF8'],
  ['http-gateway', 'keycloak-3', '#38BDF8'],
  ['cluster-network', 'keycloak-1', '#8B5CF6'],
  ['cluster-network', 'keycloak-2', '#8B5CF6'],
  ['cluster-network', 'keycloak-3', '#8B5CF6'],
  ['keycloak-1', 'jvm-memory', '#3B82F6'],
  ['jvm-memory', 'gc-engine', '#F59E0B'],
  ['keycloak-2', 'distributed-cache', '#10B981'],
  ['distributed-cache', 'db-pool', '#F59E0B'],
  ['keycloak-2', 'db-pool', '#06B6D4'],
  ['db-pool', 'postgres-db', '#6366F1'],
  ['prometheus', 'keycloak-1', '#F97316'],
  ['prometheus', 'keycloak-2', '#F97316'],
  ['prometheus', 'grafana', '#A855F7'],
];

export function Schematic2DFallback({
  sim,
  selectedNodeId,
  onSelectNode,
}: Schematic2DFallbackProps) {
  const posMap = Object.fromEntries(NODE_LAYOUT.map((n) => [n.id, n])) as Record<
    InfraNodeId,
    { id: InfraNodeId; x: number; y: number }
  >;

  const getStatusInfo = (id: InfraNodeId): { metric: string; border: string } => {
    if (id === 'keycloak-1' || id === 'keycloak-2' || id === 'keycloak-3') {
      return sim.nodesUp[id]
        ? { metric: 'up = 1', border: '#10B981' }
        : { metric: 'up = 0 (DOWN)', border: '#EF4444' };
    }
    if (id === 'http-gateway') {
      return {
        metric: `${sim.reqPerSec} req/s · P95 ${sim.p95Ms}ms`,
        border: sim.error5xxPct > 2 ? '#EF4444' : '#38BDF8',
      };
    }
    if (id === 'jvm-memory') {
      return {
        metric: `Heap ${sim.heapUtilizationPct}%`,
        border: sim.heapUtilizationPct > 85 ? '#EF4444' : '#3B82F6',
      };
    }
    if (id === 'gc-engine') {
      return {
        metric: `GC ${sim.gcOverheadPct}%`,
        border: sim.gcOverheadPct > 10 ? '#EF4444' : '#F59E0B',
      };
    }
    if (id === 'db-pool') {
      return {
        metric: `${sim.dbActiveCount}/100 (${sim.dbAwaitingCount} wait)`,
        border: sim.dbAvailableCount === 0 ? '#EF4444' : '#06B6D4',
      };
    }
    if (id === 'distributed-cache') {
      return { metric: `Hit ${sim.cacheHitRatePct}%`, border: '#10B981' };
    }
    if (id === 'cluster-network') {
      const upCount = Object.values(sim.nodesUp).filter(Boolean).length;
      return { metric: `Size ${upCount}/3`, border: upCount < 3 ? '#EF4444' : '#8B5CF6' };
    }
    return { metric: INFRA_COMPONENTS[id].shortLabel, border: INFRA_COMPONENTS[id].accentColor };
  };

  return (
    <div className="fixed inset-0 z-0 lab-grid-bg bg-[#060B16] flex items-center justify-center p-4">
      <svg
        viewBox="0 0 980 640"
        className="w-full h-full max-w-[1160px] max-h-[82vh] select-none"
        role="img"
        aria-label="Keycloak 2D Infrastructure Schematic"
      >
        {LINKS.map(([from, to, color], idx) => {
          const a = posMap[from];
          const b = posMap[to];
          const isDown =
            ((from === 'keycloak-1' || from === 'keycloak-2' || from === 'keycloak-3') && !sim.nodesUp[from]) ||
            ((to === 'keycloak-1' || to === 'keycloak-2' || to === 'keycloak-3') && !sim.nodesUp[to]);
          return (
            <line
              key={idx}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={isDown ? '#EF4444' : color}
              strokeOpacity={isDown ? 0.25 : 0.55}
              strokeWidth={2}
              strokeDasharray={isDown ? '4 6' : '6 4'}
            />
          );
        })}

        {NODE_LAYOUT.map((node) => {
          const spec = INFRA_COMPONENTS[node.id];
          const info = getStatusInfo(node.id);
          const isSelected = selectedNodeId === node.id;
          return (
            <g
              key={node.id}
              transform={`translate(${node.x - 84}, ${node.y - 30})`}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer"
            >
              <rect
                width={168}
                height={60}
                rx={10}
                fill={isSelected ? '#16233E' : '#0B1222'}
                stroke={isSelected ? '#38BDF8' : info.border}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              <text
                x={84}
                y={24}
                textAnchor="middle"
                fill="#F1F5F9"
                fontSize={12}
                fontWeight={600}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {spec.shortLabel}
              </text>
              <text
                x={84}
                y={44}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize={11}
                fontFamily="JetBrains Mono, monospace"
              >
                {info.metric}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
