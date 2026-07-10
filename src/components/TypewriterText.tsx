"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface TypewriterTextProps {
  text: string;
  className?: string;
  startDelay?: number;
  speed?: number;
}

export function TypewriterText({
  text,
  className,
  startDelay = 600,
  speed = 35,
}: TypewriterTextProps) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    let interval: ReturnType<typeof setInterval>;
    const timeout = setTimeout(() => {
      interval = setInterval(() => {
        i += 1;
        setDisplayed(text.slice(0, i));
        if (i >= text.length) {
          clearInterval(interval);
          setDone(true);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <p className={className} aria-label={text}>
      <span aria-hidden="true">
        {displayed}
        <motion.span
          animate={{ opacity: done ? [1, 0] : 1 }}
          transition={done ? { duration: 0.8, repeat: Infinity, repeatType: "reverse" } : {}}
          className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-cyan-glow align-middle"
        />
      </span>
    </p>
  );
}