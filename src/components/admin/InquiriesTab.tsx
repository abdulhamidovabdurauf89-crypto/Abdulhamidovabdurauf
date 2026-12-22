import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, EmptyState, Spinner, cx } from '../ui';
import { api, errorMessage } from '../../lib/api';
import type { Inquiry } from '../../lib/types';
import { ConfirmButton, Notice, Panel, Table, Td, Th, fmt } from './parts';

const STATUSES = ['new', 'contacted', 'enrolled', 'closed'] as const;
const LABEL: Record<string, string> = { new: 'Yangi', contacted: 'Bog‘lanilgan', enrolled: 'Yozilgan', closed: 'Yopilgan' };
const TONE: Record<string, 'brand' | 'warning' | 'success' | 'neutral'> = { new: 'brand', contacted: 'warning', enrolled: 'success', closed: 'neutral' };

export default function InquiriesTab() {
  const [filter, setFilter] = useState<string>('');
  const [items, setItems] = useState<Inquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async (status: string) => {
    setError(null);
    setItems(null);
    try {
      const q = status ? `?status=${encodeURIComponent(status)}` : '';
      const res = await api.get<{ inquiries: Inquiry[] }>(`/admin/inquiries${q}`);
      setItems(res.inquiries);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  const update = async (id: number, status: string) => {
    setNotice(null);
    try {
      await api.patch(`/admin/inquiries/${id}`, { status });
      setItems((prev) => (prev ? prev.map((i) => (i.id === id ? { ...i, status: status as Inquiry['status'] } : i)) : prev));
      if (filter && filter !== status) setItems((prev) => (prev ? prev.filter((i) => i.id !== id) : prev));
      setNotice({ tone: 'success', text: 'Ariza holati yangilandi.' });
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  const remove = async (id: number) => {
    setNotice(null);
    try {
      await api.del(`/admin/inquiries/${id}`);
      setItems((prev) => (prev ? prev.filter((i) => i.id !== id) : prev));
      setNotice({ tone: 'success', text: 'Ariza o‘chirildi.' });
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    }
  };

  return (
    <Panel title="Arizalar" desc="Saytdagi bog‘lanish formasi orqali yuborilgan murojaatlar.">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {(['', ...STATUSES] as const).map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setFilter(s)}
            className={cx(
              'ring-focus rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors',
              filter === s ? 'bg-indigo-500/20 text-indigo-200' : 'text-mist-400 hover:bg-white/[0.05] hover:text-white',
            )}
          >
            {s === '' ? 'Barchasi' : LABEL[s]}
          </button>
        ))}
      </div>
      <Notice notice={notice} />
      {error && <p className="text-[13px] text-rose-300">{error}</p>}
      {!items && !error && <Spinner label="Arizalar yuklanmoqda…" />}
      {items && items.length === 0 && <EmptyState title="Arizalar topilmadi" text="Ushbu holat bo‘yicha murojaat yo‘q." />}
      {items && items.length > 0 && (
        <Table min={760} head={<><Th>Mijoz</Th><Th>Xizmat</Th><Th>Murojaat</Th><Th>Sana</Th><Th>Holat</Th><Th className="text-right">Amallar</Th></>}>
          {items.map((i) => (
            <tr key={i.id} className="border-b border-white/[0.05] last:border-0">
              <Td>
                <p className="font-semibold text-mist-100">{i.name}</p>
                <p className="text-[12.5px] text-mist-400">{i.phone}</p>
              </Td>
              <Td>
                <Badge tone="brand">{i.service_type}</Badge>
              </Td>
              <Td className="max-w-[280px]">
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-mist-300">{i.message}</p>
              </Td>
              <Td className="whitespace-nowrap text-[12.5px] text-mist-500">{fmt(i.created_at)}</Td>
              <Td>
                <select
                  aria-label="Ariza holati"
                  value={i.status}
                  onChange={(e) => void update(i.id, e.target.value)}
                  className="rounded-lg border border-white/10 bg-ink-800 px-2.5 py-1.5 text-[12.5px] font-medium text-mist-100 outline-none focus:border-indigo-400"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{LABEL[s]}</option>
                  ))}
                </select>
              </Td>
              <Td className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <a
                    href={`tel:${i.phone.replace(/[^\d+]/g, '')}`}
                    className="ring-focus inline-flex h-8 items-center rounded-lg px-2.5 text-[12.5px] font-semibold text-indigo-300 hover:bg-white/[0.05]"
                  >
                    Qo‘ng‘iroq
                  </a>
                  <ConfirmButton onConfirm={() => remove(i.id)} text={`«${i.name}» murojaati butunlay o‘chiriladi.`} />
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Panel>
  );
}
