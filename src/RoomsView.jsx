import {useEffect, useState} from 'react';
import DateField from './DateField.jsx';
import {parseMinCapacity} from './roomFilter.js';

export default function RoomsView({onBookRoom}) {
  const [date, setDate] = useState('2027-03-15');
  const [minCapacityInput, setMinCapacityInput] = useState('');
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const capacityCheck = parseMinCapacity(minCapacityInput);
  const validationError = capacityCheck.valid ? '' : capacityCheck.error;
  const minCapacityValue = capacityCheck.value;

  useEffect(() => {
    if (!capacityCheck.valid) {
      setLoading(false);
      setError('');
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = new URLSearchParams({date});
    if (minCapacityValue !== null) {
      params.set('minCapacity', String(minCapacityValue));
    }

    fetch(`/api/rooms?${params.toString()}`, {signal: controller.signal})
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error || 'Không tải được danh sách phòng');
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) setRooms(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled && err.name !== 'AbortError') {
          setRooms([]);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [date, capacityCheck.valid, minCapacityValue]);

  const activeError = validationError || error;

  return (
    <section className="page-section">
      <h1 className="page-title">Phòng họp</h1>

      <div className="filter-bar">
        <DateField
          value={date}
          onChange={setDate}
          prefix="Ngày: "
          className="date-pill"
          ariaLabel="Lọc theo ngày"
        />

        <label className="capacity-filter" htmlFor="min-capacity-input">
          <span className="capacity-filter-label">Số người dự họp:</span>
          <input
            id="min-capacity-input"
            type="text"
            inputMode="numeric"
            value={minCapacityInput}
            onChange={(event) => setMinCapacityInput(event.target.value)}
            placeholder="Tất cả"
            aria-label="Lọc theo số người dự họp"
            aria-invalid={Boolean(validationError)}
            aria-describedby={activeError ? 'rooms-filter-error' : undefined}
            className={`capacity-input ${validationError ? 'input-error' : ''}`}
          />
        </label>
      </div>

      {activeError && (
        <p id="rooms-filter-error" className="feedback error filter-feedback" role="alert">
          {activeError}
        </p>
      )}

      {!activeError &&
        (loading ? (
          <p className="muted-text">Đang tải danh sách phòng...</p>
        ) : rooms.length === 0 ? (
          <p className="empty-state">
            {minCapacityValue !== null
              ? `Không có phòng họp nào chứa được từ ${minCapacityValue} người trở lên.`
              : 'Không có phòng họp nào.'}
          </p>
        ) : (
          <div className="card-grid">
            {rooms.map((room) => {
              const slots = room.bookedSlots || [];
              return (
                <article key={room.id} className="card">
                  <h2 className="card-title">{room.name}</h2>
                  <p className="card-meta">Sức chứa: {room.capacity} người</p>
                  <div className="slot-list">
                    {slots.length === 0 ? (
                      <p className="slot-empty">Còn trống cả ngày</p>
                    ) : (
                      slots.map((slot, index) => (
                        <p key={`${slot.startTime}-${slot.endTime}-${index}`} className="slot-booked">
                          {slot.startTime}–{slot.endTime} đã đặt
                        </p>
                      ))
                    )}
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onBookRoom(String(room.id), date)}
                    >
                      Đặt phòng này
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ))}
    </section>
  );
}
