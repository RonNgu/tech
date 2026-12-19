export default function DealCard({deal, saved, onSave, onDetails, isSavedView, onEdit, onDelete}) {
  const discount = deal.regularPrice > 0
    ? Math.round((1 - deal.salePrice / deal.regularPrice) * 100)
    : 0;

  return (
    <article className="card">
      <div className="product-image">
        {deal.image ? <img src={deal.image} alt={deal.name} /> : <span>💻</span>}
      </div>
      <span className="category">{deal.category || 'Other'}</span>
      <h3>{deal.name}</h3>
      <p className="old-price">${deal.regularPrice.toFixed(2)}</p>
      <p className="sale-price">${deal.salePrice.toFixed(2)}</p>
      <p className="discount">{discount}% off</p>
      {isSavedView && deal.targetPrice != null && (
        <p>Target price: ${deal.targetPrice.toFixed(2)}</p>
      )}
      {isSavedView && deal.notes && <p>Note: {deal.notes}</p>}
      <div className="card-actions">
        <button onClick={() => onDetails(deal)}>Details</button>
        {isSavedView ? (
          <>
            <button onClick={() => onEdit(deal)}>Edit</button>
            <button onClick={() => onDelete(deal.id)}>Remove</button>
          </>
        ) : (
          <button disabled={saved} onClick={() => onSave(deal)}>
            {saved ? 'Saved ✓' : 'Save'}
          </button>
        )}
      </div>
    </article>
  );
}