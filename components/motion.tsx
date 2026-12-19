"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

// The leaving screen is only a picture of the step. Its controls must not stay
// in the document as real buttons, or a query for the live Back button finds them first.
const SnapshotContext = createContext(false);

export function useSnapshot() {
  return useContext(SnapshotContext);
}

function subscribeReduced(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function reducedSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribeReduced, reducedSnapshot, () => false);
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type Slide = {
  key: string;
  node: ReactNode;
  dir: 1 | -1;
};

// The live group stays in flow. The one leaving is a snapshot, so a fast second
// tap still shows the screen you just left. Reduced motion swaps with no snapshot.
export function StepMotion({
  stepKey,
  direction,
  children,
}: {
  stepKey: string;
  direction: 1 | -1 | 0;
  children: ReactNode;
}) {
  const directionRef = useRef(direction);
  directionRef.current = direction;
  const previous = useRef({ key: stepKey, node: children });
  const [outgoing, setOutgoing] = useState<Slide | null>(null);
  const outRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (previous.current.key === stepKey) {
      previous.current.node = children;
      return;
    }
    const last = previous.current;
    const dir = directionRef.current;
    previous.current = { key: stepKey, node: children };
    if (dir === 0 || prefersReducedMotion()) {
      setOutgoing(null);
      return;
    }
    setOutgoing({ key: last.key, node: last.node, dir });
  });

  useEffect(() => {
    if (!outgoing) return;
    const node = outRef.current;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      setOutgoing((current) => (current?.key === outgoing.key ? null : current));
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target === node) finish();
    };
    node?.addEventListener("animationend", onEnd);
    const timer = window.setTimeout(finish, 450);
    return () => {
      node?.removeEventListener("animationend", onEnd);
      window.clearTimeout(timer);
    };
  }, [outgoing]);

  const dirName = outgoing?.dir === -1 ? "back" : "forward";

  return (
    <div className={outgoing ? "step-stage is-moving" : "step-stage"}>
      <div
        key={stepKey}
        className={outgoing ? `step-pane step-in step-${dirName}` : "step-pane"}
        data-step-current=""
      >
        {children}
      </div>
      {outgoing ? (
        <div
          key={`${outgoing.key}-out`}
          ref={outRef}
          className={`step-pane step-out step-${dirName}`}
          inert
          aria-hidden="true"
        >
          <SnapshotContext.Provider value={true}>{outgoing.node}</SnapshotContext.Provider>
        </div>
      ) : null}
    </div>
  );
}

// Height follows the content. The closed state stays out of the gap, and the
// open state keeps one step of space above it, so neighbors do not jump.
export function Collapse({
  open,
  space,
  children,
}: {
  open: boolean;
  space: 8 | 16;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  const cached = useRef(children);
  if (open && children != null) cached.current = children;
  const [rendered, setRendered] = useState(open);
  const [expanded, setExpanded] = useState(open && reduce);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (open) {
      setRendered(true);
      if (reduce) {
        setExpanded(true);
        return;
      }
      setExpanded(false);
      let second = 0;
      const first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => setExpanded(true));
      });
      return () => {
        cancelAnimationFrame(first);
        cancelAnimationFrame(second);
      };
    }
    setExpanded(false);
    if (reduce) setRendered(false);
  }, [open, reduce]);

  useEffect(() => {
    if (open || !rendered || reduce) return;
    const node = ref.current;
    if (!node) return;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      setRendered(false);
    };
    const onEnd = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === "grid-template-rows") finish();
    };
    node.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(finish, 400);
    return () => {
      node.removeEventListener("transitionend", onEnd);
      window.clearTimeout(timer);
    };
  }, [open, rendered, reduce]);

  if (!rendered && !open) return null;

  return (
    <div ref={ref} className={`collapse collapse-${space}${expanded ? " is-open" : ""}`}>
      <div className="collapse-inner">
        <div className="collapse-content">{open ? children : cached.current}</div>
      </div>
    </div>
  );
}
