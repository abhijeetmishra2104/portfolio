"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * A live architecture circuit — the landing page's centrepiece.
 *
 * This is not decoration borrowed from a generic hero: it is the actual shape
 * of the systems in this portfolio. A request enters at the CLIENT, hits the
 * API, is queued rather than handled synchronously, is picked up by workers,
 * persisted, cached, and returned. That is AsyncForge's architecture, and the
 * pattern behind the Lean Protocol backend.
 *
 * Packets travel the loop with SVG `animateMotion`, which the browser drives
 * natively — no per-frame JavaScript, so it costs nothing on the main thread
 * while the rest of the page hydrates.
 */

const VB_W = 1200;
const VB_H = 620;

/**
 * The circuit, as one closed path. Packets ride this exact path, so the route
 * they travel and the route drawn on screen can never disagree.
 */
const CIRCUIT =
  "M 200 72 H 1010 C 1108 72 1140 168 1140 300 C 1140 432 1080 548 960 548 " +
  "H 340 C 220 548 60 432 60 300 C 60 168 92 72 200 72 Z";

interface Node {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  /** Which side the label sits on, so it never overlaps the circuit. */
  place: "above" | "below" | "left" | "right";
}

/**
 * Every node sits on the top or bottom edge. The middle band is deliberately
 * empty: that is where the masthead goes, and a node parked at mid-height on
 * the right competes with the headline for the same space no matter how the
 * type is scaled.
 */
const NODES: Node[] = [
  { id: "client", label: "CLIENT", sub: "Next.js · React Native", x: 200, y: 72, place: "above" },
  { id: "api", label: "API", sub: "Node.js · Express", x: 470, y: 72, place: "above" },
  { id: "queue", label: "QUEUE", sub: "RabbitMQ", x: 740, y: 72, place: "above" },
  { id: "workers", label: "WORKERS", sub: "Docker · k8s", x: 1010, y: 72, place: "above" },
  { id: "db", label: "POSTGRES", sub: "Prisma", x: 800, y: 548, place: "below" },
  { id: "cache", label: "REDIS", sub: "cache · sessions", x: 420, y: 548, place: "below" },
];

/** Evenly spaced starts, so packets are always in flight somewhere. */
const PACKETS = [0, 2.4, 4.8, 7.2, 9.6, 12];
const LOOP_SECONDS = 14;

function NodeMark({ node, index }: { node: Node; index: number }) {
  const above = node.place === "above";
  const below = node.place === "below";
  const right = node.place === "right";

  const labelY = above ? node.y - 30 : below ? node.y + 40 : node.y - 6;
  const subY = above ? node.y - 14 : below ? node.y + 56 : node.y + 12;
  const labelX = right ? node.x + 26 : node.x;
  const anchor = right ? "start" : "middle";

  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: 0.6,
        delay: 0.5 + index * 0.09,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ transformOrigin: `${node.x}px ${node.y}px` }}
    >
      {/* Halo, so the node reads above the circuit line */}
      <circle cx={node.x} cy={node.y} r="13" fill="var(--surface)" />
      <rect
        x={node.x - 7}
        y={node.y - 7}
        width="14"
        height="14"
        rx="2"
        fill="var(--surface-raised)"
        stroke="var(--ink)"
        strokeWidth="2.5"
      />
      <text
        x={labelX}
        y={labelY}
        textAnchor={anchor}
        className="fill-[var(--ink)] font-mono"
        style={{ fontSize: 15, letterSpacing: 1.5, fontWeight: 500 }}
      >
        {node.label}
      </text>
      <text
        x={labelX}
        y={subY}
        textAnchor={anchor}
        className="fill-[var(--ink-faint)] font-mono"
        style={{ fontSize: 11.5 }}
      >
        {node.sub}
      </text>
    </motion.g>
  );
}

export function SystemDiagram() {
  const reduced = useReducedMotion() === true;

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 hidden items-center justify-center sm:flex"
    >
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full px-6"
        fill="none"
      >
        <defs>
          <path id="circuit-path" d={CIRCUIT} />
        </defs>

        {/* The route, drawn on load */}
        <motion.path
          d={CIRCUIT}
          stroke="var(--rule)"
          strokeWidth="1.75"
          opacity="0.85"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.9, ease: [0.22, 1, 0.36, 1] }}
        />

        {NODES.map((node, i) => (
          <NodeMark key={node.id} node={node} index={i} />
        ))}

        {/* In-flight requests. Held back until the route has drawn. */}
        {!reduced &&
          PACKETS.map((offset) => (
            <circle key={offset} r="5.5" fill="var(--brand)" opacity="0">
              <animate
                attributeName="opacity"
                from="0"
                to="1"
                dur="0.6s"
                begin={`${1.6 + offset}s`}
                fill="freeze"
              />
              <animateMotion
                dur={`${LOOP_SECONDS}s`}
                begin={`${1.6 + offset}s`}
                repeatCount="indefinite"
                rotate="auto"
                calcMode="linear"
              >
                <mpath href="#circuit-path" />
              </animateMotion>
            </circle>
          ))}

      </svg>
    </div>
  );
}
