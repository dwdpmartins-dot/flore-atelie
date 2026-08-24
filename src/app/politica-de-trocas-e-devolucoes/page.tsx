import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Política de Trocas e Devoluções — Florê Ateliê',
  description: 'Como funcionam trocas, devoluções e reembolsos na Florê Ateliê para pedidos avulsos e assinaturas.',
  path: '/politica-de-trocas-e-devolucoes',
});

export default function PoliticaDeTrocasEDevolucoesPage() {
  return (
    <section style={{ maxWidth: 720, margin: '0 auto', padding: '64px 28px 110px' }}>
      <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: 'clamp(26px,4vw,36px)', fontStyle: 'italic', color: '#4B5740', margin: '0 0 28px' }}>
        Política de Trocas e Devoluções
      </h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, fontSize: 14, lineHeight: 1.8, color: '#5C5F51' }}>
        <p>
          Como trabalhamos com produtos perecíveis (flores frescas), não aceitamos devolução por arrependimento após a
          entrega.
        </p>
        <p>
          <strong style={{ color: '#4B5740' }}>Problemas com o pedido.</strong> Se o seu pedido chegar danificado, com
          espécies diferentes das combinadas, ou não for entregue no prazo, entre em contato em até 24 horas pelo
          contato@floreatelie.com.br ou WhatsApp, com foto do produto recebido.
        </p>
        <p>
          <strong style={{ color: '#4B5740' }}>O que fazemos.</strong> Nesses casos, oferecemos reposição do arranjo ou
          reembolso integral, conforme a situação.
        </p>
        <p>
          <strong style={{ color: '#4B5740' }}>Assinaturas.</strong> Para assinaturas, lembre-se: você pode pausar ou
          cancelar a qualquer momento, sem multa, respeitando o prazo de 2 dias úteis de antecedência em relação à
          próxima entrega programada.
        </p>
        <p>Dúvidas? Fale com a gente pelo contato@floreatelie.com.br.</p>
      </div>
    </section>
  );
}
