import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacidade" };

// Aviso curto de privacidade (LGPD), linkado no rodapé do cardápio e no checkout.
export default function Privacidade() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-5 py-10 text-zinc-800">
      <h1 className="text-2xl font-semibold tracking-tight">Privacidade dos seus dados</h1>
      <p>
        Este cardápio pede só o necessário para a loja preparar e entregar o seu pedido. Não há
        cadastro, não usamos seus dados para propaganda e não vendemos dados a ninguém.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">O que guardamos</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Nome, endereço de entrega e forma de pagamento que você informa no pedido.</li>
          <li>Os itens e valores do pedido.</li>
          <li>
            Um código gerado a partir do endereço de internet do seu aparelho, que não permite
            identificar você, usado só para impedir pedidos falsos em sequência.
          </li>
        </ul>
        <p>
          Seu número de WhatsApp não passa pelo cardápio: a mensagem vai do seu WhatsApp direto
          para o da loja.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">No seu aparelho</h2>
        <p>
          O carrinho e seus dados de entrega ficam salvos no próprio navegador, para você não
          digitar tudo de novo no próximo pedido. Limpar os dados do navegador apaga essas
          informações.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Quem vê e por quanto tempo</h2>
        <p>
          Só a loja em que você pediu vê os seus pedidos. Depois de 90 dias, nome e endereço são
          apagados dos registros; ficam apenas os valores, para as contas da loja.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Seus direitos</h2>
        <p>
          Você pode pedir para ver, corrigir ou apagar seus dados a qualquer momento. Fale com a
          loja pelo mesmo WhatsApp do pedido.
        </p>
      </section>

      <Link href="/" className="inline-block text-emerald-700 hover:underline">Voltar</Link>
    </main>
  );
}
