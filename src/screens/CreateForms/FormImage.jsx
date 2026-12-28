import { useRef } from "react";

import { clamp } from "./formHelpers.js";

function FormImage({ field, resizable = false, onResize }) {
  // State management
  const wrapRef = useRef(null);

  // Data processing
  const width = Number(field.imageWidth) || 100;
  const height = Number(field.imageHeight) || 0;
  const align = field.imageAlign || "center";

  // Event handlers
  const startResize = (event, axis) => {
    if (!resizable || !onResize || !wrapRef.current) return;
    event.preventDefault();
    event.stopPropagation();

    const wrap = wrapRef.current;
    const parentWidth =
      wrap.parentElement?.getBoundingClientRect().width ||
      wrap.getBoundingClientRect().width;
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = width;
    const startHeight = height || wrap.getBoundingClientRect().height;

    const handleMove = (moveEvent) => {
      const next = {};
      if (axis === "x" || axis === "both") {
        const deltaPercent = ((moveEvent.clientX - startX) / parentWidth) * 100;
        next.imageWidth = Math.round(clamp(startWidth + deltaPercent, 20, 100));
      }
      if (axis === "y" || axis === "both") {
        next.imageHeight = Math.round(
          clamp(startHeight + (moveEvent.clientY - startY), 80, 900),
        );
      }
      onResize(next);
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  // UI rendering
  return !field.imageSrc ? (
    <div className="form-image-empty">
      <i className="bi bi-image" aria-hidden="true"></i>
      <span>Add an image or map</span>
    </div>
  ) : (
    <div className={`form-image-block is-${align}`}>
      <div
        ref={wrapRef}
        className={`form-image-frame${resizable ? " is-resizable" : ""}`}
        style={{ width: `${width}%` }}
      >
        <img
          src={field.imageSrc}
          alt={field.label || "Form image"}
          style={
            height ? { height: `${height}px`, objectFit: "contain" } : undefined
          }
        />
        {resizable && (
          <>
            <button
              type="button"
              className="form-image-handle is-east"
              aria-label="Resize image width"
              onPointerDown={(event) => startResize(event, "x")}
            />
            <button
              type="button"
              className="form-image-handle is-south"
              aria-label="Resize image height"
              onPointerDown={(event) => startResize(event, "y")}
            />
            <button
              type="button"
              className="form-image-handle is-corner"
              aria-label="Resize image"
              onPointerDown={(event) => startResize(event, "both")}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default FormImage;
