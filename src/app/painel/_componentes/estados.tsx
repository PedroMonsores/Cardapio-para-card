export function SemLoja() {
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <h1 className="text-lg font-semibold">Sua conta ainda não está ligada a uma loja</h1>
      <p className="mt-2 text-sm text-zinc-700">
        Peça para quem configurou o sistema rodar <code className="rounded bg-white px-1">npm run criar-dono</code> com o seu e-mail.
      </p>
    </section>
  );
}

export function Carregando() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-zinc-200" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-zinc-200" />
      ))}
    </div>
  );
}
