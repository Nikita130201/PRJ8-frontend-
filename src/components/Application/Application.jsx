import { useEffect, useState } from 'react';
import { Heading } from '../Landing/Landing';
import { models } from '../../data/landing.json';
import './Application.scss';

export default function Application({ model, select }) {
  const [draft, setDraft] = useState('');
  useEffect(() => setDraft(''), [model]);
  const privacyUrl = import.meta.env.VITE_PRIVACY_URL;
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
          <label>
            <input type="checkbox" required />
            {privacyUrl ? (
              <span>
                Согласен с{' '}
                <a href={privacyUrl} target="_blank" rel="noreferrer">
                  <u>политикой конфиденциальности</u>
                </a>
              </span>
            ) : (
              <span>
                Согласен с <span>политикой конфиденциальности</span>
              </span>
            )}
          </label>
          <button className="action" type="submit">
            Отправить заявку
          </button>
        </div>
        {draft && (
          <div role="status">
            Заявка ещё не отправлена. Проверьте текст и нажмите «Отправить» в Telegram.
            <pre>{draft}</pre>
            <a
              className="action"
              target="_blank"
              rel="noreferrer"
              href={'https://t.me/vider_biz?text=' + encodeURIComponent(draft)}
            >
              Открыть Telegram
            </a>
          </div>
        )}
      </form>
    </section>
  );
}
