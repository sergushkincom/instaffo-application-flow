"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// On a wide window this draws a phone around the flow. Under 768px the wrappers
// disappear and the flow is the whole screen. A unitless scale cannot be built
// from 100dvh in transform, so the ratio is written onto the frame here.
export function DeviceFrame({ children }: { children: ReactNode }) {
  const fitRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const fit = fitRef.current;
    if (!fit) return;
    const apply = () => {
      const stage = fit.parentElement;
      const available = (stage?.clientHeight ?? window.innerHeight) - 32;
      const scale = Math.min(1, available / 922);
      fit.style.setProperty("--device-scale", String(scale));
    };
    apply();
    window.addEventListener("resize", apply);
    const stage = fit.parentElement;
    const observer = stage ? new ResizeObserver(apply) : null;
    if (stage && observer) observer.observe(stage);
    return () => {
      window.removeEventListener("resize", apply);
      observer?.disconnect();
    };
  }, []);

  return (
    <div className="device-stage">
      <div className="device-fit" ref={fitRef}>
        <div className="device">
          <span className="device-btn device-btn-silent" aria-hidden="true" />
          <span className="device-btn device-btn-vol-up" aria-hidden="true" />
          <span className="device-btn device-btn-vol-down" aria-hidden="true" />
          <span className="device-btn device-btn-power" aria-hidden="true" />
          <div className="device-body">
            <div className="device-screen">
              <div className="device-status" aria-hidden="true">
                <span className="device-time">9:41</span>
                <span className="device-glyphs">
                  <span className="device-signal">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="device-battery" />
                </span>
              </div>
              <div className="device-island" aria-hidden="true" />
              <div className="device-scroll">{children}</div>
              <div className="device-home" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
