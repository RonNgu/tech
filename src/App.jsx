import { useEffect, useState } from 'react';
import DealCard from './components/DealCard';
import FilterSidebar from './components/FilterSidebar';

const API = 'http://localhost:3001';

export default function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [minDiscount, setMinDiscount] = useState(0);
  const [deals, setDeals] = useState([]);           
  const [savedDeals, setSavedDeals] = useState([]); 
  const [showSaved, setShowSaved] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [editingDeal, setEditingDeal] = useState(null);
  const [targetPrice, setTargetPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API}/api/saved-deals`)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load saved deals');
        return response.json();
      })
      .then((data) => setSavedDeals(data))
      .catch(() => setError('Could not load saved deals. Check the backend server.'));
  }, []);

  const visibleDeals = (showSaved ? savedDeals : deals).filter((deal) => {
    const discount = deal.regularPrice > 0
      ? (1 - deal.salePrice / deal.regularPrice) * 100
      : 0;

    return (
      (category === 'All' || deal.category === category) &&
      discount >= minDiscount
    );
  });

  function resetFilters() {
    setCategory('All');
    setMinDiscount(0);
    setQuery('');
  }

  function switchView() {
    setShowSaved((current) => !current);
    setCategory('All');
    setMinDiscount(0);
    setError('');
  }


  async function fetchDeals(term) {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/deals?search=${encodeURIComponent(term)}`);

      if (!response.ok) {
        throw new Error("Failed to retrieve deals");
      }

      const data = await response.json();
      setDeals(data);
    } catch (error) {
      setDeals([]);
      setError("Could not load deals.");
    } finally {
      setLoading(false);
    }
  }
  async function loadDeals(event) {
  event.preventDefault();
  fetchDeals(query.trim() || 'laptop');

  // try {
  //   const response = await fetch(`${API}/api/deals?search=${encodeURIComponent(term)}`);
  //   if (!response.ok) throw new Error('Could not load deals');
  //   setDeals(await response.json());
  // } catch (err) {
  //   setError(err.message);
  //   setDeals([]);
  // } finally {
  //   setLoading(false);
  // }
  }
  useEffect(() => {
    fetchDeals("laptop");
  }, []);

  async function saveDeal(deal) {
    if (savedDeals.some((item) => item.productId === String(deal.id))) return;
    setError('');

    try {
      const response = await fetch(`${API}/api/saved-deals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: String(deal.id),
          name: deal.name,
          category: deal.category,
          image: deal.image || null,
          url: deal.url || null,
          regularPrice: deal.regularPrice,
          salePrice: deal.salePrice
        })
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || 'Could not save deal');
      setSavedDeals((current) => [saved, ...current]);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteDeal(id) {
    setError('');
    try {
      const response = await fetch(`${API}/api/saved-deals/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Could not delete deal');
      setSavedDeals((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditing(deal) {
    setEditingDeal(deal);
    setTargetPrice(deal.targetPrice == null ? '' : String(deal.targetPrice));
    setNotes(deal.notes || '');
  }

  async function updateDeal(event) {
    event.preventDefault();
    const price = targetPrice.trim() === '' ? null : Number(targetPrice);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setError('Enter a valid target price');
      return;
    }
    setError('');

    try {
      const response = await fetch(`${API}/api/saved-deals/${editingDeal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPrice: price, notes })
      });
      const updated = await response.json();
      if (!response.ok) throw new Error(updated.error || 'Could not update deal');
      setSavedDeals((current) =>
        current.map((item) => item.id === updated.id ? updated : item)
      );
      setEditingDeal(null);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Tech Finder</h1>
        <button onClick={switchView}>
          {showSaved ? 'Browse Deals' : `Saved Deals (${savedDeals.length})`}
        </button>
      </header>

      <form className="search-form" onSubmit={loadDeals}>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search laptops, keyboards, monitors..."
        />
        <button type="submit">Search</button>
      </form>

      <div className="layout">
        <FilterSidebar
          category={category}
          setCategory={setCategory}
          minDiscount={minDiscount}
          setMinDiscount={setMinDiscount}
          onReset={resetFilters}
        />

        <section className="results">
          <h2>{showSaved ? 'Saved Deals' : 'Available Deals'}</h2>
          <p className="result-count">{visibleDeals.length} deals found</p>
          {error && <p className="error" role="alert">{error}</p>}
          {loading && !showSaved ? (
            <p>Loading deals...</p>
          ) : visibleDeals.length === 0 ? (
            <p>{showSaved ? 'No saved deals yet.' : 'Search for products or change your filters.'}</p>
          ) : (
            <div className="grid">
              {visibleDeals.map((deal) => (
                <DealCard
                  key={showSaved ? `saved-${deal.id}` : `deal-${deal.id}`}
                  deal={deal}
                  saved={showSaved || savedDeals.some((item) => item.productId === String(deal.id))}
                  onSave={saveDeal}
                  onDetails={setSelectedDeal}
                  isSavedView={showSaved}
                  onEdit={startEditing}
                  onDelete={deleteDeal}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedDeal && (
        <div className="backdrop">
          <section className="panel" role="dialog" aria-modal="true" aria-labelledby="deal-title">
            <button className="close-button" onClick={() => setSelectedDeal(null)} aria-label="Close details">✕</button>
            <h2 id="deal-title">{selectedDeal.name}</h2>
            <p>Category: {selectedDeal.category || 'Uncategorized'}</p>
            <p>Original price: ${selectedDeal.regularPrice.toFixed(2)}</p>
            <p>Sale price: ${selectedDeal.salePrice.toFixed(2)}</p>
            {selectedDeal.url && (
              <a href={selectedDeal.url} target="_blank" rel="noopener noreferrer">
                View on Best Buy
              </a>
            )}
          </section>
        </div>
      )}

      {editingDeal && (
        <div className="backdrop">
          <section className="panel" role="dialog" aria-modal="true" aria-labelledby="edit-title">
            <button className="close-button" onClick={() => setEditingDeal(null)} aria-label="Close editor">✕</button>
            <h2 id="edit-title">Edit saved deal</h2>
            <p>{editingDeal.name}</p>
            <form className="edit-form" onSubmit={updateDeal}>
              <label htmlFor="target-price">Target price ($)</label>
              <input
                id="target-price"
                type="number"
                min="0"
                step="0.01"
                value={targetPrice}
                onChange={(event) => setTargetPrice(event.target.value)}
                placeholder="Optional"
              />
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows="3"
                placeholder="Optional"
              />
              <button type="submit">Save changes</button>
            </form>
            {error && <p className="error" role="alert">{error}</p>}
          </section>
        </div>
      )}
    </main>
  );
}