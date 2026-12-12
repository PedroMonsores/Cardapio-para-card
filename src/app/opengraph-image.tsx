import { ImageResponse } from "next/og";

// Prévia do link no WhatsApp, LinkedIn etc. Gerada no build.
export const alt = "Cardápio digital com pedido pelo WhatsApp";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Imagem() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width="72" height="72" viewBox="0 0 64 64">
              <rect width="64" height="64" rx="14" fill="#047857" />
              <path d="M14 26c0-7.7 7.9-14 18-14s18 6.3 18 14-7.9 14-18 14c-1.9 0-3.7-.2-5.4-.6L17 45l2.6-8.2C16 34.4 14 30.4 14 26Z" fill="#fff" />
              <path d="M24 22h16M24 28h10" stroke="#047857" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            <div style={{ fontSize: 30, color: "#047857", fontWeight: 600 }}>Projeto de portfólio · Maceió</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ fontSize: 76, fontWeight: 700, color: "#18181b", lineHeight: 1.05, maxWidth: 900 }}>
              Cardápio digital com pedido pelo WhatsApp
            </div>
            <div style={{ fontSize: 34, color: "#52525b", maxWidth: 950 }}>
              Carrinho, Pix copia e cola e painel do dono. Next.js, TypeScript e Supabase.
            </div>
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            {["Cardápio", "Carrinho", "WhatsApp", "Pix", "Painel"].map((t) => (
              <div key={t} style={{ fontSize: 26, padding: "10px 22px", borderRadius: 999, background: "#ecfdf5", color: "#065f46" }}>
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
