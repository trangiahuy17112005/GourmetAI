const STATS = [
  {
    value: '10',
    label: 'World cuisines',
    description: 'From Italian to Vietnamese — pick a favourite or let AI choose.'
  },
  {
    value: '6',
    label: 'Dietary modes',
    description: 'Vegetarian, vegan, gluten-free, dairy-free, keto and paleo.'
  },
  {
    value: '1–12',
    label: 'Servings',
    description: 'From a quick solo dinner to a full family table.'
  },
  {
    value: '3',
    label: 'Time presets',
    description: 'Quick, medium or long — matched to your schedule.'
  }
];

const StatsStrip = () => (
  <section id="stats" aria-labelledby="stats-heading" className="border-y border-orange-100 bg-white">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <h2 id="stats-heading" className="sr-only">
        GourmetAI at a glance
      </h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:divide-x lg:divide-orange-100">
        {STATS.map((stat) => (
          <div key={stat.label} className="px-2 text-center lg:px-6">
            <p className="text-3xl font-extrabold tracking-tight text-orange-600 sm:text-4xl">{stat.value}</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{stat.label}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">{stat.description}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default StatsStrip;
