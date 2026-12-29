import { useEffect, useRef } from "react";
import AnimationsSwitch from "./AnimationsSwitch.jsx";
import KeyColorPicker from "./KeyColorPicker.jsx";
import TestSettings from "./TestSettings.jsx";

// Phone bottom sheet for test options, using a native modal dialog.
export default function OptionsDialog({
  open,
  triggerRef,
  onClose,
  onFocusTyping,
  settingsProps,
}) {
  const dialogRef = useRef(null);
  const closeReasonRef = useRef("dismiss");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) {
      closeReasonRef.current = "dismiss";
      dialog.showModal();
    } else if (!open && dialog?.open) {
      dialog.close();
      if (closeReasonRef.current === "dismiss") {
        triggerRef?.current?.focus?.();
      }
    }
  }, [open, triggerRef]);

  function dismiss() {
    closeReasonRef.current = "dismiss";
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    onClose();
    triggerRef?.current?.focus?.();
  }

  function finishAndFocusTyping(forceEnable = false) {
    closeReasonRef.current = "done";
    const dialog = dialogRef.current;
    // Close synchronously before focusing the typing input so iOS opens its
    // keyboard inside the same user gesture.
    if (dialog?.open) dialog.close();
    onFocusTyping(forceEnable);
    onClose();
  }

  function handleApplyCustom() {
    const applied = settingsProps.onApplyCustomText({ focus: false });
    if (applied) {
      finishAndFocusTyping(true);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="options-dialog"
      aria-labelledby="options-heading"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          const rect = e.target.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          ) {
            dismiss();
          }
        }
      }}
    >
      <div className="options-sheet">
        <div className="options-header">
          <h2 id="options-heading">Options</h2>
        </div>
        <div className="options-body">
          <TestSettings
            {...settingsProps}
            variant="panel"
            onApplyCustomText={handleApplyCustom}
          />
          <KeyColorPicker />
          <AnimationsSwitch />
        </div>
        <div className="options-footer">
          <button
            type="button"
            className="button primary options-done"
            onClick={() => finishAndFocusTyping(false)}
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
