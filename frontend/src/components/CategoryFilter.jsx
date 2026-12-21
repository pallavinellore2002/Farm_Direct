export default function CategoryFilter({ categories, value, onChange }) {
    return (
        <select className="category-select" value={value} onChange={onChange}>
            <option value="">All Categories</option>
            {categories.map((category) => (
                <option key={category.id} value={category.id}>
                    {category.name}
                </option>
            ))}
        </select>
    );
}
