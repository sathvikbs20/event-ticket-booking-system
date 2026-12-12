import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Armchair } from 'lucide-react';
import { api } from '../api/client.js';
import { EventFormModal } from '../components/EventFormModal.jsx';
import { AddSeatsModal } from '../components/AddSeatsModal.jsx';

export function AdminPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsEvent, setSeatsEvent] = useState(null);

  async function loadAllEvents() {
    setLoading(true);
    setError('');
    try {
      const res = await api.listEvents({ includePast: true });
      setEvents(res.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllEvents();
  }, []);

  async function handleSaveEvent(payload, id) {
    if (id) {
      await api.updateEvent(id, payload);
    } else {
      await api.createEvent(payload);
    }
    await loadAllEvents();
  }

  async function handleAddSeats(id, seats) {
    await api.addSeats(id, seats);
    await loadAllEvents();
  }

  async function handleDelete(event) {
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) return;
    setError('');
    try {
      await api.deleteEvent(event.id);
      await loadAllEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Event Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, delete events, and manage seat inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event & Venue</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No events found. Click &quot;Add Event&quot; to create one.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                      {ev.eventCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{ev.name}</div>
                      <div className="text-xs text-slate-500">{ev.venue}</div>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700">{ev.category}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(ev.dateTime).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      ${Number(ev.ticketPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{ev.seatsAvailable}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSeatsEvent(ev)}
                          title="Add seats"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <Armchair className="h-3.5 w-3.5" />
                          +Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEvent(ev);
                            setFormModalOpen(true);
                          }}
                          title="Edit event"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev)}
                          title="Delete event"
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formModalOpen && (
        <EventFormModal
          event={editingEvent}
          onClose={() => setFormModalOpen(false)}
          onSave={handleSaveEvent}
        />
      )}

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onConfirm={handleAddSeats}
      />
    </div>
  );
}
