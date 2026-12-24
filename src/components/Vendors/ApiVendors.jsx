import { useState, useEffect } from 'react';
import ApiProfile, { amount, vendorName, readApi } from './ApiProfile';
import './Vendors.scss';

export default function ApiVendors() {
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [request, setRequest] = useState({ page: 1, id: '' });
  const [input, setInput] = useState('');
  function load(page, id) {
    setError('');
    setBusy(true);
    setRequest({ page, id });
  }
  useEffect(() => {
    const controller = new AbortController();
    const { page, id } = request;
    const timer = setTimeout(() => {
      readApi('', id ? { page, vendorId: id } : { page }, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setResult({ ...data, page, id });
        })
        .catch((err) => {
          if (!controller.signal.aborted)
            setError(err instanceof TypeError ? 'Нет ответа от локального сервера.' : err.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setBusy(false);
        });
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request]);
  return (
    <section className="dashboard__panel vendors">
      <h2>Вендоры из рабочей базы</h2>
      <p>Нажмите на имя вендора, чтобы открыть оборудование, контакты и историю баланса.</p>
      <form
        className="vendors__filters"
        onSubmit={(e) => {
          e.preventDefault();
          load(1, input);
        }}
      >
        <input
          aria-label="Номер вендора"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          inputMode="numeric"
          pattern="[1-9][0-9]{0,4}"
          placeholder="Номер без VB-"
        />
        <button className="dashboard__primary" disabled={busy}>
          {busy ? 'Загрузка…' : input ? 'Найти' : 'Обновить список'}
        </button>
      </form>
      {result?.id && (
        <button
          disabled={busy}
          onClick={() => {
            setInput('');
            load(1, '');
          }}
        >
          Все вендоры
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {result && !error && (
        <>
          <p role="status">
            {result.id ? 'Номер ' + result.id + ' · ' : ''}Найдено {result.totalCount}
          </p>
          {result.vendors.length > 0 && (
            <table aria-label="Вендоры API">
              <thead>
                <tr>
                  <th>Вендор</th>
                  <th>Баланс</th>
                  <th>Общая ставка</th>
                  <th>Устройства</th>
                </tr>
              </thead>
              <tbody>
                {result.vendors.map((v) => (
                  <tr key={v.vendorId}>
                    <th scope="row">
                      <button className="vendors__name" onClick={() => setSelected(v)}>
                        {vendorName(v)}
                      </button>
                      <small>VB-{v.vendorId}</small>
                    </th>
                    <td data-label="Баланс">{amount(v.balance)}</td>
                    <td data-label="Общая ставка">{amount(v.totalPaymentRate, true)}</td>
                    <td data-label="Устройства">{v.equipment.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {result.totalCount > 10 && (
            <div className="vendors__pages">
              <button
                disabled={busy || result.page === 1}
                onClick={() => load(result.page - 1, result.id)}
              >
                Назад
              </button>
              {result.page} из {Math.ceil(result.totalCount / 10)}
              <button
                disabled={busy || result.page * 10 >= result.totalCount}
                onClick={() => load(result.page + 1, result.id)}
              >
                Далее
              </button>
            </div>
          )}
        </>
      )}
      {selected && <ApiProfile vendor={selected} close={() => setSelected(null)} />}
    </section>
  );
}
