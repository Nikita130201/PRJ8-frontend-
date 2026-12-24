import { useEffect, useState, useRef } from 'react';
import { Heading } from '../Landing/Landing';
import { models } from '../../data/landing.json';
import './Application.scss';

const documents = [
  { title: 'Политика конфиденциальности', url: import.meta.env.VITE_PRIVACY_URL },
  { title: 'Правила компании', url: import.meta.env.VITE_RULES_URL },
];
function Review({ draft, close }) {
  const ref = useRef(null);
  const [opened, setOpened] = useState([]);
  const [accepted, setAccepted] = useState(false);
  const ready = documents.every((doc) => doc.url);
  const reviewed = ready && documents.every((doc) => opened.includes(doc.title));
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="application__review"
      ref={ref}
      aria-labelledby="review-title"
      onCancel={close}
    >
      <h3 id="review-title">Перед отправкой заявки</h3>
      <pre>{draft}</pre>
      {documents.map((doc) =>
        doc.url ? (
          <a
            className="application__document"
            key={doc.title}
            href={doc.url}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpened((prev) => [...prev, doc.title])}
          >
            {doc.title} ↗
          </a>
        ) : (
          <p key={doc.title}>{doc.title} — готовится к публикации.</p>
        ),
      )}
      {!ready ? (
        <p>Отправка станет доступна после публикации обоих документов. Заявка ещё не отправлена.</p>
      ) : (
        <>
          <p>Откройте оба документа и ознакомьтесь с ними.</p>
          <label>
            <input
              type="checkbox"
              disabled={!reviewed}
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            Я ознакомился с политикой конфиденциальности и принимаю правила компании.
          </label>
          {accepted && reviewed && (
            <>
              <p>Чтобы завершить подачу заявки, нажмите «Отправить» в Telegram.</p>
              <a
                className="action"
                target="_blank"
                rel="noreferrer"
                href={'https://t.me/vider_biz?text=' + encodeURIComponent(draft)}
              >
                Открыть Telegram
              </a>
            </>
          )}
        </>
      )}
      <button type="button" className="action action--outline" onClick={close}>
        Вернуться к заявке
      </button>
    </dialog>
  );
}

export default function Application({ model, select }) {
  const [draft, setDraft] = useState('');
  useEffect(() => setDraft(''), [model]);

  function prepare(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setDraft(
      [
        'Сотрудничество - VB',
        fields.get('name').trim(),
        fields.get('contact').trim(),
        models[model].title,
        fields.get('comment').trim(),
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }
  return (
    <section id="apply" className="application">
      <Heading name="apply" />
      <form onSubmit={prepare} onChange={() => setDraft('')}>
        <div className="application__row">
          <label>
            Имя
            <input
              name="name"
              required
              pattern=".*\S.*"
              maxLength={80}
              placeholder="Как к вам обращаться"
              autoComplete="name"
            />
          </label>
          <label>
            Контакты (Telegram или телефон)
            <input
              name="contact"
              required
              pattern=".*\S.*"
              maxLength={80}
              placeholder="@username или номер телефона"
            />
          </label>
        </div>
        <fieldset>
          <legend>Тип оборудования</legend>
          <div className="application__row">
            {['Своё', 'Vider'].map((title, i) => (
              <label key={title} className="application__option">
                <input
                  type="radio"
                  name="equipment"
                  checked={model === i}
                  onChange={() => select(i)}
                />
                {title}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          <span>
            Комментарий<small>Необязательно</small>
          </span>
          <textarea
            name="comment"
            maxLength={500}
            placeholder="Расскажите, что важно учесть при подключении"
          />
        </label>
        <div className="application__submit">
          <span>
            {documents.every((doc) => doc.url)
              ? 'Сначала ознакомьтесь с политикой и правилами компании.'
              : 'Документы готовятся. Пока доступен только предпросмотр заявки.'}
          </span>
          <button className="action" type="submit">
            Проверить заявку
          </button>
        </div>
      </form>
      {draft && <Review draft={draft} close={() => setDraft('')} />}
    </section>
  );
}
