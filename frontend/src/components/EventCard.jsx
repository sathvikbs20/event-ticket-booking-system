import { CalendarDays, MapPin, Users, Tag } from 'lucide-react';

const CATEGORY_STYLES = {
  concert: 'bg-purple-50 text-purple-700 ring-purple-200',
  conference: 'bg-sky-50 text-sky-700 ring-sky-200',
  sports: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  theatre: 'bg-amber-50 text-amber-700 ring-amber-200',
};

export function EventCard({ event, onBook }) {
  const isPast = new Date(event.dateTime) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  const badgeStyle =
    CATEGORY_STYLES[event.category?.toLowerCase()] ||
    'bg-slate-100 text-slate-700 ring-slate-200';

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${badgeStyle}`}
          >
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">
          {event.name}
        </h3>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-500" />
            <span
              className={
                isSoldOut
                  ? 'font-semibold text-rose-600'
                  : event.seatsAvailable <= 10
                  ? 'font-semibold text-amber-600'
                  : ''
              }
            >
              {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket Price</span>
          <span className="text-xl font-bold text-slate-900">
            {event.ticketPrice === 0 ? 'Free' : `$${Number(event.ticketPrice).toFixed(2)}`}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-200 text-slate-500'
              : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
          }`}
        >
          {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
        </button>
      </div>
    </article>
  );
}
