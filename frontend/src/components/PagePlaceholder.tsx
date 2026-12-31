interface PagePlaceholderProps {
  title: string;
  description: string;
}

export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 shadow-lg shadow-black/10 sm:p-8" aria-labelledby="page-title">
      <h1 id="page-title" className="mb-2 text-2xl font-semibold tracking-tight text-heading sm:text-4xl">{title}</h1>
      <p className="m-0 text-sm leading-6 text-muted sm:text-base">{description}</p>
    </section>
  );
}
