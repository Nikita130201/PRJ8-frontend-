import { useEffect, useRef, useState } from 'react';
import './Support.scss';

export default function Support({ messages, append }) {
  const [draft, setDraft] = useState('');
  const log = useRef(null);
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);
  function send(event) {
    event.preventDefault();
    if (!draft.trim()) return;
    append('messages', { text: draft.trim(), at: Date.now() });
    setDraft('');
  }
  return (
    <section className="dashboard__panel support">
      <h2>Чат с поддержкой</h2>
      <p>Демочат. Сообщения видны только в этой вкладке. Оператор пока не подключён.</p>
      <div role="log" ref={log} className="support__log">
        <div className="support__bubble">
          <small>Поддержка Vider · пример</small>Здравствуйте! Опишите вопрос. Если он касается
          устройства, укажите его номер из раздела «Оборудование».
        </div>
        {messages.map((message) => (
          <div key={message.at} className="support__bubble support__bubble--mine">
            <small>
              Вы ·{' '}
              {new Date(message.at).toLocaleString('ru-RU', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </small>
            {message.text}
          </div>
        ))}
      </div>
      <form onSubmit={send}>
        <textarea
          aria-label="Сообщение"
          rows="2"
          placeholder="Напишите сообщение…"
          value={draft}
          maxLength={2000}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing)
              send(event);
          }}
        />
        <button className="dashboard__primary" disabled={!draft.trim()}>
          Отправить
        </button>
      </form>
    </section>
  );
}
