import { useEffect, useRef } from 'react';

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="dashboard__modal" aria-label={title} onCancel={onClose}>
      <div className="dashboard__line">
        <h2>{title}</h2>
        <button aria-label="Закрыть" onClick={onClose}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
