import React from 'react';

type Props = { label: string; description: string };
export default function DashboardCard({ label, description }: Props) {
  return (
    <article className="card">
      <div className="orb">✦</div>
      <h3>{label}</h3>
      <p>{description}</p>
      <span>Configurar módulo →</span>
      <style>{`
        .card { min-height:180px; padding:22px; border:1px solid #9bdcff30; border-radius:20px; background:linear-gradient(145deg,#ffffff15,#ffffff08); box-shadow:0 12px 40px #0002; }
        .orb { width:34px;height:34px;display:grid;place-items:center;border-radius:12px;background:#38bdf822;color:#7dd3fc; }
        h3 { margin:18px 0 8px;color:#fff;font-size:18px; }
        p { min-height:40px;color:#b9d1e4;font-size:13px;line-height:1.5; }
        span { color:#7dd3fc;font-size:12px;font-weight:700; }
      `}</style>
    </article>
  );
}
