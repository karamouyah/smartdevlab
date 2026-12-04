import React, { useState } from "react";

interface InfoHintProps {
  text: string;
}

export const InfoHint: React.FC<InfoHintProps> = ({ text }) => {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="hint-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="hint-btn"
        aria-label={text}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        ?
      </button>
      {open && <span className="hint-popover">{text}</span>}
    </span>
  );
};
