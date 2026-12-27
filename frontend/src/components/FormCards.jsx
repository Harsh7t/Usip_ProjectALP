import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';

const CardsContext = createContext(null);
const inPageOrder = (a, b) => {
    const [x, y] = [document.getElementById(a.id), document.getElementById(b.id)];
    if (!x || !y) return 0;
    return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
};

// The cards of a form, with a side panel that lists them and shows which are filled.
export function FormCards({ children }) {
    const [cards, setCards] = useState([]);
    const update = useCallback((card) => setCards((list) => [...list.filter((c) => c.id !== card.id), card].sort(inPageOrder)), []);
    const remove = useCallback((id) => setCards((list) => list.filter((c) => c.id !== id)), []);
    const context = useMemo(() => ({ update, remove }), [update, remove]);
    const filled = cards.filter((c) => c.filled).length;

    return (
        <CardsContext.Provider value={context}>
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_15.5rem] print:block">
                <div className="min-w-0">{children}</div>
                {cards.length > 1 && (
                    <aside aria-label="Progress" className="at-sheet sticky top-[10.5rem] max-h-[calc(100vh-17rem)] overflow-auto p-5 max-lg:hidden print:hidden">
                        <p><span className="at-title text-3xl">{filled}</span> of {cards.length} filled</p>
                        <div className="my-3 h-1.5 overflow-hidden rounded-full bg-ink/15">
                            <div className="h-full rounded-full bg-oxblood transition-[width] duration-300" style={{ width: `${(filled / cards.length) * 100}%` }} />
                        </div>
                        <ul>
                            {cards.map((c) => (
                                <li key={c.id}>
                                    <button
                                        type="button"
                                        onClick={() => document.getElementById(c.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
                                        className="flex w-full cursor-pointer items-baseline gap-2.5 py-1.5 text-left text-sm hover:text-oxblood"
                                    >
                                        <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full border ${c.filled ? 'border-status-good bg-status-good' : 'border-ink/60'}`} />
                                        <span className="min-w-0">{c.title}<span className="sr-only">{c.filled ? ', filled' : ', empty'}</span></span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </aside>
                )}
            </div>
        </CardsContext.Provider>
    );
}

export function FormCard({ title, printTitle = title, status, filled = false, className = '', children }) {
    const id = useId();
    const cards = useContext(CardsContext);
    useEffect(() => { cards?.update({ id, title, filled }); }, [cards, id, title, filled]);
    useEffect(() => () => cards?.remove(id), [cards, id]);

    return (
        <section id={id} className={`at-sheet scroll-mt-44 p-5 sm:p-6 print:mb-8 print:border-none print:bg-white print:p-0 ${className}`}>
            <div className="mb-4 flex items-start justify-between gap-4">
                <h4 className="min-w-0 text-lg font-semibold text-ink">
                    <span className="print:hidden">{title}</span>
                    <span className="hidden print:inline">{printTitle}</span>
                </h4>
                {status && <span className={`shrink-0 rounded-full px-3 py-1 text-label print:hidden ${filled ? 'bg-status-good/15 text-status-good' : 'bg-ink/8 text-ink/75'}`}>{status}</span>}
            </div>
            {children}
        </section>
    );
}
