import { useEffect, useRef, useState } from "react";

interface ConfirmButtonProps {
  label: string;
  question: string;
  confirmLabel: string;
  cancelLabel: string;
  /** False performs the action straight away, when nothing would be lost. */
  needsConfirm?: boolean;
  onConfirm: () => void;
}

const buttonClass =
  "min-h-11 rounded-md px-2 font-medium underline focus-visible:outline-white";

/** A quiet text button that asks before doing something that loses results. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  cancelLabel,
  needsConfirm = true,
  onConfirm,
}: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  // Focus follows the swap between the button and the question.
  useEffect(() => {
    if (asking) cancelRef.current?.focus();
    else if (wasAsking.current) triggerRef.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  if (!asking) {
    return (
      <button
        ref={triggerRef}
        type="button"
        className={buttonClass}
        onClick={() => (needsConfirm ? setAsking(true) : onConfirm())}
      >
        {label}
      </button>
    );
  }
  return (
    <fieldset
      aria-label={question}
      className="flex flex-wrap items-center gap-x-3"
    >
      <span>{question}</span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button
        ref={cancelRef}
        type="button"
        className={buttonClass}
        onClick={() => setAsking(false)}
      >
        {cancelLabel}
      </button>
    </fieldset>
  );
}
