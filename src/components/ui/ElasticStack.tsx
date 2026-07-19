"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ElasticStackItem {
  id: string | number;
  image?: string;
  name: string;
}

export interface ElasticStackProps extends React.HTMLAttributes<HTMLDivElement> {
  items: ElasticStackItem[];
  itemSize?: number;
  overlap?: number;
  pushForce?: number;
}

export function ElasticStack({
  items,
  itemSize = 64,
  overlap = 26,
  pushForce = 14,
  className,
  ...props
}: ElasticStackProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const total = items.length;
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const springEasing =
    "linear(0, 0.79 14.4%, 1.026 22.4%, 1.164 31.2%, 1.207 38.2%, 1.208 46.2%, 1.033 80%, 1)";

  return (
    <div
      className={cn("flex items-center py-6", className)}
      onMouseLeave={() => setHoveredIndex(null)}
      {...props}
    >
      {items.map((item, i) => {
        let translateX = 0;
        let scale = 1;
        let zIndex = i;
        const isHovered = hoveredIndex === i;

        if (hoveredIndex !== null) {
          if (i > hoveredIndex) {
            translateX = Math.min(pushForce * (total - i - 1), overlap);
          } else if (i < hoveredIndex) {
            translateX = -Math.min(pushForce * i, overlap);
          } else {
            scale = 1.3;
            zIndex = 100;
          }
        }

        return (
          <div
            key={item.id}
            className="relative"
            style={{
              marginLeft: i === 0 ? 0 : -overlap,
              zIndex,
            }}
          >
            <AnimatePresence>
              {isHovered && (
                <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute -top-11 whitespace-nowrap rounded-full border-2 border-black bg-[#ff5800] px-3 py-1 font-mono text-[11px] font-semibold text-white shadow-[3px_3px_0_0_#000]"
                style={{
                    left: mousePos.x,
                    transform: "translateX(-50%)",
                }}
                >
                {item.name}
                </motion.div>
              )}
            </AnimatePresence>

            <div
              onMouseEnter={() => setHoveredIndex(i)}
              className={cn(
                "relative flex cursor-pointer items-center justify-center rounded-full border-2 border-black bg-white transition-all duration-700",
                isHovered ? "shadow-[4px_4px_0_0_#ff5800]" : "shadow-[2px_2px_0_0_rgba(0,0,0,0.15)]"
              )}
              style={{
                width: itemSize,
                height: itemSize,
                transform: `translateX(${translateX}px) scale(${scale})`,
                transitionTimingFunction: springEasing,
              }}
            >
              {item.image ? (
                <div className="relative h-[60%] w-[60%]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="40px"
                    className="pointer-events-none object-contain"
                  />
                </div>
              ) : (
                <span className="pointer-events-none font-semibold text-black/50">
                  {item.name.charAt(0)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default ElasticStack;