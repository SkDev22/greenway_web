"use client";

import { useEffect, useId, useRef } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { PLANE_PATH } from "@/components/icons";

const ROUTE = "M20 260 C 160 40, 420 30, 580 150";
const START = { x: 20, y: 260 };
const END = { x: 580, y: 150 };

const DRAW_SECONDS = 1.4; // route draws in on load
const FLIGHT_SECONDS = 6.5; // one flight, start to end
const PAUSE_SECONDS = 1.6; // wait on the ground before the next flight

/**
 * Decorative hero animation: the dashed route draws in, then a plane flies along it
 * (rotating to follow the curve) with a fading trail, and the destination pulses on landing.
 */
export function FlightPath({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const routeRef = useRef<SVGPathElement>(null);
  const planeRef = useRef<SVGGElement>(null);

  // 0 → 1 along the route
  const progress = useMotionValue(reduced ? 0.5 : 0);

  // Fade in after take-off, out before landing
  const planeOpacity = useTransform(progress, [0, 0.06, 0.92, 1], [0, 1, 1, 0]);
  const trailOpacity = useTransform(progress, [0, 0.1, 0.85, 1], [0, 0.55, 0.55, 0]);
  // Destination glows as the plane arrives
  const arrivalScale = useTransform(progress, [0.85, 1], [1, 2.6]);
  const arrivalOpacity = useTransform(progress, [0.85, 0.95, 1], [0, 0.5, 0]);

  // Position the plane on the route. Written straight to the SVG `transform` attribute
  // (SVG user units), so it always matches the path exactly.
  const place = (t: number) => {
    const path = routeRef.current;
    const plane = planeRef.current;
    if (!path || !plane) return;
    const len = path.getTotalLength();
    const at = Math.min(Math.max(t, 0), 1) * len;
    const p = path.getPointAtLength(at);
    const ahead = path.getPointAtLength(Math.min(at + 1, len));
    const behind = path.getPointAtLength(Math.max(at - 1, 0));
    const deg = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
    // Lucide's plane points up-right (−45°), so add 45° to face along the route.
    // translate(-12 -12) centres the 24×24 icon on the point.
    plane.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${deg + 45}) scale(1.5) translate(-12 -12)`);
  };

  useMotionValueEvent(progress, "change", place);

  useEffect(() => {
    place(progress.get());
    if (reduced) return;
    const controls = animate(progress, [0, 1], {
      duration: FLIGHT_SECONDS,
      ease: [0.45, 0, 0.55, 1],
      repeat: Infinity,
      repeatDelay: PAUSE_SECONDS,
      delay: DRAW_SECONDS,
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return (
    <svg viewBox="0 0 600 300" aria-hidden="true" className={className} overflow="visible">
      <defs>
        {/* Reveals the dashed route as if it is being drawn */}
        <mask id={`route-mask-${id}`} maskUnits="userSpaceOnUse">
          <motion.path
            d={ROUTE}
            fill="none"
            stroke="#fff"
            strokeWidth="8"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: DRAW_SECONDS, ease: [0.65, 0, 0.35, 1] }}
          />
        </mask>
        <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Route (measured for the plane's position; also the visible dashed line) */}
      <path
        ref={routeRef}
        d={ROUTE}
        mask={`url(#route-mask-${id})`}
        className="motion-safe:animate-route"
        strokeDasharray="6 8"
        fill="none"
        stroke="#F2C76B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Soft contrail that grows behind the plane */}
      {!reduced && (
        <motion.path
          d={ROUTE}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ pathLength: progress, opacity: trailOpacity }}
        />
      )}

      {/* Origin: gold dot with a gentle take-off ripple */}
      {!reduced && (
        <motion.circle
          cx={START.x}
          cy={START.y}
          r="7"
          fill="none"
          stroke="#F2C76B"
          strokeWidth="2"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 2.8, opacity: 0 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      )}
      <circle cx={START.x} cy={START.y} r="7" fill="#F2C76B" />

      {/* Destination: white dot that glows when the plane lands */}
      {!reduced && (
        <motion.circle
          cx={END.x}
          cy={END.y}
          r="7"
          fill="#FFFFFF"
          style={{ scale: arrivalScale, opacity: arrivalOpacity, transformBox: "fill-box", transformOrigin: "center" }}
        />
      )}
      <motion.circle
        cx={END.x}
        cy={END.y}
        r="7"
        fill="#fff"
        initial={{ scale: reduced ? 1 : 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: reduced ? 0 : DRAW_SECONDS - 0.2, type: "spring", stiffness: 300, damping: 18 }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />

      {/* Plane */}
      <motion.g style={{ opacity: reduced ? 1 : planeOpacity }}>
        {/* Initial position = top of the curve; updated every frame by place() */}
        <g ref={planeRef} transform="translate(292.5 77.5) rotate(45) scale(1.5) translate(-12 -12)">
          {/* glow behind the plane so it reads on bright photos */}
          <path d={PLANE_PATH} fill="#0B3B2C" opacity="0.35" filter={`url(#glow-${id})`} />
          <path d={PLANE_PATH} fill="#fff" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
        </g>
      </motion.g>
    </svg>
  );
}
