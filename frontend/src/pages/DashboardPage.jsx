import { useEffect, useState } from 'react';
import { Sparkles, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client.js';
import { SearchFilters } from '../components/SearchFilters.jsx';
import { EventCard } from '../components/EventCard.jsx';
import { BookModal } from '../components/BookModal.jsx';

const EMPTY_FILTERS = {
  q: '',
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function DashboardPage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);

  async function loadUpcoming() {
    setLoading(true);
    setError('');
    try {
      const res = await api.listEvents();
      setEvents(res.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUpcoming();
  }, []);

  async function handleSearch(activeFilters) {
    setLoading(true);
    setError('');
    try {
      const params = { ...activeFilters };
      if (params.startDate) {
        params.startDate = new Date(`${params.startDate}T00:00:00.000Z`).toISOString();
      }
      if (params.endDate) {
        params.endDate = new Date(`${params.endDate}T23:59:59.999Z`).toISOString();
      }
      const res = await api.searchEvents(params);
      setEvents(res.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    loadUpcoming();
  }

  async function handleConfirmBooking(eventId, tickets) {
    const res = await api.bookTickets(eventId, tickets);
    setToast(
      `Booked ${res.booking.tickets} ticket(s) for "${res.booking.event.name}" — Total $${res.booking.totalPrice.toFixed(2)}`
    );
    await handleSearch(filters);
    setTimeout(() => setToast(''), 5000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Upcoming Live Experiences
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Browse & Book Events
          </h1>
        </div>
        <p className="text-sm text-slate-500">
          Showing {events.length} upcoming {events.length === 1 ? 'event' : 'events'}
        </p>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <SearchFilters
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <p className="text-base font-semibold text-slate-700">No upcoming events match your search</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your filters or check back later for new listings.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      <BookModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleConfirmBooking}
      />
    </div>
  );
}
