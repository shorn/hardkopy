/* An island that shows its field after a click, with an id that React makes up. The
   page has two of these, and each label has to find the field below it. */
import { useId, useState } from 'react';

export default function Field({ label }: { label: string }) {
  const id = useId();
  const [isOpen, setOpen] = useState(false);
  return (
    <p>
      <label htmlFor={id}>{label}</label>
      {isOpen ? (
        <input id={id} />
      ) : (
        <button type="button" onClick={() => setOpen(true)}>
          Change
        </button>
      )}
    </p>
  );
}
