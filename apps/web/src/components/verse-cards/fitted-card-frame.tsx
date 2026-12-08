"use client";

import { forwardRef, useLayoutEffect, useRef, useState, type ComponentProps } from "react";

import { CardFrame } from "./card-frame";

type FittedCardFrameProps = Omit<ComponentProps<typeof CardFrame>, "displayWidth"> & {
  /** Never wider than this on screen (the preview on a big desktop). */
  maxWidth?: number;
  /** Never taller than this on screen, e.g. a 9:16 story preview on a laptop. */
  maxHeight?: number;
};

/** A CardFrame as wide as its container allows, re-measured when the container resizes. */
export const FittedCardFrame = forwardRef<HTMLDivElement, FittedCardFrameProps>(function FittedCardFrame(
  { maxWidth = Infinity, maxHeight = Infinity, ...props },
  ref,
) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(Math.floor(entry.contentRect.width)));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const aspect = props.template.height(props.options.ratio) / props.template.width;
  const width = Math.min(available, maxWidth, maxHeight / aspect);

  return (
    <div ref={boxRef} className="flex w-full justify-center">
      {width > 0 && <CardFrame ref={ref} {...props} displayWidth={width} />}
    </div>
  );
});
