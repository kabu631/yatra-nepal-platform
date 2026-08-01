'use client';
import { useState } from 'react';

const CATEGORIES = ['All', 'Trekking', 'Culture', 'Wildlife', 'Lakes & Valleys'];

const ITEMS = [
  { id: 1, title: 'Mount Everest Base Camp', category: 'Trekking', description: 'The roof of the world, offering breathtaking views of the majestic Khumbu glacier and icefall.', image: '🏔️', color: 'from-blue-500 to-indigo-600' },
  { id: 2, title: 'Bhaktapur Durbar Square', category: 'Culture', description: 'A museum of medieval art and architecture with woodcarvings, pottery, and ancient temples.', image: '🕌', color: 'from-amber-600 to-orange-700' },
  { id: 3, title: 'Phewa Lake, Pokhara', category: 'Lakes & Valleys', description: 'A tranquil freshwater lake reflecting the stunning Annapurna range and Tal Barahi Temple.', image: '⛵', color: 'from-cyan-500 to-teal-600' },
  { id: 4, title: 'Chitwan National Park Safari', category: 'Wildlife', description: 'Home to the endangered one-horned rhinoceros, royal Bengal tigers, and lush tropical forests.', image: '🦏', color: 'from-emerald-600 to-green-800' },
  { id: 5, title: 'Annapurna Sanctuary', category: 'Trekking', description: 'A high-altitude glacial basin surrounded by a ring of ten spectacular peaks over 7,000m.', image: '⛺', color: 'from-slate-500 to-sky-700' },
  { id: 6, title: 'Swayambhunath Stupa', category: 'Culture', description: 'The ancient Monkey Temple sitting atop Kathmandu Valley, symbolizing wisdom and peace.', image: '🌅', color: 'from-yellow-500 to-amber-700' },
];

export default function GalleryGrid() {
  const [activeCategory, setActiveCategory] = useState('All');
  const filtered = activeCategory === 'All' ? ITEMS : ITEMS.filter((i) => i.category === activeCategory);

  return (
    <>
      <div className="flex flex-wrap justify-center gap-2 mb-10">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 rounded-none text-xs font-semibold transition-all ${
              activeCategory === cat ? 'bg-[#FF5B00] text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="group bg-white rounded-none border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-[320px]"
          >
            <div className={`h-40 bg-gradient-to-br ${item.color} flex items-center justify-center text-6xl relative group-hover:scale-105 transition-transform duration-300`}>
              <span className="drop-shadow-md select-none">{item.image}</span>
              <span className="absolute top-3 right-3 text-[10px] bg-white/20 backdrop-blur-sm text-white px-2 py-1 rounded-none font-bold uppercase">
                {item.category}
              </span>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between bg-white">
              <div>
                <h3 className="font-bold text-gray-900 text-base mb-1">{item.title}</h3>
                <p className="text-gray-600 text-xs line-clamp-3 leading-relaxed">{item.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
