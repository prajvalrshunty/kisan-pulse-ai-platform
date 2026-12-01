import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Database, Filter, Search } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { MarketObservation, SujalaLiveQuote } from '../types/market';

interface MarketLedgerViewProps {
  commodityName: string;
  observations: MarketObservation[];
  sujalaQuotes: SujalaLiveQuote[];
  t: TranslationStrings;
}

export function MarketLedgerView({
  commodityName,
  observations,
  sujalaQuotes,
  t,
}: MarketLedgerViewProps) {
  const [marketFilter, setMarketFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'historical' | 'sujala'>('historical');
  const pageSize = 20;

  const filtered = useMemo(() => {
    const q = marketFilter.trim().toLowerCase();
    return [...observations]
      .filter((o) => {
        if (q && !o.market.toLowerCase().includes(q) && !o.district.toLowerCase().includes(q)) {
          return false;
        }
        if (dateFrom && o.arrivalDate < dateFrom) return false;
        if (dateTo && o.arrivalDate > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.arrivalDate.localeCompare(a.arrivalDate));
  }, [observations, marketFilter, dateFrom, dateTo]);

  const filteredSujala = useMemo(() => {
    const q = marketFilter.trim().toLowerCase();
    return sujalaQuotes.filter(
      (s) =>
        !q ||
        s.market.toLowerCase().includes(q) ||
        s.commodity.toLowerCase().includes(q)
    );
  }, [sujalaQuotes, marketFilter]);

  const activeList = tab === 'historical' ? filtered : filteredSujala;
  const totalPages = Math.max(1, Math.ceil(activeList.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = activeList.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4">
      <div className="card-hover rounded-2xl border border-[#DCE5DE] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#1E6B43]" />
              <h2 className="text-lg font-bold text-[#113825]">{t.ledger.title}</h2>
            </div>
            <p className="mt-0.5 text-xs text-[#5F6E64]">{t.ledger.subtitle}</p>
          </div>

          <div className="flex rounded-xl bg-[#F1F5F2] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setTab('historical');
                setPage(1);
              }}
              className={`nav-pill-hover rounded-lg px-3 py-1.5 ${
                tab === 'historical' ? 'bg-[#113825] text-white' : 'text-[#4A5A50] hover:bg-white/70'
              }`}
            >
              {t.ledger.kramaTab} ({commodityName}: {filtered.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('sujala');
                setPage(1);
              }}
              className={`nav-pill-hover rounded-lg px-3 py-1.5 ${
                tab === 'sujala' ? 'bg-[#113825] text-white' : 'text-[#4A5A50] hover:bg-white/70'
              }`}
            >
              {t.ledger.sujalaTab} ({filteredSujala.length})
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7D8C82]" />
            <input
              type="text"
              value={marketFilter}
              onChange={(e) => {
                setMarketFilter(e.target.value);
                setPage(1);
              }}
              placeholder={
                tab === 'historical'
                  ? t.ledger.filterPlaceholderHist
                  : t.ledger.filterPlaceholderSujala
              }
              className="w-full rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] py-2 pl-9 pr-3 text-xs text-[#1A201C] transition focus:border-[#1E6B43] focus:bg-white focus:outline-none"
            />
          </div>

          {tab === 'historical' && (
            <>
              <div>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter from date"
                  className="w-full rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-3 py-2 text-xs text-[#1A201C] focus:border-[#1E6B43] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter to date"
                  className="w-full rounded-lg border border-[#D4DDD6] bg-[#F8FAF8] px-3 py-2 text-xs text-[#1A201C] focus:border-[#1E6B43] focus:outline-none"
                />
                {(marketFilter || dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMarketFilter('');
                      setDateFrom('');
                      setDateTo('');
                      setPage(1);
                    }}
                    className="btn-hover inline-flex items-center gap-1 rounded-lg border border-[#D4DDD6] px-2.5 py-2 text-xs font-medium text-[#4A5A50] hover:bg-[#F3F6F3]"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    {t.ledger.reset}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card-hover overflow-hidden rounded-2xl border border-[#DCE5DE] bg-white shadow-xs">
        <div className="overflow-x-auto">
          {tab === 'historical' ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F5] text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                <tr>
                  <th className="px-4 py-3">{t.compare.obsDate}</th>
                  <th className="px-4 py-3">{t.compare.apmcMarket}</th>
                  <th className="px-4 py-3">{t.compare.district}</th>
                  <th className="px-4 py-3">Variety / Grade</th>
                  <th className="px-4 py-3">{t.split.arrivals}</th>
                  <th className="px-4 py-3">{t.split.minPrice}</th>
                  <th className="px-4 py-3">{t.split.maxPrice}</th>
                  <th className="px-4 py-3">{t.compare.originalModal}</th>
                  <th className="px-4 py-3">{t.split.labelCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {(pageRows as MarketObservation[]).map((row) => (
                  <tr key={row.id} className="row-hover">
                    <td className="font-mono-num px-4 py-2.5 font-medium text-[#1A201C]">
                      {row.arrivalDate}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#113825]">{row.market}</td>
                    <td className="px-4 py-2.5 text-[#4A5A50]">{row.district}</td>
                    <td className="px-4 py-2.5 text-[#5F6E64]">
                      {row.variety} • {row.grade}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-[#4A5A50]">
                      {row.arrivalQty !== null ? `${row.arrivalQty} ${row.unitOriginal}` : '—'}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-[#4A5A50]">
                      ₹{row.minPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-[#4A5A50]">
                      ₹{row.maxPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 font-bold text-[#113825]">
                      ₹{row.modalPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {t.split.actualDataBadge}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8F5] text-[11px] font-semibold uppercase tracking-wider text-[#5F6E64]">
                <tr>
                  <th className="px-4 py-3">{t.selector.crop}</th>
                  <th className="px-4 py-3">{t.compare.apmcMarket}</th>
                  <th className="px-4 py-3">Variety / Grade</th>
                  <th className="px-4 py-3">{t.split.arrivals}</th>
                  <th className="px-4 py-3">{t.split.minPrice}</th>
                  <th className="px-4 py-3">{t.split.maxPrice}</th>
                  <th className="px-4 py-3">{t.compare.originalModal}</th>
                  <th className="px-4 py-3">{t.compare.source}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {(pageRows as SujalaLiveQuote[]).map((row, idx) => (
                  <tr key={`${row.marketCode}-${row.commodityCode}-${idx}`} className="row-hover">
                    <td className="px-4 py-2.5 font-semibold text-[#113825]">{row.commodity}</td>
                    <td className="px-4 py-2.5 font-medium text-[#1A201C]">{row.market}</td>
                    <td className="px-4 py-2.5 text-[#5F6E64]">
                      {row.variety} • {row.grade}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-[#4A5A50]">
                      {row.arrivalQty !== null ? row.arrivalQty : '—'}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-[#4A5A50]">
                      ₹{row.minPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 text-[#4A5A50]">
                      ₹{row.maxPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="font-mono-num px-4 py-2.5 font-bold text-[#113825]">
                      ₹{row.modalPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-[11px] text-[#5F6E64]">{row.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#EDF2EE] bg-[#FAFBF9] px-4 py-3 text-xs text-[#5F6E64]">
          <span>
            {t.ledger.showingPage} <strong className="text-[#1A201C]">{safePage}</strong>{' '}
            {t.ledger.of} <strong className="text-[#1A201C]">{totalPages}</strong> (
            {activeList.length} {t.ledger.records})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-hover inline-flex items-center gap-1 rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-1 font-medium text-[#1A201C] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {t.ledger.prev}
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn-hover inline-flex items-center gap-1 rounded-lg border border-[#D4DDD6] bg-white px-2.5 py-1 font-medium text-[#1A201C] disabled:opacity-40"
            >
              {t.ledger.next}
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
