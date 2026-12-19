export default function FilterSidebar({ category, setCategory, minDiscount, setMinDiscount, onReset }) {
  return (
    <aside className="sidebar">
      <h2>Filters</h2>

      <label htmlFor="category">Category</label>
      <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="All">All products</option>
        <option value="Laptops">Laptops</option>
        <option value="Accessories">Accessories</option>
        <option value="Monitors">Monitors</option>
        <option value="Storage">Storage</option>
      </select>

      <label htmlFor="discount">Minimum discount</label>
      <select id="discount" value={minDiscount} onChange={(e) => setMinDiscount(Number(e.target.value))}>
        <option value={0}>Any discount</option>
        <option value={10}>10% or more</option>
        <option value={20}>20% or more</option>
        <option value={30}>30% or more</option>
      </select>

      <button className="reset-button" onClick={onReset}>Clear filters</button>
    </aside>
  );
}
