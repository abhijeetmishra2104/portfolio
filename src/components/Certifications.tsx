"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { EffectCreative, Pagination, Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-creative";
import "swiper/css/pagination";

import { certifications } from "@/data/portfolio";

function CertSlide({ title, image }: { title: string; image: string }) {
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <span className="max-w-[90%] text-center text-sm font-semibold leading-snug text-black">
        {title}
      </span>
      <div className="relative aspect-[16/9] w-full pr-[10px] pb-[10px]">
        {/* Orange offset layer */}
        <div className="absolute top-2 left-2 right-0 bottom-0 rounded-[1.5rem] bg-[#ff5800]" />

        {/* Actual card */}
        <div className="relative h-full w-full overflow-hidden rounded-3xl border-2 border-black bg-white">
          <Image
            src={image}
            alt={`${title} certificate`}
            fill
            sizes="(max-width: 768px) 90vw, 600px"
            className="object-contain"
          />
        </div>
      </div>
    </div>
  );
}

export function Certifications() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["end end", "end start"],
  });

  const exitScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const exitOpacity = useTransform(scrollYProgress, [0, 1], [1, 0.5]);

  const css = `
    .certs-creative {
      width: 100%;
      padding-bottom: 56px !important;
    }
    .certs-creative .swiper-slide {
      width: 100%;
    }
    .certs-creative .swiper-pagination-bullet {
      background-color: #000;
      opacity: 0.2;
      width: 8px;
      height: 8px;
    }
    .certs-creative .swiper-pagination-bullet-active {
      background-color: #ff5800;
      opacity: 1;
    }
    
  `;

  return (
    <motion.section
      ref={sectionRef}
      id="certifications"
      style={{ scale: exitScale, opacity: exitOpacity }}
      className="relative w-full bg-[#f5f4f3] py-28 text-black sm:py-36"
    >
      <style>{css}</style>

      <div className="mx-auto max-w-3xl px-6 pb-16 text-center">
        <div className="flex items-center justify-center gap-3">
          <span className="font-mono text-sm text-[#ff5800]">06</span>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-black/40">
            Certifications
          </span>
        </div>
        <h2 className="mt-5 text-4xl font-bold tracking-tighter sm:text-5xl">
          Verified, not just claimed.
        </h2>
        <p className="mt-4 text-base text-black/50">
          Tap the card to view the verifiable source.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative mx-auto w-full max-w-3xl px-5"
      >
        <Swiper
          effect="creative"
          grabCursor
          slidesPerView={1}
          loop
          autoplay={{ delay: 2200, disableOnInteraction: true }}
          pagination={{ clickable: true }}
          creativeEffect={{
            prev: { shadow: true, translate: [0, 0, -400] },
            next: { translate: ["100%", 0, 0] },
          }}
          modules={[EffectCreative, Pagination, Autoplay]}
          className="certs-creative"
        >
          {certifications.map((cert) => (
            <SwiperSlide key={cert.title}>
              <a href={cert.link} target="_blank" rel="noopener noreferrer" className="block w-full">
                <CertSlide title={cert.title} image={cert.image} />
              </a>
            </SwiperSlide>
          ))}
        </Swiper>
      </motion.div>
    </motion.section>
  );
}