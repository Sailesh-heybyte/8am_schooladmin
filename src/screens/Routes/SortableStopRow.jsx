import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export default function SortableStopRow({
  stop,
  index,
  total,
  disabled,
  onMoveUp,
  onMoveDown,
  onRemove,
}) {
  // State management
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stop.id, disabled });

  // Data processing
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 999 : "auto",
  };

  // UI rendering
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`route-stop-item ${isDragging ? "dragging" : ""}`}
    >
      <button
        type="button"
        className="stop-grip"
        title="Drag to reorder"
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <i className="bi bi-grip-vertical"></i>
      </button>

      <span className="stop-seq">{index + 1}</span>

      <span className="stop-title">{stop.stopName}</span>

      <div className="stop-actions">
        <button
          type="button"
          className="stop-btn arrow"
          title="Move up"
          onClick={() => onMoveUp(index)}
          disabled={disabled || index === 0}
        >
          <i className="bi bi-arrow-up"></i>
        </button>

        <button
          type="button"
          className="stop-btn arrow"
          title="Move down"
          onClick={() => onMoveDown(index)}
          disabled={disabled || index === total - 1}
        >
          <i className="bi bi-arrow-down"></i>
        </button>

        <button
          type="button"
          className="stop-btn remove"
          title="Remove stop from route"
          onClick={() => onRemove(stop)}
          disabled={disabled}
        >
          <i className="bi bi-x-lg"></i>
        </button>
      </div>
    </div>
  );
}
