"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  withText?: boolean;
  className?: string;
  textClassName?: string;
}

export function Logo({ size = 56, withText = true, className, textClassName }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className="relative shrink-0 overflow-hidden rounded-full ring-2 ring-mta-blue/20 shadow-md"
        style={{ width: size, height: size }}
      >
        <Image
          src="/mta-logo.jpg"
          alt="Midlands Tutoring Academy logo"
          fill
          sizes={`${size}px`}
          className="object-cover"
          priority
        />
      </div>
      {withText && (
        <div className={cn("leading-tight", textClassName)}>
          <div className="font-bold tracking-tight text-mta-blue-deep text-lg sm:text-xl">
            Midlands
          </div>
          <div className="text-[0.7rem] sm:text-xs font-semibold tracking-[0.18em] text-mta-red uppercase">
            Tutoring Academy
          </div>
        </div>
      )}
    </div>
  );
}
